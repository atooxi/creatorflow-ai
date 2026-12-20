import express from "express";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  generateTitles, generateDescription, generateIdeas, generateThumbnailText,
  LANGUAGES, TITLE_STYLES, CATEGORIES, FORMATS, STATUSES,
} from "./generators.js";
import { aiList, aiStatus } from "./ai.js";
import { createStore } from "./store.js";
import * as v from "./validation.js";

// Minimal .env loader (KEY=value lines) so beginners don't need extra tooling.
// Real environment variables always win over the file.
export function loadDotEnv(path = join(process.cwd(), ".env")) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m || line.trimStart().startsWith("#")) continue;
    const [, key, raw] = m;
    if (process.env[key] === undefined) {
      process.env[key] = raw.replace(/^["']|["']$/g, "");
    }
  }
}

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

// Very small in-memory rate limiter: enough to stop accidental hammering of a
// paid AI key when self-hosting. Not a substitute for a real gateway.
function rateLimit({ windowMs = 60_000, max = 60 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || "local";
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      return res.status(429).json({ error: "Too many requests — please wait a minute and try again." });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

export function createApp({ store = createStore(), env = process.env } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'",
    });
    next();
  });
  app.use("/api", rateLimit());

  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

  app.get("/api/health", (req, res) => {
    res.json({ ok: true, name: "creatorflow-ai", version: "0.1.0", ...aiStatus(env) });
  });

  app.get("/api/meta", (req, res) => {
    res.json({
      languages: LANGUAGES, titleStyles: [...TITLE_STYLES, "mixed"],
      categories: CATEGORIES, formats: FORMATS, statuses: STATUSES, ...aiStatus(env),
    });
  });

  app.post("/api/titles", wrap(async (req, res) => {
    const topic = v.requireText(req.body?.topic, "topic");
    const language = v.language(req.body?.language);
    const style = v.titleStyle(req.body?.style);
    const count = v.count(req.body?.count, 8);
    const ai = await aiList("titles", { topic, language, style, count }, { env });
    if (ai?.items) return res.json({ titles: ai.items, source: "ai" });
    res.json({ titles: generateTitles({ topic, language, style, count }), source: "demo", warning: ai?.warning });
  }));

  app.post("/api/description", wrap(async (req, res) => {
    const topic = v.requireText(req.body?.topic, "topic");
    const language = v.language(req.body?.language);
    const category = v.category(req.body?.category);
    const format = v.format(req.body?.format);
    const keywords = v.optionalText(req.body?.keywords, "keywords", { max: 500 });
    res.json({ ...generateDescription({ topic, language, category, format, keywords }), source: "demo" });
  }));

  app.post("/api/ideas", wrap(async (req, res) => {
    const niche = v.requireText(req.body?.niche, "niche");
    const language = v.language(req.body?.language);
    const format = v.format(req.body?.format);
    const count = v.count(req.body?.count, 6);
    const ai = await aiList("ideas", { niche, language, format, count }, { env });
    if (ai?.items) {
      const ideas = ai.items.map((line) => {
        const [title, ...rest] = line.split(/—| - Hook:/);
        return { title: title.trim(), hook: rest.join(" ").replace(/^Hook:\s*/i, "").trim(), format };
      });
      return res.json({ ideas, source: "ai" });
    }
    res.json({ ideas: generateIdeas({ niche, language, format, count }), source: "demo", warning: ai?.warning });
  }));

  app.post("/api/thumbnail-text", wrap(async (req, res) => {
    const topic = v.requireText(req.body?.topic, "topic");
    const language = v.language(req.body?.language);
    const count = v.count(req.body?.count, 8);
    const ai = await aiList("thumbnail", { topic, language, count }, { env });
    if (ai?.items) return res.json({ options: ai.items, source: "ai" });
    res.json({ options: generateThumbnailText({ topic, language, count }), source: "demo", warning: ai?.warning });
  }));

  // ---------------------------------------------------------- workflow CRUD
  const projectFields = (body, { partial = false } = {}) => {
    const out = {};
    const text = (field, opts) => {
      if (body?.[field] !== undefined) out[field] = v.optionalText(body[field], field, opts);
      else if (!partial) out[field] = "";
    };
    if (!partial || body?.title !== undefined) out.title = v.requireText(body?.title, "title", { max: 200 });
    text("notes", { max: 5000 });
    text("topic", { max: 300 });
    if (!partial || body?.status !== undefined) out.status = v.status(body?.status);
    if (!partial || body?.format !== undefined) out.format = v.format(body?.format);
    if (!partial || body?.language !== undefined) out.language = v.language(body?.language);
    if (body?.assets !== undefined) {
      if (!Array.isArray(body.assets) || body.assets.length > 50) {
        throw new v.HttpError(400, '"assets" must be an array of at most 50 items.');
      }
      out.assets = body.assets.map((a) => ({
        kind: v.oneOf(a?.kind, ["title", "description", "idea", "thumbnail", "note"], "assets.kind", "note"),
        text: v.requireText(a?.text, "assets.text", { min: 1, max: 5000 }),
      }));
    } else if (!partial) out.assets = [];
    return out;
  };

  app.get("/api/projects", wrap(async (req, res) => {
    let projects = await store.list();
    if (req.query.status) {
      const s = v.status(req.query.status);
      projects = projects.filter((p) => p.status === s);
    }
    res.json({ projects });
  }));

  app.post("/api/projects", wrap(async (req, res) => {
    const project = await store.create(projectFields(req.body));
    res.status(201).json({ project });
  }));

  app.get("/api/projects/:id", wrap(async (req, res) => {
    const project = await store.get(req.params.id);
    if (!project) throw new v.HttpError(404, "Project not found.");
    res.json({ project });
  }));

  app.patch("/api/projects/:id", wrap(async (req, res) => {
    const project = await store.update(req.params.id, projectFields(req.body, { partial: true }));
    if (!project) throw new v.HttpError(404, "Project not found.");
    res.json({ project });
  }));

  app.delete("/api/projects/:id", wrap(async (req, res) => {
    const removed = await store.remove(req.params.id);
    if (!removed) throw new v.HttpError(404, "Project not found.");
    res.status(204).end();
  }));

  app.use(express.static(publicDir));
  app.use("/api", (req, res) => res.status(404).json({ error: "Unknown API route." }));

  // Central error handler: validation errors keep their message; anything
  // unexpected is logged server-side and reported generically.
  app.use((err, req, res, next) => {
    if (err instanceof v.HttpError) return res.status(err.status).json({ error: err.message });
    if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON." });
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server." });
  });

  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  loadDotEnv();
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || "127.0.0.1";
  createApp().listen(port, host, () => {
    const { mode, model } = aiStatus();
    console.log(`CreatorFlow AI running at http://${host}:${port}`);
    console.log(mode === "ai" ? `AI mode: ${model}` : "Demo mode: no API key needed. Set AI_API_KEY in .env for AI generation.");
  });
}

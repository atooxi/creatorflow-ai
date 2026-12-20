import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../src/server.js";
import { createStore } from "../src/store.js";

let server;
let base;

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), "creatorflow-test-"));
  const app = createApp({ store: createStore(join(dir, "projects.json")), env: {} });
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function call(path, options = {}) {
  const res = await fetch(`${base}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test("health reports demo mode without an API key", async () => {
  const { status, data } = await call("/api/health");
  assert.equal(status, 200);
  assert.equal(data.mode, "demo");
});

test("titles endpoint generates in Darija", async () => {
  const { status, data } = await call("/api/titles", {
    method: "POST",
    body: { topic: "Eminem", language: "darija", style: "story", count: 5 },
  });
  assert.equal(status, 200);
  assert.equal(data.titles.length, 5);
  assert.equal(data.source, "demo");
});

test("validation rejects missing topic and bad language", async () => {
  assert.equal((await call("/api/titles", { method: "POST", body: {} })).status, 400);
  const bad = await call("/api/titles", { method: "POST", body: { topic: "Eminem", language: "xx" } });
  assert.equal(bad.status, 400);
  assert.match(bad.data.error, /language/);
});

test("description, ideas and thumbnail endpoints respond", async () => {
  const desc = await call("/api/description", { method: "POST", body: { topic: "Eminem", format: "shorts" } });
  assert.ok(desc.data.hashtags.length > 0);
  const ideas = await call("/api/ideas", { method: "POST", body: { niche: "AI tools", format: "podcast" } });
  assert.ok(ideas.data.ideas[0].hook);
  const thumb = await call("/api/thumbnail-text", { method: "POST", body: { topic: "Eminem", language: "ar" } });
  assert.ok(thumb.data.options.length > 0);
});

test("workflow CRUD: create, list, update status, attach asset, delete", async () => {
  const created = await call("/api/projects", {
    method: "POST",
    body: { title: "Britney Short", format: "shorts", language: "en" },
  });
  assert.equal(created.status, 201);
  const id = created.data.project.id;
  assert.equal(created.data.project.status, "idea");

  const patched = await call(`/api/projects/${id}`, {
    method: "PATCH",
    body: { status: "scripting", assets: [{ kind: "title", text: "She Wasn't Asked" }] },
  });
  assert.equal(patched.data.project.status, "scripting");
  assert.equal(patched.data.project.assets[0].text, "She Wasn't Asked");

  const list = await call("/api/projects?status=scripting");
  assert.equal(list.data.projects.length, 1);

  assert.equal((await call(`/api/projects/${id}`, { method: "DELETE" })).status, 204);
  assert.equal((await call(`/api/projects/${id}`)).status, 404);
});

test("unknown API route returns JSON 404", async () => {
  const { status, data } = await call("/api/nope");
  assert.equal(status, 404);
  assert.ok(data.error);
});

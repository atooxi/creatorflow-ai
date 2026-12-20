// Tiny JSON-file store for workflow projects.
//
// Deliberately boring: one file, atomic-ish writes (write temp + rename),
// no database to install. Good for a single creator running the tool
// locally; swap this module for SQLite/Postgres if you host it for a team.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";

export function createStore(file = process.env.DATA_FILE || "./data/projects.json") {
  const path = resolve(file);
  let cache = null;
  let queue = Promise.resolve();

  async function load() {
    if (cache) return cache;
    try {
      const raw = await readFile(path, "utf8");
      const parsed = JSON.parse(raw);
      cache = Array.isArray(parsed.projects) ? parsed.projects : [];
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
      cache = [];
    }
    return cache;
  }

  async function persist() {
    await mkdir(dirname(path), { recursive: true });
    const tmp = `${path}.tmp`;
    await writeFile(tmp, JSON.stringify({ projects: cache }, null, 2), "utf8");
    await rename(tmp, path);
  }

  // Serialize mutations so concurrent requests can't lose each other's writes.
  function mutate(fn) {
    const run = queue.then(async () => {
      await load();
      const result = fn(cache);
      await persist();
      return result;
    });
    queue = run.catch(() => {});
    return run;
  }

  return {
    path,
    async list() {
      const projects = await load();
      return [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async get(id) {
      const projects = await load();
      return projects.find((p) => p.id === id) || null;
    },
    create(data) {
      return mutate((projects) => {
        const now = new Date().toISOString();
        const project = { id: randomUUID(), createdAt: now, updatedAt: now, ...data };
        projects.push(project);
        return project;
      });
    },
    update(id, patch) {
      return mutate((projects) => {
        const project = projects.find((p) => p.id === id);
        if (!project) return null;
        Object.assign(project, patch, { updatedAt: new Date().toISOString() });
        return project;
      });
    },
    remove(id) {
      return mutate((projects) => {
        const i = projects.findIndex((p) => p.id === id);
        if (i === -1) return false;
        projects.splice(i, 1);
        return true;
      });
    },
  };
}

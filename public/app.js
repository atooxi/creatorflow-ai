// CreatorFlow AI frontend — vanilla JS, no build step, no tracking.
const $ = (sel) => document.querySelector(sel);
const RTL = new Set(["ar", "darija"]);
const STATUSES = ["idea", "scripting", "filming", "editing", "scheduled", "published"];
const STATUS_LABELS = { idea: "💡 Idea", scripting: "✍️ Scripting", filming: "🎥 Filming", editing: "✂️ Editing", scheduled: "🗓️ Scheduled", published: "🚀 Published" };

const language = () => $("#globalLanguage").value;

function notice(message) {
  const el = $("#notice");
  el.textContent = message || "";
  el.hidden = !message;
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  if (data.warning) notice(data.warning);
  return data;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text; // textContent only: no HTML injection
  return node;
}

function actionButtons(kind, text) {
  const wrap = el("div", "actions");
  const copy = el("button", "", "Copy");
  copy.type = "button";
  copy.addEventListener("click", async () => {
    await navigator.clipboard.writeText(text);
    copy.textContent = "Copied ✓";
    setTimeout(() => (copy.textContent = "Copy"), 1500);
  });
  const save = el("button", "", "Save to workflow");
  save.type = "button";
  save.addEventListener("click", () => openSaveDialog(kind, text));
  wrap.append(copy, save);
  return wrap;
}

function renderList(container, items, kind, renderItem) {
  container.replaceChildren();
  container.dir = RTL.has(language()) ? "rtl" : "ltr";
  for (const item of items) container.append(renderItem(item, kind));
}

function simpleResult(text, kind, subtext) {
  const card = el("div", "result");
  const body = el("div");
  body.append(el("p", "", text));
  if (subtext) body.append(el("p", "hook", subtext));
  card.append(body, actionButtons(kind, subtext ? `${text}\nHook: ${subtext}` : text));
  return card;
}

async function submitForm(form, handler) {
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  notice("");
  try {
    await handler(Object.fromEntries(new FormData(form)));
  } catch (err) {
    notice(err.message);
  } finally {
    button.disabled = false;
  }
}

// ------------------------------------------------------------------- tabs
document.querySelectorAll(".tabs button").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
    document.querySelectorAll(".panel").forEach((p) => (p.hidden = p.id !== `panel-${tab.dataset.tab}`));
    if (tab.dataset.tab === "workflow") loadBoard().catch((e) => notice(e.message));
  });
});

// -------------------------------------------------------------- generators
$("#titlesForm").addEventListener("submit", (e) => {
  e.preventDefault();
  submitForm(e.target, async (f) => {
    const data = await api("/api/titles", { method: "POST", body: { ...f, count: Number(f.count), language: language() } });
    renderList($("#titlesResults"), data.titles, "title", (t) => simpleResult(t, "title"));
  });
});

$("#descriptionForm").addEventListener("submit", (e) => {
  e.preventDefault();
  submitForm(e.target, async (f) => {
    const data = await api("/api/description", { method: "POST", body: { ...f, language: language() } });
    const container = $("#descriptionResults");
    container.replaceChildren();
    container.dir = RTL.has(language()) ? "rtl" : "ltr";
    const card = el("div", "result");
    const body = el("div");
    body.append(el("pre", "", data.description));
    body.append(el("p", "hook", `Keywords: ${data.keywords.join(", ")}`));
    card.append(body, actionButtons("description", data.description));
    container.append(card);
  });
});

$("#ideasForm").addEventListener("submit", (e) => {
  e.preventDefault();
  submitForm(e.target, async (f) => {
    const data = await api("/api/ideas", { method: "POST", body: { ...f, count: Number(f.count), language: language() } });
    renderList($("#ideasResults"), data.ideas, "idea", (idea) => simpleResult(idea.title, "idea", idea.hook));
  });
});

$("#thumbnailForm").addEventListener("submit", (e) => {
  e.preventDefault();
  submitForm(e.target, async (f) => {
    const data = await api("/api/thumbnail-text", { method: "POST", body: { ...f, count: Number(f.count), language: language() } });
    renderList($("#thumbnailResults"), data.options, "thumbnail", (text) => {
      const wrap = el("div", "thumb-wrap");
      wrap.append(el("div", "thumb", text), actionButtons("thumbnail", text));
      return wrap;
    });
  });
});

// --------------------------------------------------------------- workflow
let projects = [];

async function loadBoard() {
  ({ projects } = await api("/api/projects"));
  const board = $("#board");
  board.replaceChildren();
  for (const status of STATUSES) {
    const column = el("div", "column");
    const inStatus = projects.filter((p) => p.status === status);
    column.append(el("h3", "", `${STATUS_LABELS[status]} (${inStatus.length})`));
    if (!inStatus.length) column.append(el("p", "empty", "Nothing here yet."));
    for (const project of inStatus) column.append(projectCard(project));
    board.append(column);
  }
}

function projectCard(project) {
  const card = el("article", "project");
  card.append(el("strong", "", project.title));
  card.append(el("div", "meta", `${project.format} • ${project.language} • updated ${new Date(project.updatedAt).toLocaleDateString()}`));
  if (project.notes) card.append(el("p", "notes", project.notes));
  if (project.assets?.length) {
    const list = el("ul");
    for (const asset of project.assets) list.append(el("li", "", `${asset.kind}: ${asset.text}`));
    card.append(list);
  }
  const row = el("div", "row");
  const select = el("select");
  select.setAttribute("aria-label", `Move "${project.title}" to status`);
  for (const s of STATUSES) {
    const opt = el("option", "", STATUS_LABELS[s]);
    opt.value = s;
    opt.selected = s === project.status;
    select.append(opt);
  }
  select.addEventListener("change", async () => {
    await api(`/api/projects/${project.id}`, { method: "PATCH", body: { status: select.value } });
    loadBoard().catch((e) => notice(e.message));
  });
  const del = el("button", "", "Delete");
  del.type = "button";
  del.addEventListener("click", async () => {
    if (!confirm(`Delete project "${project.title}"?`)) return;
    await api(`/api/projects/${project.id}`, { method: "DELETE" });
    loadBoard().catch((e) => notice(e.message));
  });
  row.append(select, del);
  card.append(row);
  return card;
}

$("#projectForm").addEventListener("submit", (e) => {
  e.preventDefault();
  submitForm(e.target, async (f) => {
    await api("/api/projects", { method: "POST", body: { ...f, language: language() } });
    e.target.reset();
    await loadBoard();
  });
});

// ------------------------------------------------------------ save dialog
let pendingSave = null;

async function openSaveDialog(kind, text) {
  pendingSave = { kind, text };
  $("#savePreview").textContent = text;
  $("#saveNewTitle").value = "";
  try {
    ({ projects } = await api("/api/projects"));
  } catch (err) {
    notice(err.message);
    return;
  }
  const select = $("#saveProjectSelect");
  select.replaceChildren();
  if (!projects.length) {
    const opt = el("option", "", "No projects yet — create one below");
    opt.value = "";
    select.append(opt);
  }
  for (const p of projects) {
    const opt = el("option", "", `${p.title} (${p.status})`);
    opt.value = p.id;
    select.append(opt);
  }
  $("#saveDialog").showModal();
}

$("#saveConfirm").addEventListener("click", async (e) => {
  e.preventDefault();
  if (!pendingSave) return;
  try {
    const newTitle = $("#saveNewTitle").value.trim();
    const asset = { kind: pendingSave.kind, text: pendingSave.text };
    if (newTitle) {
      await api("/api/projects", {
        method: "POST",
        body: { title: newTitle, language: language(), assets: [asset] },
      });
    } else {
      const id = $("#saveProjectSelect").value;
      if (!id) throw new Error("Create a project first, or enter a new project title.");
      const project = projects.find((p) => p.id === id);
      await api(`/api/projects/${id}`, {
        method: "PATCH",
        body: { assets: [...(project.assets || []), asset] },
      });
    }
    $("#saveDialog").close();
    notice("Saved to your workflow ✓ Open the Workflow tab to see it.");
  } catch (err) {
    notice(err.message);
  }
});

// ------------------------------------------------------------------- init
api("/api/health")
  .then((h) => {
    const badge = $("#modeBadge");
    badge.textContent = h.mode === "ai" ? `AI mode • ${h.model}` : "Demo mode • no API key needed";
    badge.classList.toggle("ai", h.mode === "ai");
  })
  .catch(() => { $("#modeBadge").textContent = "Server unreachable"; });

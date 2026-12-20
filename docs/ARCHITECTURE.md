# Architecture

CreatorFlow AI is a single Node.js package: an Express API plus a vanilla-JS
frontend with no build step. A beginner can read the whole codebase in an
afternoon; each concern lives in one small module.

## Modules

| File | Responsibility |
| --- | --- |
| `src/generators.js` | Pure, dependency-free multilingual template generators. No I/O, fully unit-tested. This is demo mode. |
| `src/ai.js` | Optional OpenAI-compatible chat provider. Reads the key from server env only, times out, and returns `null`/warning so callers fall back to demo output. |
| `src/validation.js` | Shared input validation (`HttpError` with status + friendly message). |
| `src/store.js` | JSON-file persistence for workflow projects: serialized mutations, write-to-temp + rename. Swap for SQLite/Postgres behind the same interface. |
| `src/server.js` | Express app factory (`createApp` for tests), security headers, rate limiting, routes, static hosting, tiny `.env` loader. |
| `public/` | HTML/CSS/vanilla JS. Renders results with `textContent` only (no HTML injection), RTL-aware for Arabic/Darija. |

## Request flow (generation)

1. Browser posts JSON to `/api/titles` (etc.).
2. `validation.js` checks topic/language/style/count.
3. If `AI_API_KEY` is set, `ai.js` asks the provider; on any failure it
   returns a warning and the route falls back to `generators.js`.
4. Response includes `source: "ai" | "demo"` so the UI can be transparent.

## Data model

A workflow project: `{ id, title, topic, notes, status, format, language,
assets: [{ kind, text }], createdAt, updatedAt }`, stored in
`data/projects.json` (path overridable via `DATA_FILE`).

## Extending

- **New language:** add templates + language code in `generators.js`, a UI
  option, a name in `ai.js` (`LANGUAGE_NAMES`), and tests.
- **New generator:** pure function in `generators.js`, a route in
  `server.js`, a panel in `public/`, tests in `tests/`.
- **New AI provider:** anything OpenAI-compatible works via `AI_BASE_URL`;
  a different API shape means one new module beside `ai.js`.
- **Real database:** reimplement `createStore`'s five methods.

## Security notes

- API keys: server environment only, never sent to the browser, `.env`
  git-ignored.
- All inputs validated and length-capped; JSON body limit 64 KB.
- Per-IP rate limit on `/api` (protects a self-hoster's paid key).
- CSP + `nosniff` + frame denial headers; frontend never injects HTML.
- The server binds to `127.0.0.1` by default; set `HOST=0.0.0.0` only
  behind your own auth/reverse proxy.

# CreatorFlow AI — Open-Source YouTube Creator Toolkit

CreatorFlow AI helps YouTube creators automate the repetitive parts of making
videos — titles, descriptions, hashtags, ideas, hooks and thumbnail text —
and keep every project organised from idea to published.

It is built especially for creators working with **Shorts, interviews,
podcasts and long-form videos**, and for multilingual audiences: generation
works in **English, French, Arabic and Moroccan Darija** (with proper
right-to-left rendering for Arabic-script output).

![CreatorFlow AI interface preview](assets/preview.svg)

## Why this exists

Small creators spend hours on packaging: rewriting titles, inventing
hashtags, drafting descriptions, and losing track of which idea was at which
stage. CreatorFlow AI turns that busywork into a few clicks, keeps the
results attached to the project they belong to, and does it without locking
anyone into a paid subscription — the built-in **demo mode needs no API key,
no account and no internet connection** for generation.

## Features

- **✏️ AI Title Generator** — six styles (curiosity, story, how-to, list,
  bold, question, or mixed) in English, French, Arabic and Moroccan Darija.
- **📝 Description & Hashtag Generator** — SEO-friendly descriptions with
  chapters for long-form, keyword suggestions and hashtags per category
  (entertainment, music, education, tech, cooking, fitness, business,
  comedy, sports, travel).
- **💡 Content Idea Generator** — Shorts, long-form, podcast and interview
  ideas for any niche, each with a ready-to-say opening hook.
- **🖼️ Thumbnail Text Assistant** — short, punchy thumbnail text options
  previewed on 16:9 cards, including Arabic RTL text.
- **🗂️ Content Workflow Manager** — save any generated title, description,
  idea or thumbnail text into a project; track projects across
  *idea → scripting → filming → editing → scheduled → published* on a board.
- **🔌 Optional AI provider** — connect any OpenAI-compatible API for
  model-generated text. The key stays on the server; if the provider is
  missing or fails, the app falls back to demo generators automatically.
- **🛡️ Safe by default** — input validation, rate limiting, security
  headers, no tracking, no accounts, your projects stay in a local JSON file.

Demo generators are template-based and honest by design: they help you phrase
a real video well and never invent facts, quotes or statistics about people.

## Quick start (beginner friendly)

You need [Node.js 20 or newer](https://nodejs.org/) — that's it.

```bash
git clone https://github.com/atooxi/creatorflow-ai.git
cd creatorflow-ai
npm install
npm start
```

Then open <http://127.0.0.1:3000> in your browser. You are in demo mode:
every tool works immediately, free.

## Optional: connect an AI provider

1. Copy the example environment file:

   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and set your key (OpenAI or any OpenAI-compatible endpoint):

   ```ini
   AI_API_KEY=sk-your-key-here
   AI_BASE_URL=https://api.openai.com/v1
   AI_MODEL=gpt-4o-mini
   ```

3. Restart with `npm start`. The badge in the header switches to **AI mode**.

The key is read only by the server, is never sent to the browser, and `.env`
is git-ignored so it can't be committed by accident. **Never paste API keys
into issues, screenshots or code.**

## How it works

```
public/          Vanilla-JS frontend (no build step, no tracking)
src/server.js    Express API: validation, rate limiting, static hosting
src/generators.js Pure multilingual template generators (demo mode)
src/ai.js        Optional OpenAI-compatible provider with demo fallback
src/store.js     JSON-file project store (atomic writes, no database)
src/validation.js Input validation helpers
tests/           Node's built-in test runner — generators + API + CRUD
```

The architecture is deliberately modular: generators are pure functions,
the AI provider is one small module, and the store can be swapped for
SQLite/Postgres without touching the API. See
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for details and extension points.

## API

| Endpoint | Method | Body | Returns |
| --- | --- | --- | --- |
| `/api/health` | GET | — | `{ ok, mode: "demo" \| "ai", model }` |
| `/api/meta` | GET | — | Supported languages, styles, categories, formats, statuses |
| `/api/titles` | POST | `{ topic, language, style, count }` | `{ titles[], source }` |
| `/api/description` | POST | `{ topic, language, category, format, keywords }` | `{ description, hashtags[], keywords[] }` |
| `/api/ideas` | POST | `{ niche, language, format, count }` | `{ ideas[{ title, hook, format }], source }` |
| `/api/thumbnail-text` | POST | `{ topic, language, count }` | `{ options[], source }` |
| `/api/projects` | GET / POST | project fields | Workflow projects |
| `/api/projects/:id` | GET / PATCH / DELETE | partial project fields | One project |

Languages: `en`, `fr`, `ar`, `darija`. Example:

```bash
curl -X POST http://127.0.0.1:3000/api/titles \
  -H 'Content-Type: application/json' \
  -d '{"topic":"Eminem","language":"darija","style":"story","count":5}'
```

## Development

```bash
npm run dev     # auto-restart on changes
npm test        # run the test suite
npm run check   # syntax-check all source files
```

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md). Highlights: more languages and
dialects, title A/B scoring, a publishing calendar, CSV/JSON export,
YouTube API integration (with the creator's own credentials), and a
plugin system for community generators.

## Contributing

Contributions are welcome — especially new languages/dialects, better
templates, and creator-workflow ideas. Start with
[CONTRIBUTING.md](CONTRIBUTING.md); good first issues are labelled
`good first issue` on GitHub.

## License

[MIT](LICENSE) — free to use, modify and share.

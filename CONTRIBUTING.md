# Contributing to CreatorFlow AI

Thanks for helping creators save time. This project stays useful by being
small, honest and easy to run — please keep contributions in that spirit.

## Getting set up

```bash
git clone https://github.com/atooxi/creatorflow-ai.git
cd creatorflow-ai
npm install
npm test        # everything should pass before you change anything
npm run dev     # http://127.0.0.1:3000, auto-restarts on changes
```

No API key is needed: demo mode exercises the full app.

## Good first contributions

- **A new language or dialect** — add templates in `src/generators.js`
  (titles, descriptions, ideas, thumbnail text), register the code in
  `LANGUAGES`, add a UI option in `public/index.html`, and add a test.
  Native speakers: your ear matters more than perfect code.
- **Better templates** for an existing language/style/category.
- **Accessibility and mobile polish** in `public/`.
- **Docs fixes** — if a beginner step confused you, that's a bug worth fixing.

## Ground rules

1. **Honest generation.** Templates and prompts must help phrase a real
   video; never invent facts, quotes, statistics or events about people,
   and avoid misleading clickbait.
2. **Demo mode must always work** with no key and no network.
3. **Secrets stay secret.** API keys come from environment variables only,
   are used server-side only, and never appear in code, tests or issues.
4. **No tracking, no accounts** without a discussed, opt-in design.
5. **Keep it modular.** Pure logic in `generators.js`, provider code in
   `ai.js`, persistence in `store.js`, HTTP concerns in `server.js`.

## Pull requests

- One focused change per PR; describe the creator problem it solves.
- Add or update tests for behaviour changes (`npm test` must pass).
- UI changes: include a screenshot.
- CI runs the test suite on Node 20 and 22.

## Reporting bugs / requesting features

Use the issue templates. For features, describe the repetitive creator task
first — that's how we decide what belongs in the toolkit.

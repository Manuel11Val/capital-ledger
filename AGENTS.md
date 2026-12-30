# Capital & Ledger — Workspace Rules

## Auto-Commit & Push to GitHub
- Whenever you finish making and verifying code changes in this repository, **always commit and push all changes directly to `origin/main` without asking for confirmation first**.
- Before committing, run quick verification checks (`node --check app.js`, `node --check ios-widget/CapitalLedgerLoader.js`, `node --check ios-widget/CapitalLedgerWidget.js` when those files changed) and update the `?v=` cache-buster query string in `index.html` whenever `styles.css` or `app.js` is modified.
- Use concise Conventional Commits messages (e.g., `fix(...)`, `feat(...)`, `perf(...)`, `chore(...)`).
- Never commit secrets, tokens, or temporary scratch files.

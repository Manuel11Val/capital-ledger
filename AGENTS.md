# Capital & Ledger — Workspace Rules

## Architecture & Module Map
This app runs on GitHub Pages with zero build step. Edit the target module directly — **never stack new `vXX` monkey-patches or duplicate overrides at the bottom of files**:
- `index.html` — App shell, Tailwind config (`theme.screens` in ascending order), modals, and ordered `defer` script tags.
- `styles.css` — Consolidated stylesheet (keep `prefers-reduced-motion` in the single bottom block; avoid introducing new `!important` unless strictly required).
- `js/01-core.js` — Ready queue, theme/icon bootstrap, Supabase client, `state`, formatters, FX, bank logos.
- `js/02-sync-auth.js` — Cloud sync, config persistence, Auth/Face ID gate, Realtime, live capital & daily baseline math.
- `js/03-airtm.js` — Airtm module, bank cards, arqueos table, snapshots & editing.
- `js/04-personal.js` — Personal cycle, fixed/variable expenses, splits, liquidity advisor, offline support.
- `js/05-loans.js` — Debtors directory, loan episodes, dossier & ledger table.
- `js/06-modals-ui.js` — Navigation, modals + global a11y (`Escape`/Tab trap), budget/expense/Madre/Acciones forms, Excel import/export, main boot.
- `js/07-enhancements.js` — Sparkline, Copilot Personal Studio, Wallet ring map, ambient motion & SVG endpoint geometry.
- `js/08-integrations.js` — Smart Movements Inbox, Enable Banking inline, Revolut-style cycle carousel & DOM-ready flush.
- `ios-widget/` — Scriptable iOS/iPadOS widgets (`CapitalLedgerLoader.js`, `CapitalLedgerWidget.js`).
- `supabase/functions/` — Git-versioned source of live Supabase Edge Functions (`capital-widget`, `bank-api`, `bank-auth-callback`, `bank-cron`). Keep financial formulas in `js/` and `supabase/functions/capital-widget/index.ts` in sync.
- `assets/` & `manifest.webmanifest` — Local static icons (`bcp-logo.svg`, `apple-touch-icon.svg`) and PWA manifest.

## Supabase Free Tier Constraints
- The Supabase project (`twslpgpawqrxpadrrshb`) runs on the **Free Tier** — do not depend on Pro-only features (such as Auth Leaked Password Protection).
- Keep RLS enabled on all `public` tables and keep `capital_widget` (read) / `capital_widget_write` (optional write) secrets in `public.bank_cron_secrets` (never in git).

## Verification & Auto-Commit / Push to GitHub
- Whenever you finish making and verifying code changes in this repository, **always commit and push all changes directly to `origin/main` without asking for confirmation first**.
- Before committing:
  1. Run `node --check` on every modified JS file (`js/*.js`, `ios-widget/CapitalLedgerLoader.js`, `ios-widget/CapitalLedgerWidget.js`).
  2. Bump the `?v=` cache-buster query string in `index.html` whenever `styles.css` or any `js/*.js` file is modified.
- Use concise Conventional Commits messages (e.g., `fix(...)`, `feat(...)`, `refactor(...)`, `perf(...)`, `chore(...)`).
- Never commit secrets, tokens, private keys, or temporary scratch files.

---
name: apple-scriptable-widgets
description: Design and engineering standards for Apple iOS/iPadOS Scriptable widgets (Small 2x2, Medium 4x2, Large 4x4, Lock Screen). Use when building, refining, or reviewing widgets in `ios-widget/`.
---

# Apple & Scriptable Widget Craft

## 1. Visual Hierarchy & Native Proportions
- **Background:** Deep Apple-native dark gradient (`#0B0F1A` -> `#101726` -> `#080C15`).
- **Padding:**
  - `small` (2x2): `12px` all around.
  - `medium` (4x2): `12-14px` vertical, `14-16px` horizontal.
  - `large` (4x4): `16px` all around.
- **Typography:**
  - Eyebrow/Header: `Font.boldSystemFont(8.5-10)` in `#A1A8B8` or `#D1D6E2`, uppercase.
  - Hero KPI: `Font.boldRoundedSystemFont(26-48)` in pure white with `lineLimit = 1` and `minimumScaleFactor = 0.72`.
  - Tabular data / FX / amounts: `Font.boldMonospacedSystemFont(...)` so columns align cleanly.
- **Zero Box-Soup:** Never wrap every row in its own bordered card. Use at most 1-2 clean surfaces, editorial 2-column splits, and generous whitespace.

## 2. DrawContext Sparklines & Charts
- **Proportional Span Scaling:** Always compute `minSpan = Math.max(Math.abs(lastVal) * 0.0015, 0.0005)` (or proportional to the metric scale). Never hardcode large `minSpan` values (like `10`) on decimal FX rates (`1.0597`), or the curve flattens into a straight line.
- **Subtlety Behind Text:** When rendering a sparkline as `backgroundImage`, keep stroke opacity around `0.40-0.55` with a soft `0.12` glow and zero harsh fills so foreground numbers stay crisp.
- **Contrast Pills Over Curves:** Badges placed over a sparkline must use solid/high-opacity dark tinted backgrounds (e.g., `#122B1E` for positive, `#2B1419` for negative, `0.92` alpha) so the curve never bleeds through text.

## 3. Single-Line & Truncation Discipline
- Always set `lineLimit = 1` and `minimumScaleFactor = 0.72` on numeric values and `small` widget rows so currency symbols (`$`, `S/`, `€`) never wrap onto a second line.
- Keep `medium` widgets to a maximum of 3 vertical zones (header -> hero -> 2-column summary).
- Keep `small` widgets to a header, 3 compact data rows (or 1 hero KPI), and a 1-2 line footer note.

## 4. Caching & Reliability
- Always cache API responses in `FileManager.local().cacheDirectory()` with versioned filenames when changing schema.
- Set `widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000)` and support `URLScheme.forRunningScript()` tap-to-refresh.

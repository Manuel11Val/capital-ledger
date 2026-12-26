// ============================================================================
// Capital & Ledger — iOS & iPadOS Home Screen / Lock Screen Widget (Scriptable)
// ============================================================================
// Modos via campo "Parameter" al editar el widget en Scriptable:
// - (vacío)           -> Widget principal de Capital & Ledger
// - "bancos"          -> Widget de todos los bancos activos
// - "espana" / "eur"  -> Widget solo Banco España (EUR)
// - "peru"   / "pen"  -> Widget solo Banco Perú (S/.)
// ============================================================================

const DEFAULT_WIDGET_URL = "https://twslpgpawqrxpadrrshb.supabase.co/functions/v1/capital-widget";
const DEFAULT_WIDGET_TOKEN = "PEGA_TU_TOKEN_AQUI";
const DEFAULT_APP_URL = "https://manuel11val.github.io/capital-ledger/";

function formatNum(val, decimals = 2) {
  const num = Number(val || 0);
  const abs = Math.abs(num);
  const [intPart, decPart] = abs.toFixed(decimals).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decimals > 0 ? `${grouped},${decPart}` : grouped;
}

function formatEUR(val, showSign = false) {
  const num = Number(val || 0);
  const sign = num < -0.004 ? "-" : (showSign && num > 0.004 ? "+" : "");
  return `${sign}${formatNum(num, 2)} €`;
}

function formatAccountAmt(acc, compact = false) {
  const dec = compact && Number(acc.amount || 0) >= 1000 ? 0 : 2;
  if (acc.currency === "PEN") {
    return `S/. ${formatNum(acc.amount, dec)}`;
  }
  return `${formatNum(acc.amount, dec)} €`;
}

function formatCompactEUR(val) {
  const num = Number(val || 0);
  const abs = Math.abs(num);
  const sign = num < -0.004 ? "-" : "";
  if (abs >= 1000) {
    return `${sign}${(abs / 1000).toFixed(2).replace(".", ",")}k€`;
  }
  return `${sign}${Math.round(abs)}€`;
}

function normalizeParam(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function getWidgetMode(overrideConfig) {
  const raw =
    (overrideConfig && overrideConfig.mode) ||
    (typeof args !== "undefined" && args && args.widgetParameter) ||
    "";
  const p = normalizeParam(raw);
  if (!p) return { type: "capital" };
  if (p === "es" || p === "eur" || p === "euro" || p === "espana" || p === "bancos es" || p === "banco espana") {
    return { type: "banks", filter: "es", title: "BANCOS ESPAÑA" };
  }
  if (p === "pe" || p === "pen" || p === "peru" || p === "soles" || p === "bancos pe" || p === "banco peru") {
    return { type: "banks", filter: "pe", title: "BANCOS PERÚ" };
  }
  if (p.includes("banco") || p.includes("bank") || p === "todos" || p === "all") {
    return { type: "banks", filter: "all", title: "BANCOS" };
  }
  return { type: "capital" };
}

async function fetchWidgetData(widgetUrl, widgetToken) {
  const fm = FileManager.local();
  const cachePath = fm.joinPath(fm.cacheDirectory(), "capital_ledger_widget_cache.json");
  try {
    const req = new Request(widgetUrl);
    req.method = "GET";
    req.timeoutInterval = 12;
    req.headers = {
      "x-widget-token": widgetToken,
      "Accept": "application/json",
    };
    const json = await req.loadJSON();
    if (json && json.ok) {
      fm.writeString(cachePath, JSON.stringify(json));
      return { data: json, cached: false };
    }
  } catch (e) {
    // Fallback to last cached snapshot if offline
  }
  if (fm.fileExists(cachePath)) {
    try {
      return { data: JSON.parse(fm.readString(cachePath)), cached: true };
    } catch (_) {}
  }
  return { data: null, cached: false };
}

function drawSparkline(points, isPositive, width = 320, height = 64) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  if (!Array.isArray(points) || points.length < 2) return dc.getImage();

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);
  const padX = 8;
  const padTop = 7;
  const padBottom = 8;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = points.map((v, i) => {
    const x = padX + (i / (points.length - 1)) * usableW;
    const y = padTop + usableH - ((v - min) / span) * usableH;
    return new Point(x, y);
  });

  const hex = isPositive ? "#30D158" : "#FF453A";
  const strokeColor = new Color(hex, 0.95);

  const area = new Path();
  area.move(new Point(coords[0].x, height - 2));
  area.addLine(coords[0]);
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const midX = (prev.x + curr.x) / 2;
    area.addCurve(curr, new Point(midX, prev.y), new Point(midX, curr.y));
  }
  area.addLine(new Point(coords[coords.length - 1].x, height - 2));
  area.closeSubpath();
  dc.addPath(area);
  dc.setFillColor(new Color(hex, 0.09));
  dc.fillPath();

  const path = new Path();
  path.move(coords[0]);
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const midX = (prev.x + curr.x) / 2;
    path.addCurve(curr, new Point(midX, prev.y), new Point(midX, curr.y));
  }
  dc.addPath(path);
  dc.setStrokeColor(strokeColor);
  dc.setLineWidth(2.6);
  dc.strokePath();

  const last = coords[coords.length - 1];
  dc.setFillColor(new Color(hex, 0.25));
  dc.fillEllipse(new Rect(last.x - 6, last.y - 6, 12, 12));
  dc.setFillColor(strokeColor);
  dc.fillEllipse(new Rect(last.x - 3, last.y - 3, 6, 6));

  return dc.getImage();
}

function addGlassMetricCard(parent, label, value, colorHex, opts = {}) {
  const card = parent.addStack();
  card.layoutVertically();
  card.backgroundColor = new Color("#FFFFFF", 0.065);
  card.cornerRadius = opts.radius || 11;
  card.setPadding(
    opts.padV ?? 6,
    opts.padH ?? 10,
    opts.padV ?? 6,
    opts.padH ?? 10
  );
  if (opts.width) {
    card.size = new Size(opts.width, opts.height || 0);
  }

  const lRow = card.addStack();
  const l = lRow.addText(label);
  l.font = Font.boldSystemFont(opts.labelSize || 8);
  l.textColor = new Color("#8E95A5");
  l.lineLimit = 1;
  lRow.addSpacer();

  card.addSpacer(2);

  const vRow = card.addStack();
  const v = vRow.addText(value);
  v.font = Font.boldRoundedSystemFont(opts.valSize || 13);
  v.textColor = new Color(colorHex);
  v.lineLimit = 1;
  v.minimumScaleFactor = 0.72;
  vRow.addSpacer();

  return card;
}

function addBankRow(parent, acc, idx, opts = {}) {
  const accentDots = ["#30D158", "#64B5FF", "#BF5AF2", "#FFB340", "#5AC8FA", "#FF6961"];
  const row = parent.addStack();
  row.centerAlignContent();
  if (opts.pillBg) {
    row.backgroundColor = new Color("#FFFFFF", 0.055);
    row.cornerRadius = opts.radius || 8;
    row.setPadding(opts.padV ?? 4, opts.padH ?? 8, opts.padV ?? 4, opts.padH ?? 8);
  }

  const dot = row.addText("● ");
  dot.font = Font.systemFont(opts.dotSize || 7);
  dot.textColor = new Color(acc.currency === "PEN" ? "#FFB340" : accentDots[idx % accentDots.length]);

  const name = row.addText(String(acc.name || ""));
  name.font = Font.semiboldSystemFont(opts.fontSize || 11);
  name.textColor = new Color("#E5E9F2");
  name.lineLimit = 1;
  name.minimumScaleFactor = 0.75;

  row.addSpacer(4);
  row.addSpacer();

  const val = row.addText(formatAccountAmt(acc, !!opts.compact));
  val.font = Font.boldRoundedSystemFont(opts.fontSize || 11);
  val.textColor = acc.currency === "PEN" ? new Color("#FFD180") : Color.white();
  val.lineLimit = 1;
  val.minimumScaleFactor = 0.72;

  return row;
}

function addTwoColBankGrid(parent, accounts, opts = {}) {
  const gapX = opts.gapX ?? 10;
  const gapY = opts.gapY ?? 5;
  const half = Math.ceil(accounts.length / 2);
  const leftItems = accounts.slice(0, half);
  const rightItems = accounts.slice(half);

  const grid = parent.addStack();
  grid.layoutHorizontally();
  grid.topAlignContent();

  const c1 = grid.addStack();
  c1.layoutVertically();
  leftItems.forEach((acc, i) => {
    if (i > 0) c1.addSpacer(gapY);
    addBankRow(c1, acc, i, opts);
  });

  if (rightItems.length > 0) {
    grid.addSpacer(gapX);
    const c2 = grid.addStack();
    c2.layoutVertically();
    rightItems.forEach((acc, i) => {
      if (i > 0) c2.addSpacer(gapY);
      addBankRow(c2, acc, i + half, opts);
    });
  }
  return grid;
}

function formatTimeHHMM(iso) {
  const d = iso ? new Date(iso) : new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function getAllAccounts(data) {
  if (Array.isArray(data.accounts) && data.accounts.length > 0) return data.accounts;
  if (Array.isArray(data.top_accounts)) return data.top_accounts;
  return [];
}

// ============================================================================
// DEDICATED BANKS WIDGET MODE (Parameter: "bancos" | "espana" | "peru")
// ============================================================================
function buildBanksWidget(w, data, cached, family, mode) {
  const statusColor = cached ? new Color("#FF9F0A") : new Color("#30D158");
  const timeStr = formatTimeHHMM(data.updated_at);
  const allAccounts = getAllAccounts(data);
  const filtered =
    mode.filter === "es"
      ? allAccounts.filter((a) => a.group === "es" || a.currency === "EUR")
      : mode.filter === "pe"
      ? allAccounts.filter((a) => a.group === "pe" || a.currency === "PEN")
      : allAccounts;

  const totalEur = filtered.reduce((acc, a) => acc + Number(a.eur || 0), 0);
  const totalPen = filtered
    .filter((a) => a.currency === "PEN")
    .reduce((acc, a) => acc + Number(a.amount || 0), 0);
  const headerTotal =
    mode.filter === "pe"
      ? `S/. ${formatNum(totalPen, 2)}`
      : formatEUR(totalEur);

  // SMALL (2x2): Top 4 bancos + total
  if (family === "small") {
    w.setPadding(12, 12, 12, 12);
    const top = w.addStack();
    top.centerAlignContent();
    const dot = top.addText("● ");
    dot.font = Font.systemFont(8);
    dot.textColor = statusColor;
    const title = top.addText(mode.filter === "es" ? "BANCOS ES" : mode.filter === "pe" ? "BANCOS PE" : "BANCOS");
    title.font = Font.boldSystemFont(9);
    title.textColor = new Color("#A1A8B8");
    title.lineLimit = 1;
    top.addSpacer();
    const tt = top.addText(timeStr);
    tt.font = Font.mediumMonospacedSystemFont(8.5);
    tt.textColor = new Color("#6E7687");

    w.addSpacer(8);

    const list = filtered.slice(0, 4);
    list.forEach((acc, i) => {
      if (i > 0) w.addSpacer(5);
      addBankRow(w, acc, i, { fontSize: 10.5, dotSize: 6.5, compact: true });
    });

    w.addSpacer();

    const foot = w.addStack();
    foot.backgroundColor = new Color("#FFFFFF", 0.06);
    foot.cornerRadius = 8;
    foot.setPadding(4, 8, 4, 8);
    foot.centerAlignContent();
    const fl = foot.addText("TOTAL");
    fl.font = Font.boldSystemFont(7.5);
    fl.textColor = new Color("#8E95A5");
    foot.addSpacer();
    const fv = foot.addText(headerTotal);
    fv.font = Font.boldRoundedSystemFont(10.5);
    fv.textColor = new Color("#64B5FF");
    fv.lineLimit = 1;
    fv.minimumScaleFactor = 0.75;
    return w;
  }

  // MEDIUM (4x2): Perú tarjetas grandes | España/Todos en 2 columnas (hasta 8)
  if (family === "medium") {
    w.setPadding(13, 15, 13, 15);
    const head = w.addStack();
    head.centerAlignContent();
    const dot = head.addText("● ");
    dot.font = Font.systemFont(8.5);
    dot.textColor = statusColor;
    const title = head.addText(mode.title);
    title.font = Font.boldSystemFont(9.5);
    title.textColor = new Color("#A1A8B8");
    head.addSpacer();
    const tot = head.addText(headerTotal);
    tot.font = Font.boldRoundedSystemFont(11);
    tot.textColor = new Color("#64B5FF");

    w.addSpacer(8);

    if (mode.filter === "pe" && filtered.length <= 3) {
      const row = w.addStack();
      row.layoutHorizontally();
      filtered.forEach((acc, i) => {
        if (i > 0) row.addSpacer(10);
        const card = row.addStack();
        card.layoutVertically();
        card.backgroundColor = new Color("#FFFFFF", 0.065);
        card.cornerRadius = 12;
        card.setPadding(10, 12, 10, 12);

        const nm = card.addText(acc.name);
        nm.font = Font.boldSystemFont(10);
        nm.textColor = new Color("#8E95A5");
        card.addSpacer(4);
        const amt = card.addText(`S/. ${formatNum(acc.amount, 2)}`);
        amt.font = Font.boldRoundedSystemFont(17);
        amt.textColor = new Color("#FFD180");
        amt.lineLimit = 1;
        amt.minimumScaleFactor = 0.75;
        card.addSpacer(3);
        const eq = card.addText(`≈ ${formatEUR(acc.eur)}`);
        eq.font = Font.mediumMonospacedSystemFont(10);
        eq.textColor = new Color("#8E95A5");
      });
      w.addSpacer();
      const fx = w.addText(`≈ ${formatEUR(totalEur)}  ·  1€ = ${Number(data.fx?.PEN || 3.73).toFixed(2)} S/.  ·  ${timeStr}`);
      fx.font = Font.mediumMonospacedSystemFont(9);
      fx.textColor = new Color("#6E7687");
      return w;
    }

    const slice = filtered.slice(0, 8);
    addTwoColBankGrid(w, slice, {
      fontSize: 11,
      dotSize: 6.5,
      gapX: 10,
      gapY: 5,
      pillBg: true,
      padV: 4,
      padH: 8,
      radius: 8,
    });
    return w;
  }

  // LARGE (4x4) & EXTRA LARGE (iPad): TODOS los bancos activos sin desperdiciar espacio
  const isXL = family === "extraLarge";
  w.setPadding(isXL ? 18 : 16, isXL ? 22 : 16, isXL ? 18 : 16, isXL ? 22 : 16);

  const head = w.addStack();
  head.centerAlignContent();
  const dot = head.addText("● ");
  dot.font = Font.systemFont(9.5);
  dot.textColor = statusColor;
  const title = head.addText(mode.title);
  title.font = Font.boldSystemFont(10.5);
  title.textColor = new Color("#A1A8B8");
  head.addSpacer();
  const tot = head.addText(`${headerTotal}  ·  ${timeStr}`);
  tot.font = Font.boldRoundedSystemFont(11.5);
  tot.textColor = new Color("#64B5FF");

  w.addSpacer(12);

  if (filtered.length <= 7 && !isXL) {
    filtered.forEach((acc, i) => {
      if (i > 0) w.addSpacer(7);
      addBankRow(w, acc, i, {
        fontSize: 13.5,
        dotSize: 8,
        pillBg: true,
        padV: 7,
        padH: 12,
        radius: 10,
      });
    });
  } else {
    addTwoColBankGrid(w, filtered.slice(0, 16), {
      fontSize: isXL ? 13 : 11.5,
      dotSize: isXL ? 7.5 : 6.5,
      gapX: isXL ? 16 : 8,
      gapY: isXL ? 8 : 6,
      pillBg: true,
      padV: isXL ? 7 : 5.5,
      padH: isXL ? 12 : 8,
      radius: isXL ? 11 : 9,
    });
  }

  w.addSpacer();

  const fxPen = Number(data.fx?.PEN || 3.73).toFixed(2);
  const fxUsd = Number(data.fx?.USD || 1.07).toFixed(2);
  const foot = w.addStack();
  foot.centerAlignContent();
  const f1 = foot.addText(`${filtered.length} cuentas activas`);
  f1.font = Font.mediumSystemFont(9.5);
  f1.textColor = new Color("#6E7687");
  foot.addSpacer();
  const f2 = foot.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
  f2.font = Font.mediumMonospacedSystemFont(9.5);
  f2.textColor = new Color("#6E7687");

  return w;
}

// ============================================================================
// MAIN WIDGET BUILDER
// ============================================================================
function buildWidget(data, cached, tapUrl, overrideConfig) {
  const w = new ListWidget();
  w.url = tapUrl || DEFAULT_APP_URL;

  const family = config.widgetFamily || "medium";
  const isLockScreen =
    family === "accessoryCircular" ||
    family === "accessoryRectangular" ||
    family === "accessoryInline";

  if (!isLockScreen) {
    const grad = new LinearGradient();
    grad.locations = [0, 0.55, 1];
    grad.colors = [
      new Color("#14192A"),
      new Color("#0B0F1A"),
      new Color("#070A12"),
    ];
    grad.startPoint = new Point(0, 0);
    grad.endPoint = new Point(1, 1);
    w.backgroundGradient = grad;
  }

  if (!data) {
    w.setPadding(14, 14, 14, 14);
    const err = w.addText("Capital & Ledger");
    err.font = Font.boldSystemFont(13);
    err.textColor = Color.white();
    w.addSpacer(4);
    const sub = w.addText("Configura tu WIDGET_TOKEN en Scriptable.");
    sub.font = Font.systemFont(11);
    sub.textColor = new Color("#8E8E93");
    return w;
  }

  const mode = getWidgetMode(overrideConfig);
  if (mode.type === "banks" && !isLockScreen) {
    return buildBanksWidget(w, data, cached, family, mode);
  }

  const profit = Number(data.profit_hoy || 0);
  const isPos = profit >= -0.004;
  const profitHex = isPos ? "#30D158" : "#FF453A";
  const profitColor = new Color(profitHex);
  const statusColor = cached ? new Color("#FF9F0A") : new Color("#30D158");
  const timeStr = formatTimeHHMM(data.updated_at);
  const fxPen = data.fx && data.fx.PEN ? Number(data.fx.PEN).toFixed(2) : "3.73";
  const fxUsd = data.fx && data.fx.USD ? Number(data.fx.USD).toFixed(2) : "1.07";
  const allAccounts = getAllAccounts(data);

  // LOCK SCREEN: INLINE
  if (family === "accessoryInline") {
    const t = w.addText(`${formatEUR(data.capital_total)} · Hoy ${formatEUR(profit, true)}`);
    t.font = Font.mediumSystemFont(12);
    return w;
  }

  // LOCK SCREEN: CIRCULAR
  if (family === "accessoryCircular") {
    w.setPadding(4, 4, 4, 4);
    const stack = w.addStack();
    stack.layoutVertically();
    stack.centerAlignContent();

    const lbl = stack.addText("CAPITAL");
    lbl.font = Font.boldSystemFont(7.5);
    lbl.textOpacity = 0.72;
    lbl.centerAlignText();

    const val = stack.addText(formatCompactEUR(data.capital_total));
    val.font = Font.boldRoundedSystemFont(13);
    val.minimumScaleFactor = 0.7;
    val.lineLimit = 1;
    val.centerAlignText();

    const p = stack.addText(formatEUR(profit, true).replace(" €", "€"));
    p.font = Font.mediumSystemFont(8.5);
    p.textOpacity = 0.85;
    p.minimumScaleFactor = 0.65;
    p.lineLimit = 1;
    p.centerAlignText();

    return w;
  }

  // LOCK SCREEN: RECTANGULAR
  if (family === "accessoryRectangular") {
    const t1 = w.addText("CAPITAL TOTAL");
    t1.font = Font.boldSystemFont(9);
    t1.textOpacity = 0.7;
    const t2 = w.addText(formatEUR(data.capital_total));
    t2.font = Font.boldRoundedSystemFont(17);
    t2.minimumScaleFactor = 0.75;
    t2.lineLimit = 1;
    const t3 = w.addText(`Hoy ${formatEUR(profit, true)} · Disp ${formatEUR(data.disponible_personal)}`);
    t3.font = Font.mediumSystemFont(10);
    t3.textOpacity = 0.85;
    t3.minimumScaleFactor = 0.75;
    t3.lineLimit = 1;
    return w;
  }

  // HOME SCREEN: SMALL (2x2)
  if (family === "small") {
    w.setPadding(14, 14, 14, 14);

    const top = w.addStack();
    top.centerAlignContent();
    const dot = top.addText("● ");
    dot.font = Font.systemFont(8.5);
    dot.textColor = statusColor;
    const brand = top.addText("CAPITAL");
    brand.font = Font.boldSystemFont(9.5);
    brand.textColor = new Color("#A1A8B8");
    brand.lineLimit = 1;
    top.addSpacer();
    const tTxt = top.addText(timeStr);
    tTxt.font = Font.mediumMonospacedSystemFont(9);
    tTxt.textColor = new Color("#6E7687");

    w.addSpacer();

    const totalTxt = w.addText(formatEUR(data.capital_total));
    totalTxt.font = Font.boldRoundedSystemFont(22);
    totalTxt.textColor = Color.white();
    totalTxt.minimumScaleFactor = 0.72;
    totalTxt.lineLimit = 1;

    w.addSpacer(5);

    const pill = w.addStack();
    pill.backgroundColor = new Color(profitHex, 0.16);
    pill.cornerRadius = 8;
    pill.setPadding(3, 8, 3, 8);
    const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
    pTxt.font = Font.boldSystemFont(10);
    pTxt.textColor = profitColor;
    pTxt.lineLimit = 1;
    pTxt.minimumScaleFactor = 0.8;

    w.addSpacer();

    const foot = w.addStack();
    foot.layoutVertically();
    foot.backgroundColor = new Color("#FFFFFF", 0.06);
    foot.cornerRadius = 10;
    foot.setPadding(6, 9, 6, 9);

    const fl = foot.addText("PERSONAL");
    fl.font = Font.boldSystemFont(7.5);
    fl.textColor = new Color("#8E95A5");
    const fv = foot.addText(`${formatEUR(data.disponible_personal)} · ${formatEUR(data.limite_diario)}/d`);
    fv.font = Font.semiboldSystemFont(10.5);
    fv.textColor = new Color("#64B5FF");
    fv.lineLimit = 1;
    fv.minimumScaleFactor = 0.72;

    return w;
  }

  // HOME SCREEN: MEDIUM (4x2)
  if (family === "medium") {
    w.setPadding(14, 16, 14, 16);

    const mainRow = w.addStack();
    mainRow.layoutHorizontally();
    mainRow.centerAlignContent();

    const leftCol = mainRow.addStack();
    leftCol.layoutVertically();

    const head = leftCol.addStack();
    head.centerAlignContent();
    const dot = head.addText("● ");
    dot.font = Font.systemFont(8.5);
    dot.textColor = statusColor;
    const title = head.addText("CAPITAL & LEDGER");
    title.font = Font.boldSystemFont(9.5);
    title.textColor = new Color("#A1A8B8");
    title.lineLimit = 1;
    title.minimumScaleFactor = 0.75;
    head.addSpacer(6);
    const tTxt = head.addText(timeStr);
    tTxt.font = Font.mediumMonospacedSystemFont(9);
    tTxt.textColor = new Color("#6E7687");
    tTxt.lineLimit = 1;

    leftCol.addSpacer();

    const bigVal = leftCol.addText(formatEUR(data.capital_total));
    bigVal.font = Font.boldRoundedSystemFont(28);
    bigVal.textColor = Color.white();
    bigVal.minimumScaleFactor = 0.68;
    bigVal.lineLimit = 1;

    leftCol.addSpacer(6);

    const pill = leftCol.addStack();
    pill.backgroundColor = new Color(profitHex, 0.16);
    pill.cornerRadius = 9;
    pill.setPadding(4, 9, 4, 9);
    const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
    pTxt.font = Font.boldSystemFont(11);
    pTxt.textColor = profitColor;
    pTxt.lineLimit = 1;

    leftCol.addSpacer();

    const fxLine = leftCol.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
    fxLine.font = Font.mediumMonospacedSystemFont(9);
    fxLine.textColor = new Color("#6E7687");
    fxLine.lineLimit = 1;
    fxLine.minimumScaleFactor = 0.8;

    mainRow.addSpacer();

    const rightCol = mainRow.addStack();
    rightCol.layoutVertically();
    const cardOpts = {
      width: 118,
      radius: 10,
      padV: 5.5,
      padH: 10,
      labelSize: 7.5,
      valSize: 13,
    };

    addGlassMetricCard(rightCol, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", cardOpts);
    rightCol.addSpacer(6);
    addGlassMetricCard(rightCol, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", cardOpts);
    rightCol.addSpacer(6);
    addGlassMetricCard(rightCol, "POR COBRAR", formatEUR(data.por_cobrar), "#FFB340", cardOpts);

    return w;
  }

  // HOME SCREEN: EXTRA LARGE (iPad — 3 columnas con TODOS los bancos activos)
  if (family === "extraLarge") {
    w.setPadding(18, 20, 18, 20);

    const mainRow = w.addStack();
    mainRow.layoutHorizontally();
    mainRow.centerAlignContent();

    // COL 1: Hero + Sparkline
    const leftCol = mainRow.addStack();
    leftCol.layoutVertically();
    leftCol.size = new Size(218, 0);

    const head = leftCol.addStack();
    head.centerAlignContent();
    const dot = head.addText("● ");
    dot.font = Font.systemFont(9);
    dot.textColor = statusColor;
    const title = head.addText("CAPITAL & LEDGER");
    title.font = Font.boldSystemFont(10);
    title.textColor = new Color("#A1A8B8");
    title.lineLimit = 1;
    head.addSpacer(6);
    const tTxt = head.addText(timeStr);
    tTxt.font = Font.mediumMonospacedSystemFont(9);
    tTxt.textColor = new Color("#6E7687");

    leftCol.addSpacer(12);

    const bigVal = leftCol.addText(formatEUR(data.capital_total));
    bigVal.font = Font.boldRoundedSystemFont(32);
    bigVal.textColor = Color.white();
    bigVal.minimumScaleFactor = 0.68;
    bigVal.lineLimit = 1;

    leftCol.addSpacer(6);

    const pill = leftCol.addStack();
    pill.backgroundColor = new Color(profitHex, 0.16);
    pill.cornerRadius = 9;
    pill.setPadding(4, 10, 4, 10);
    const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
    pTxt.font = Font.boldSystemFont(11.5);
    pTxt.textColor = profitColor;
    pTxt.lineLimit = 1;

    leftCol.addSpacer(12);

    const sparkImg = drawSparkline(data.sparkline || [], isPos, 420, 124);
    const imgNode = leftCol.addImage(sparkImg);
    imgNode.imageSize = new Size(210, 62);

    leftCol.addSpacer(8);

    const fxFoot = leftCol.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
    fxFoot.font = Font.mediumMonospacedSystemFont(9);
    fxFoot.textColor = new Color("#6E7687");

    mainRow.addSpacer(12);

    // COL 2: ALL ACTIVE BANKS (2 sub-columns inside glass panel)
    const banksPanel = mainRow.addStack();
    banksPanel.layoutVertically();
    banksPanel.backgroundColor = new Color("#FFFFFF", 0.055);
    banksPanel.cornerRadius = 14;
    banksPanel.setPadding(11, 13, 11, 13);
    banksPanel.size = new Size(288, 0);

    const bpHead = banksPanel.addStack();
    bpHead.centerAlignContent();
    const bpTitle = bpHead.addText("BANCOS ACTIVOS");
    bpTitle.font = Font.boldSystemFont(8.5);
    bpTitle.textColor = new Color("#8E95A5");
    bpHead.addSpacer();
    if (data.liquidez_eur != null) {
      const bpSub = bpHead.addText(`EUR ${formatEUR(data.liquidez_eur)}`);
      bpSub.font = Font.mediumMonospacedSystemFont(8.5);
      bpSub.textColor = new Color("#64B5FF");
    }

    banksPanel.addSpacer(8);

    addTwoColBankGrid(banksPanel, allAccounts.slice(0, 14), {
      fontSize: 10.5,
      dotSize: 6.5,
      gapX: 12,
      gapY: 5.5,
      compact: true,
    });

    mainRow.addSpacer(12);

    // COL 3: 3 stacked metric cards
    const rightCol = mainRow.addStack();
    rightCol.layoutVertically();
    const cardOpts = {
      width: 146,
      radius: 12,
      padV: 10,
      padH: 12,
      labelSize: 8,
      valSize: 15,
    };

    addGlassMetricCard(rightCol, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", cardOpts);
    rightCol.addSpacer(9);
    addGlassMetricCard(rightCol, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", cardOpts);
    rightCol.addSpacer(9);
    addGlassMetricCard(rightCol, "POR COBRAR", formatEUR(data.por_cobrar), "#FFB340", cardOpts);

    return w;
  }

  // HOME SCREEN: LARGE (4x4 — Cero espacio muerto: Hero + Sparkline + Bancos + 3 cards)
  w.setPadding(15, 16, 15, 16);

  const head = w.addStack();
  head.centerAlignContent();
  const dot = head.addText("● ");
  dot.font = Font.systemFont(9);
  dot.textColor = statusColor;
  const title = head.addText("CAPITAL & LEDGER");
  title.font = Font.boldSystemFont(10);
  title.textColor = new Color("#A1A8B8");
  head.addSpacer();
  const timeTxt = head.addText(`Act. ${timeStr}`);
  timeTxt.font = Font.mediumMonospacedSystemFont(9.5);
  timeTxt.textColor = new Color("#6E7687");

  w.addSpacer(8);

  const heroVal = w.addText(formatEUR(data.capital_total));
  heroVal.font = Font.boldRoundedSystemFont(31);
  heroVal.textColor = Color.white();
  heroVal.minimumScaleFactor = 0.72;
  heroVal.lineLimit = 1;

  w.addSpacer(5);

  const pillRow = w.addStack();
  pillRow.centerAlignContent();
  const pill = pillRow.addStack();
  pill.backgroundColor = new Color(profitHex, 0.16);
  pill.cornerRadius = 9;
  pill.setPadding(3, 9, 3, 9);
  const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
  pTxt.font = Font.boldSystemFont(11);
  pTxt.textColor = profitColor;
  pillRow.addSpacer();
  const fxTxt = pillRow.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
  fxTxt.font = Font.mediumMonospacedSystemFont(9.5);
  fxTxt.textColor = new Color("#8E95A5");

  w.addSpacer(8);

  const bigSpark = drawSparkline(data.sparkline || [], isPos, 620, 112);
  const sparkView = w.addImage(bigSpark);
  sparkView.imageSize = new Size(310, 56);

  w.addSpacer(10);

  // Middle glass panel with ALL top banks in 2 clean columns (fills the void!)
  const bankBox = w.addStack();
  bankBox.layoutVertically();
  bankBox.backgroundColor = new Color("#FFFFFF", 0.05);
  bankBox.cornerRadius = 12;
  bankBox.setPadding(8, 10, 8, 10);

  const bHead = bankBox.addStack();
  bHead.centerAlignContent();
  const bLbl = bHead.addText("BANCOS");
  bLbl.font = Font.boldSystemFont(8);
  bLbl.textColor = new Color("#8E95A5");
  bHead.addSpacer();
  if (data.liquidez_eur != null) {
    const bTot = bHead.addText(`EUR ${formatEUR(data.liquidez_eur)}`);
    bTot.font = Font.mediumMonospacedSystemFont(8);
    bTot.textColor = new Color("#64B5FF");
  }

  bankBox.addSpacer(6);

  addTwoColBankGrid(bankBox, allAccounts.slice(0, 10), {
    fontSize: 10,
    dotSize: 6,
    gapX: 10,
    gapY: 4,
    compact: true,
  });

  w.addSpacer();

  // Bottom 3-card glass row
  const row3 = w.addStack();
  row3.layoutHorizontally();
  const largeCardOpts = { radius: 11, padV: 7, padH: 9, labelSize: 7.5, valSize: 13 };
  addGlassMetricCard(row3, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", largeCardOpts);
  row3.addSpacer(7);
  addGlassMetricCard(row3, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", largeCardOpts);
  row3.addSpacer(7);
  addGlassMetricCard(row3, "POR COBRAR", formatEUR(data.por_cobrar), "#FFB340", largeCardOpts);

  return w;
}

async function runCapitalWidget(overrideConfig = {}) {
  const widgetUrl = overrideConfig.endpoint || DEFAULT_WIDGET_URL;
  const widgetToken = overrideConfig.token || DEFAULT_WIDGET_TOKEN;
  const appUrl = overrideConfig.appUrl || DEFAULT_APP_URL;
  const openInFullscreen = overrideConfig.openInFullscreen === true;

  if (
    typeof args !== "undefined" &&
    args &&
    args.queryParameters &&
    args.queryParameters.action === "open"
  ) {
    const wv = new WebView();
    await wv.loadURL(appUrl);
    await wv.present(true);
    Script.complete();
    return;
  }

  let tapUrl = appUrl;
  if (openInFullscreen && typeof URLScheme !== "undefined") {
    tapUrl = `${URLScheme.forRunningScript()}?action=open`;
  }

  const { data, cached } = await fetchWidgetData(widgetUrl, widgetToken);
  const widget = buildWidget(data, cached, tapUrl, overrideConfig);
  widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    await widget.presentLarge();
  }
  Script.complete();
}

if (typeof __CAPITAL_LOADER__ === "undefined") {
  runCapitalWidget({});
}

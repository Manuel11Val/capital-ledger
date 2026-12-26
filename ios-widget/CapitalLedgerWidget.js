// ============================================================================
// Capital & Ledger — iOS & iPadOS Home Screen / Lock Screen Widget (Scriptable)
// ============================================================================
// Soporta todos los tamaños de Apple:
// - Home Screen: small, medium, large, extraLarge
// - Lock Screen: accessoryCircular, accessoryRectangular, accessoryInline
// ============================================================================

const DEFAULT_WIDGET_URL = "https://twslpgpawqrxpadrrshb.supabase.co/functions/v1/capital-widget";
const DEFAULT_WIDGET_TOKEN = "PEGA_TU_TOKEN_AQUI";
const DEFAULT_APP_URL = "https://manuel11val.github.io/capital-ledger/";

function formatEUR(val, showSign = false) {
  const num = Number(val || 0);
  const abs = Math.abs(num);
  const [intPart, decPart] = abs.toFixed(2).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = num < -0.004 ? "-" : (showSign && num > 0.004 ? "+" : "");
  return `${sign}${grouped},${decPart} €`;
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

function drawSparkline(points, isPositive, width = 320, height = 74) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  if (!Array.isArray(points) || points.length < 2) return dc.getImage();

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);
  const padX = 8;
  const padTop = 8;
  const padBottom = 10;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = points.map((v, i) => {
    const x = padX + (i / (points.length - 1)) * usableW;
    const y = padTop + usableH - ((v - min) / span) * usableH;
    return new Point(x, y);
  });

  const hex = isPositive ? "#30D158" : "#FF453A";
  const strokeColor = new Color(hex, 0.95);

  // Soft translucent area under curve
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

  // Smooth curve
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

  // Glowing live endpoint
  const last = coords[coords.length - 1];
  dc.setFillColor(new Color(hex, 0.25));
  dc.fillEllipse(new Rect(last.x - 6.5, last.y - 6.5, 13, 13));
  dc.setFillColor(strokeColor);
  dc.fillEllipse(new Rect(last.x - 3.2, last.y - 3.2, 6.4, 6.4));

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

function formatTimeHHMM(iso) {
  const d = iso ? new Date(iso) : new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function buildWidget(data, cached, tapUrl) {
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

  const profit = Number(data.profit_hoy || 0);
  const isPos = profit >= -0.004;
  const profitHex = isPos ? "#30D158" : "#FF453A";
  const profitColor = new Color(profitHex);
  const statusColor = cached ? new Color("#FF9F0A") : new Color("#30D158");
  const timeStr = formatTimeHHMM(data.updated_at);
  const fxPen = data.fx && data.fx.PEN ? Number(data.fx.PEN).toFixed(2) : "3.73";
  const fxUsd = data.fx && data.fx.USD ? Number(data.fx.USD).toFixed(2) : "1.07";

  // --------------------------------------------------------------------------
  // LOCK SCREEN: INLINE
  // --------------------------------------------------------------------------
  if (family === "accessoryInline") {
    const t = w.addText(`${formatEUR(data.capital_total)} · Hoy ${formatEUR(profit, true)}`);
    t.font = Font.mediumSystemFont(12);
    return w;
  }

  // --------------------------------------------------------------------------
  // LOCK SCREEN: CIRCULAR
  // --------------------------------------------------------------------------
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

  // --------------------------------------------------------------------------
  // LOCK SCREEN: RECTANGULAR
  // --------------------------------------------------------------------------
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

  // --------------------------------------------------------------------------
  // HOME SCREEN: SMALL (2x2 — Limpio, sin sparkline)
  // --------------------------------------------------------------------------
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

  // --------------------------------------------------------------------------
  // HOME SCREEN: MEDIUM (4x2 — Sin sparkline: Saldo centrado izq | 3 cards der)
  // --------------------------------------------------------------------------
  if (family === "medium") {
    w.setPadding(14, 16, 14, 16);

    const mainRow = w.addStack();
    mainRow.layoutHorizontally();
    mainRow.centerAlignContent();

    // LEFT COLUMN: Header arriba, Saldo + Profit centrados, FX discreto abajo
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

    // RIGHT COLUMN: 3 stacked glass cards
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

  // --------------------------------------------------------------------------
  // HOME SCREEN: EXTRA LARGE (iPad — Panel ejecutivo 3 columnas con Top Bancos)
  // --------------------------------------------------------------------------
  if (family === "extraLarge") {
    w.setPadding(20, 22, 20, 22);

    const mainRow = w.addStack();
    mainRow.layoutHorizontally();
    mainRow.centerAlignContent();

    // COL 1 (Left): Header, Hero Balance, Profit Pill, Sparkline, FX
    const leftCol = mainRow.addStack();
    leftCol.layoutVertically();
    leftCol.size = new Size(252, 0);

    const head = leftCol.addStack();
    head.centerAlignContent();
    const dot = head.addText("● ");
    dot.font = Font.systemFont(9.5);
    dot.textColor = statusColor;
    const title = head.addText("CAPITAL & LEDGER");
    title.font = Font.boldSystemFont(10.5);
    title.textColor = new Color("#A1A8B8");
    title.lineLimit = 1;
    head.addSpacer(8);
    const tTxt = head.addText(timeStr);
    tTxt.font = Font.mediumMonospacedSystemFont(9.5);
    tTxt.textColor = new Color("#6E7687");
    tTxt.lineLimit = 1;

    leftCol.addSpacer(14);

    const bigVal = leftCol.addText(formatEUR(data.capital_total));
    bigVal.font = Font.boldRoundedSystemFont(35);
    bigVal.textColor = Color.white();
    bigVal.minimumScaleFactor = 0.7;
    bigVal.lineLimit = 1;

    leftCol.addSpacer(7);

    const pillRow = leftCol.addStack();
    pillRow.centerAlignContent();
    const pill = pillRow.addStack();
    pill.backgroundColor = new Color(profitHex, 0.16);
    pill.cornerRadius = 9;
    pill.setPadding(4, 10, 4, 10);
    const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
    pTxt.font = Font.boldSystemFont(12);
    pTxt.textColor = profitColor;
    pTxt.lineLimit = 1;

    leftCol.addSpacer(14);

    const sparkImg = drawSparkline(data.sparkline || [], isPos, 490, 144);
    const imgNode = leftCol.addImage(sparkImg);
    imgNode.imageSize = new Size(245, 72);

    leftCol.addSpacer(10);

    const fxFoot = leftCol.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
    fxFoot.font = Font.mediumMonospacedSystemFont(9.5);
    fxFoot.textColor = new Color("#6E7687");
    fxFoot.lineLimit = 1;

    mainRow.addSpacer(14);

    // COL 2 (Middle): TOP BANCOS glass panel
    const banksPanel = mainRow.addStack();
    banksPanel.layoutVertically();
    banksPanel.backgroundColor = new Color("#FFFFFF", 0.055);
    banksPanel.cornerRadius = 14;
    banksPanel.setPadding(12, 14, 12, 14);
    banksPanel.size = new Size(218, 0);

    const bpHead = banksPanel.addStack();
    bpHead.centerAlignContent();
    const bpTitle = bpHead.addText("TOP BANCOS");
    bpTitle.font = Font.boldSystemFont(9);
    bpTitle.textColor = new Color("#8E95A5");
    bpHead.addSpacer();
    if (data.liquidez_eur != null) {
      const bpSub = bpHead.addText(`EUR ${formatEUR(data.liquidez_eur)}`);
      bpSub.font = Font.mediumMonospacedSystemFont(8.5);
      bpSub.textColor = new Color("#6E7687");
      bpSub.lineLimit = 1;
    }

    banksPanel.addSpacer(10);

    const topAccounts = Array.isArray(data.top_accounts) ? data.top_accounts.slice(0, 5) : [];
    const accentDots = ["#30D158", "#64B5FF", "#BF5AF2", "#FFB340", "#5AC8FA"];

    if (topAccounts.length === 0) {
      const empty = banksPanel.addText("Sin cuentas disponibles");
      empty.font = Font.systemFont(11);
      empty.textColor = new Color("#6E7687");
    } else {
      topAccounts.forEach((acc, idx) => {
        if (idx > 0) banksPanel.addSpacer(8);
        const row = banksPanel.addStack();
        row.centerAlignContent();

        const bDot = row.addText("● ");
        bDot.font = Font.systemFont(7.5);
        bDot.textColor = new Color(accentDots[idx % accentDots.length]);

        const bName = row.addText(String(acc.name || ""));
        bName.font = Font.semiboldSystemFont(12.5);
        bName.textColor = new Color("#E5E9F2");
        bName.lineLimit = 1;
        bName.minimumScaleFactor = 0.8;

        row.addSpacer();

        const amtStr =
          acc.currency === "PEN"
            ? `S/. ${formatEUR(acc.amount).replace(" €", "")}`
            : formatEUR(acc.amount);
        const bVal = row.addText(amtStr);
        bVal.font = Font.boldRoundedSystemFont(12.5);
        bVal.textColor = acc.currency === "PEN" ? new Color("#A5D8FF") : Color.white();
        bVal.lineLimit = 1;
        bVal.minimumScaleFactor = 0.78;
      });
    }

    mainRow.addSpacer(14);

    // COL 3 (Right): 3 stacked glass metric cards
    const rightCol = mainRow.addStack();
    rightCol.layoutVertically();
    const cardOpts = {
      width: 168,
      radius: 13,
      padV: 11,
      padH: 13,
      labelSize: 8.5,
      valSize: 16,
    };

    addGlassMetricCard(rightCol, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", cardOpts);
    rightCol.addSpacer(10);
    addGlassMetricCard(rightCol, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", cardOpts);
    rightCol.addSpacer(10);
    addGlassMetricCard(rightCol, "POR COBRAR", formatEUR(data.por_cobrar), "#FFB340", cardOpts);

    return w;
  }

  // --------------------------------------------------------------------------
  // HOME SCREEN: LARGE (4x4 — Sparkline protagonista + 3 cards inferiores)
  // --------------------------------------------------------------------------
  w.setPadding(18, 18, 18, 18);

  const head = w.addStack();
  head.centerAlignContent();
  const dot = head.addText("● ");
  dot.font = Font.systemFont(10);
  dot.textColor = statusColor;
  const title = head.addText("CAPITAL & LEDGER");
  title.font = Font.boldSystemFont(11);
  title.textColor = new Color("#A1A8B8");
  head.addSpacer();
  const timeTxt = head.addText(`Act. ${timeStr}`);
  timeTxt.font = Font.mediumMonospacedSystemFont(10);
  timeTxt.textColor = new Color("#6E7687");

  w.addSpacer(14);

  const heroVal = w.addText(formatEUR(data.capital_total));
  heroVal.font = Font.boldRoundedSystemFont(35);
  heroVal.textColor = Color.white();
  heroVal.minimumScaleFactor = 0.72;
  heroVal.lineLimit = 1;

  w.addSpacer(7);

  const pillRow = w.addStack();
  pillRow.centerAlignContent();
  const pill = pillRow.addStack();
  pill.backgroundColor = new Color(profitHex, 0.16);
  pill.cornerRadius = 10;
  pill.setPadding(4, 10, 4, 10);
  const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
  pTxt.font = Font.boldSystemFont(12);
  pTxt.textColor = profitColor;
  pillRow.addSpacer();
  const fxTxt = pillRow.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
  fxTxt.font = Font.mediumMonospacedSystemFont(10.5);
  fxTxt.textColor = new Color("#8E95A5");

  w.addSpacer(14);

  const bigSpark = drawSparkline(data.sparkline || [], isPos, 640, 176);
  const sparkView = w.addImage(bigSpark);
  sparkView.imageSize = new Size(310, 86);

  w.addSpacer();

  // 3-card glass row
  const row3 = w.addStack();
  row3.layoutHorizontally();
  const largeCardOpts = { radius: 12, padV: 10, padH: 10, labelSize: 8.5, valSize: 14 };
  addGlassMetricCard(row3, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", largeCardOpts);
  row3.addSpacer(8);
  addGlassMetricCard(row3, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", largeCardOpts);
  row3.addSpacer(8);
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
  const widget = buildWidget(data, cached, tapUrl);
  widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    await widget.presentMedium();
  }
  Script.complete();
}

if (typeof __CAPITAL_LOADER__ === "undefined") {
  runCapitalWidget({});
}

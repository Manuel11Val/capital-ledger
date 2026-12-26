// ============================================================================
// Capital & Ledger — iOS Home Screen & Lock Screen Widget (Scriptable)
// ============================================================================
// Modo recomendado: usar el mini-cargador auto-actualizable en Scriptable.
// También funciona standalone sustituyendo PEGA_TU_TOKEN_AQUI por tu token.
// ============================================================================

const DEFAULT_WIDGET_URL = "https://twslpgpawqrxpadrrshb.supabase.co/functions/v1/capital-widget";
const DEFAULT_WIDGET_TOKEN = "PEGA_TU_TOKEN_AQUI";
const DEFAULT_APP_URL = "https://manuel11val.github.io/capital-ledger/";

function formatEUR(val, showSign = false) {
  const num = Number(val || 0);
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const sign = num < -0.004 ? "-" : (showSign && num > 0.004 ? "+" : "");
  return `${sign}${formatted} €`;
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

function drawSparkline(points, isPositive, width = 260, height = 54) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  if (!Array.isArray(points) || points.length < 2) return dc.getImage();

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);
  const padX = 4;
  const padY = 6;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const coords = points.map((v, i) => {
    const x = padX + (i / (points.length - 1)) * usableW;
    const y = padY + usableH - ((v - min) / span) * usableH;
    return new Point(x, y);
  });

  // Soft line
  const strokeColor = isPositive ? new Color("#30D158", 0.95) : new Color("#FF453A", 0.95);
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

  // Live endpoint dot
  const last = coords[coords.length - 1];
  dc.setFillColor(new Color(isPositive ? "#30D158" : "#FF453A", 0.25));
  dc.fillEllipse(new Rect(last.x - 6, last.y - 6, 12, 12));
  dc.setFillColor(strokeColor);
  dc.fillEllipse(new Rect(last.x - 3, last.y - 3, 6, 6));

  return dc.getImage();
}

function buildWidget(data, cached, tapUrl) {
  const w = new ListWidget();
  w.url = tapUrl || DEFAULT_APP_URL;

  // Deep Cupertino Aurora Dark Gradient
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

  const family = config.widgetFamily || "medium";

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
  const profitColor = isPos ? new Color("#30D158") : new Color("#FF453A");

  // Lock Screen circular / rectangular support
  if (family === "accessoryRectangular") {
    const t1 = w.addText("CAPITAL TOTAL");
    t1.font = Font.boldSystemFont(9);
    t1.textOpacity = 0.7;
    const t2 = w.addText(formatEUR(data.capital_total));
    t2.font = Font.boldMonospacedSystemFont(16);
    const t3 = w.addText(`Hoy ${formatEUR(profit, true)} · Disp ${formatEUR(data.disponible_personal)}`);
    t3.font = Font.mediumSystemFont(10);
    t3.textOpacity = 0.85;
    return w;
  }

  if (family === "small") {
    w.setPadding(14, 14, 14, 14);

    // Header
    const top = w.addStack();
    top.centerAlignContent();
    const dot = top.addText("● ");
    dot.font = Font.systemFont(9);
    dot.textColor = cached ? new Color("#FF9F0A") : new Color("#30D158");
    const brand = top.addText("CAPITAL");
    brand.font = Font.boldSystemFont(10);
    brand.textColor = new Color("#A1A8B8");

    w.addSpacer(6);

    // Big Total
    const totalTxt = w.addText(formatEUR(data.capital_total));
    totalTxt.font = Font.boldRoundedSystemFont(21);
    totalTxt.textColor = Color.white();
    totalTxt.minimumScaleFactor = 0.75;
    totalTxt.lineLimit = 1;

    w.addSpacer(4);

    // Profit pill
    const pill = w.addStack();
    pill.backgroundColor = new Color(isPos ? "#30D158" : "#FF453A", 0.16);
    pill.cornerRadius = 8;
    pill.setPadding(3, 7, 3, 7);
    const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
    pTxt.font = Font.boldSystemFont(10.5);
    pTxt.textColor = profitColor;

    w.addSpacer();

    // Bottom Personal Available
    const footLabel = w.addText("DISPONIBLE PERSONAL");
    footLabel.font = Font.boldSystemFont(8.5);
    footLabel.textColor = new Color("#8E95A5");
    const footVal = w.addText(`${formatEUR(data.disponible_personal)} · ${formatEUR(data.limite_diario)}/d`);
    footVal.font = Font.semiboldSystemFont(11);
    footVal.textColor = new Color("#64B5FF");
    footVal.lineLimit = 1;
    footVal.minimumScaleFactor = 0.8;

    return w;
  }

  // MEDIUM / LARGE WIDGET
  w.setPadding(14, 16, 14, 16);

  // Top Row: Brand + Updated Time
  const head = w.addStack();
  head.centerAlignContent();
  const dot = head.addText("● ");
  dot.font = Font.systemFont(9);
  dot.textColor = cached ? new Color("#FF9F0A") : new Color("#30D158");
  const title = head.addText("CAPITAL & LEDGER");
  title.font = Font.boldSystemFont(10);
  title.textColor = new Color("#A1A8B8");
  head.addSpacer();

  const updated = data.updated_at ? new Date(data.updated_at) : new Date();
  const hh = String(updated.getHours()).padStart(2, "0");
  const mm = String(updated.getMinutes()).padStart(2, "0");
  const timeTxt = head.addText(`${hh}:${mm}`);
  timeTxt.font = Font.mediumMonospacedSystemFont(10);
  timeTxt.textColor = new Color("#6E7687");

  w.addSpacer(6);

  // Middle Row: Big Capital + Profit on left, Sparkline on right
  const mid = w.addStack();
  mid.centerAlignContent();

  const leftCol = mid.addStack();
  leftCol.layoutVertically();
  const bigVal = leftCol.addText(formatEUR(data.capital_total));
  bigVal.font = Font.boldRoundedSystemFont(25);
  bigVal.textColor = Color.white();
  bigVal.minimumScaleFactor = 0.75;
  bigVal.lineLimit = 1;

  leftCol.addSpacer(4);

  const pill = leftCol.addStack();
  pill.backgroundColor = new Color(isPos ? "#30D158" : "#FF453A", 0.16);
  pill.cornerRadius = 9;
  pill.setPadding(3, 8, 3, 8);
  const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
  pTxt.font = Font.boldSystemFont(11);
  pTxt.textColor = profitColor;

  mid.addSpacer(10);

  const sparkImg = drawSparkline(data.sparkline || [], isPos, 150, 48);
  const imgNode = mid.addImage(sparkImg);
  imgNode.imageSize = new Size(118, 42);

  w.addSpacer();

  // Bottom 3-metric glass strip
  const strip = w.addStack();
  strip.backgroundColor = new Color("#FFFFFF", 0.055);
  strip.cornerRadius = 12;
  strip.setPadding(7, 10, 7, 10);

  const addMetric = (label, value, colorHex) => {
    const col = strip.addStack();
    col.layoutVertically();
    const l = col.addText(label);
    l.font = Font.boldSystemFont(8.5);
    l.textColor = new Color("#8E95A5");
    col.addSpacer(2);
    const v = col.addText(value);
    v.font = Font.boldSystemFont(12);
    v.textColor = new Color(colorHex);
    v.lineLimit = 1;
    v.minimumScaleFactor = 0.78;
  };

  addMetric("PERSONAL", formatEUR(data.disponible_personal), "#64B5FF");
  strip.addSpacer();
  addMetric("LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158");
  strip.addSpacer();
  addMetric("POR COBRAR", formatEUR(data.por_cobrar), "#FFB340");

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

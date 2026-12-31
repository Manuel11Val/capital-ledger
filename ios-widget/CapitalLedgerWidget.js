// ============================================================================
// Capital & Ledger — iOS & iPadOS Home Screen / Lock Screen Widget (Scriptable)
// ============================================================================
// Modos via campo "Parameter" al editar el widget en Scriptable:
// - (vacío)           -> Widget principal de Capital & Ledger
// - "bancos"          -> Widget de todos los bancos (Euros y Soles separados)
// - "espana" / "eur"  -> Widget solo Banco España (EUR)
// - "peru"   / "pen"  -> Widget solo Banco Perú (S/.)
// - "fx"              -> Widget Radar FX (fuerza EUR/USD/PEN vs 7 días + consejo)
// - "fx30"            -> Widget Radar FX (fuerza EUR/USD/PEN vs 30 días + consejo)
// ============================================================================

const DEFAULT_WIDGET_URL = "https://twslpgpawqrxpadrrshb.supabase.co/functions/v1/capital-widget";
const DEFAULT_WIDGET_TOKEN = "PEGA_TU_TOKEN_AQUI";

const BANK_CUSTOM_LOGOS = {
  "BCP": "https://upload.wikimedia.org/wikipedia/commons/5/5e/Logobcp.png",
};

const BANK_DOMAINS = {
  "N26":        "n26.com",
  "Openbank":   "openbank.es",
  "BBVA":       "bbva.es",
  "Imagin":     "imagin.com",
  "Santander":  "bancosantander.es",
  "Bunq":       "bunq.com",
  "Trade Rep.": "traderepublic.com",
  "Trade":      "traderepublic.com",
  "Wise":       "wise.com",
  "ING":        "ing.es",
  "Vivid":      "vivid.money",
  "Sabadell":   "bancsabadell.com",
  "Monzo":      "monzo.com",
  "Airtm":      "airtm.com",
  "BCP":        "viabcp.com",
  "Interbank":  "interbank.pe",
};

const BANK_BRANDS = {
  "N26":        { bg: "#36A18B", fg: "#FFFFFF", txt: "N" },
  "Openbank":   { bg: "#E60028", fg: "#FFFFFF", txt: "O" },
  "BBVA":       { bg: "#004481", fg: "#FFFFFF", txt: "B" },
  "Imagin":     { bg: "#00A9E0", fg: "#FFFFFF", txt: "im" },
  "Santander":  { bg: "#EC0000", fg: "#FFFFFF", txt: "S" },
  "Bunq":       { bg: "#23A8F2", fg: "#FFFFFF", txt: "b" },
  "Trade Rep.": { bg: "#2C2C2E", fg: "#FFFFFF", txt: "TR" },
  "Trade":      { bg: "#2C2C2E", fg: "#FFFFFF", txt: "TR" },
  "Wise":       { bg: "#9FE870", fg: "#163300", txt: "W" },
  "ING":        { bg: "#FF6200", fg: "#FFFFFF", txt: "IN" },
  "Vivid":      { bg: "#7B61FF", fg: "#FFFFFF", txt: "V" },
  "Sabadell":   { bg: "#006EC1", fg: "#FFFFFF", txt: "BS" },
  "Monzo":      { bg: "#FF4D4D", fg: "#FFFFFF", txt: "M" },
  "Airtm":      { bg: "#008CFF", fg: "#FFFFFF", txt: "A" },
  "BCP":        { bg: "#002A8D", fg: "#FF7800", txt: "B",  accent: "#2D6BFF" },
  "Interbank":  { bg: "#009B3A", fg: "#FFFFFF", txt: "IB", accent: "#00C451" },
};

const logoImages = {};
const fallbackIconCache = {};

async function preloadBankLogos(accounts) {
  if (!Array.isArray(accounts) || accounts.length === 0) return;
  const fm = FileManager.local();
  const cacheDir = fm.cacheDirectory();

  const tasks = accounts.map(async (acc) => {
    const name = String(acc.name || "");
    if (!name || logoImages[name]) return;
    const domain = BANK_DOMAINS[name];
    if (!domain) return;

    const safe = name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
    const filePath = fm.joinPath(cacheDir, `cl_bank_logo_v4_${safe}.png`);

    if (fm.fileExists(filePath)) {
      try {
        const img = fm.readImage(filePath);
        if (img) {
          logoImages[name] = img;
          return;
        }
      } catch (_) {}
    }

    const candidates = [];
    if (BANK_CUSTOM_LOGOS[name]) candidates.push(BANK_CUSTOM_LOGOS[name]);
    if (domain) {
      candidates.push(`https://www.google.com/s2/favicons?domain=${domain}&sz=128`);
    }

    for (const url of candidates) {
      try {
        const req = new Request(url);
        req.timeoutInterval = 2.5;
        const img = await req.loadImage();
        if (img) {
          logoImages[name] = img;
          try { fm.writeImage(filePath, img); } catch (_) {}
          return;
        }
      } catch (_) {}
    }
  });

  await Promise.all(tasks);
}

function getBankIcon(name, size = 14) {
  if (logoImages[name]) return logoImages[name];

  const key = `${name}_${size}`;
  if (fallbackIconCache[key]) return fallbackIconCache[key];

  const brand = BANK_BRANDS[name] || {
    bg: "#3A3F52",
    fg: "#FFFFFF",
    txt: String(name || "?").slice(0, 2).toUpperCase(),
  };

  const s = Math.max(12, Math.round(size));
  const dc = new DrawContext();
  dc.size = new Size(s, s);
  dc.opaque = false;
  dc.respectScreenScale = true;

  const r = Math.round(s * 0.28);
  const path = new Path();
  path.addRoundedRect(new Rect(0, 0, s, s), r, r);
  dc.addPath(path);
  dc.setFillColor(new Color(brand.bg));
  dc.fillPath();

  const label = brand.txt;
  const fontSize = label.length >= 2 ? Math.round(s * 0.44) : Math.round(s * 0.56);
  dc.setFont(Font.boldRoundedSystemFont(fontSize));
  dc.setTextColor(new Color(brand.fg));
  dc.setTextAlignedCenter();
  const yOff = Math.round((s - fontSize * 1.18) / 2);
  dc.drawTextInRect(label, new Rect(0, yOff, s, s - yOff));

  const img = dc.getImage();
  fallbackIconCache[key] = img;
  return img;
}

function formatNum(val, decimals = 2) {
  const raw = Number(val);
  const num = Number.isFinite(raw) ? raw : 0;
  const abs = Math.abs(num);
  const [intPart, decPart] = abs.toFixed(decimals).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decimals > 0 ? `${grouped},${decPart}` : grouped;
}

function formatEUR(val, showSign = false) {
  const raw = Number(val);
  const num = Number.isFinite(raw) ? raw : 0;
  const roundedCents = Math.round(num * 100);
  const sign = roundedCents < 0 ? "-" : (showSign && roundedCents > 0 ? "+" : "");
  return `${sign}${formatNum(Math.abs(roundedCents) / 100, 2)} €`;
}

function formatPEN(val, showSign = false, compact = false) {
  const raw = Number(val);
  const num = Number.isFinite(raw) ? raw : 0;
  const roundedCents = Math.round(num * 100);
  const sign = roundedCents < 0 ? "-" : (showSign && roundedCents > 0 ? "+" : "");
  const isWhole = roundedCents % 100 === 0;
  const dec = compact && (isWhole || Math.abs(num) >= 1000) ? 0 : 2;
  return `${sign}S/. ${formatNum(Math.abs(roundedCents) / 100, dec)}`;
}

function formatAccountAmt(acc, compact = false) {
  const raw = Number(acc?.amount);
  const num = Number.isFinite(raw) ? raw : 0;
  const roundedCents = Math.round(num * 100);
  const sign = roundedCents < 0 ? "-" : "";
  const dec = compact && Math.abs(num) >= 1000 ? 0 : 2;
  if (acc.currency === "PEN") {
    return `${sign}S/. ${formatNum(Math.abs(roundedCents) / 100, dec)}`;
  }
  return `${sign}${formatNum(Math.abs(roundedCents) / 100, dec)} €`;
}

function formatCompactEUR(val) {
  const raw = Number(val);
  const num = Number.isFinite(raw) ? raw : 0;
  const abs = Math.abs(num);
  const sign = num <= -0.005 ? "-" : "";
  if (abs >= 999500) {
    return `${sign}${(abs / 1000000).toFixed(2).replace(".", ",")}M€`;
  }
  if (abs >= 999.5) {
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
    (typeof args !== "undefined" && args && (args.widgetParameter || (args.queryParameters && args.queryParameters.mode))) ||
    "";
  const p = normalizeParam(raw);
  if (!p) return { type: "capital", tall: false };
  if (p === "alto" || p === "tall" || p === "full" || p === "xl") {
    return { type: "capital", tall: true };
  }
  if (p === "fx30" || p === "radar30" || p === "mes") {
    return { type: "fx", window: "30d" };
  }
  if (p === "fx" || p === "fx7" || p.includes("radar") || p.includes("divisa")) {
    return { type: "fx", window: "7d" };
  }
  if (p === "es" || p.includes("eur") || p.includes("espana")) {
    return { type: "banks", filter: "es", title: "BANCOS ESPAÑA" };
  }
  if (p === "pe" || p.includes("pen") || p.includes("peru") || p.includes("sol")) {
    return { type: "banks", filter: "pe", title: "BANCOS PERÚ" };
  }
  if (p.includes("banco") || p.includes("bank") || p === "todos" || p === "all") {
    return { type: "banks", filter: "all", title: "BANCOS" };
  }
  return { type: "capital", tall: false };
}

function getWidgetFamily() {
  if (typeof config !== "undefined" && config && config.widgetFamily) {
    return config.widgetFamily;
  }
  const qFam =
    typeof args !== "undefined" && args && args.queryParameters
      ? String(args.queryParameters.family || "")
      : "";
  if (qFam === "small" || qFam === "medium" || qFam === "large" || qFam === "extraLarge") {
    return qFam;
  }
  return "medium";
}

function buildRefreshUrl(mode, family) {
  if (typeof URLScheme === "undefined" || typeof URLScheme.forRunningScript !== "function") {
    return null;
  }
  const base = URLScheme.forRunningScript();
  if (!base) return null;
  const params = ["action=refresh"];
  let modeParam = "";
  if (mode && mode.type === "fx") {
    modeParam = mode.window === "30d" ? "fx30" : "fx";
  } else if (mode && mode.type === "banks") {
    modeParam = mode.filter === "es" ? "es" : mode.filter === "pe" ? "pe" : "bancos";
  } else if (mode && mode.tall) {
    modeParam = "alto";
  }
  if (modeParam) params.push(`mode=${encodeURIComponent(modeParam)}`);
  if (family === "small" || family === "medium" || family === "large" || family === "extraLarge") {
    params.push(`family=${encodeURIComponent(family)}`);
  }
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}${params.join("&")}`;
}

async function fetchWidgetData(widgetUrl, widgetToken) {
  const fm = FileManager.local();
  const cachePath = fm.joinPath(fm.cacheDirectory(), "capital_ledger_widget_cache.json");
  let errorReason = "network";
  if (!widgetToken || widgetToken === "PEGA_TU_TOKEN_AQUI") {
    return { data: null, cached: false, errorReason: "missing_token" };
  }
  try {
    const req = new Request(widgetUrl);
    req.method = "GET";
    req.timeoutInterval = 8;
    req.headers = {
      "x-widget-token": widgetToken,
      "Accept": "application/json",
    };
    const json = await req.loadJSON();
    const status = Number(req.response?.statusCode || 200);
    if (status === 401 || status === 403) {
      errorReason = "unauthorized";
    } else if (json && json.ok) {
      try { fm.writeString(cachePath, JSON.stringify(json)); } catch (_) {}
      return { data: json, cached: false, errorReason: null };
    }
  } catch (e) {
    errorReason = "offline";
  }
  if (errorReason !== "unauthorized" && fm.fileExists(cachePath)) {
    try {
      return { data: JSON.parse(fm.readString(cachePath)), cached: true, errorReason };
    } catch (_) {}
  }
  return { data: null, cached: false, errorReason };
}

function drawSparkline(points, isPositive, width = 320, height = 84, subtle = false) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  if (!Array.isArray(points) || points.length < 2) return dc.getImage();

  const rawMin = Math.min(...points);
  const rawMax = Math.max(...points);
  const lastVal = points[points.length - 1];
  const minSpan = Math.max(Math.abs(lastVal) * 0.02, 10);
  const center = (rawMin + rawMax) / 2;
  const halfSpan = Math.max((rawMax - rawMin) / 2, minSpan / 2);
  const min = center - halfSpan;
  const span = Math.max(1, halfSpan * 2);
  const padX = subtle ? 4 : 6;
  const padTop = subtle ? Math.round(height * 0.22) : 6;
  const padBottom = subtle ? Math.round(height * 0.14) : 6;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = points.map((v, i) => {
    const x = padX + (i / (points.length - 1)) * usableW;
    const y = padTop + usableH - ((v - min) / span) * usableH;
    return new Point(x, y);
  });

  const hex = isPositive ? "#30D158" : "#FF453A";
  const strokeColor = new Color(hex, subtle ? 0.65 : 0.95);

  const path = new Path();
  path.move(coords[0]);
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const midX = (prev.x + curr.x) / 2;
    path.addCurve(curr, new Point(midX, prev.y), new Point(midX, curr.y));
  }

  // Soft glowing contour around the curve (sin relleno debajo)
  if (subtle) {
    dc.addPath(path);
    dc.setStrokeColor(new Color(hex, 0.11));
    dc.setLineWidth(6.5);
    dc.strokePath();

    dc.addPath(path);
    dc.setStrokeColor(new Color(hex, 0.22));
    dc.setLineWidth(3.6);
    dc.strokePath();
  }

  dc.addPath(path);
  dc.setStrokeColor(strokeColor);
  dc.setLineWidth(subtle ? 2.0 : 1.8);
  dc.strokePath();

  const last = coords[coords.length - 1];
  dc.setFillColor(new Color(hex, subtle ? 0.24 : 0.25));
  dc.fillEllipse(new Rect(last.x - 3.6, last.y - 3.6, 7.2, 7.2));
  dc.setFillColor(strokeColor);
  dc.fillEllipse(new Rect(last.x - 1.8, last.y - 1.8, 3.6, 3.6));

  return dc.getImage();
}

function addSplitBalanceRow(parent, amount, mainSize, centsSize) {
  const fullFormatted = formatEUR(amount);
  const commaIdx = fullFormatted.indexOf(",");
  const intDisplay = commaIdx !== -1 ? fullFormatted.slice(0, commaIdx) : fullFormatted;
  const decDisplay = commaIdx !== -1 ? fullFormatted.slice(commaIdx) : "";
  const cSize = centsSize || Math.round(mainSize * 0.50);

  const valRow = parent.addStack();
  valRow.bottomAlignContent();
  valRow.addSpacer();
  const bigVal = valRow.addText(intDisplay);
  bigVal.font = Font.boldRoundedSystemFont(mainSize);
  bigVal.textColor = Color.white();
  bigVal.minimumScaleFactor = 0.68;
  bigVal.lineLimit = 1;

  if (decDisplay) {
    const decStack = valRow.addStack();
    decStack.setPadding(0, 1, Math.round(mainSize * 0.11), 0);
    const decVal = decStack.addText(decDisplay);
    decVal.font = Font.boldRoundedSystemFont(cSize);
    decVal.textColor = new Color("#D1D6E2");
    decVal.lineLimit = 1;
    decVal.minimumScaleFactor = 0.72;
  }
  valRow.addSpacer();
  return valRow;
}

function formatDailyProfitText(data, profit, compact = false) {
  const num = Number(profit || 0);
  const arrow = num > 0.004 ? "▲ " : num < -0.004 ? "▼ " : "";
  const base = Number(data?.capital_total || 0) - num;
  let pctStr = "";
  if (!compact && Number.isFinite(base) && Math.abs(base) >= 1 && Math.abs(num) >= 0.01) {
    const pct = (num / Math.abs(base)) * 100;
    if (Number.isFinite(pct) && Math.abs(pct) < 1000) {
      const sign = pct > 0 ? "+" : "";
      pctStr = ` (${sign}${pct.toFixed(Math.abs(pct) >= 10 ? 1 : 2).replace(".", ",")}%)`;
    }
  }
  return compact
    ? `${arrow}${formatEUR(num, true)}`
    : `${arrow}Hoy ${formatEUR(num, true)}${pctStr}`;
}

function addHeroWithSparklineBehind(parent, data, profit, isPos, opts = {}) {
  const profitHex = isPos ? "#30D158" : "#FF453A";
  const wPt = opts.width || 310;
  const hPt = opts.height || 88;

  const box = parent.addStack();
  box.layoutVertically();
  box.centerAlignContent();
  box.cornerRadius = opts.radius || 14;
  box.setPadding(opts.padV ?? 8, opts.padH ?? 6, opts.padV ?? 8, opts.padH ?? 6);
  const sparkPoints = Array.isArray(data.sparkline) ? data.sparkline : [];
  const sparkIsPos = sparkPoints.length >= 2 ? sparkPoints[sparkPoints.length - 1] >= sparkPoints[0] : isPos;
  box.backgroundImage = drawSparkline(sparkPoints, sparkIsPos, wPt, hPt, true);
  if (opts.fixedSize) {
    box.size = new Size(wPt, hPt);
  }

  addSplitBalanceRow(box, data.capital_total, opts.valSize || 48, opts.centsSize || 23);

  if (opts.hidePill) {
    return box;
  }

  box.addSpacer(opts.pillGap ?? 4);

  // High-contrast Profit pill floating cleanly over the sparkline
  addDailyProfitPill(box, data, profit, isPos, opts);

  return box;
}

function addDailyProfitPill(parent, data, profit, isPos, opts = {}) {
  const profitHex = isPos ? "#30D158" : "#FF453A";
  const pillRow = parent.addStack();
  pillRow.addSpacer();
  const pill = pillRow.addStack();
  pill.backgroundColor = new Color("#111624", 0.94);
  pill.borderColor = new Color(profitHex, 0.55);
  pill.borderWidth = 1;
  pill.cornerRadius = 9;
  pill.setPadding(opts.pillPadV ?? 3, opts.pillPadH ?? 9, opts.pillPadV ?? 3, opts.pillPadH ?? 9);
  const pTxt = pill.addText(formatDailyProfitText(data, profit, !!opts.compactPill));
  pTxt.font = Font.boldSystemFont(opts.pillSize || 9.5);
  pTxt.textColor = isPos ? new Color("#34E065") : new Color("#FF645C");
  pTxt.lineLimit = 1;
  pTxt.minimumScaleFactor = 0.76;
  pillRow.addSpacer();
  return pillRow;
}

function addGlassMetricCard(parent, label, value, colorHex, opts = {}) {
  const card = parent.addStack();
  card.layoutVertically();
  card.backgroundColor = new Color("#FFFFFF", opts.bgAlpha ?? 0.06);
  card.borderColor = new Color(colorHex, opts.borderAlpha ?? 0.24);
  card.borderWidth = opts.borderWidth ?? 0.85;
  card.cornerRadius = opts.radius || 11;
  card.setPadding(
    opts.padV ?? 6,
    opts.padH ?? 10,
    opts.padV ?? 6,
    opts.padH ?? 10
  );
  if (opts.width || opts.height) {
    card.size = new Size(opts.width || 0, opts.height || 0);
  }
  if (opts.url) {
    card.url = opts.url;
  }

  if (opts.height) card.addSpacer();

  const lRow = card.addStack();
  lRow.addSpacer();
  const l = lRow.addText(label);
  l.font = Font.boldSystemFont(opts.labelSize || 8);
  l.textColor = new Color("#8E95A5");
  l.lineLimit = 1;
  l.centerAlignText();
  lRow.addSpacer();

  card.addSpacer(2);

  const vRow = card.addStack();
  vRow.addSpacer();
  const v = vRow.addText(value);
  v.font = Font.boldRoundedSystemFont(opts.valSize || 13);
  v.textColor = new Color(colorHex);
  v.lineLimit = 1;
  v.minimumScaleFactor = 0.72;
  v.centerAlignText();
  vRow.addSpacer();

  if (opts.subValue) {
    card.addSpacer(2);
    const sRow = card.addStack();
    sRow.addSpacer();
    const s = sRow.addText(opts.subValue);
    s.font = Font.mediumMonospacedSystemFont(opts.subSize || 9);
    s.textColor = new Color("#8E95A5");
    s.lineLimit = 1;
    s.minimumScaleFactor = 0.75;
    sRow.addSpacer();
  }

  if (opts.height) card.addSpacer();

  return card;
}

function drawConcentrationBar(accounts, width = 300, height = 4.5) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  const r = height / 2;
  const bgPath = new Path();
  bgPath.addRoundedRect(new Rect(0, 0, width, height), r, r);
  dc.addPath(bgPath);
  dc.setFillColor(new Color("#FFFFFF", 0.08));
  dc.fillPath();

  const positives = (accounts || [])
    .filter((a) => Number(a.eur || a.amount || 0) > 0.01)
    .sort((a, b) => Number(b.eur || b.amount || 0) - Number(a.eur || a.amount || 0));
  const total = positives.reduce((s, a) => s + Number(a.eur || a.amount || 0), 0);
  if (total <= 0 || positives.length === 0) return dc.getImage();

  const top = positives.slice(0, 4).map((a) => ({
    val: Number(a.eur || a.amount || 0),
    color: (BANK_BRANDS[a.name] && (BANK_BRANDS[a.name].accent || BANK_BRANDS[a.name].bg)) || "#64B5FF",
  }));
  const restVal = positives.slice(4).reduce((s, a) => s + Number(a.eur || a.amount || 0), 0);
  if (restVal > 0.01) {
    top.push({ val: restVal, color: "#525D73" });
  }

  const gap = 2;
  const usableW = Math.max(10, width - gap * (top.length - 1));
  let x = 0;
  for (let i = 0; i < top.length; i++) {
    const segW = Math.max(height, (top[i].val / total) * usableW);
    const drawW = i === top.length - 1 ? Math.max(0, width - x) : Math.min(segW, width - x);
    if (drawW > 0.5) {
      const segPath = new Path();
      segPath.addRoundedRect(new Rect(x, 0, drawW, height), r, r);
      dc.addPath(segPath);
      dc.setFillColor(new Color(top[i].color, 0.92));
      dc.fillPath();
    }
    x += drawW + gap;
    if (x >= width) break;
  }

  return dc.getImage();
}

function addBankRow(parent, acc, opts = {}) {
  const row = parent.addStack();
  row.centerAlignContent();
  const amtNum = Number(acc?.amount || 0);
  const isNeg = amtNum < -0.005;
  const isLow = !!opts.liquidityHint && !isNeg && amtNum > 0 && amtNum < 50;

  if (opts.pillBg) {
    row.backgroundColor = isNeg
      ? new Color("#FF453A", 0.12)
      : isLow
      ? new Color("#FF9F0A", 0.08)
      : new Color("#FFFFFF", 0.055);
    row.cornerRadius = opts.radius || 8;
    row.setPadding(opts.padV ?? 4, opts.padH ?? 8, opts.padV ?? 4, opts.padH ?? 8);
    if (isNeg) {
      row.borderColor = new Color("#FF453A", 0.45);
      row.borderWidth = 0.8;
    } else if (isLow) {
      row.borderColor = new Color("#FF9F0A", 0.30);
      row.borderWidth = 0.7;
    }
  }

  if (opts.hideName && opts.centerRow) {
    row.addSpacer();
  }

  const iconSize = opts.iconSize || 14;
  const iconBox = row.addStack();
  iconBox.backgroundColor = logoImages[acc.name] ? Color.white() : Color.clear();
  iconBox.cornerRadius = Math.round(iconSize * 0.28);
  iconBox.size = new Size(iconSize, iconSize);
  iconBox.centerAlignContent();
  const img = iconBox.addImage(getBankIcon(acc.name, iconSize));
  img.imageSize = new Size(iconSize, iconSize);
  img.cornerRadius = Math.round(iconSize * 0.28);

  row.addSpacer(opts.iconGap ?? 5);

  if (!opts.hideName) {
    const name = row.addText(String(acc.name || ""));
    name.font = Font.semiboldSystemFont(opts.fontSize || 11);
    name.textColor = new Color("#E5E9F2");
    name.lineLimit = 1;
    name.minimumScaleFactor = 0.72;
    row.addSpacer(4);
    row.addSpacer();
  }

  const val = row.addText(formatAccountAmt(acc, !!opts.compact));
  val.font = Font.boldRoundedSystemFont(opts.fontSize || 11);
  val.textColor = isNeg
    ? new Color("#FF6961")
    : isLow
    ? new Color("#FFD699")
    : acc.currency === "PEN"
    ? new Color("#FFD180")
    : Color.white();
  val.lineLimit = 1;
  val.minimumScaleFactor = opts.minScale ?? 0.72;
  if (opts.hideName) {
    row.addSpacer();
  }

  return row;
}

function addFillerPill(parent, text, opts = {}) {
  const pill = parent.addStack();
  pill.centerAlignContent();
  pill.backgroundColor = new Color("#FFFFFF", 0.03);
  pill.cornerRadius = opts.radius || 8;
  pill.setPadding(opts.padV ?? 4.5, opts.padH ?? 6, opts.padV ?? 4.5, opts.padH ?? 6);
  const iconSize = opts.iconSize || 16;
  const spacerBox = pill.addStack();
  spacerBox.size = new Size(0, iconSize);
  pill.addSpacer();
  const t = pill.addText(text);
  t.font = Font.mediumMonospacedSystemFont(Math.max(9, (opts.fontSize || 10.5) - 1));
  t.textColor = opts.fillerColor || new Color("#8E95A5");
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.85;
  pill.addSpacer();
  return pill;
}

function addMultiColBankGrid(parent, accounts, cols = 2, opts = {}) {
  const numCols = Math.max(1, Math.min(cols, accounts.length || 1));
  const gapX = opts.gapX ?? 10;
  const gapY = opts.gapY ?? 5;

  if (opts.rowMajor && opts.pillBg) {
    const grid = parent.addStack();
    grid.layoutVertically();
    const totalRows = Math.ceil(accounts.length / numCols);
    for (let r = 0; r < totalRows; r++) {
      if (r > 0) grid.addSpacer(gapY);
      const rowStack = grid.addStack();
      rowStack.layoutHorizontally();
      rowStack.centerAlignContent();
      for (let c = 0; c < numCols; c++) {
        if (c > 0) rowStack.addSpacer(gapX);
        const idx = r * numCols + c;
        if (idx < accounts.length) {
          addBankRow(rowStack, accounts[idx], opts);
        } else if (opts.fillerText && idx === accounts.length) {
          addFillerPill(rowStack, opts.fillerText, opts);
        } else {
          const empty = rowStack.addStack();
          empty.addSpacer();
        }
      }
    }
    return grid;
  }

  const buckets = Array.from({ length: numCols }, () => []);
  if (opts.rowMajor) {
    accounts.forEach((acc, i) => buckets[i % numCols].push(acc));
  } else {
    const perCol = Math.ceil(accounts.length / numCols);
    for (let c = 0; c < numCols; c++) {
      buckets[c] = accounts.slice(c * perCol, (c + 1) * perCol);
    }
  }

  const grid = parent.addStack();
  grid.layoutHorizontally();
  grid.topAlignContent();

  buckets.forEach((items, colIdx) => {
    if (colIdx > 0) grid.addSpacer(gapX);
    const col = grid.addStack();
    col.layoutVertically();
    items.forEach((acc, i) => {
      if (i > 0) col.addSpacer(gapY);
      addBankRow(col, acc, opts);
    });
  });

  return grid;
}

function addTwoColBankGrid(parent, accounts, opts = {}) {
  return addMultiColBankGrid(parent, accounts, 2, opts);
}

function addHairline(parent) {
  const line = parent.addStack();
  line.backgroundColor = new Color("#FFFFFF", 0.08);
  line.size = new Size(0, 1);
  line.addSpacer();
}

function addSplitBanksPanel(parent, eurAccounts, penAccounts, totalEur, totalPen, opts = {}) {
  const panel = parent.addStack();
  panel.layoutVertically();
  panel.backgroundColor = new Color("#FFFFFF", 0.05);
  panel.borderColor = new Color("#FFFFFF", 0.09);
  panel.borderWidth = 0.75;
  panel.cornerRadius = opts.radius || 12;
  panel.setPadding(opts.padV ?? 9, opts.padH ?? 11, opts.padV ?? 9, opts.padH ?? 11);
  if (opts.width || opts.height) {
    panel.size = new Size(opts.width || 0, opts.height || 0);
  }

  if (eurAccounts.length > 0) {
    const eHead = panel.addStack();
    eHead.centerAlignContent();
    const eLbl = eHead.addText("EUROS (€)");
    eLbl.font = Font.boldSystemFont(opts.headSize || 8);
    eLbl.textColor = new Color("#8E95A5");
    eHead.addSpacer();
    const eTot = eHead.addText(formatEUR(totalEur));
    eTot.font = Font.boldMonospacedSystemFont(opts.headSize || 8.5);
    eTot.textColor = new Color("#64B5FF");

    panel.addSpacer(opts.headGap ?? 6);

    addMultiColBankGrid(panel, eurAccounts, opts.eurCols || 2, {
      fontSize: opts.fontSize || 10.5,
      iconSize: opts.iconSize || 14,
      iconGap: opts.iconGap ?? 5,
      gapX: opts.gapX ?? 10,
      gapY: opts.gapY ?? 5,
      compact: opts.compact !== false,
      hideName: !!opts.hideName,
      rowMajor: !!opts.rowMajor,
    });
  }

  if (penAccounts.length > 0) {
    if (eurAccounts.length > 0) {
      if (opts.flexSplit) {
        panel.addSpacer();
      } else {
        panel.addSpacer(opts.sectionGap ?? 8);
      }
      addHairline(panel);
      panel.addSpacer(opts.sectionGap ?? 7);
    }

    const pHead = panel.addStack();
    pHead.centerAlignContent();
    const pLbl = pHead.addText("SOLES (S/.)");
    pLbl.font = Font.boldSystemFont(opts.headSize || 8);
    pLbl.textColor = new Color("#8E95A5");
    pHead.addSpacer();
    const pTot = pHead.addText(formatPEN(totalPen));
    pTot.font = Font.boldMonospacedSystemFont(opts.headSize || 8.5);
    pTot.textColor = new Color("#FFD180");

    panel.addSpacer(opts.headGap ?? 6);

    addMultiColBankGrid(panel, penAccounts, opts.penCols || 2, {
      fontSize: opts.penFontSize || opts.fontSize || 10.5,
      iconSize: opts.penIconSize || opts.iconSize || 14,
      iconGap: opts.penIconGap ?? opts.iconGap ?? 5,
      gapX: opts.gapX ?? 10,
      gapY: opts.gapY ?? 5,
      compact: false,
      hideName: !!opts.hideName,
      centerRow: !!opts.hideName,
      rowMajor: !!opts.rowMajor,
    });
  }

  return panel;
}

function formatTimeHHMM(iso) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "--:--";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function getAllAccounts(data) {
  if (Array.isArray(data.accounts) && data.accounts.length > 0) return data.accounts;
  if (Array.isArray(data.top_accounts)) return data.top_accounts;
  return [];
}

function addCenteredPenCards(parent, accounts, opts = {}) {
  const row = parent.addStack();
  row.layoutHorizontally();
  const totalPos = accounts.reduce((s, a) => s + Math.max(0, Number(a.amount || 0)), 0);

  accounts.forEach((acc, i) => {
    if (i > 0) row.addSpacer(opts.gap ?? 10);
    const amtNum = Number(acc?.amount || 0);
    const isEmpty = Math.abs(amtNum) <= 0.01;
    const isNeg = amtNum < -0.005;
    const brand = BANK_BRANDS[acc.name] || {};
    const accentHex = isNeg ? "#FF453A" : (brand.accent || brand.bg || "#FFD180");
    const sharePct = totalPos > 0 && amtNum > 0.01 ? Math.round((amtNum / totalPos) * 100) : null;

    const card = row.addStack();
    card.layoutVertically();
    card.backgroundColor = isEmpty
      ? new Color("#FFFFFF", 0.035)
      : new Color(accentHex, 0.085);
    card.borderColor = isEmpty
      ? new Color("#FFFFFF", 0.09)
      : new Color(accentHex, 0.34);
    card.borderWidth = 0.9;
    card.cornerRadius = opts.radius ?? 12;
    card.setPadding(opts.padV ?? 9, opts.padH ?? 10, opts.padV ?? 9, opts.padH ?? 10);
    if (opts.height) card.size = new Size(0, opts.height);

    card.addSpacer();

    const cHead = card.addStack();
    cHead.centerAlignContent();
    cHead.addSpacer();
    const iconSize = opts.iconSize ?? 17;
    const iconBox = cHead.addStack();
    iconBox.backgroundColor = logoImages[acc.name] ? Color.white() : Color.clear();
    iconBox.cornerRadius = Math.round(iconSize * 0.28);
    iconBox.size = new Size(iconSize, iconSize);
    iconBox.centerAlignContent();
    const cIcon = iconBox.addImage(getBankIcon(acc.name, iconSize));
    cIcon.imageSize = new Size(iconSize, iconSize);
    cIcon.cornerRadius = Math.round(iconSize * 0.28);
    cHead.addSpacer(5.5);
    const nm = cHead.addText(acc.name);
    nm.font = Font.boldSystemFont(opts.nameSize ?? 11.5);
    nm.textColor = isEmpty ? new Color("#8E95A5") : new Color("#E5E9F2");
    nm.lineLimit = 1;
    if (sharePct !== null) {
      cHead.addSpacer(4);
      const pct = cHead.addText(`${sharePct}%`);
      pct.font = Font.semiboldMonospacedSystemFont(opts.pctSize ?? Math.max(8.5, (opts.nameSize ?? 11.5) - 2.5));
      pct.textColor = new Color(accentHex, 0.9);
      pct.lineLimit = 1;
    }
    cHead.addSpacer();

    card.addSpacer(opts.midGap ?? 5.5);

    const amtRow = card.addStack();
    amtRow.addSpacer();
    const amt = amtRow.addText(formatPEN(acc.amount));
    amt.font = Font.boldRoundedSystemFont(opts.amtSize ?? 17.5);
    amt.textColor = isNeg
      ? new Color("#FF6961")
      : isEmpty
      ? new Color("#6E7687")
      : new Color("#FFD180");
    amt.lineLimit = 1;
    amt.minimumScaleFactor = 0.72;
    amtRow.addSpacer();

    card.addSpacer(opts.subGap ?? 2.5);

    const eqRow = card.addStack();
    eqRow.addSpacer();
    const eq = eqRow.addText(`≈ ${formatEUR(acc.eur)}`);
    eq.font = Font.mediumMonospacedSystemFont(opts.eqSize ?? 10);
    eq.textColor = isEmpty ? new Color("#5E6678") : new Color("#9BA3B4");
    eq.lineLimit = 1;
    eqRow.addSpacer();

    card.addSpacer();
  });
  return row;
}

function addSmallPenCards(parent, accounts) {
  const list = accounts.slice(0, 3);
  const isCompact = list.length >= 3;
  const totalPos = accounts.reduce((s, a) => s + Math.max(0, Number(a.amount || 0)), 0);
  list.forEach((acc, i) => {
    if (i > 0) parent.addSpacer(isCompact ? 5 : 6);
    const amtNum = Number(acc?.amount || 0);
    const isEmpty = Math.abs(amtNum) <= 0.01;
    const isNeg = amtNum < -0.005;
    const brand = BANK_BRANDS[acc.name] || {};
    const accentHex = isNeg ? "#FF453A" : (brand.accent || brand.bg || "#FFD180");
    const sharePct = totalPos > 0 && amtNum > 0.01 ? Math.round((amtNum / totalPos) * 100) : null;

    const card = parent.addStack();
    card.layoutVertically();
    card.backgroundColor = isEmpty ? new Color("#FFFFFF", 0.035) : new Color(accentHex, 0.085);
    card.borderColor = isEmpty ? new Color("#FFFFFF", 0.09) : new Color(accentHex, 0.32);
    card.borderWidth = 0.85;
    card.cornerRadius = 9;
    card.setPadding(isCompact ? 5 : 7, 8, isCompact ? 5 : 7, 8);

    const r1 = card.addStack();
    r1.centerAlignContent();
    const iconBox = r1.addStack();
    iconBox.backgroundColor = logoImages[acc.name] ? Color.white() : Color.clear();
    iconBox.cornerRadius = 4;
    iconBox.size = new Size(14, 14);
    iconBox.centerAlignContent();
    const img = iconBox.addImage(getBankIcon(acc.name, 14));
    img.imageSize = new Size(14, 14);
    img.cornerRadius = 4;
    r1.addSpacer(5);
    const nm = r1.addText(acc.name);
    nm.font = Font.boldSystemFont(10.5);
    nm.textColor = isEmpty ? new Color("#8E95A5") : new Color("#E5E9F2");
    nm.lineLimit = 1;
    r1.addSpacer();
    const amt = r1.addText(formatPEN(acc.amount, false, true));
    amt.font = Font.boldRoundedSystemFont(11);
    amt.textColor = isNeg ? new Color("#FF6961") : isEmpty ? new Color("#6E7687") : new Color("#FFD180");
    amt.lineLimit = 1;
    amt.minimumScaleFactor = 0.72;

    card.addSpacer(2);

    const r2 = card.addStack();
    r2.centerAlignContent();
    const eq = r2.addText(`≈ ${formatEUR(acc.eur)}`);
    eq.font = Font.mediumMonospacedSystemFont(8.5);
    eq.textColor = isEmpty ? new Color("#5E6678") : new Color("#8E95A5");
    eq.lineLimit = 1;
    r2.addSpacer();
    if (sharePct !== null) {
      const pct = r2.addText(`${sharePct}%`);
      pct.font = Font.semiboldMonospacedSystemFont(8.5);
      pct.textColor = new Color(accentHex, 0.9);
    }
  });
}

// ============================================================================
// DEDICATED BANKS WIDGET MODE (Parameter: "bancos" | "espana" | "peru")
// ============================================================================
function buildBanksWidget(w, data, cached, family, mode) {
  const statusColor = cached ? new Color("#FF9F0A") : new Color("#30D158");
  const timeStr = formatTimeHHMM(data.updated_at);
  const allAccounts = getAllAccounts(data);
  const eurAccounts = allAccounts.filter((a) => a.group === "es" || a.group === "airtm" || a.currency === "EUR");
  const esBankAccounts = allAccounts.filter((a) => a.group === "es" && a.name !== "Airtm");
  const penAccounts = allAccounts.filter((a) => a.group === "pe" || a.currency === "PEN");

  const filtered =
    mode.filter === "es"
      ? esBankAccounts
      : mode.filter === "pe"
      ? penAccounts
      : allAccounts;

  const totalEur = data.liquidez_eur ?? eurAccounts.reduce((acc, a) => acc + Number(a.eur || 0), 0);
  const totalBancosEs = data.bancos_eur ?? esBankAccounts.reduce((acc, a) => acc + Number(a.eur || 0), 0);
  const totalPen = data.liquidez_pen ?? penAccounts.reduce((acc, a) => acc + Number(a.amount || 0), 0);
  const airtmEur = Number(data.airtm_eur ?? (allAccounts.find((a) => a.name === "Airtm")?.eur || 0));
  const fxPenNum = Number(data.fx?.PEN || 3.88);
  const fxUsdNum = Number(data.fx?.USD || 1.08);
  const fxPenStr = fxPenNum.toFixed(2);
  const fxUsdStr = fxUsdNum.toFixed(2);
  const fxUsdPenStr = (fxUsdNum > 0 ? fxPenNum / fxUsdNum : 3.6).toFixed(2);
  const hasMadreData = data.capital_madre_pen !== undefined && data.capital_madre_pen !== null;
  const capitalMadrePen = hasMadreData ? Number(data.capital_madre_pen) : null;
  const solesNetoPen = data.soles_neto_pen !== undefined && data.soles_neto_pen !== null
    ? Number(data.soles_neto_pen)
    : (capitalMadrePen !== null ? Number((totalPen - capitalMadrePen).toFixed(2)) : null);
  const solesNetoEur = data.soles_neto_eur !== undefined && data.soles_neto_eur !== null
    ? Number(data.soles_neto_eur)
    : (solesNetoPen !== null ? Number((solesNetoPen / fxPenNum).toFixed(2)) : null);
  const activePenCount = penAccounts.filter((a) => Math.abs(Number(a.amount || 0)) > 0.01).length;
  const filteredEur = mode.filter === "es"
    ? totalBancosEs
    : filtered.reduce((acc, a) => acc + Number(a.eur || 0), 0);
  const headerTotal =
    mode.filter === "pe"
      ? formatPEN(totalPen)
      : mode.filter === "es"
      ? formatEUR(totalBancosEs)
      : formatEUR(filteredEur);

  if (family === "small") {
    w.setPadding(11, 11, 11, 11);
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

    w.addSpacer();

    if (filtered.length === 0) {
      const empty = w.addText("Sin cuentas con saldo");
      empty.font = Font.mediumSystemFont(10.5);
      empty.textColor = new Color("#8E95A5");
      empty.centerAlignText();
    } else if (mode.filter !== "pe") {
      const hasOverflow = filtered.length > 8;
      const smallItems = hasOverflow ? filtered.slice(0, 7) : filtered;
      const itemCount = smallItems.length + (hasOverflow ? 1 : 0);
      const isSparse = itemCount <= 4;
      const isMediumDensity = itemCount > 4 && itemCount <= 6;
      addMultiColBankGrid(w, smallItems, 2, {
        hideName: true,
        rowMajor: true,
        compact: true,
        liquidityHint: mode.filter === "es",
        fontSize: isSparse ? 11.5 : isMediumDensity ? 11 : 10.5,
        iconSize: isSparse ? 16 : isMediumDensity ? 15 : 14,
        iconGap: 4,
        gapX: 5,
        gapY: isSparse ? 6 : isMediumDensity ? 5 : 4,
        pillBg: true,
        padV: isSparse ? 7 : isMediumDensity ? 5 : 3.5,
        padH: isSparse ? 6 : 4,
        radius: isSparse ? 9 : isMediumDensity ? 8 : 7,
        fillerText: hasOverflow ? `+${filtered.length - 7} más` : null,
        fillerColor: new Color("#64B5FF"),
      });
    } else {
      addSmallPenCards(w, filtered);
    }

    w.addSpacer();

    const foot = w.addStack();
    foot.backgroundColor = new Color("#FFFFFF", 0.06);
    foot.borderColor = new Color(mode.filter === "pe" ? "#FFD180" : "#64B5FF", 0.22);
    foot.borderWidth = 0.75;
    foot.cornerRadius = 8;
    foot.setPadding(4, 8, 4, 8);
    foot.centerAlignContent();
    const fl = foot.addText("TOTAL");
    fl.font = Font.boldSystemFont(7.5);
    fl.textColor = new Color("#8E95A5");
    foot.addSpacer();
    const fv = foot.addText(headerTotal);
    fv.font = Font.boldRoundedSystemFont(10.5);
    fv.textColor = mode.filter === "pe" ? new Color("#FFD180") : new Color("#64B5FF");
    fv.lineLimit = 1;
    fv.minimumScaleFactor = 0.75;
    return w;
  }

  if (family === "medium") {
    w.setPadding(mode.filter === "pe" ? 11 : 12, mode.filter === "pe" ? 14 : 15, mode.filter === "pe" ? 11 : 12, mode.filter === "pe" ? 14 : 15);
    const head = w.addStack();
    head.centerAlignContent();
    head.setPadding(0, 4, 0, 4);
    const dot = head.addText("● ");
    dot.font = Font.systemFont(8.5);
    dot.textColor = statusColor;
    const title = head.addText(mode.title);
    title.font = Font.boldSystemFont(9.5);
    title.textColor = new Color("#A1A8B8");
    head.addSpacer(6);
    const hTime = head.addText(timeStr);
    hTime.font = Font.mediumMonospacedSystemFont(8.5);
    hTime.textColor = new Color("#6E7687");
    head.addSpacer();
    const tot = head.addText(headerTotal);
    tot.font = Font.boldRoundedSystemFont(11);
    tot.textColor = mode.filter === "pe" ? new Color("#FFD180") : new Color("#64B5FF");

    const showBar =
      (mode.filter === "es" && filtered.length >= 2) ||
      (mode.filter === "pe" && filtered.some((a) => Number(a.amount || 0) > 0.01));
    if (showBar) {
      w.addSpacer(5);
      const barW = mode.filter === "pe" ? 294 : 292;
      const barWrap = w.addStack();
      barWrap.setPadding(0, 4, 0, 4);
      const barImg = barWrap.addImage(drawConcentrationBar(filtered, barW, 4));
      barImg.imageSize = new Size(barW, 4);
      barImg.cornerRadius = 2;
      w.addSpacer(6);
    } else {
      w.addSpacer(8);
    }

    if (filtered.length === 0) {
      w.addSpacer();
      const empty = w.addText("Sin cuentas con saldo en este grupo");
      empty.font = Font.mediumSystemFont(11);
      empty.textColor = new Color("#8E95A5");
      empty.centerAlignText();
      w.addSpacer();
      return w;
    }

    if (mode.filter === "pe" && filtered.length <= 3) {
      addCenteredPenCards(w, filtered, {
        gap: 9,
        radius: 12,
        padV: 8,
        padH: 10,
        iconSize: 17,
        nameSize: 11.5,
        pctSize: 8.5,
        amtSize: 17.5,
        eqSize: 10,
        midGap: 5,
        subGap: 2.5,
      });
      w.addSpacer(6);
      const strip = w.addStack();
      strip.backgroundColor = new Color("#FFFFFF", 0.045);
      strip.borderColor = new Color("#FFFFFF", 0.08);
      strip.borderWidth = 0.7;
      strip.cornerRadius = 8;
      strip.setPadding(4, 9, 4, 9);
      strip.centerAlignContent();
      if (solesNetoPen !== null && capitalMadrePen !== null) {
        const netoPos = solesNetoPen >= -0.005;
        const mTxt = strip.addText(`Madre ${formatPEN(capitalMadrePen, false, true)}`);
        mTxt.font = Font.mediumMonospacedSystemFont(8.5);
        mTxt.textColor = new Color("#8E95A5");
        mTxt.lineLimit = 1;
        mTxt.minimumScaleFactor = 0.78;
        const sep = strip.addText(" · ");
        sep.font = Font.mediumSystemFont(8.5);
        sep.textColor = new Color("#5E6678");
        const nTxt = strip.addText(`Tuyo ${formatPEN(solesNetoPen, true, true)}`);
        nTxt.font = Font.boldMonospacedSystemFont(8.5);
        nTxt.textColor = netoPos ? new Color("#34E065") : new Color("#FF645C");
        nTxt.lineLimit = 1;
        nTxt.minimumScaleFactor = 0.78;
      } else {
        const eqTxt = strip.addText(`≈ ${formatEUR(filteredEur)}`);
        eqTxt.font = Font.mediumMonospacedSystemFont(8.5);
        eqTxt.textColor = new Color("#9BA3B4");
        eqTxt.lineLimit = 1;
      }
      strip.addSpacer();
      const fxTxt = strip.addText(`1€=${fxPenStr} · 1$=${fxUsdPenStr}`);
      fxTxt.font = Font.mediumMonospacedSystemFont(8.5);
      fxTxt.textColor = new Color("#8E95A5");
      fxTxt.lineLimit = 1;
      fxTxt.minimumScaleFactor = 0.78;
      return w;
    }

    addMultiColBankGrid(w, filtered.slice(0, 12), 3, {
      hideName: true,
      rowMajor: true,
      compact: false,
      liquidityHint: mode.filter === "es",
      fontSize: 10.5,
      minScale: 0.92,
      iconSize: 15.5,
      iconGap: 5,
      gapX: 6,
      gapY: 4.5,
      pillBg: true,
      padV: 4,
      padH: 6,
      radius: 8,
    });
    return w;
  }

  const isXL = family === "extraLarge";
  w.setPadding(isXL ? 18 : 15, isXL ? 20 : 15, isXL ? 18 : 15, isXL ? 20 : 15);

  const head = w.addStack();
  head.centerAlignContent();
  head.setPadding(0, 6, 0, 6);
  const dot = head.addText("● ");
  dot.font = Font.systemFont(9.5);
  dot.textColor = statusColor;
  const title = head.addText(mode.title);
  title.font = Font.boldSystemFont(10.5);
  title.textColor = new Color("#A1A8B8");
  head.addSpacer();
  const tot = head.addText(mode.filter === "es" || mode.filter === "pe" ? headerTotal : `${headerTotal}  ·  ${timeStr}`);
  tot.font = Font.boldRoundedSystemFont(11.5);
  tot.textColor = mode.filter === "pe" ? new Color("#FFD180") : new Color("#64B5FF");

  const showLargeBar =
    (mode.filter === "es" && filtered.length >= 2) ||
    (mode.filter === "pe" && filtered.some((a) => Number(a.amount || 0) > 0.01));
  if (showLargeBar) {
    w.addSpacer(7);
    const barW = isXL ? 620 : 298;
    const barWrap = w.addStack();
    barWrap.setPadding(0, 6, 0, 6);
    const barImg = barWrap.addImage(drawConcentrationBar(filtered, barW, 5));
    barImg.imageSize = new Size(barW, 5);
    barImg.cornerRadius = 2.5;
    w.addSpacer(10);
  } else {
    w.addSpacer(10);
  }

  if (mode.filter === "all") {
    addSplitBanksPanel(w, eurAccounts, penAccounts, totalEur, totalPen, {
      eurCols: 3,
      penCols: 2,
      hideName: true,
      rowMajor: true,
      radius: isXL ? 14 : 12,
      padV: isXL ? 14 : 11,
      padH: isXL ? 14 : 11,
      headSize: isXL ? 9.5 : 8.5,
      headGap: isXL ? 10 : 7,
      fontSize: isXL ? 15 : 13.5,
      penFontSize: isXL ? 17 : 15.5,
      iconSize: isXL ? 22 : 19,
      penIconSize: isXL ? 24 : 21,
      iconGap: isXL ? 7 : 5,
      penIconGap: 7,
      gapX: isXL ? 12 : 7,
      gapY: isXL ? 10 : 8,
      sectionGap: isXL ? 12 : 9,
      compact: true,
    });
  } else if (mode.filter === "es") {
    if (filtered.length === 0) {
      w.addSpacer();
      const empty = w.addText("Sin bancos con saldo en España");
      empty.font = Font.mediumSystemFont(12);
      empty.textColor = new Color("#8E95A5");
      empty.centerAlignText();
      w.addSpacer();
    } else {
      addMultiColBankGrid(w, filtered, 3, {
        hideName: true,
        rowMajor: true,
        liquidityHint: true,
        fontSize: isXL ? 14 : 12.5,
        iconSize: isXL ? 20 : 17,
        iconGap: isXL ? 7 : 6,
        gapX: isXL ? 12 : 8,
        gapY: isXL ? 8 : 6,
        pillBg: true,
        padV: isXL ? 9 : 7,
        padH: isXL ? 10 : 8,
        radius: isXL ? 11 : 9,
        compact: false,
      });
    }
  } else if (mode.filter === "pe" && filtered.length <= 3) {
    addCenteredPenCards(w, filtered, {
      gap: isXL ? 16 : 12,
      radius: isXL ? 16 : 14,
      padV: isXL ? 16 : 12,
      padH: isXL ? 16 : 12,
      height: isXL ? 148 : 132,
      iconSize: isXL ? 26 : 22,
      nameSize: isXL ? 15 : 13.5,
      pctSize: isXL ? 11 : 10,
      amtSize: isXL ? 26 : 21,
      eqSize: isXL ? 12.5 : 11,
      midGap: 10,
      subGap: 5,
    });
    if (solesNetoPen !== null && capitalMadrePen !== null) {
      w.addSpacer(isXL ? 14 : 10);
      const peSummary = w.addStack();
      peSummary.layoutHorizontally();
      const netoPos = solesNetoPen >= -0.005;
      const sumOpts = {
        radius: isXL ? 14 : 12,
        padV: isXL ? 12 : 9,
        padH: isXL ? 14 : 11,
        labelSize: isXL ? 9 : 8,
        valSize: isXL ? 18 : 15.5,
        subSize: isXL ? 10.5 : 9.5,
      };
      addGlassMetricCard(peSummary, "CAPITAL MADRE", formatPEN(capitalMadrePen), "#FFD180", {
        ...sumOpts,
        subValue: `≈ ${formatEUR(capitalMadrePen / fxPenNum)}`,
      });
      peSummary.addSpacer(isXL ? 14 : 10);
      addGlassMetricCard(peSummary, "TUYO NETO", formatPEN(solesNetoPen, true), netoPos ? "#30D158" : "#FF453A", {
        ...sumOpts,
        subValue: `≈ ${formatEUR(solesNetoEur, true)}`,
      });
    }
  } else {
    addTwoColBankGrid(w, filtered, {
      fontSize: isXL ? 13 : 11.5,
      iconSize: isXL ? 16 : 14,
      gapX: isXL ? 14 : 8,
      gapY: isXL ? 8 : 6,
      pillBg: true,
      padV: isXL ? 7 : 6,
      padH: isXL ? 11 : 8,
      radius: isXL ? 11 : 9,
      compact: false,
    });
  }

  w.addSpacer();

  const foot = w.addStack();
  foot.centerAlignContent();
  foot.setPadding(0, 6, 0, 6);
  if (mode.filter === "es") {
    const f1 = foot.addText(`${filtered.length} bancos activos · ${timeStr}`);
    f1.font = Font.mediumSystemFont(9.5);
    f1.textColor = new Color("#6E7687");
    foot.addSpacer();
    const f2 = foot.addText(Math.abs(airtmEur) > 0.01 ? `Airtm ${formatEUR(airtmEur)}` : "Solo EUR");
    f2.font = Font.mediumMonospacedSystemFont(9.5);
    f2.textColor = new Color("#8E95A5");
  } else if (mode.filter === "pe") {
    const f1 = foot.addText(`${activePenCount} bancos activos · ${timeStr}`);
    f1.font = Font.mediumSystemFont(9.5);
    f1.textColor = new Color("#6E7687");
    foot.addSpacer();
    const f2 = foot.addText(`1€ = ${fxPenStr} S/. · 1$ = ${fxUsdPenStr} S/.`);
    f2.font = Font.mediumMonospacedSystemFont(9.5);
    f2.textColor = new Color("#8E95A5");
  } else {
    const f1 = foot.addText(`${filtered.length} cuentas activas`);
    f1.font = Font.mediumSystemFont(9.5);
    f1.textColor = new Color("#6E7687");
    foot.addSpacer();
    const f2 = foot.addText(`1€ = ${fxPenStr} S/. · ${fxUsdStr} $`);
    f2.font = Font.mediumMonospacedSystemFont(9.5);
    f2.textColor = new Color("#6E7687");
  }

  return w;
}

// ============================================================================
// MAIN WIDGET BUILDER
// ============================================================================
function buildWidget(data, cached, tapUrl, overrideConfig, errorReason = null) {
  const w = new ListWidget();
  if (tapUrl) {
    w.url = tapUrl;
  }

  const family = getWidgetFamily();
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
    const errMsg = errorReason === "unauthorized"
      ? "Token inválido o revocado."
      : errorReason === "offline"
      ? "Sin conexión y sin caché."
      : "Configura tu WIDGET_TOKEN en Scriptable.";
    if (family === "accessoryInline") {
      const t = w.addText(errorReason === "offline" ? "Capital · Sin red" : "Capital · Token");
      t.font = Font.mediumSystemFont(12);
      return w;
    }
    if (family === "accessoryCircular") {
      w.setPadding(4, 4, 4, 4);
      const t = w.addText(errorReason === "offline" ? "OFF" : "KEY");
      t.font = Font.boldSystemFont(11);
      t.centerAlignText();
      return w;
    }
    w.setPadding(isLockScreen ? 4 : 14, isLockScreen ? 4 : 14, isLockScreen ? 4 : 14, isLockScreen ? 4 : 14);
    const err = w.addText("Capital & Ledger");
    err.font = Font.boldSystemFont(isLockScreen ? 11 : 13);
    err.textColor = Color.white();
    w.addSpacer(4);
    const sub = w.addText(errMsg);
    sub.font = Font.systemFont(isLockScreen ? 9.5 : 11);
    sub.textColor = new Color("#8E8E93");
    sub.lineLimit = 2;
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
  const fxPen = data.fx && data.fx.PEN ? Number(data.fx.PEN).toFixed(2) : "3.88";
  const fxUsd = data.fx && data.fx.USD ? Number(data.fx.USD).toFixed(2) : "1.08";

  const allAccounts = getAllAccounts(data);
  const eurAccounts = allAccounts.filter((a) => a.group === "es" || a.currency === "EUR");
  const penAccounts = allAccounts.filter((a) => a.group === "pe" || a.currency === "PEN");
  const totalEur = data.liquidez_eur ?? eurAccounts.reduce((acc, a) => acc + Number(a.eur || 0), 0);
  const totalPen = data.liquidez_pen ?? penAccounts.reduce((acc, a) => acc + Number(a.amount || 0), 0);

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
    w.setPadding(12, 12, 12, 12);

    const top = w.addStack();
    top.centerAlignContent();
    top.setPadding(0, 4, 0, 4);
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

    w.addSpacer(4);

    addHeroWithSparklineBehind(w, data, profit, isPos, {
      width: 136,
      height: 74,
      valSize: 29,
      centsSize: 14,
      pillSize: 9.5,
      padV: 4,
      padH: 4,
      pillPadV: 3,
      pillPadH: 8,
      compactPill: true,
    });

    w.addSpacer();

    const foot = w.addStack();
    foot.layoutVertically();
    foot.backgroundColor = new Color("#FFFFFF", 0.06);
    foot.borderColor = new Color("#64B5FF", 0.24);
    foot.borderWidth = 0.85;
    foot.cornerRadius = 10;
    foot.setPadding(6.5, 9, 6.5, 9);

    const flRow = foot.addStack();
    flRow.addSpacer();
    const fl = flRow.addText("PERSONAL");
    fl.font = Font.boldSystemFont(7.5);
    fl.textColor = new Color("#8E95A5");
    flRow.addSpacer();

    const fvRow = foot.addStack();
    fvRow.addSpacer();
    const fv = fvRow.addText(`${formatEUR(data.disponible_personal)} · ${formatEUR(data.limite_diario)}/d`);
    fv.font = Font.semiboldSystemFont(10.5);
    fv.textColor = new Color("#64B5FF");
    fv.lineLimit = 1;
    fv.minimumScaleFactor = 0.72;
    fvRow.addSpacer();

    return w;
  }

  // HOME SCREEN: MEDIUM (4x2)
  if (family === "medium") {
    w.setPadding(12, 15, 12, 15);

    const mainRow = w.addStack();
    mainRow.layoutHorizontally();
    mainRow.centerAlignContent();

    const leftCol = mainRow.addStack();
    leftCol.layoutVertically();

    const head = leftCol.addStack();
    head.centerAlignContent();
    head.addSpacer();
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
    head.addSpacer();

    leftCol.addSpacer();

    addHeroWithSparklineBehind(leftCol, data, profit, isPos, {
      width: 170,
      height: 58,
      valSize: 32,
      centsSize: 16,
      padV: 4,
      padH: 4,
      hidePill: true,
    });
    leftCol.addSpacer(4);
    addDailyProfitPill(leftCol, data, profit, isPos, {
      pillSize: 9,
      pillPadV: 2.5,
      pillPadH: 8,
    });

    leftCol.addSpacer();

    const mFxRow = leftCol.addStack();
    mFxRow.addSpacer();
    const fxLine = mFxRow.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
    fxLine.font = Font.mediumMonospacedSystemFont(9);
    fxLine.textColor = new Color("#6E7687");
    fxLine.lineLimit = 1;
    fxLine.minimumScaleFactor = 0.8;
    mFxRow.addSpacer();

    mainRow.addSpacer(8);

    const rightCol = mainRow.addStack();
    rightCol.layoutVertically();
    const cardOpts = {
      width: 118,
      radius: 10,
      padV: 5,
      padH: 9,
      labelSize: 7.5,
      valSize: 14.5,
    };

    addGlassMetricCard(rightCol, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", cardOpts);
    rightCol.addSpacer(6);
    addGlassMetricCard(rightCol, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", cardOpts);
    rightCol.addSpacer(6);
    addGlassMetricCard(rightCol, "POR COBRAR", formatEUR(data.por_cobrar), "#FFB340", cardOpts);

    return w;
  }

  // HOME SCREEN: EXTRA LARGE (iPad — 3 columnas limpias a altura completa + iconos grandes)
  if (family === "extraLarge") {
    const colH = 296;
    w.setPadding(16, 20, 16, 20);

    const mainRow = w.addStack();
    mainRow.layoutHorizontally();
    mainRow.centerAlignContent();

    // COL 1: Header arriba, Saldo + Sparkline + Hoy centrados, FX abajo
    const leftCol = mainRow.addStack();
    leftCol.layoutVertically();
    leftCol.size = new Size(206, colH);

    const head = leftCol.addStack();
    head.centerAlignContent();
    head.addSpacer();
    const dot = head.addText("● ");
    dot.font = Font.systemFont(9.5);
    dot.textColor = statusColor;
    const title = head.addText("CAPITAL & LEDGER");
    title.font = Font.boldSystemFont(10);
    title.textColor = new Color("#A1A8B8");
    title.lineLimit = 1;
    head.addSpacer(6);
    const tTxt = head.addText(timeStr);
    tTxt.font = Font.mediumMonospacedSystemFont(9.5);
    tTxt.textColor = new Color("#6E7687");
    head.addSpacer();

    leftCol.addSpacer();

    addHeroWithSparklineBehind(leftCol, data, profit, isPos, {
      width: 198,
      height: 112,
      valSize: 42,
      centsSize: 20,
      pillSize: 10,
      padV: 10,
      padH: 4,
      pillPadV: 3.5,
      pillPadH: 9,
    });

    leftCol.addSpacer();

    const xlFxRow = leftCol.addStack();
    xlFxRow.addSpacer();
    const fxFoot = xlFxRow.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
    fxFoot.font = Font.mediumMonospacedSystemFont(9.5);
    fxFoot.textColor = new Color("#6E7687");
    xlFxRow.addSpacer();

    mainRow.addSpacer();

    // COL 2: EUROS + SOLES a altura completa con iconos más grandes
    addSplitBanksPanel(mainRow, eurAccounts.slice(0, 12), penAccounts, totalEur, totalPen, {
      width: 306,
      height: colH,
      flexSplit: true,
      radius: 16,
      padV: 13,
      padH: 14,
      headSize: 9,
      headGap: 7,
      fontSize: 12,
      iconSize: 21,
      iconGap: 7,
      gapX: 12,
      gapY: 9.5,
      sectionGap: 9,
      compact: true,
    });

    mainRow.addSpacer();

    // COL 3: 3 tarjetas apiladas
    const rightCol = mainRow.addStack();
    rightCol.layoutVertically();
    rightCol.size = new Size(140, colH);
    const cardOpts = {
      width: 140,
      height: 90,
      radius: 14,
      padV: 12,
      padH: 12,
      labelSize: 8.5,
      valSize: 18.5,
    };

    addGlassMetricCard(rightCol, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", cardOpts);
    rightCol.addSpacer(13);
    addGlassMetricCard(rightCol, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", cardOpts);
    rightCol.addSpacer(13);
    addGlassMetricCard(rightCol, "POR COBRAR", formatEUR(data.por_cobrar), "#FFB340", cardOpts);

    return w;
  }

  // HOME SCREEN: LARGE (4x4 normal | 4x6 con Parameter: "alto")
  const isTall = !!mode.tall;
  w.setPadding(isTall ? 18 : 14, 15, isTall ? 18 : 14, 15);

  const head = w.addStack();
  head.centerAlignContent();
  head.setPadding(0, 10, 0, 10);
  const dot = head.addText("● ");
  dot.font = Font.systemFont(9);
  dot.textColor = statusColor;
  const title = head.addText("CAPITAL & LEDGER");
  title.font = Font.boldSystemFont(9.5);
  title.textColor = new Color("#A1A8B8");
  head.addSpacer();
  const fxTop = head.addText(`${fxPen} S/. · ${timeStr}`);
  fxTop.font = Font.mediumMonospacedSystemFont(9);
  fxTop.textColor = new Color("#6E7687");

  w.addSpacer(isTall ? 10 : 5);

  // Hero centrado con número bien grande, céntimos más pequeños y línea gruesa sin relleno debajo
  addHeroWithSparklineBehind(w, data, profit, isPos, {
    width: 316,
    height: isTall ? 120 : 90,
    valSize: isTall ? 54 : 48,
    centsSize: isTall ? 26 : 23,
    pillSize: isTall ? 10 : 9.5,
    padV: isTall ? 10 : 5,
  });

  w.addSpacer(isTall ? 14 : 8);

  // Panel EUROS (3 columnas centradas solo logo + número grande) + SOLES (2 columnas centradas más grandes)
  addSplitBanksPanel(w, eurAccounts.slice(0, 12), penAccounts, totalEur, totalPen, {
    eurCols: 3,
    penCols: 2,
    hideName: true,
    rowMajor: true,
    radius: 13,
    padV: isTall ? 14 : 10,
    padH: isTall ? 12 : 10,
    headSize: isTall ? 9 : 8,
    headGap: isTall ? 9 : 6,
    fontSize: isTall ? 14.5 : 13.5,
    penFontSize: isTall ? 16.5 : 15.5,
    iconSize: isTall ? 22 : 20,
    penIconSize: isTall ? 24 : 22,
    iconGap: isTall ? 6 : 5,
    penIconGap: 7,
    gapX: isTall ? 8 : 6,
    gapY: isTall ? 11 : 8,
    sectionGap: isTall ? 12 : 8,
    compact: true,
  });

  if (isTall) {
    w.addSpacer(12);
    // Extra summary strip for tall 4x6 iPhone widget
    const sumStrip = w.addStack();
    sumStrip.backgroundColor = new Color("#FFFFFF", 0.045);
    sumStrip.cornerRadius = 11;
    sumStrip.setPadding(8, 12, 8, 12);
    sumStrip.centerAlignContent();
    const s1 = sumStrip.addText(`LIQUIDEZ EUR  ${formatEUR(totalEur)}`);
    s1.font = Font.boldMonospacedSystemFont(9.5);
    s1.textColor = new Color("#64B5FF");
    sumStrip.addSpacer();
    const s2 = sumStrip.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
    s2.font = Font.mediumMonospacedSystemFont(9.5);
    s2.textColor = new Color("#8E95A5");
  }

  w.addSpacer();

  // Bottom 3-card glass row
  const row3 = w.addStack();
  row3.layoutHorizontally();
  const largeCardOpts = {
    radius: 11,
    padV: isTall ? 10 : 7,
    padH: 9,
    labelSize: isTall ? 8 : 7.5,
    valSize: isTall ? 15.5 : 14.5,
  };
  addGlassMetricCard(row3, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", largeCardOpts);
  row3.addSpacer(7);
  addGlassMetricCard(row3, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", largeCardOpts);
  row3.addSpacer(7);
  addGlassMetricCard(row3, "POR COBRAR", formatEUR(data.por_cobrar), "#FFB340", largeCardOpts);

  return w;
}

function fxIsoDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function fetchFxJsonSafe(url, timeout = 5) {
  try {
    const req = new Request(url);
    req.timeoutInterval = timeout;
    req.headers = { Accept: "application/json" };
    return await req.loadJSON();
  } catch (_) {
    return null;
  }
}

function drawFxSparkline(points, isPositive, width = 316, height = 58) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  if (!Array.isArray(points) || points.length < 2) return dc.getImage();

  const rawMin = Math.min(...points);
  const rawMax = Math.max(...points);
  const lastVal = points[points.length - 1];
  const minSpan = Math.max(Math.abs(lastVal) * 0.0015, 0.0005);
  const center = (rawMin + rawMax) / 2;
  const halfSpan = Math.max((rawMax - rawMin) / 2, minSpan / 2);
  const min = center - halfSpan;
  const span = Math.max(0.0001, halfSpan * 2);
  const padX = 8;
  const padTop = 8;
  const padBottom = 8;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = points.map((v, i) => {
    const x = padX + (i / (points.length - 1)) * usableW;
    const y = padTop + usableH - ((v - min) / span) * usableH;
    return new Point(x, y);
  });

  const hex = isPositive ? "#30D158" : "#FF9500";
  const path = new Path();
  path.move(coords[0]);
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const midX = (prev.x + curr.x) / 2;
    path.addCurve(curr, new Point(midX, prev.y), new Point(midX, curr.y));
  }

  dc.addPath(path);
  dc.setStrokeColor(new Color(hex, 0.12));
  dc.setLineWidth(6);
  dc.strokePath();

  dc.addPath(path);
  dc.setStrokeColor(new Color(hex, 0.42));
  dc.setLineWidth(2);
  dc.strokePath();

  const last = coords[coords.length - 1];
  dc.setFillColor(new Color(hex, 0.25));
  dc.fillEllipse(new Rect(last.x - 4, last.y - 4, 8, 8));
  dc.setFillColor(new Color(hex, 0.85));
  dc.fillEllipse(new Rect(last.x - 2, last.y - 2, 4, 4));

  return dc.getImage();
}

async function fetchFxRadarForWidget() {
  const fm = FileManager.local();
  const cachePath = fm.joinPath(fm.cacheDirectory(), "capital_ledger_fx_radar_v2.json");
  const todayStr = fxIsoDaysAgo(0);
  const d7 = fxIsoDaysAgo(7);
  const d30 = fxIsoDaysAgo(30);

  let cachedHist = null;
  if (fm.fileExists(cachePath)) {
    try {
      const parsed = JSON.parse(fm.readString(cachePath));
      if (parsed && parsed.cachedDate === todayStr) cachedHist = parsed;
    } catch (_) {}
  }

  const [erLive, ecbLive] = await Promise.all([
    fetchFxJsonSafe("https://open.er-api.com/v6/latest/EUR", 5),
    fetchFxJsonSafe("https://api.frankfurter.dev/v1/latest?symbols=USD", 5),
  ]);

  const liveEurUsd = Number(ecbLive?.rates?.USD) || Number(erLive?.rates?.USD) || Number(cachedHist?.now?.eurUsd) || 0;
  const liveEurPen = Number(erLive?.rates?.PEN) || Number(cachedHist?.now?.eurPen) || 0;
  const liveUsdPen = (liveEurPen > 0 && liveEurUsd > 0) ? (liveEurPen / liveEurUsd) : (Number(cachedHist?.now?.usdPen) || 0);

  let hist7 = cachedHist?.d7 || null;
  let hist30 = cachedHist?.d30 || null;

  if (!hist7 || !hist30) {
    const fetchCurApi = async (dateStr) => {
      const j =
        (await fetchFxJsonSafe(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dateStr}/v1/currencies/eur.json`, 5)) ||
        (await fetchFxJsonSafe(`https://${dateStr}.currency-api.pages.dev/v1/currencies/eur.json`, 5));
      const pen = Number(j?.eur?.pen);
      const usd = Number(j?.eur?.usd);
      return (pen > 0 && usd > 0) ? { eurPen: pen, eurUsd: usd, usdPen: pen / usd } : null;
    };

    const pickClosestEcb = (ratesMap, targetIso) => {
      if (!ratesMap || typeof ratesMap !== "object") return 0;
      const dates = Object.keys(ratesMap).sort();
      if (!dates.length) return 0;
      let chosen = dates[0];
      for (const d of dates) {
        if (d <= targetIso) chosen = d;
      }
      return Number(ratesMap[chosen]?.USD) || 0;
    };

    const [ecbSeries, api7, api30] = await Promise.all([
      fetchFxJsonSafe(`https://api.frankfurter.dev/v1/${fxIsoDaysAgo(35)}..${todayStr}?symbols=USD`, 5),
      fetchCurApi(d7),
      fetchCurApi(d30),
    ]);

    const ecbRates = ecbSeries?.rates || {};
    const ecbDates = Object.keys(ecbRates).sort();
    const ecb7 = pickClosestEcb(ecbRates, d7);
    const ecb30 = pickClosestEcb(ecbRates, d30);
    const ecb7Pts = ecbDates.filter((d) => d >= d7).map((d) => Number(ecbRates[d]?.USD)).filter((v) => v > 0);
    const ecb30Pts = ecbDates.filter((d) => d >= d30).map((d) => Number(ecbRates[d]?.USD)).filter((v) => v > 0);

    const buildRef = (apiRef, ecbUsd, pts) => {
      const eurUsd = ecbUsd || apiRef?.eurUsd || 0;
      const eurPen = apiRef?.eurPen || 0;
      const usdPen = (eurPen > 0 && eurUsd > 0) ? (eurPen / eurUsd) : (apiRef?.usdPen || 0);
      return (eurUsd > 0 || eurPen > 0) ? { eurUsd, eurPen, usdPen, seriesEurUsd: pts } : null;
    };

    hist7 = buildRef(api7, ecb7, ecb7Pts) || hist7;
    hist30 = buildRef(api30, ecb30, ecb30Pts) || hist30;
  }

  const nowObj = { eurUsd: liveEurUsd, eurPen: liveEurPen, usdPen: liveUsdPen };
  const result = {
    cachedDate: todayStr,
    updatedAt: new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
    now: nowObj,
    d7: hist7,
    d30: hist30,
  };

  if (liveEurUsd > 0 || liveEurPen > 0) {
    try { fm.writeString(cachePath, JSON.stringify(result)); } catch (_) {}
  }
  return result;
}

function buildFxRadarWidget(fxData, mode, family, tapUrl) {
  const w = new ListWidget();
  const bg = new LinearGradient();
  bg.locations = [0, 0.55, 1];
  bg.colors = [new Color("#0B0F1A"), new Color("#101726"), new Color("#080C15")];
  w.backgroundGradient = bg;
  if (tapUrl) w.url = tapUrl;

  const winKey = mode?.window === "30d" ? "30d" : "7d";
  const winLabel = winKey === "30d" ? "30D" : "7D";
  const now = fxData?.now || { eurUsd: 0, eurPen: 0, usdPen: 0 };
  const ref = winKey === "30d" ? fxData?.d30 : fxData?.d7;
  const timeStr = fxData?.updatedAt || "--:--";

  const calcDelta = (cur, prev) => {
    if (!(cur > 0) || !(prev > 0)) return { valid: false, pct: 0, text: "—", color: "#8E95A5" };
    const pct = ((cur - prev) / prev) * 100;
    const sign = pct > 0.005 ? "+" : "";
    const color = pct >= 0.25 ? "#30D158" : pct <= -0.25 ? "#FF453A" : "#8E95A5";
    return { valid: true, pct, text: `${sign}${pct.toFixed(2)}%`, color };
  };

  const dEurUsd = calcDelta(now.eurUsd, ref?.eurUsd);
  const dUsdPen = calcDelta(now.usdPen, ref?.usdPen);
  const dEurPen = calcDelta(now.eurPen, ref?.eurPen);

  const pairTag = (d, upLbl, downLbl) => {
    if (!d.valid) return "Sin ref.";
    if (d.pct >= 0.25) return upLbl;
    if (d.pct <= -0.25) return downLbl;
    return "Estable";
  };

  // Consejo corto y accionable para cajero
  const adviceParts = [];
  if (dEurUsd.valid) {
    if (dEurUsd.pct >= 0.35) adviceParts.push(`Euro fuerte (${dEurUsd.text}): rinde más pasar EUR→USDC.`);
    else if (dEurUsd.pct <= -0.35) adviceParts.push(`Euro débil (${dEurUsd.text}): mejor acumular EUR con USDC.`);
    else adviceParts.push(`EUR/USD estable (${dEurUsd.text}).`);
  }
  if (dUsdPen.valid && dEurPen.valid) {
    if (dUsdPen.pct <= -0.35 && dEurPen.pct <= -0.35) adviceParts.push("Sol fuerte: conviene PEN→USDC/EUR, evita EUR→PEN.");
    else if (dUsdPen.pct >= 0.35 && dEurPen.pct >= 0.35) adviceParts.push("USD/EUR altos vs Sol: buen punto para soltar a PEN.");
    else if (dEurPen.pct <= -0.35) adviceParts.push("EUR barato en S/.: favorable PEN→EUR.");
    else if (dEurPen.pct >= 0.35) adviceParts.push("EUR caro en S/.: favorable EUR→PEN.");
  }
  const adviceText = adviceParts.length ? adviceParts.join(" ") : "Cargando histórico FX para recomendación…";

  if (family === "small") {
    w.setPadding(12, 12, 12, 12);
    const h = w.addStack();
    h.centerAlignContent();
    const dot = h.addText("● ");
    dot.font = Font.systemFont(8);
    dot.textColor = new Color("#0A84FF");
    const t = h.addText(`RADAR FX · ${winLabel}`);
    t.font = Font.boldSystemFont(9);
    t.textColor = new Color("#A1A8B8");
    h.addSpacer();
    const tm = h.addText(timeStr);
    tm.font = Font.mediumMonospacedSystemFont(8);
    tm.textColor = new Color("#6E7687");

    w.addSpacer();

    const rows = [
      ["EUR/USD", now.eurUsd > 0 ? `${now.eurUsd.toFixed(4)}$` : "—", dEurUsd],
      ["USD/PEN", now.usdPen > 0 ? `${now.usdPen.toFixed(3)}S/` : "—", dUsdPen],
      ["EUR/PEN", now.eurPen > 0 ? `${now.eurPen.toFixed(3)}S/` : "—", dEurPen],
    ];
    for (let i = 0; i < rows.length; i++) {
      const [lbl, val, delta] = rows[i];
      const r = w.addStack();
      r.centerAlignContent();
      const l = r.addText(lbl);
      l.font = Font.boldSystemFont(8.5);
      l.textColor = new Color("#8E95A5");
      l.lineLimit = 1;
      r.addSpacer();
      const v = r.addText(val);
      v.font = Font.boldMonospacedSystemFont(11.5);
      v.textColor = Color.white();
      v.lineLimit = 1;
      v.minimumScaleFactor = 0.72;
      r.addSpacer(4);
      const p = r.addText(delta.text);
      p.font = Font.boldMonospacedSystemFont(9);
      p.textColor = new Color(delta.color);
      p.lineLimit = 1;
      if (i < rows.length - 1) w.addSpacer(7);
    }

    w.addSpacer();
    const advBox = w.addStack();
    advBox.backgroundColor = new Color("#FFFFFF", 0.06);
    advBox.borderColor = new Color("#64B5FF", 0.22);
    advBox.borderWidth = 0.75;
    advBox.cornerRadius = 8;
    advBox.setPadding(5, 8, 5, 8);
    const adv = advBox.addText(adviceText);
    adv.font = Font.mediumSystemFont(8.5);
    adv.textColor = new Color("#93C5FD");
    adv.lineLimit = 2;
    return w;
  }

  // MEDIUM (4x2) & LARGE (4x4) — Nuevo estilo pulido: Hero con sparkline real + Conviene / Evita editorial
  const isLarge = family === "large" || family === "extraLarge";
  w.setPadding(isLarge ? 16 : 12, isLarge ? 16 : 14, isLarge ? 16 : 12, isLarge ? 16 : 14);

  const dirRate = (from, to, snap) => {
    if (!snap) return 0;
    if (from === "EUR" && to === "USD") return snap.eurUsd || 0;
    if (from === "USD" && to === "EUR") return snap.eurUsd > 0 ? 1 / snap.eurUsd : 0;
    if (from === "EUR" && to === "PEN") return snap.eurPen || 0;
    if (from === "PEN" && to === "EUR") return snap.eurPen > 0 ? 1 / snap.eurPen : 0;
    if (from === "USD" && to === "PEN") return snap.usdPen || 0;
    if (from === "PEN" && to === "USD") return snap.usdPen > 0 ? 1 / snap.usdPen : 0;
    return 0;
  };
  const allDirs = [
    ["PEN", "EUR"], ["PEN", "USD"], ["USD", "EUR"],
    ["EUR", "PEN"], ["USD", "PEN"], ["EUR", "USD"],
  ].map(([from, to]) => {
    const d = calcDelta(dirRate(from, to, now), dirRate(from, to, ref));
    const lbl = (c) => (c === "USD" ? "USDC" : c);
    return { pair: `${lbl(from)}→${lbl(to)}`, pct: d.pct, text: d.text, valid: d.valid };
  }).filter((x) => x.valid);

  const goodDirs = allDirs.filter((d) => d.pct >= 0.15).sort((a, b) => b.pct - a.pct).slice(0, isLarge ? 3 : 2);
  const avoidDirs = allDirs.filter((d) => d.pct <= -0.15).sort((a, b) => a.pct - b.pct).slice(0, isLarge ? 3 : 2);

  // Header
  const head = w.addStack();
  head.centerAlignContent();
  const dot = head.addText("● ");
  dot.font = Font.systemFont(8.5);
  dot.textColor = new Color("#0A84FF");
  const title = head.addText(`RADAR FX · ${winLabel}`);
  title.font = Font.boldSystemFont(isLarge ? 10.5 : 9.5);
  title.textColor = new Color("#D1D6E2");
  head.addSpacer();
  const ratesMini = head.addText(
    `${now.usdPen > 0 ? `1$=${now.usdPen.toFixed(2)}S/` : ""} · ${now.eurPen > 0 ? `1€=${now.eurPen.toFixed(2)}S/` : ""} · ${timeStr}`
  );
  ratesMini.font = Font.mediumMonospacedSystemFont(isLarge ? 9 : 8);
  ratesMini.textColor = new Color("#8E95A5");

  w.addSpacer(isLarge ? 10 : 5);

  // Hero EUR/USD con sparkline real detrás (estilo gemelo a la app)
  const sparkPts = Array.isArray(ref?.seriesEurUsd) && ref.seriesEurUsd.length >= 2
    ? [...ref.seriesEurUsd, now.eurUsd]
    : (ref?.eurUsd > 0 && now.eurUsd > 0 ? [ref.eurUsd, now.eurUsd] : []);

  const heroBox = w.addStack();
  heroBox.layoutVertically();
  heroBox.centerAlignContent();
  if (sparkPts.length >= 2) {
    heroBox.backgroundImage = drawFxSparkline(sparkPts, dEurUsd.pct >= 0, 316, isLarge ? 96 : 56);
  }
  heroBox.setPadding(isLarge ? 10 : 4, 6, isLarge ? 10 : 4, 6);

  const heroRow = heroBox.addStack();
  heroRow.centerAlignContent();
  heroRow.addSpacer();
  const heroNum = heroRow.addText(now.eurUsd > 0 ? `${now.eurUsd.toFixed(4).replace(".", ",")} $` : "—");
  heroNum.font = Font.boldRoundedSystemFont(isLarge ? 38 : 26);
  heroNum.textColor = Color.white();
  heroNum.lineLimit = 1;
  heroRow.addSpacer(8);
  const pillWrap = heroRow.addStack();
  pillWrap.backgroundColor = new Color(dEurUsd.pct >= 0.25 ? "#122B1E" : dEurUsd.pct <= -0.25 ? "#2B1419" : "#1C2333", 0.92);
  pillWrap.cornerRadius = 999;
  pillWrap.setPadding(3, 8, 3, 8);
  const pillTxt = pillWrap.addText(`${dEurUsd.pct >= 0 ? "▲" : "▼"} ${dEurUsd.text} · ${pairTag(dEurUsd, "Euro fuerte", "Euro débil")}`);
  pillTxt.font = Font.boldSystemFont(isLarge ? 10 : 8.5);
  pillTxt.textColor = new Color(dEurUsd.pct >= 0.25 ? "#4ADE80" : dEurUsd.pct <= -0.25 ? "#FF6961" : "#D1D6E2");
  pillTxt.lineLimit = 1;
  heroRow.addSpacer();

  w.addSpacer(isLarge ? 12 : 6);

  // Editorial 2-column Conviene / Evita (sin box-soup)
  const splitRow = w.addStack();
  splitRow.layoutHorizontally();

  const leftCol = splitRow.addStack();
  leftCol.layoutVertically();
  const lHead = leftCol.addText("● CONVIENE HOY");
  lHead.font = Font.boldSystemFont(isLarge ? 9.5 : 8);
  lHead.textColor = new Color("#30D158");
  leftCol.addSpacer(isLarge ? 6 : 3);
  if (goodDirs.length) {
    goodDirs.forEach((d, idx) => {
      const r = leftCol.addStack();
      r.centerAlignContent();
      const pT = r.addText(d.pair);
      pT.font = Font.boldMonospacedSystemFont(isLarge ? 12 : 10);
      pT.textColor = Color.white();
      r.addSpacer();
      const vT = r.addText(d.text);
      vT.font = Font.boldMonospacedSystemFont(isLarge ? 12 : 10);
      vT.textColor = new Color("#30D158");
      if (idx < goodDirs.length - 1) leftCol.addSpacer(isLarge ? 5 : 2.5);
    });
  } else {
    const nt = leftCol.addText("Mercado estable");
    nt.font = Font.systemFont(9.5);
    nt.textColor = new Color("#8E95A5");
  }

  splitRow.addSpacer(12);

  const rightCol = splitRow.addStack();
  rightCol.layoutVertically();
  const rHead = rightCol.addText("● EVITA / +MARGEN");
  rHead.font = Font.boldSystemFont(isLarge ? 9.5 : 8);
  rHead.textColor = new Color("#FF453A");
  rightCol.addSpacer(isLarge ? 6 : 3);
  if (avoidDirs.length) {
    avoidDirs.forEach((d, idx) => {
      const r = rightCol.addStack();
      r.centerAlignContent();
      const pT = r.addText(d.pair);
      pT.font = Font.boldMonospacedSystemFont(isLarge ? 12 : 10);
      pT.textColor = Color.white();
      r.addSpacer();
      const vT = r.addText(d.text);
      vT.font = Font.boldMonospacedSystemFont(isLarge ? 12 : 10);
      vT.textColor = new Color("#FF453A");
      if (idx < avoidDirs.length - 1) rightCol.addSpacer(isLarge ? 5 : 2.5);
    });
  } else {
    const nt = rightCol.addText("Sin alertas");
    nt.font = Font.systemFont(9.5);
    nt.textColor = new Color("#8E95A5");
  }

  if (isLarge && now.eurUsd > 0 && now.eurPen > 0) {
    w.addSpacer(14);
    const refStrip = w.addStack();
    refStrip.backgroundColor = new Color("#FFFFFF", 0.055);
    refStrip.cornerRadius = 14;
    refStrip.setPadding(10, 12, 10, 12);
    refStrip.centerAlignContent();
    const s1 = refStrip.addText(`1.000 USDC → ${(1000 / now.eurUsd).toFixed(0)} €`);
    s1.font = Font.boldMonospacedSystemFont(11);
    s1.textColor = new Color("#30D158");
    refStrip.addSpacer();
    const s2 = refStrip.addText(`S/. 1.000 → ${(1000 / now.eurPen).toFixed(0)} € · ${(1000 / now.usdPen).toFixed(0)} $`);
    s2.font = Font.boldMonospacedSystemFont(11);
    s2.textColor = new Color("#64B5FF");
  }

  return w;
}

async function runCapitalWidget(overrideConfig = {}) {
  const widgetUrl = overrideConfig.endpoint || DEFAULT_WIDGET_URL;
  let widgetToken = String(overrideConfig.token || "").trim();
  if (!widgetToken || widgetToken === "PEGA_TU_TOKEN_AQUI") {
    try {
      if (typeof Keychain !== "undefined" && Keychain.contains("CAPITAL_LEDGER_WIDGET_TOKEN")) {
        widgetToken = String(Keychain.get("CAPITAL_LEDGER_WIDGET_TOKEN") || "").trim();
      }
    } catch (_) {}
  }
  if (!widgetToken) widgetToken = DEFAULT_WIDGET_TOKEN;

  const family = getWidgetFamily();
  const isLockScreen =
    family === "accessoryCircular" ||
    family === "accessoryRectangular" ||
    family === "accessoryInline";
  const mode = getWidgetMode(overrideConfig);
  const tapUrl = buildRefreshUrl(mode, family);

  if (mode.type === "fx") {
    const fxData = await fetchFxRadarForWidget();
    const fxWidget = buildFxRadarWidget(fxData, mode, family, tapUrl);
    fxWidget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
    Script.setWidget(fxWidget);
    if (!config.runsInWidget) {
      if (family === "small") await fxWidget.presentSmall();
      else if (family === "large") await fxWidget.presentLarge();
      else if (family === "extraLarge") await fxWidget.presentExtraLarge();
      else await fxWidget.presentMedium();
    }
    Script.complete();
    return;
  }

  const needsBankLogos =
    !isLockScreen &&
    (mode.type === "banks" || family === "large" || family === "extraLarge");

  const { data, cached, errorReason } = await fetchWidgetData(widgetUrl, widgetToken);
  if (data && needsBankLogos) {
    await preloadBankLogos(getAllAccounts(data));
  }

  const widget = buildWidget(data, cached, tapUrl, overrideConfig, errorReason);
  widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  Script.setWidget(widget);
  if (!config.runsInWidget) {
    if (family === "small") await widget.presentSmall();
    else if (family === "large") await widget.presentLarge();
    else if (family === "extraLarge") await widget.presentExtraLarge();
    else await widget.presentMedium();
  }
  Script.complete();
}

if (typeof __CAPITAL_LOADER__ === "undefined") {
  runCapitalWidget({});
}

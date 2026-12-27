// ============================================================================
// Capital & Ledger — iOS & iPadOS Home Screen / Lock Screen Widget (Scriptable)
// ============================================================================
// Modos via campo "Parameter" al editar el widget en Scriptable:
// - (vacío)           -> Widget principal de Capital & Ledger
// - "bancos"          -> Widget de todos los bancos (Euros y Soles separados)
// - "espana" / "eur"  -> Widget solo Banco España (EUR)
// - "peru"   / "pen"  -> Widget solo Banco Perú (S/.)
// ============================================================================

const DEFAULT_WIDGET_URL = "https://twslpgpawqrxpadrrshb.supabase.co/functions/v1/capital-widget";
const DEFAULT_WIDGET_TOKEN = "PEGA_TU_TOKEN_AQUI";
const DEFAULT_APP_URL = "https://manuel11val.github.io/capital-ledger/";

const BANK_CUSTOM_LOGOS = {
  "BCP": "https://joseolaya.com/wp-content/uploads/2022/01/bcp-logo.png",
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
  "BCP":        { bg: "#002A8D", fg: "#FF7800", txt: "B" },
  "Interbank":  { bg: "#009B3A", fg: "#FFFFFF", txt: "IB" },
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
    const filePath = fm.joinPath(cacheDir, `cl_bank_logo_v2_${safe}.png`);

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
        req.timeoutInterval = 4;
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

  const s = size * 2;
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
  if (!p) return { type: "capital", tall: false };
  if (p === "alto" || p === "tall" || p === "full" || p === "xl") {
    return { type: "capital", tall: true };
  }
  if (p === "es" || p === "eur" || p === "euro" || p === "espana" || p === "bancos es" || p === "banco espana") {
    return { type: "banks", filter: "es", title: "BANCOS ESPAÑA" };
  }
  if (p === "pe" || p === "pen" || p === "peru" || p === "soles" || p === "bancos pe" || p === "banco peru") {
    return { type: "banks", filter: "pe", title: "BANCOS PERÚ" };
  }
  if (p.includes("banco") || p.includes("bank") || p === "todos" || p === "all") {
    return { type: "banks", filter: "all", title: "BANCOS" };
  }
  return { type: "capital", tall: false };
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

function drawSparkline(points, isPositive, width = 320, height = 84, subtle = false) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  if (!Array.isArray(points) || points.length < 2) return dc.getImage();

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);
  const padX = subtle ? 6 : 8;
  const padTop = subtle ? Math.round(height * 0.22) : 7;
  const padBottom = subtle ? Math.round(height * 0.14) : 8;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = points.map((v, i) => {
    const x = padX + (i / (points.length - 1)) * usableW;
    const y = padTop + usableH - ((v - min) / span) * usableH;
    return new Point(x, y);
  });

  const hex = isPositive ? "#30D158" : "#FF453A";
  const strokeColor = new Color(hex, subtle ? 0.34 : 0.95);

  const area = new Path();
  area.move(new Point(coords[0].x, height));
  area.addLine(coords[0]);
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const midX = (prev.x + curr.x) / 2;
    area.addCurve(curr, new Point(midX, prev.y), new Point(midX, curr.y));
  }
  area.addLine(new Point(coords[coords.length - 1].x, height));
  area.closeSubpath();
  dc.addPath(area);
  dc.setFillColor(new Color(hex, subtle ? 0.065 : 0.09));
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
  dc.setLineWidth(subtle ? 2.2 : 2.6);
  dc.strokePath();

  if (!subtle) {
    const last = coords[coords.length - 1];
    dc.setFillColor(new Color(hex, 0.25));
    dc.fillEllipse(new Rect(last.x - 6, last.y - 6, 12, 12));
    dc.setFillColor(strokeColor);
    dc.fillEllipse(new Rect(last.x - 3, last.y - 3, 6, 6));
  }

  return dc.getImage();
}

function addHeroWithSparklineBehind(parent, data, profit, isPos, opts = {}) {
  const profitHex = isPos ? "#30D158" : "#FF453A";
  const profitColor = new Color(profitHex);
  const wPt = opts.width || 310;
  const hPt = opts.height || 82;

  const box = parent.addStack();
  box.layoutVertically();
  box.centerAlignContent();
  box.cornerRadius = opts.radius || 14;
  box.setPadding(opts.padV ?? 10, 8, opts.padV ?? 10, 8);
  box.backgroundImage = drawSparkline(data.sparkline || [], isPos, wPt * 2, hPt * 2, true);
  if (opts.fixedSize) {
    box.size = new Size(wPt, hPt);
  }

  // Centered big balance
  const valRow = box.addStack();
  valRow.addSpacer();
  const bigVal = valRow.addText(formatEUR(data.capital_total));
  bigVal.font = Font.boldRoundedSystemFont(opts.valSize || 34);
  bigVal.textColor = Color.white();
  bigVal.minimumScaleFactor = 0.7;
  bigVal.lineLimit = 1;
  valRow.addSpacer();

  box.addSpacer(5);

  // Centered Profit pill
  const pillRow = box.addStack();
  pillRow.addSpacer();
  const pill = pillRow.addStack();
  pill.backgroundColor = new Color(profitHex, 0.18);
  pill.cornerRadius = 9;
  pill.setPadding(3, 10, 3, 10);
  const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
  pTxt.font = Font.boldSystemFont(opts.pillSize || 11);
  pTxt.textColor = profitColor;
  pTxt.lineLimit = 1;
  pillRow.addSpacer();

  return box;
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

  if (opts.height) card.addSpacer();

  return card;
}

function addBankRow(parent, acc, opts = {}) {
  const row = parent.addStack();
  row.centerAlignContent();
  if (opts.pillBg) {
    row.backgroundColor = new Color("#FFFFFF", 0.055);
    row.cornerRadius = opts.radius || 8;
    row.setPadding(opts.padV ?? 4, opts.padH ?? 8, opts.padV ?? 4, opts.padH ?? 8);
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

  const name = row.addText(String(acc.name || ""));
  name.font = Font.semiboldSystemFont(opts.fontSize || 11);
  name.textColor = new Color("#E5E9F2");
  name.lineLimit = 1;
  name.minimumScaleFactor = 0.72;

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
    addBankRow(c1, acc, opts);
  });

  if (rightItems.length > 0) {
    grid.addSpacer(gapX);
    const c2 = grid.addStack();
    c2.layoutVertically();
    rightItems.forEach((acc, i) => {
      if (i > 0) c2.addSpacer(gapY);
      addBankRow(c2, acc, opts);
    });
  }
  return grid;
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

    addTwoColBankGrid(panel, eurAccounts, {
      fontSize: opts.fontSize || 10.5,
      iconSize: opts.iconSize || 14,
      iconGap: opts.iconGap ?? 5,
      gapX: opts.gapX ?? 10,
      gapY: opts.gapY ?? 5,
      compact: opts.compact !== false,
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
    const pTot = pHead.addText(`S/. ${formatNum(totalPen, 2)}`);
    pTot.font = Font.boldMonospacedSystemFont(opts.headSize || 8.5);
    pTot.textColor = new Color("#FFD180");

    panel.addSpacer(opts.headGap ?? 6);

    addTwoColBankGrid(panel, penAccounts, {
      fontSize: opts.fontSize || 10.5,
      iconSize: opts.iconSize || 14,
      iconGap: opts.iconGap ?? 5,
      gapX: opts.gapX ?? 10,
      gapY: opts.gapY ?? 5,
      compact: false,
    });
  }

  return panel;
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
  const eurAccounts = allAccounts.filter((a) => a.group === "es" || a.currency === "EUR");
  const penAccounts = allAccounts.filter((a) => a.group === "pe" || a.currency === "PEN");

  const filtered =
    mode.filter === "es"
      ? eurAccounts
      : mode.filter === "pe"
      ? penAccounts
      : allAccounts;

  const totalEur = eurAccounts.reduce((acc, a) => acc + Number(a.eur || 0), 0);
  const totalPen = penAccounts.reduce((acc, a) => acc + Number(a.amount || 0), 0);
  const filteredEur = filtered.reduce((acc, a) => acc + Number(a.eur || 0), 0);
  const headerTotal =
    mode.filter === "pe"
      ? `S/. ${formatNum(totalPen, 2)}`
      : mode.filter === "es"
      ? formatEUR(totalEur)
      : formatEUR(filteredEur);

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

    filtered.slice(0, 4).forEach((acc, i) => {
      if (i > 0) w.addSpacer(5);
      addBankRow(w, acc, { fontSize: 10.5, iconSize: 14, compact: true });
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
    fv.textColor = mode.filter === "pe" ? new Color("#FFD180") : new Color("#64B5FF");
    fv.lineLimit = 1;
    fv.minimumScaleFactor = 0.75;
    return w;
  }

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
    tot.textColor = mode.filter === "pe" ? new Color("#FFD180") : new Color("#64B5FF");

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

        const cHead = card.addStack();
        cHead.centerAlignContent();
        const cIcon = cHead.addImage(getBankIcon(acc.name, 16));
        cIcon.imageSize = new Size(16, 16);
        cIcon.cornerRadius = 4;
        cHead.addSpacer(6);
        const nm = cHead.addText(acc.name);
        nm.font = Font.boldSystemFont(11);
        nm.textColor = new Color("#E5E9F2");

        card.addSpacer(6);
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
      const fx = w.addText(`≈ ${formatEUR(filteredEur)}  ·  1€ = ${Number(data.fx?.PEN || 3.73).toFixed(2)} S/.  ·  ${timeStr}`);
      fx.font = Font.mediumMonospacedSystemFont(9);
      fx.textColor = new Color("#6E7687");
      return w;
    }

    addTwoColBankGrid(w, filtered.slice(0, 8), {
      fontSize: 10.5,
      iconSize: 14,
      gapX: 8,
      gapY: 5,
      pillBg: true,
      padV: 4,
      padH: 7,
      radius: 8,
    });
    return w;
  }

  const isXL = family === "extraLarge";
  w.setPadding(isXL ? 18 : 15, isXL ? 20 : 15, isXL ? 18 : 15, isXL ? 20 : 15);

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
  tot.font = Font.boldRoundedSystemFont(11);
  tot.textColor = mode.filter === "pe" ? new Color("#FFD180") : new Color("#64B5FF");

  w.addSpacer(10);

  if (mode.filter === "all") {
    addSplitBanksPanel(w, eurAccounts, penAccounts, totalEur, totalPen, {
      radius: isXL ? 14 : 12,
      padV: isXL ? 12 : 10,
      padH: isXL ? 14 : 11,
      headSize: isXL ? 9 : 8.5,
      fontSize: isXL ? 12.5 : 11,
      iconSize: isXL ? 16 : 14,
      gapX: isXL ? 16 : 10,
      gapY: isXL ? 8 : 6,
      sectionGap: isXL ? 10 : 8,
      compact: false,
    });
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
  if (tapUrl) {
    w.url = tapUrl;
  }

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

    const sValRow = w.addStack();
    sValRow.addSpacer();
    const totalTxt = sValRow.addText(formatEUR(data.capital_total));
    totalTxt.font = Font.boldRoundedSystemFont(22);
    totalTxt.textColor = Color.white();
    totalTxt.minimumScaleFactor = 0.72;
    totalTxt.lineLimit = 1;
    totalTxt.centerAlignText();
    sValRow.addSpacer();

    w.addSpacer(5);

    const sPillRow = w.addStack();
    sPillRow.addSpacer();
    const pill = sPillRow.addStack();
    pill.backgroundColor = new Color(profitHex, 0.16);
    pill.cornerRadius = 8;
    pill.setPadding(3, 8, 3, 8);
    const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
    pTxt.font = Font.boldSystemFont(10);
    pTxt.textColor = profitColor;
    pTxt.lineLimit = 1;
    pTxt.minimumScaleFactor = 0.8;
    sPillRow.addSpacer();

    w.addSpacer();

    const foot = w.addStack();
    foot.layoutVertically();
    foot.backgroundColor = new Color("#FFFFFF", 0.06);
    foot.cornerRadius = 10;
    foot.setPadding(6, 9, 6, 9);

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

    const mValRow = leftCol.addStack();
    mValRow.addSpacer();
    const bigVal = mValRow.addText(formatEUR(data.capital_total));
    bigVal.font = Font.boldRoundedSystemFont(28);
    bigVal.textColor = Color.white();
    bigVal.minimumScaleFactor = 0.68;
    bigVal.lineLimit = 1;
    bigVal.centerAlignText();
    mValRow.addSpacer();

    leftCol.addSpacer(6);

    const mPillRow = leftCol.addStack();
    mPillRow.addSpacer();
    const pill = mPillRow.addStack();
    pill.backgroundColor = new Color(profitHex, 0.16);
    pill.cornerRadius = 9;
    pill.setPadding(4, 9, 4, 9);
    const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
    pTxt.font = Font.boldSystemFont(11);
    pTxt.textColor = profitColor;
    pTxt.lineLimit = 1;
    mPillRow.addSpacer();

    leftCol.addSpacer();

    const mFxRow = leftCol.addStack();
    mFxRow.addSpacer();
    const fxLine = mFxRow.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
    fxLine.font = Font.mediumMonospacedSystemFont(9);
    fxLine.textColor = new Color("#6E7687");
    fxLine.lineLimit = 1;
    fxLine.minimumScaleFactor = 0.8;
    mFxRow.addSpacer();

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

  // HOME SCREEN: EXTRA LARGE (iPad — 3 columnas a altura completa + botones rápidos)
  if (family === "extraLarge") {
    const colH = 296;
    const baseAppUrl = (overrideConfig && overrideConfig.appUrl) || DEFAULT_APP_URL;
    const syncRunUrl = typeof URLScheme !== "undefined" ? URLScheme.forRunningScript() : null;
    w.setPadding(16, 20, 16, 20);

    const mainRow = w.addStack();
    mainRow.layoutHorizontally();
    mainRow.centerAlignContent();

    // COL 1: Header arriba, Saldo + Hoy + Botones rápidos centrados, FX abajo
    const leftCol = mainRow.addStack();
    leftCol.layoutVertically();
    leftCol.size = new Size(222, colH);

    const head = leftCol.addStack();
    head.centerAlignContent();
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

    leftCol.addSpacer();

    const xlValRow = leftCol.addStack();
    xlValRow.addSpacer();
    const bigVal = xlValRow.addText(formatEUR(data.capital_total));
    bigVal.font = Font.boldRoundedSystemFont(36);
    bigVal.textColor = Color.white();
    bigVal.minimumScaleFactor = 0.72;
    bigVal.lineLimit = 1;
    bigVal.centerAlignText();
    xlValRow.addSpacer();

    leftCol.addSpacer(8);

    const xlPillRow = leftCol.addStack();
    xlPillRow.addSpacer();
    const pill = xlPillRow.addStack();
    pill.backgroundColor = new Color(profitHex, 0.16);
    pill.cornerRadius = 10;
    pill.setPadding(5, 11, 5, 11);
    const pTxt = pill.addText(`Hoy ${formatEUR(profit, true)}`);
    pTxt.font = Font.boldSystemFont(12.5);
    pTxt.textColor = profitColor;
    pTxt.lineLimit = 1;
    xlPillRow.addSpacer();

    leftCol.addSpacer(14);

    // Quick Action Buttons Row (+ Gasto | ↻ Sync)
    const btnRow = leftCol.addStack();
    btnRow.addSpacer();

    const addBtn = btnRow.addStack();
    addBtn.backgroundColor = new Color("#0A84FF", 0.22);
    addBtn.borderColor = new Color("#0A84FF", 0.45);
    addBtn.borderWidth = 1;
    addBtn.cornerRadius = 11;
    addBtn.setPadding(6, 12, 6, 12);
    addBtn.centerAlignContent();
    addBtn.url = `${baseAppUrl}?tab=personal&quick=expense`;
    const addTxt = addBtn.addText("+ Gasto");
    addTxt.font = Font.boldSystemFont(11.5);
    addTxt.textColor = new Color("#64B5FF");

    btnRow.addSpacer(8);

    const syncBtn = btnRow.addStack();
    syncBtn.backgroundColor = new Color("#FFFFFF", 0.08);
    syncBtn.borderColor = new Color("#FFFFFF", 0.14);
    syncBtn.borderWidth = 1;
    syncBtn.cornerRadius = 11;
    syncBtn.setPadding(6, 12, 6, 12);
    syncBtn.centerAlignContent();
    if (syncRunUrl) syncBtn.url = syncRunUrl;
    const syncTxt = syncBtn.addText("↻ Sync");
    syncTxt.font = Font.semiboldSystemFont(11.5);
    syncTxt.textColor = new Color("#E5E9F2");

    btnRow.addSpacer();

    leftCol.addSpacer();

    const xlFxRow = leftCol.addStack();
    xlFxRow.addSpacer();
    const fxFoot = xlFxRow.addText(`1€ = ${fxPen} S/. · ${fxUsd} $`);
    fxFoot.font = Font.mediumMonospacedSystemFont(9.5);
    fxFoot.textColor = new Color("#6E7687");
    xlFxRow.addSpacer();

    mainRow.addSpacer();

    // COL 2: EUROS + SOLES a altura completa (colH)
    addSplitBanksPanel(mainRow, eurAccounts.slice(0, 12), penAccounts, totalEur, totalPen, {
      width: 326,
      height: colH,
      flexSplit: true,
      radius: 16,
      padV: 14,
      padH: 14,
      headSize: 9,
      headGap: 8,
      fontSize: 11.5,
      iconSize: 18,
      iconGap: 6,
      gapX: 12,
      gapY: 11,
      sectionGap: 10,
      compact: true,
    });

    mainRow.addSpacer();

    // COL 3: 3 tarjetas apiladas con acceso directo a cada pestaña
    const rightCol = mainRow.addStack();
    rightCol.layoutVertically();
    rightCol.size = new Size(148, colH);
    const cardOpts = {
      width: 148,
      height: 90,
      radius: 14,
      padV: 12,
      padH: 12,
      labelSize: 8.5,
      valSize: 17,
    };

    addGlassMetricCard(rightCol, "PERSONAL", formatEUR(data.disponible_personal), "#64B5FF", {
      ...cardOpts,
      url: `${baseAppUrl}?tab=personal`,
    });
    rightCol.addSpacer(13);
    addGlassMetricCard(rightCol, "LÍMITE / DÍA", formatEUR(data.limite_diario), "#30D158", {
      ...cardOpts,
      url: `${baseAppUrl}?tab=personal`,
    });
    rightCol.addSpacer(13);
    addGlassMetricCard(rightCol, "POR COBRAR", formatEUR(data.por_cobrar), "#FFB340", {
      ...cardOpts,
      url: `${baseAppUrl}?tab=prestamos`,
    });

    return w;
  }

  // HOME SCREEN: LARGE (4x4 normal | 4x6 con Parameter: "alto")
  const isTall = !!mode.tall;
  w.setPadding(isTall ? 18 : 14, 15, isTall ? 18 : 14, 15);

  const head = w.addStack();
  head.centerAlignContent();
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

  // Hero centrado con número bien grande y sparkline detrás
  addHeroWithSparklineBehind(w, data, profit, isPos, {
    width: 316,
    height: isTall ? 116 : 84,
    valSize: isTall ? 42 : 38,
    pillSize: isTall ? 12.5 : 11.5,
    padV: isTall ? 14 : 7,
  });

  w.addSpacer(isTall ? 14 : 8);

  // Panel EUROS + SOLES con logos reales
  addSplitBanksPanel(w, eurAccounts.slice(0, 12), penAccounts, totalEur, totalPen, {
    radius: 13,
    padV: isTall ? 14 : 9,
    padH: isTall ? 13 : 11,
    headSize: isTall ? 9 : 8,
    headGap: isTall ? 8 : 5,
    fontSize: isTall ? 11.5 : 10.5,
    iconSize: isTall ? 18 : 15,
    iconGap: isTall ? 6 : 5,
    gapX: isTall ? 12 : 10,
    gapY: isTall ? 10 : 5,
    sectionGap: isTall ? 12 : 7,
    compact: !isTall,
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
    valSize: isTall ? 14 : 13,
  };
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

  const tapToOpen = overrideConfig.tapToOpen === true;
  let tapUrl = null;
  if (tapToOpen) {
    tapUrl = openInFullscreen && typeof URLScheme !== "undefined"
      ? `${URLScheme.forRunningScript()}?action=open`
      : appUrl;
  }

  const { data, cached } = await fetchWidgetData(widgetUrl, widgetToken);
  if (data) {
    await preloadBankLogos(getAllAccounts(data));
  }

  const widget = buildWidget(data, cached, tapUrl, overrideConfig);
  widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  Script.setWidget(widget);
  if (!config.runsInWidget) {
    await widget.presentLarge();
  }
  Script.complete();
}

if (typeof __CAPITAL_LOADER__ === "undefined") {
  runCapitalWidget({});
}

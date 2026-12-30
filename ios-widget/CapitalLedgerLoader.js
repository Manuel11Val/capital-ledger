// ============================================================================
// Capital & Ledger — Auto-updating Widget Loader (Scriptable)
// ============================================================================
// Pega este código UNA SOLA VEZ en Scriptable.
// Recomendado: guarda tu token en Keychain (el loader lo migra automáticamente
// desde WIDGET_TOKEN al Keychain local de iOS si lo configuras una vez).
// Tanto los datos (Supabase) como el diseño (GitHub) se actualizan solos.
// ============================================================================

const WIDGET_TOKEN = "PEGA_TU_TOKEN_AQUI";
const KEYCHAIN_TOKEN_KEY = "CAPITAL_LEDGER_WIDGET_TOKEN";
const OPEN_IN_FULLSCREEN = true;
const TAP_TO_OPEN = true;
const CODE_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // Refresca código cada 6h (o inmediato al ejecutar en app)
const APP_URL = "https://manuel11val.github.io/capital-ledger/";
const URLS = [
  "https://raw.githubusercontent.com/Manuel11Val/capital-ledger/main/ios-widget/CapitalLedgerWidget.js",
  "https://manuel11val.github.io/capital-ledger/ios-widget/CapitalLedgerWidget.js"
];

function resolveWidgetToken() {
  const inline = String(WIDGET_TOKEN || "").trim();
  const hasInline = inline && inline !== "PEGA_TU_TOKEN_AQUI";
  try {
    if (typeof Keychain !== "undefined") {
      if (hasInline) {
        if (!Keychain.contains(KEYCHAIN_TOKEN_KEY) || Keychain.get(KEYCHAIN_TOKEN_KEY) !== inline) {
          Keychain.set(KEYCHAIN_TOKEN_KEY, inline);
        }
        return inline;
      }
      if (Keychain.contains(KEYCHAIN_TOKEN_KEY)) {
        return String(Keychain.get(KEYCHAIN_TOKEN_KEY) || "").trim();
      }
    }
  } catch (_) {}
  return inline;
}

function renderLoaderError(msg) {
  const w = new ListWidget();
  const fam = config.widgetFamily || "medium";
  if (fam === "accessoryInline") {
    const t = w.addText("Capital · Error");
    t.font = Font.mediumSystemFont(12);
    return w;
  }
  if (fam === "accessoryCircular") {
    w.setPadding(4, 4, 4, 4);
    const t = w.addText("!");
    t.font = Font.boldSystemFont(16);
    t.centerAlignText();
    return w;
  }
  w.backgroundColor = new Color("#0B0F1A");
  w.setPadding(12, 12, 12, 12);
  const t = w.addText("Capital & Ledger");
  t.font = Font.boldSystemFont(13);
  t.textColor = Color.white();
  w.addSpacer(4);
  const s = w.addText("Error: " + String(msg || "sin conexión").slice(0, 80));
  s.font = Font.systemFont(10);
  s.textColor = new Color("#FF453A");
  s.lineLimit = 3;
  return w;
}

(async () => {
  try {
    if (typeof args !== "undefined" && args.queryParameters && args.queryParameters.action === "open") {
      const wv = new WebView();
      await wv.loadURL(APP_URL);
      await wv.present(true);
      Script.complete();
      return;
    }

    const fm = FileManager.local();
    const codePath = fm.joinPath(fm.cacheDirectory(), "capital_ledger_widget_code.js");
    const metaPath = fm.joinPath(fm.cacheDirectory(), "capital_ledger_widget_code.meta.json");

    let cachedCode = "";
    let cacheFresh = false;
    if (fm.fileExists(codePath)) {
      try {
        const raw = fm.readString(codePath);
        if (raw && raw.length > 5000 && raw.indexOf("async function runCapitalWidget") !== -1) {
          cachedCode = raw;
        }
      } catch (_) {}
    }
    if (cachedCode && config.runsInWidget && fm.fileExists(metaPath)) {
      try {
        const meta = JSON.parse(fm.readString(metaPath));
        if (meta && Number.isFinite(meta.fetchedAt) && (Date.now() - meta.fetchedAt) < CODE_CACHE_TTL_MS) {
          cacheFresh = true;
        }
      } catch (_) {}
    }

    let code = cacheFresh ? cachedCode : "";
    let lastErr = "";

    if (!code) {
      for (let i = 0; i < URLS.length; i++) {
        try {
          const cleanUrl = URLS[i].replace(/\s+/g, "") + "?t=" + Math.floor(Date.now() / 60000);
          const req = new Request(cleanUrl);
          req.timeoutInterval = 5;
          const fetched = await req.loadString();
          if (
            fetched &&
            fetched.length > 5000 &&
            fetched.length < 300000 &&
            fetched.indexOf("async function runCapitalWidget") !== -1 &&
            fetched.indexOf("DEFAULT_WIDGET_URL") !== -1
          ) {
            code = fetched;
            try {
              fm.writeString(codePath, code);
              fm.writeString(metaPath, JSON.stringify({ fetchedAt: Date.now() }));
            } catch (_) {}
            break;
          } else {
            lastErr = "Respuesta inválida";
          }
        } catch (e) {
          lastErr = String(e.message || e);
        }
      }
    }

    if (!code && cachedCode) {
      code = cachedCode;
    }

    if (!code) {
      const w = renderLoaderError(lastErr || "sin conexión");
      if (config.runsInWidget) Script.setWidget(w);
      else await w.presentMedium();
      Script.complete();
      return;
    }

    const getRunner = new Function("__CAPITAL_LOADER__", code + "\nreturn runCapitalWidget;");
    const runCapitalWidget = getRunner(true);
    await runCapitalWidget({
      token: resolveWidgetToken(),
      appUrl: APP_URL,
      openInFullscreen: OPEN_IN_FULLSCREEN,
      tapToOpen: TAP_TO_OPEN
    });
  } catch (err) {
    const w = renderLoaderError(err && err.message ? err.message : String(err));
    if (config.runsInWidget) Script.setWidget(w);
    else await w.presentMedium();
    Script.complete();
  }
})();

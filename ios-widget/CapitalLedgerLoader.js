// ============================================================================
// Capital & Ledger — Auto-updating Widget Loader (Scriptable)
// ============================================================================
// Pega este código UNA SOLA VEZ en Scriptable y pon tu token en WIDGET_TOKEN.
// Tanto los datos (Supabase) como el diseño visual (GitHub) se actualizarán
// automáticamente sin volver a editar el script.
// ============================================================================

const WIDGET_TOKEN = "PEGA_TU_TOKEN_AQUI";
const OPEN_IN_FULLSCREEN = true;
const APP_URL = "https://manuel11val.github.io/capital-ledger/";
const URLS = [
  "https://raw.githubusercontent.com/Manuel11Val/capital-ledger/main/ios-widget/CapitalLedgerWidget.js",
  "https://manuel11val.github.io/capital-ledger/ios-widget/CapitalLedgerWidget.js"
];

(async () => {
  if (typeof args !== "undefined" && args.queryParameters && args.queryParameters.action === "open") {
    const wv = new WebView();
    await wv.loadURL(APP_URL);
    await wv.present(true);
    Script.complete();
    return;
  }

  const fm = FileManager.local();
  const codePath = fm.joinPath(fm.cacheDirectory(), "capital_ledger_widget_code.js");
  let code = "";
  let lastErr = "";

  for (let i = 0; i < URLS.length; i++) {
    try {
      const cleanUrl = URLS[i].replace(/\s+/g, "") + "?t=" + Date.now();
      const req = new Request(cleanUrl);
      req.timeoutInterval = 10;
      const fetched = await req.loadString();
      if (fetched && fetched.indexOf("runCapitalWidget") !== -1) {
        code = fetched;
        fm.writeString(codePath, code);
        break;
      } else {
        lastErr = "Resp invalida";
      }
    } catch (e) {
      lastErr = String(e.message || e);
    }
  }

  if (!code && fm.fileExists(codePath)) {
    code = fm.readString(codePath);
  }

  if (!code) {
    const w = new ListWidget();
    w.backgroundColor = new Color("#0B0F1A");
    const t = w.addText("Capital & Ledger");
    t.font = Font.boldSystemFont(13);
    t.textColor = Color.white();
    const s = w.addText("Error: " + (lastErr || "sin conexion"));
    s.font = Font.systemFont(10);
    s.textColor = new Color("#FF453A");
    if (config.runsInWidget) Script.setWidget(w);
    else await w.presentMedium();
    Script.complete();
    return;
  }

  const getRunner = new Function("__CAPITAL_LOADER__", code + "\nreturn runCapitalWidget;");
  const runCapitalWidget = getRunner(true);
  await runCapitalWidget({
    token: WIDGET_TOKEN,
    appUrl: APP_URL,
    openInFullscreen: OPEN_IN_FULLSCREEN
  });
})();

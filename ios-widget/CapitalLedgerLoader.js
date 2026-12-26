// ============================================================================
// Capital & Ledger — Auto-updating Widget Loader (Scriptable)
// ============================================================================
// Pega este código UNA SOLA VEZ en Scriptable y pon tu token en WIDGET_TOKEN.
// Tanto los datos (Supabase) como el diseño visual (GitHub Pages) se
// actualizarán solos a partir de ahora.
// ============================================================================

const WIDGET_TOKEN = "PEGA_TU_TOKEN_AQUI";
const OPEN_IN_FULLSCREEN = true; // true = pantalla completa sin Safari | false = abrir en Safari
const APP_URL = "https://manuel11val.github.io/capital-ledger/";
const REMOTE_URL = "https://manuel11val.github.io/capital-ledger/ios-widget/CapitalLedgerWidget.js";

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

  try {
    const req = new Request(`${REMOTE_URL}?v=${Math.floor(Date.now() / 300000)}`);
    req.timeoutInterval = 8;
    const fetched = await req.loadString();
    if (fetched && fetched.includes("runCapitalWidget")) {
      code = fetched;
      fm.writeString(codePath, code);
    }
  } catch (_) {}

  if (!code && fm.fileExists(codePath)) {
    code = fm.readString(codePath);
  }

  if (!code) {
    const w = new ListWidget();
    w.backgroundColor = new Color("#0B0F1A");
    const t = w.addText("Capital & Ledger");
    t.font = Font.boldSystemFont(13);
    t.textColor = Color.white();
    const s = w.addText("Sin conexión para descargar el widget.");
    s.font = Font.systemFont(11);
    s.textColor = new Color("#8E95A5");
    if (config.runsInWidget) Script.setWidget(w);
    else await w.presentMedium();
    Script.complete();
    return;
  }

  const getRunner = new Function("__CAPITAL_LOADER__", `${code}\nreturn runCapitalWidget;`);
  const runCapitalWidget = getRunner(true);
  await runCapitalWidget({
    token: WIDGET_TOKEN,
    appUrl: APP_URL,
    openInFullscreen: OPEN_IN_FULLSCREEN,
  });
})();

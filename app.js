/* ============================================================================
 * Capital & Ledger — Cloud Apple Edition (app.js)
 * Classic deferred script (compatible with file:// local open & GitHub Pages).
 * Financial, Supabase sync, and Airtm Smart Movements logic preserved 100%.
 * ============================================================================ */
const __ledgerReadyQueue = [];
function __onLedgerDOMReady(fn) {
  if (typeof fn === 'function') __ledgerReadyQueue.push(fn);
}


/* --- [inline-block-1] --- */
// Detecta la Web App instalada y la preferencia de tema oscuro antes del primer layout.
  (function(){
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
        document.documentElement.classList.add('ios-standalone');
      }
      const savedTheme = localStorage.getItem('CAPITAL_LEDGER_THEME');
      if (savedTheme === 'dark' || (!savedTheme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      }
    } catch(e) {}
  })();


/* --- [inline-block-2] --- */
// Generador de PNG en alta resolución (180x180) para iOS Safari Home Screen
    (function generateCupertinoAppleTouchIcon() {
      const canvas = document.createElement('canvas');
      canvas.width = 180;
      canvas.height = 180;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const grad = ctx.createLinearGradient(0, 0, 180, 180);
      grad.addColorStop(0, '#242426');
      grad.addColorStop(1, '#09090b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 180, 180);

      ctx.fillStyle = '#1c1c1e';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2;
      roundRect(ctx, 28, 52, 124, 76, 14, true, true);

      const cardGrad = ctx.createLinearGradient(28, 76, 152, 136);
      cardGrad.addColorStop(0, '#007AFF');
      cardGrad.addColorStop(1, '#34C759');
      ctx.fillStyle = cardGrad;
      roundRect(ctx, 28, 76, 124, 60, 14, true, false);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(48, 96, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      roundRect(ctx, 62, 92, 54, 7, 3.5, true, false);

      const pngData = canvas.toDataURL('image/png');
      const iconLink = document.getElementById('dynamic-apple-icon');
      if (iconLink) iconLink.href = pngData;

      function roundRect(c, x, y, w, h, r, fill, stroke) {
        c.beginPath();
        c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r);
        c.arcTo(x, y, x + w, y, r);
        c.closePath();
        if (fill) c.fill();
        if (stroke) c.stroke();
      }
    })();


/* --- [inline-block-3] --- */
// Protege contra SecurityError en entornos sandbox (como Canvas) donde wss:// está restringido
    (function guardRestrictedWebSocket() {
      const NativeWebSocket = window.WebSocket;
      if (!NativeWebSocket) return;
      window.__WEBSOCKET_BLOCKED__ = false;

      function SafeWebSocket(url, protocols) {
        try {
          return protocols !== undefined
            ? new NativeWebSocket(url, protocols)
            : new NativeWebSocket(url);
        } catch (err) {
          window.__WEBSOCKET_BLOCKED__ = true;
          const dummy = {
            url: String(url || ''),
            readyState: 3, // CLOSED
            protocol: '',
            extensions: '',
            bufferedAmount: 0,
            binaryType: 'blob',
             onopen: null,
            onerror: null,
            onclose: null,
            onmessage: null,
            send: function() {},
            close: function() {},
            addEventListener: function() {},
            removeEventListener: function() {},
            dispatchEvent: function() { return false; }
          };
          setTimeout(() => {
            if (typeof dummy.onclose === 'function') {
              dummy.onclose({ code: 1006, reason: 'WebSocket disabled in sandbox', wasClean: false });
            }
          }, 0);
          return dummy;
        }
      }
      SafeWebSocket.CONNECTING = NativeWebSocket.CONNECTING;
      SafeWebSocket.OPEN = NativeWebSocket.OPEN;
      SafeWebSocket.CLOSING = NativeWebSocket.CLOSING;
      SafeWebSocket.CLOSED = NativeWebSocket.CLOSED;
      SafeWebSocket.prototype = NativeWebSocket.prototype;
      window.WebSocket = SafeWebSocket;
    })();


/* --- [inline-block-4] --- */
/* tailwind.config movido a index.html (síncrono tras el CDN) para evitar FOUC en GitHub Pages. */


/* --- [inline-block-5] --- */
const SUPABASE_URL = "https://twslpgpawqrxpadrrshb.supabase.co";
    const SUPABASE_KEY = "sb_publishable_Yw2-jhL-kTAjduVe3EV5qQ_-NbUxQsB";
    
    const supabaseClient = (window.supabase && typeof window.supabase.createClient === 'function')
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: 'capital-ledger-smart-auth-v25', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
      : null;

    const LOCAL_STORAGE_BACKUP = 'CAPITAL_LEDGER_APPLE_LOCAL_FALLBACK_V8';

    const DEFAULT_SEED = {
      fxRates: { PEN: 3.88, USD: 1.08, lastUpdated: 'En vivo' },
      cycleStartDay: 15,
      cycleBudgets: { '2026-09': 600.00, '2026-10': 600.00 },
      acciones: 0,
      accionesLog: [],
      capitalSolesMadre: 0,
      capitalMadreLog: [],
      bcp: { pen: 0, usd: 0.00, cutDay: 20 },
      bancos: {
        'Airtm': 0.00, 'N26': 0.00, 'Openbank': 0.00, 'BBVA': 0.00, 'Imagin': 0.00, 'Santander': 0.00,
        'Bunq': 0.00, 'Trade': 0.00, 'Wise': 0.00, 'ING': 0.00, 'Vivid': 0.00,
        'Sabadell': 0.00, 'Monzo': 0.00, 'BCP': 0.00, 'Interbank': 0.00
      },
      personalBudget: 600.00,
      personalCategoryBudgets: {},
      personalCategoryBudgetsByCycle: {},
      // Gastos fijos base mensuales con Alquiler y suscripciones
      personalFixedExpenses: [],
      // Registro de cheques de pago por ciclo: { [cycleKey]: { [fixedId]: { paid: bool, paidAt: date, bank: string } } }
      fixedExpensesCycleState: {},
      personalExpenses: [],
      loans: [],
      arqueoHistory: []
    };

    let state = JSON.parse(JSON.stringify(DEFAULT_SEED));
    ensureBankSchema();
    let activeContactLoanFilter = 'ALL';
    let activeContactLoanSide = 'ALL';
    let activeLoanCycleFilter = null; // null = periodos activos; id = periodo saldado seleccionado
    let activeDebtorsDirectoryView = 'active';
    let selectedCycleKey = null;
    let cycleSelectionIsManual = false;
    let activeTabId = 'airtm';

    // Renderizador de iconos con salida rápida O(1) si no quedan nodos [data-lucide] pendientes
    let lucideRafId = 0;
    function refreshIcons(rootEl = null) {
      if (!window.lucide || typeof window.lucide.createIcons !== 'function') return;
      if (rootEl && rootEl instanceof Element) {
        if (!rootEl.querySelector('[data-lucide]')) return;
        try {
          window.lucide.createIcons({ root: rootEl });
          return;
        } catch (e) {}
      }
      if (lucideRafId) cancelAnimationFrame(lucideRafId);
      lucideRafId = requestAnimationFrame(() => {
        lucideRafId = 0;
        if (!document.querySelector('[data-lucide]')) return;
        try { window.lucide.createIcons(); } catch (e) {}
      });
    }

    // Caché en memoria de estado de logos para no reintentar URLs caídas ni repintar innecesariamente
    const BANK_LOGO_CACHE = new Map();
    const BANK_CUSTOM_LOGOS = {
      BCP: 'https://joseolaya.com/wp-content/uploads/2022/01/bcp-logo.png'
    };
    const BANK_DOMAINS = {
      Airtm: 'airtm.com',
      N26: 'n26.com',
      Openbank: 'openbank.es',
      BBVA: 'bbva.com',
      Imagin: 'imagin.com',
      Santander: 'santander.com',
      Bunq: 'bunq.com',
      Trade: 'traderepublic.com',
      Wise: 'wise.com',
      ING: 'ing.es',
      Vivid: 'vivid.money',
      Sabadell: 'bancsabadell.com',
      Monzo: 'monzo.com',
      Interbank: 'interbank.pe',
      BCP: 'bcp.com.pe'
    };

    function preloadBankLogosIdle() {
      const preload = () => {
        Object.keys(BANK_DOMAINS).forEach((bank) => {
          const url = BANK_CUSTOM_LOGOS[bank] || `https://cdn.brandfetch.io/${BANK_DOMAINS[bank]}/w/128/h/128`;
          if (BANK_LOGO_CACHE.has(bank)) return;
          const img = new Image();
          img.decoding = 'async';
          img.referrerPolicy = 'no-referrer';
          img.onload = () => BANK_LOGO_CACHE.set(bank, url);
          img.onerror = () => {
            const fallbackUrl = `https://www.google.com/s2/favicons?domain=${BANK_DOMAINS[bank]}&sz=128`;
            BANK_LOGO_CACHE.set(bank, fallbackUrl);
          };
          img.src = url;
        });
      };
      if ('requestIdleCallback' in window) {
        requestIdleCallback(preload, { timeout: 2500 });
      } else {
        setTimeout(preload, 900);
      }
    }

    function showToast(title, message, isSuccess = true) {
      const toast = document.getElementById('toast-notify');
      const tTitle = document.getElementById('toast-title');
      const tMsg = document.getElementById('toast-message');
      const tIcon = document.getElementById('toast-icon-wrapper');

      if (!toast) return;
      if (tTitle) tTitle.innerText = title;
      if (tMsg) tMsg.innerText = message;
      if (tIcon) {
        if (isSuccess) {
          tIcon.className = 'w-7 h-7 rounded-xl bg-apple-green/15 text-apple-green flex items-center justify-center';
          tIcon.innerHTML = '<i data-lucide="check" class="w-4 h-4"></i>';
        } else {
          tIcon.className = 'w-7 h-7 rounded-xl bg-apple-orange/15 text-apple-orange flex items-center justify-center';
          tIcon.innerHTML = '<i data-lucide="alert-circle" class="w-4 h-4"></i>';
        }
        refreshIcons(tIcon);
      }

      toast.classList.remove('translate-y-[-100px]', 'opacity-0');
      toast.classList.add('translate-y-0', 'opacity-100');

      setTimeout(() => {
        toast.classList.add('translate-y-[-100px]', 'opacity-0');
        toast.classList.remove('translate-y-0', 'opacity-100');
      }, 3500);
    }

    function setCloudStatus(isOnline, text = "En línea") {
      const pill = document.getElementById('cloud-status-pill');
      const label = document.getElementById('cloud-status-label');
      if (!pill || !label) return;

      if (isOnline) {
        pill.className = "inline-flex items-center gap-1 text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-apple-green/10 text-apple-green border border-apple-green/20";
        label.innerText = text;
      } else {
        pill.className = "inline-flex items-center gap-1 text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-apple-orange/10 text-apple-orange border border-apple-orange/20";
        label.innerText = text;
      }
    }

    function formatEUR(val) {
      return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' }).format(Number(val) || 0);
    }
    function formatPEN(val) {
      return `S/. ${new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }).format(Number(val) || 0)}`;
    }
    function formatUSD(val) {
      return `$ ${(Number(val) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    function parseLedgerTimestamp(raw) {
      if (raw instanceof Date) return raw.getTime();
      const s = String(raw || '').trim();
      if (!s) return NaN;
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return Date.parse(`${s}T12:00:00`);
      if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) return Date.parse(s.replace(' ', 'T'));
      return Date.parse(s);
    }
    function getCapitalSolesMadre(overrideVal) {
      const candidate = overrideVal !== undefined ? overrideVal : state.capitalSolesMadre;
      if (candidate === null || candidate === undefined || candidate === '') return 1365;
      const num = Number(candidate);
      return Number.isFinite(num) ? num : 1365;
    }
    function safeLocalStorageSet(key, value) {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch (err) {
        console.warn(`localStorage.setItem(${key}) omitido:`, err);
        return false;
      }
    }
    function clearLocalLedgerCaches() {
      const keys = [
        LOCAL_STORAGE_BACKUP,
        'capitalLedger.personalCategoryBudgets.v1',
        'CAPITAL_LEDGER_DAILY_OPENING_V1',
        'CAPITAL_LEDGER_AIRTM_USDC_META_V1',
        'CAPITAL_LEDGER_BANK_LAST_INFLOW_V1',
        'CAPITAL_LEDGER_MAIN_PRIVACY_V1'
      ];
      keys.forEach((k) => { try { localStorage.removeItem(k); } catch (_) {} });
    }
    window.clearLocalLedgerCaches = clearLocalLedgerCaches;
    function getLocalMonthKey(date = new Date()) {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }
    function escapeHTML(str) {
      return String(str ?? '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[m]));
    }
    function formatNativeCurrencyBreakdown(eur, pen, usd) {
      const parts = [];
      if (Math.abs(eur || 0) >= 0.005) parts.push(formatEUR(eur));
      if (Math.abs(pen || 0) >= 0.005) parts.push(formatPEN(pen));
      if (Math.abs(usd || 0) >= 0.005) parts.push(formatUSD(usd));
      return parts.length ? parts.join(' + ') : formatEUR(0);
    }

    async function fetchLiveFxRates(notifyUser = false) {
      const dot = document.getElementById('fx-indicator-dot');
      if (dot) dot.classList.add('animate-spin');

      try {
        const response = await fetch('https://open.er-api.com/v6/latest/EUR');
        if (response.ok) {
          const data = await response.json();
          if (data && data.rates) {
            state.fxRates.PEN = Number((parseFloat(data.rates.PEN) || 3.88).toFixed(4));
            state.fxRates.USD = Number((parseFloat(data.rates.USD) || 1.08).toFixed(4));
            state.fxRates.lastUpdated = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            updateFxUI();
            if (notifyUser) {
              showToast("Tipo de Cambio Verificado", `1€ = ${state.fxRates.PEN.toFixed(2)} S/. | ${state.fxRates.USD.toFixed(2)} $`, true);
            }
            return state.fxRates;
          }
        }
      } catch (err) {
        console.warn("Fallo temporal de API FX, usando tasa cached:", err);
      } finally {
        if (dot) dot.classList.remove('animate-spin');
      }
      updateFxUI();
      return state.fxRates;
    }

    function updateFxUI() {
      const pen = state.fxRates?.PEN || 3.88;
      const usd = state.fxRates?.USD || 1.08;

      const headPen = document.getElementById('header-fx-pen');
      const headUsd = document.getElementById('header-fx-usd');
      if (headPen) headPen.innerText = `${pen.toFixed(2)} S/.`;
      if (headUsd) headUsd.innerText = `${usd.toFixed(2)} $`;

      const preview = document.getElementById('loan-live-rate-preview');
      if (preview) {
        preview.innerHTML = `<span>1€ = ${pen.toFixed(2)} S/. | ${usd.toFixed(2)} $</span><span class="w-2 h-2 rounded-full bg-apple-green cloud-pulse"></span>`;
      }
    }

    // Orden visual fijo: Airtm siempre aparece primero en Bóvedas/Cuentas y editores.
    const BANK_ORDER = [
      'Airtm', 'N26', 'Openbank', 'BBVA', 'Imagin', 'Santander', 'Bunq',
      'Trade', 'Wise', 'ING', 'Vivid', 'Sabadell', 'Monzo', 'BCP', 'Interbank'
    ];

    function getOrderedBankNames(source = state.bancos) {
      const data = source || {};
      const known = BANK_ORDER.filter(name => Object.prototype.hasOwnProperty.call(data, name));
      const extra = Object.keys(data).filter(name => !BANK_ORDER.includes(name));
      return [...known, ...extra];
    }

    // Migración ligera: versiones anteriores no tenían Openbank.
    // Se inicializa en 0 sin alterar ningún saldo existente.
    function ensureBankSchema() {
      if (!state.bancos) state.bancos = {};
      if (state.bancos['Openbank'] === undefined) state.bancos['Openbank'] = 0;
      if (state.bancos['Sabadell'] === undefined) state.bancos['Sabadell'] = 0;
      if (state.bancos['Monzo'] === undefined) state.bancos['Monzo'] = 0;
      return state.bancos;
    }

    let realtimeSyncTimer = null;
    let isPersistingArqueoMetrics = false;

    function scheduleRealtimeCloudSync() {
      if (realtimeSyncTimer) clearTimeout(realtimeSyncTimer);
      realtimeSyncTimer = setTimeout(() => {
        realtimeSyncTimer = null;
        if (isPersistingArqueoMetrics) return;
        syncAllFromCloud().catch(err => console.warn('Sincronización Realtime:', err));
      }, 450);
    }

    async function syncAllFromCloud(manualTrigger = false) {
      if (!supabaseClient) {
        setCloudStatus(false, "Offline / Local");
        return;
      }

      const syncIcon = document.getElementById('sync-icon');
      if (syncIcon) syncIcon.classList.add('animate-spin');

      try {
        // Consultas paralelas asíncronas en segundo plano para no bloquear el hilo principal ni encadenar 4 esperas de red
        const [
          { data: configRows, error: configError },
          { data: gastosRows, error: gastosError },
          { data: prestamosRows, error: prestamosError },
          { data: arqueosRows, error: arqueosError }
        ] = await Promise.all([
          supabaseClient.from('app_config').select('*'),
          supabaseClient.from('gastos').select('*').order('fecha', { ascending: false }),
          supabaseClient.from('prestamos').select('*').order('fecha', { ascending: false }),
          supabaseClient.from('arqueos').select('*').order('fecha', { ascending: false })
        ]);
        if (configError) throw configError;

        // app_config es la configuración principal. Si todavía no existe
        // (por ejemplo, después de migrar el Excel por primera vez), más abajo
        // reconstruimos el estado actual directamente desde el último arqueo.
        let hasCloudMainState = false;
        if (configRows && configRows.length > 0) {
          const mainState = configRows.find(r => r.key === 'main_state');
          if (mainState && mainState.value) {
            hasCloudMainState = true;
            state.bancos = mainState.value.bancos || state.bancos;
            if (state.bancos['Sabadell'] === undefined) state.bancos['Sabadell'] = 0.00;
            if (state.bancos['Monzo'] === undefined) state.bancos['Monzo'] = 0.00;
            if (state.bancos['Openbank'] === undefined) state.bancos['Openbank'] = 0.00;
            state.acciones = mainState.value.acciones !== undefined && mainState.value.acciones !== null ? Number(mainState.value.acciones) : state.acciones;
            state.accionesLog = mainState.value.accionesLog || state.accionesLog || [];
            state.capitalSolesMadre = mainState.value.capitalSolesMadre !== undefined && mainState.value.capitalSolesMadre !== null ? Number(mainState.value.capitalSolesMadre) : state.capitalSolesMadre;
            state.capitalMadreLog = mainState.value.capitalMadreLog || state.capitalMadreLog || [];
            state.personalBudget = mainState.value.personalBudget !== undefined && mainState.value.personalBudget !== null ? Number(mainState.value.personalBudget) : state.personalBudget;
            state.cycleStartDay = mainState.value.cycleStartDay !== undefined && mainState.value.cycleStartDay !== null ? Number(mainState.value.cycleStartDay) : state.cycleStartDay;
            state.cycleBudgets = mainState.value.cycleBudgets || state.cycleBudgets;
            state.personalFixedExpenses = mainState.value.personalFixedExpenses || state.personalFixedExpenses;
            state.fixedExpensesCycleState = mainState.value.fixedExpensesCycleState || state.fixedExpensesCycleState || {};
            if (mainState.value.personalCategoryBudgets && typeof mainState.value.personalCategoryBudgets === 'object') {
              state.personalCategoryBudgets = mainState.value.personalCategoryBudgets;
              try { localStorage.setItem(PERSONAL_BUDGET_STORAGE_KEY, JSON.stringify(state.personalCategoryBudgets)); } catch (_) {}
            }
            if (mainState.value.personalCategoryBudgetsByCycle && typeof mainState.value.personalCategoryBudgetsByCycle === 'object') {
              state.personalCategoryBudgetsByCycle = mainState.value.personalCategoryBudgetsByCycle;
            }
            if (mainState.value.dailyOpeningBaseline && typeof mainState.value.dailyOpeningBaseline === 'object') {
              state.dailyOpeningBaseline = mainState.value.dailyOpeningBaseline;
              try { localStorage.setItem('CAPITAL_LEDGER_DAILY_OPENING_V1', JSON.stringify(state.dailyOpeningBaseline)); } catch (_) {}
            }
            state.bcp = mainState.value.bcp || state.bcp;
          }
        }

        if (gastosError) throw gastosError;

        if (Array.isArray(gastosRows)) {
          state.personalExpenses = gastosRows.map(g => ({
            id: g.id,
            date: g.fecha,
            amount: parseFloat(g.monto) || 0,
            originalAmount: (g.original_amount !== null && g.original_amount !== undefined) ? (parseFloat(g.original_amount) || 0) : null,
            concept: g.concepto || 'Gasto',
            bank: g.banco || 'N26',
            autoDebit: !!g.descontar_cuenta,
            debitAmount: parseFloat(g.monto_debitado) || (g.descontar_cuenta ? (parseFloat(g.monto) || 0) : 0),
            source: g.source || 'manual',
            merchantName: g.merchant_name || null,
            splitMeta: (g.split_meta && typeof g.split_meta === 'object') ? g.split_meta : null,
            bankTxId: g.bank_tx_id || null,
            bankTxFingerprint: g.bank_tx_fingerprint || null
          }));
        }

        if (prestamosError) throw prestamosError;

        if (Array.isArray(prestamosRows)) {
          state.loans = prestamosRows.map(p => ({
            id: p.id,
            date: p.fecha,
            person: p.persona,
            notes: p.asunto,
            type: (p.categoria === 'Yo presté' || p.categoria === 'Le presté') ? 'YO_PRESTE' : ((p.categoria === 'Me pagaron' || p.categoria === 'Me devolvió') ? 'ME_PAGARON' : ((p.categoria === 'Me prestaron' || p.categoria === 'Me prestó') ? 'ME_PRESTARON' : 'YO_PAGUE')),
            currency: p.moneda || 'EUR',
            amount: parseFloat(p.monto) || 0,
            lockedRate: p.moneda === 'PEN' ? 3.88 : (p.moneda === 'USD' ? 1.08 : 1)
          }));
        }

        if (arqueosError) throw arqueosError;

        if (arqueosRows) {
          // La respuesta de Supabase es la fuente de verdad: si no hay filas,
          // también debemos vaciar el estado local para que una fila borrada
          // no reaparezca después de sincronizar.
          state.arqueoHistory = arqueosRows.map(a => {
            const dbDif = parseFloat(a.dif) || 0;
            const dbGastosDia = parseFloat(a.gasto_personal_dia) || 0;
            const dbProfitHoy = parseFloat(a.profit) || 0;
            const parsedCapSoles = (a.capital_soles !== null && a.capital_soles !== undefined && a.capital_soles !== '' && Number.isFinite(Number(a.capital_soles)))
              ? Number(a.capital_soles)
              : 1365;
            return {
              id: a.id,
              timestamp: a.fecha,
              capitalTotal: parseFloat(a.suma) || 0,
              dif: dbDif,
              gastosDia: dbGastosDia,
              profitHoy: dbProfitHoy,
              _dbSig: `${dbDif.toFixed(2)}|${dbProfitHoy.toFixed(2)}|${dbGastosDia.toFixed(2)}`,
              fxPen: 3.88,
              fxUsd: 1.08,
              bancos: {
                'Airtm': parseFloat(a.airtm) || 0,
                'N26': parseFloat(a.n26) || 0,
                'Openbank': parseFloat(a.openbank) || 0,
                'BBVA': parseFloat(a.bbva) || 0,
                'Imagin': parseFloat(a.imagin) || 0,
                'Santander': parseFloat(a.santander) || 0,
                'Bunq': parseFloat(a.bunq) || 0,
                'Trade': parseFloat(a.trade) || 0,
                'Wise': parseFloat(a.wise) || 0,
                'ING': parseFloat(a.ing) || 0,
                'Vivid': parseFloat(a.vivid) || 0,
                'Sabadell': parseFloat(a.sabadell) || 0,
                'Monzo': parseFloat(a.monzo) || 0,
                'BCP': parseFloat(a.bcp) || 0,
                'Interbank': parseFloat(a.interbank) || 0
              },
              porCobrarEur: parseFloat(a.por_cobrar) || 0,
              accionesEur: parseFloat(a.acciones) || 0,
              capitalSolesMadre: parsedCapSoles
            };
          });

          // Si aún no existe app_config/main_state, el último arqueo de
          // Supabase es la fuente de verdad para arrancar en cualquier
          // dispositivo nuevo. Así el móvil no depende del localStorage del PC.
          if (!hasCloudMainState && state.arqueoHistory.length > 0) {
            const latest = [...state.arqueoHistory]
              .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))[0];
            if (latest) {
              state.bancos = { ...(latest.bancos || {}) };
              state.acciones = Number(latest.accionesEur || 0);
              state.capitalSolesMadre = getCapitalSolesMadre(latest.capitalSolesMadre);
              if (state.bancos['Sabadell'] === undefined) state.bancos['Sabadell'] = 0;
              if (state.bancos['Monzo'] === undefined) state.bancos['Monzo'] = 0;
              if (state.bancos['Openbank'] === undefined) state.bancos['Openbank'] = 0;

              // Creamos también main_state para que a partir de ahora PC,
              // iPhone e iPad compartan exactamente el mismo estado base.
              const { error: seedError } = await supabaseClient.from('app_config').upsert({
                key: 'main_state',
                value: {
                  bancos: state.bancos,
                  acciones: state.acciones,
                  accionesLog: state.accionesLog || [],
                  capitalSolesMadre: state.capitalSolesMadre,
                  capitalMadreLog: state.capitalMadreLog || [],
                  personalBudget: state.personalBudget,
                  cycleStartDay: state.cycleStartDay,
                  cycleBudgets: state.cycleBudgets,
                  personalFixedExpenses: state.personalFixedExpenses,
                  fixedExpensesCycleState: state.fixedExpensesCycleState || {},
                  bcp: state.bcp
                }
              });
              if (seedError) console.warn('No se pudo inicializar main_state:', seedError);
            }
          }
        }

        // Cacheamos airtm_usdc_meta de la misma consulta de app_config para evitar un segundo round-trip
        if (configRows && configRows.length > 0) {
          const airtmMetaRow = configRows.find(r => r.key === 'airtm_usdc_meta');
          if (airtmMetaRow && airtmMetaRow.value && typeof airtmMetaRow.value === 'object') {
            state.airtmUsdcMeta = airtmMetaRow.value;
            safeLocalStorageSet('CAPITAL_LEDGER_AIRTM_USDC_META_V1', JSON.stringify(airtmMetaRow.value));
          }
        }

        // Primero reconstruimos y PINTAMOS el estado real de Supabase.
        // No esperamos a actualizar fila por fila la tabla arqueos, porque eso
        // hacía que en iPhone se viera el estado inicial/antiguo durante varios
        // segundos y que pareciera que los datos aparecían solo al cambiar de pestaña.
        recalculateArqueoMetrics();
        if (typeof __syncTodayOpeningBaselineFromCloud === 'function') {
          __syncTodayOpeningBaselineFromCloud();
        }
        safeLocalStorageSet(LOCAL_STORAGE_BACKUP, JSON.stringify(state));
        setCloudStatus(true, "En línea");

        // Renderizamos primero la pestaña activa para respuesta inmediata en iPhone
        if (activeTabId === 'airtm') {
          renderAirtmModule();
          requestAnimationFrame(() => { renderPersonalModule(); renderLoansModule(); });
        } else if (activeTabId === 'personal') {
          renderPersonalModule();
          requestAnimationFrame(() => { renderAirtmModule(); renderLoansModule(); });
        } else {
          renderLoansModule();
          requestAnimationFrame(() => { renderAirtmModule(); renderPersonalModule(); });
        }

        // Las métricas se recalculan en memoria para mostrar el valor correcto.
        // No escribimos de vuelta aquí: hacerlo en cada sincronización provoca
        // un bucle Realtime (UPDATE -> sync -> UPDATE -> ...).

        if (manualTrigger) {
          showToast("Nube Actualizada", "Todos los datos están al día con Supabase.", true);
        }

        if (manualTrigger && syncIcon) {
          syncIcon.classList.remove('sync-success');
          void syncIcon.offsetWidth;
          syncIcon.classList.add('sync-success');
          setTimeout(() => syncIcon.classList.remove('sync-success'), 500);
        }
        return true;
      } catch (err) {
        console.warn("Sincronización fallback local:", err);
        setCloudStatus(false, navigator.onLine ? "Error de nube" : "Sin conexión");
        if (manualTrigger || !navigator.onLine) showToast('No se pudo sincronizar', navigator.onLine ? 'La nube rechazó la operación o no respondió. Tus datos locales se conservan; vuelve a sincronizar.' : 'No hay cobertura. Los cambios en la nube quedan pendientes hasta recuperar conexión.', false);
        return false;
      } finally {
        if (syncIcon) syncIcon.classList.remove('animate-spin');
      }
    }

    async function saveGlobalConfigToCloud() {
      safeLocalStorageSet(LOCAL_STORAGE_BACKUP, JSON.stringify(state));
      if (!supabaseClient) return;

      const configPayload = {
        bancos: state.bancos,
        acciones: state.acciones,
        accionesLog: state.accionesLog,
        capitalSolesMadre: state.capitalSolesMadre,
        capitalMadreLog: state.capitalMadreLog,
        personalBudget: state.personalBudget,
        cycleStartDay: state.cycleStartDay,
        cycleBudgets: state.cycleBudgets,
        personalFixedExpenses: state.personalFixedExpenses,
        fixedExpensesCycleState: state.fixedExpensesCycleState,
        personalCategoryBudgets: state.personalCategoryBudgets || {},
        personalCategoryBudgetsByCycle: state.personalCategoryBudgetsByCycle || {},
        dailyOpeningBaseline: state.dailyOpeningBaseline || null,
        bcp: state.bcp
      };

      const { error } = await supabaseClient.from('app_config').upsert({
        key: 'main_state',
        value: configPayload
      });
      if (error) {
        console.error("No se pudo guardar la configuración en la nube:", error);
        throw error;
      }
    }

    /* --- Acceso: sesión de Supabase + bloqueo opcional con Face ID en este dispositivo --- */
    const FACE_ID_KEY = 'CAPITAL_LEDGER_FACEID_V1';
    window.__ledgerAuthUnlocked = false;

    async function ledgerAuthGate(onReady) {
      const gate = document.createElement('div');
      gate.id = 'ledger-auth-gate';
      document.body.append(gate);

      const layersSvg = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
      const faceIdSvg = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.6V6.2C3 4.43 4.43 3 6.2 3h1.4"/><path d="M16.4 3h1.4C19.57 3 21 4.43 21 6.2v1.4"/><path d="M21 16.4v1.4c0 1.77-1.43 3.2-3.2 3.2h-1.4"/><path d="M7.6 21H6.2C4.43 21 3 19.57 3 17.8v-1.4"/><path d="M8.5 8.5v2"/><path d="M15.5 8.5v2"/><path d="M12 8.5v4.15c0 .72-.4 1.1-1.08 1.1h-.42"/><path d="M8.55 16.15c.95 1.05 2.15 1.55 3.45 1.55s2.5-.5 3.45-1.55"/></svg>';

      const screen = (subtitle, actionsHtml) => {
        gate.innerHTML =
          '<form class="auth-gate-shell">' +
            '<div class="auth-gate-hero">' +
              '<div class="auth-gate-emblem-wrap">' +
                '<div class="auth-gate-emblem-glow"></div>' +
                '<div class="auth-gate-emblem">' + layersSvg + '<span class="auth-gate-emblem-dot"></span></div>' +
              '</div>' +
              '<h2 class="auth-gate-title">Capital &amp; Ledger</h2>' +
              '<p class="auth-gate-subtitle">' + subtitle + '</p>' +
            '</div>' +
            '<div class="auth-gate-actions">' +
              actionsHtml +
              '<p data-msg class="auth-gate-msg"></p>' +
            '</div>' +
          '</form>';
        return gate.firstChild;
      };
      const say = (t) => { const m = gate.querySelector('[data-msg]'); if (m) m.textContent = t; };
      const enter = () => {
        window.__ledgerAuthUnlocked = true;
        document.documentElement.classList.remove('auth-gate-pending');
        gate.classList.add('is-unlocking');
        onReady();
        try { window.dispatchEvent(new CustomEvent('ledger-auth-unlocked')); } catch (_) {}
        setTimeout(() => { gate.remove(); }, 290);
      };

      if (!supabaseClient) {
        screen('Sin conexión con el servidor', '<button type="button" onclick="location.reload()" class="auth-gate-primary">Reintentar</button>');
        return;
      }

      const { data } = await supabaseClient.auth.getSession();
      if (!data.session) {
        const form = screen(
          'Accede a tu patrimonio privado',
          '<input name="email" type="email" placeholder="Correo de acceso" autocomplete="username" required class="auth-gate-input">' +
          '<input name="password" type="password" placeholder="Contraseña" autocomplete="current-password" required class="auth-gate-input">' +
          '<button class="auth-gate-primary">Entrar</button>'
        );
        form.onsubmit = async (e) => {
          e.preventDefault();
          const { error } = await supabaseClient.auth.signInWithPassword({ email: form.email.value, password: form.password.value });
          if (error) { say('No se pudo iniciar sesión. Revisa el correo y la contraseña.'); return; }
          location.reload();
        };
        return;
      }

      const available = window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
      const isPhone = /iPhone|iPad/.test(navigator.userAgent);
      let saved = null;
      try { saved = localStorage.getItem(FACE_ID_KEY); } catch (_) {}
      if (!available || !isPhone || saved === 'no') { enter(); return; }

      const random = () => crypto.getRandomValues(new Uint8Array(32));
      if (saved) {
        const form = screen(
          'Patrimonio protegido · Face ID',
          '<button type="submit" data-unlock class="auth-gate-primary">' + faceIdSvg + '<span data-unlock-label>Desbloquear con Face ID</span></button>' +
          '<button type="button" data-out class="auth-gate-secondary">Usar contraseña</button>'
        );
        const unlockBtn = form.querySelector('[data-unlock]');
        const unlockLabel = form.querySelector('[data-unlock-label]');
        let unlockInFlight = false;
        let unlockAbort = null;

        const setUnlockBusy = (busy) => {
          unlockInFlight = busy;
          if (unlockBtn) {
            unlockBtn.disabled = busy;
            unlockBtn.style.opacity = busy ? '0.72' : '';
            unlockBtn.style.pointerEvents = busy ? 'none' : '';
          }
          if (unlockLabel) {
            unlockLabel.textContent = busy ? 'Verificando Face ID…' : 'Desbloquear con Face ID';
          }
        };

        const unlock = async () => {
          if (unlockInFlight) return;
          setUnlockBusy(true);
          say('');
          unlockAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
          let unlocked = false;
          try {
            const id = Uint8Array.from(atob(saved), c => c.charCodeAt(0));
            const opts = {
              publicKey: { challenge: random(), allowCredentials: [{ type: 'public-key', id }], userVerification: 'required' }
            };
            if (unlockAbort) opts.signal = unlockAbort.signal;
            await navigator.credentials.get(opts);
            unlocked = true;
            enter();
          } catch (_) {
            say('Face ID cancelado. Toca para volver a intentarlo.');
          } finally {
            unlockAbort = null;
            if (!unlocked) {
              setTimeout(() => setUnlockBusy(false), 380);
            }
          }
        };
        form.onsubmit = (e) => { e.preventDefault(); unlock(); };
        form.querySelector('[data-out]').onclick = async () => {
          try { unlockAbort?.abort(); } catch (_) {}
          try { localStorage.removeItem(FACE_ID_KEY); } catch (_) {}
          clearLocalLedgerCaches();
          await supabaseClient.auth.signOut({ scope: 'local' });
          location.reload();
        };
        unlock();
        return;
      }

      const form = screen(
        'Desbloquea tu patrimonio en un instante con biometría',
        '<button class="auth-gate-primary">' + faceIdSvg + '<span>Activar Face ID</span></button>' +
        '<button type="button" data-skip class="auth-gate-secondary">Ahora no</button>'
      );
      form.onsubmit = async (e) => {
        e.preventDefault();
        try {
          const cred = await navigator.credentials.create({ publicKey: {
            challenge: random(), rp: { name: 'Capital Ledger' },
            user: { id: random(), name: data.session.user.email, displayName: 'Capital Ledger' },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
            authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }
          } });
          localStorage.setItem(FACE_ID_KEY, btoa(String.fromCharCode(...new Uint8Array(cred.rawId))));
          enter();
        } catch (_) { say('No se pudo activar Face ID.'); }
      };
      form.querySelector('[data-skip]').onclick = () => { try { localStorage.setItem(FACE_ID_KEY, 'no'); } catch (_) {} enter(); };
    }

    function setupSupabaseRealtime() {
      if (!supabaseClient) return;

      // Si el entorno bloquea WebSockets (ej. vista previa en Canvas), usamos sincronización HTTP periódica silenciosa
      const isSandboxedPreview = window.__WEBSOCKET_BLOCKED__ || (function() {
        try {
          return window.self !== window.top && /scf\.usercontent\.goog|googleusercontent\.com/i.test(window.location.hostname);
        } catch (e) {
          return true;
        }
      })();

      if (isSandboxedPreview) {
        setCloudStatus(true, "En línea (REST)");
        if (!window.__supabasePollingInterval) {
          window.__supabasePollingInterval = setInterval(() => {
            if (!document.hidden && navigator.onLine && !isPersistingArqueoMetrics) {
              syncAllFromCloud(false).catch(() => {});
            }
          }, 25000);
        }
        return;
      }

      try {
        supabaseClient
          .channel('schema-db-changes')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'gastos' }, scheduleRealtimeCloudSync)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'prestamos' }, scheduleRealtimeCloudSync)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'arqueos' }, scheduleRealtimeCloudSync)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'app_config' }, scheduleRealtimeCloudSync)
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              setCloudStatus(true, "En línea");
            }
          });
      } catch (err) {
        console.warn("Realtime WebSocket no disponible, usando REST:", err);
        setCloudStatus(true, "En línea (REST)");
      }
    }

    function calculateConsolidatedLoansNetEUR() {
      // Cada moneda se suma y se resta estrictamente en su propia divisa,
      // y solo el saldo neto de cada moneda se convierte a EUR para el Capital Total.
      let netEur = 0;
      let netPen = 0;
      let netUsd = 0;
      const curPenRate = state.fxRates?.PEN || 3.88;
      const curUsdRate = state.fxRates?.USD || 1.08;

      (state.loans || []).forEach(l => {
        const factor = (l.type === 'YO_PRESTE' || l.type === 'YO_PAGUE') ? 1 : -1;
        const amt = Number(l.amount || 0) * factor;
        if (l.currency === 'PEN') netPen += amt;
        else if (l.currency === 'USD') netUsd += amt;
        else netEur += amt;
      });

      return netEur + (netPen / curPenRate) + (netUsd / curUsdRate);
    }

    // ==========================================================
    // CONSOLIDACIÓN FINANCIERA — FUENTE ÚNICA DE VERDAD
    // Airtm es una cuenta operativa separada y NO forma parte
    // de la suma de bancos EUR. BCP + Interbank son PEN.
    // ==========================================================
    const EURO_BANK_KEYS = ['N26', 'Openbank', 'BBVA', 'Imagin', 'Santander', 'Bunq', 'Trade', 'Wise', 'ING', 'Vivid', 'Sabadell', 'Monzo'];
    const PEN_BANK_KEYS = ['BCP', 'Interbank'];

    function getBankBalance(bankName, source = state.bancos) {
      return Number((source && source[bankName]) || 0);
    }

    function calculateAirtmBalance(source = state.bancos) {
      return getBankBalance('Airtm', source);
    }

    function calculateTotalBancosEuro(source = state.bancos) {
      return EURO_BANK_KEYS.reduce((sum, key) => sum + getBankBalance(key, source), 0);
    }

    function calculateTotalBancosSoles(source = state.bancos) {
      return PEN_BANK_KEYS.reduce((sum, key) => sum + getBankBalance(key, source), 0);
    }

    // Convierte el bloque PEN a EUR descontando el capital madre reservado.
    function calculateSolesAdjustmentEUR(bancosSoles, capitalMadre, fx) {
      const safeFx = Number(fx) > 0 ? Number(fx) : 3.88;
      return (Number(bancosSoles || 0) - Number(capitalMadre || 0)) / safeFx;
    }

    // Misma fórmula patrimonial que usa el Excel:
    // Bancos EUR (sin Airtm) + Airtm + Acciones + Neto préstamos
    // + (BCP + Interbank - Capital Madre) / FX PEN.
    // Esta función es la única fuente de verdad para el capital vivo y
    // para recalcular un snapshot editado.
    function calculateCapitalFromComponents({ bancos, acciones = 0, loansEur = 0, capitalMadre = 1365, fx = 3.88 }) {
      const bancosEur = calculateTotalBancosEuro(bancos);
      const airtm = calculateAirtmBalance(bancos);
      const bancosSoles = calculateTotalBancosSoles(bancos);
      const solesAdjustment = calculateSolesAdjustmentEUR(bancosSoles, capitalMadre, fx);
      return bancosEur + airtm + Number(acciones || 0) + Number(loansEur || 0) + solesAdjustment;
    }

    // Calcula el total de gastos fijos pendientes de pago en el ciclo actual
    function calculatePendingFixedExpensesSum(cycleKey) {
      const cycState = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[cycleKey]) || {};
      let pendingSum = 0;
      (state.personalFixedExpenses || []).forEach(f => {
        if (typeof isFixedExpenseDueInCycle === 'function' && !isFixedExpenseDueInCycle(f, cycleKey)) return;
        const isPaid = !!(cycState[f.id] || cycState[String(f.id)])?.paid;
        if (!isPaid) {
          pendingSum += Number(f.amount || 0);
        }
      });
      return Number(pendingSum.toFixed(2));
    }

    function calculateLiveCapitalTotal() {
      const fx = (state.fxRates?.PEN && state.fxRates.PEN > 0) ? state.fxRates.PEN : 3.88;
      return calculateCapitalFromComponents({
        bancos: state.bancos,
        acciones: state.acciones || 0,
        loansEur: calculateConsolidatedLoansNetEUR(),
        capitalMadre: getCapitalSolesMadre(),
        fx
      });
    }

    function getExpensesForDate(dateStr) {
      const target = String(dateStr || '').slice(0, 10);
      let sum = 0;
      (state.personalExpenses || []).forEach(e => {
        const expenseDate = String(e.date || '').slice(0, 10);
        if (expenseDate === target) {
          sum += Number(e.amount || 0);
        }
      });
      return Number(sum.toFixed(2));
    }

    // Gastos que deben quedar asociados al siguiente cierre registrado.
    // Si hubo días sin Arqueo, los gastos de esos días no se pierden: se
    // incorporan al siguiente cierre disponible. Si el cierre es del mismo
    // día que el anterior, solo se toma ese día.
    function getExpensesForArqueoClosure(dateStr, previousClosureDateStr = null) {
      const target = String(dateStr || '').slice(0, 10);
      const previous = previousClosureDateStr ? String(previousClosureDateStr).slice(0, 10) : '';
      let sum = 0;

      (state.personalExpenses || []).forEach(e => {
        const expenseDate = String(e.date || '').slice(0, 10);
        if (!expenseDate || expenseDate > target) return;
        if (previous && expenseDate <= previous) return;
        sum += Number(e.amount || 0);
      });

      return Number(sum.toFixed(2));
    }

    // =========================================================================
    // CIERRE Y REFERENCIA DIARIA NATURAL (00:00 – 23:59) PARA "PROFIT HOY"
    // Compara estrictamente frente al último arqueo del día natural anterior
    // (o el primer arqueo de hoy / apertura 00:00 de hoy si ayer no hubo arqueo),
    // evitando arrastrar variaciones o gastos de días/semanas anteriores.
    // =========================================================================
    const DAILY_OPENING_BASELINE_KEY = 'CAPITAL_LEDGER_DAILY_OPENING_V1';

    function __getLocalDayAndYesterdayISO(now = new Date()) {
      const pad = (n) => String(n).padStart(2, '0');
      const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12, 0, 0);
      const yesterdayStr = `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`;
      return { todayStr, yesterdayStr };
    }

    function __readDailyOpeningBaseline() {
      if (state.dailyOpeningBaseline && typeof state.dailyOpeningBaseline === 'object' && state.dailyOpeningBaseline.date) {
        return state.dailyOpeningBaseline;
      }
      try {
        const raw = localStorage.getItem(DAILY_OPENING_BASELINE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && parsed.date) {
            state.dailyOpeningBaseline = parsed;
            return parsed;
          }
        }
      } catch (_) {}
      return null;
    }

    function __writeDailyOpeningBaseline(obj) {
      state.dailyOpeningBaseline = obj;
      try {
        localStorage.setItem(DAILY_OPENING_BASELINE_KEY, JSON.stringify(obj));
      } catch (_) {}
      return obj;
    }

    function __ensureTodayOpeningBaseline(liveCap = null) {
      const { todayStr } = __getLocalDayAndYesterdayISO(new Date());
      const cur = __readDailyOpeningBaseline();
      if (cur && cur.date === todayStr && Number.isFinite(Number(cur.capital))) {
        return cur;
      }
      const cap = liveCap !== null ? Number(liveCap) : calculateLiveCapitalTotal();
      return __writeDailyOpeningBaseline({
        date: todayStr,
        capital: Number(cap.toFixed(2)),
        bancos: { ...(state.bancos || {}) },
        locked: false,
        cloudSynced: false,
        updatedAt: new Date().toISOString()
      });
    }

    function __syncTodayOpeningBaselineFromCloud() {
      const { todayStr } = __getLocalDayAndYesterdayISO(new Date());
      const cap = calculateLiveCapitalTotal();
      const cur = __readDailyOpeningBaseline();
      if (!cur || cur.date !== todayStr) {
        __writeDailyOpeningBaseline({
          date: todayStr,
          capital: Number(cap.toFixed(2)),
          bancos: { ...(state.bancos || {}) },
          locked: false,
          cloudSynced: true,
          updatedAt: new Date().toISOString()
        });
      } else if (!cur.locked && !cur.cloudSynced) {
        __writeDailyOpeningBaseline({
          ...cur,
          capital: Number(cap.toFixed(2)),
          bancos: { ...(state.bancos || {}) },
          cloudSynced: true,
          updatedAt: new Date().toISOString()
        });
      }
    }

    function __lockTodayOpeningBaseline() {
      const { todayStr } = __getLocalDayAndYesterdayISO(new Date());
      const cur = __ensureTodayOpeningBaseline();
      if (cur && cur.date === todayStr && !cur.locked) {
        __writeDailyOpeningBaseline({
          ...cur,
          locked: true,
          lockedAt: new Date().toISOString()
        });
      }
    }
    window.__lockTodayOpeningBaseline = __lockTodayOpeningBaseline;

    function __computeTodayDailyReference(capitalTotal) {
      const { todayStr, yesterdayStr } = __getLocalDayAndYesterdayISO(new Date());
      const historySorted = [...(state.arqueoHistory || [])]
        .sort((a, b) => String(a.timestamp || '').localeCompare(String(b.timestamp || '')));

      const yesterdaySnapshots = historySorted.filter(item => getArqueoDateOnly(item.timestamp) === yesterdayStr);
      const lastYesterdaySnap = yesterdaySnapshots.length ? yesterdaySnapshots[yesterdaySnapshots.length - 1] : null;
      const todaySnapshots = historySorted.filter(item => getArqueoDateOnly(item.timestamp) === todayStr);
      const firstTodaySnap = todaySnapshots.length ? todaySnapshots[0] : null;
      const openingBaseline = __ensureTodayOpeningBaseline(capitalTotal);

      let refCapital = capitalTotal;
      let refBancos = openingBaseline?.bancos || state.bancos || {};
      let refTimestamp = '';
      let source = 'opening';

      if (firstTodaySnap) {
        // 1. Prioridad máxima: apertura automática/primer arqueo de hoy (ej. arq_auto_YYYY-MM-DD 00:00)
        // o apertura manual bloqueada hoy antes de ese primer snapshot (comparado en epoch ms para evitar desfase UTC vs local)
        const firstTsMs = parseLedgerTimestamp(firstTodaySnap.timestamp);
        const lockedAtMs = openingBaseline?.lockedAt ? Date.parse(openingBaseline.lockedAt) : NaN;
        if (openingBaseline && openingBaseline.date === todayStr && openingBaseline.locked && Number.isFinite(lockedAtMs) && Number.isFinite(firstTsMs) && lockedAtMs < firstTsMs) {
          refCapital = Number(openingBaseline.capital || 0);
          refBancos = openingBaseline.bancos || {};
          source = 'today_locked_opening';
        } else {
          refCapital = Number(firstTodaySnap.capitalTotal || 0);
          refBancos = firstTodaySnap.bancos || {};
          refTimestamp = String(firstTodaySnap.timestamp || '');
          source = 'today_first_arqueo';
        }
      } else if (lastYesterdaySnap) {
        // 2. Si hoy aún no hay snapshot: último cierre registrado de ayer
        refCapital = Number(lastYesterdaySnap.capitalTotal || 0);
        refBancos = lastYesterdaySnap.bancos || {};
        refTimestamp = String(lastYesterdaySnap.timestamp || '');
        source = 'yesterday_close';
      } else if (openingBaseline && openingBaseline.date === todayStr) {
        // 3. Ni ayer ni hoy tienen arqueo aún: apertura 00:00 de hoy
        refCapital = Number(openingBaseline.capital ?? capitalTotal);
        refBancos = openingBaseline.bancos || {};
        source = 'today_opening';
      }

      // Gastos estrictamente posteriores a la referencia del día natural actual
      let gastosHoy = 0;
      const refTimeClean = source === 'today_first_arqueo' ? refTimestamp.replace('T', ' ').slice(0, 16) : '';
      const refIsEarlyMorning = refTimeClean.slice(11, 13) >= '00' && refTimeClean.slice(11, 13) <= '05';
      (state.personalExpenses || []).forEach(e => {
        const rawDate = String(e.date || e.fecha || '');
        if (rawDate.slice(0, 10) !== todayStr) return;
        // Si el gasto tiene hora exacta y hubo un arqueo hoy después de las 06:00, exigir que sea posterior
        if (refTimeClean && !refIsEarlyMorning && rawDate.length >= 16) {
          const expClean = rawDate.replace('T', ' ').slice(0, 16);
          if (expClean <= refTimeClean) return;
        }
        gastosHoy += Number(e.amount || 0);
      });
      gastosHoy = Number(gastosHoy.toFixed(2));

      const variacionHoy = Number((capitalTotal - refCapital).toFixed(2));
      const rawProfit = Number((variacionHoy + gastosHoy).toFixed(2));
      const profitHoy = Math.abs(rawProfit) < 0.005 ? 0 : rawProfit;

      return { todayStr, profitHoy, refCapital, refBancos, source };
    }
    window.__computeTodayDailyReference = __computeTodayDailyReference;

    // Vigilancia ligera de cambio de día natural (00:00) si la app queda abierta
    let __lastObservedCalendarDay = __getLocalDayAndYesterdayISO(new Date()).todayStr;
    const __checkMidnightRollover = () => {
      const nowDay = __getLocalDayAndYesterdayISO(new Date()).todayStr;
      if (nowDay !== __lastObservedCalendarDay) {
        __lastObservedCalendarDay = nowDay;
        __ensureTodayOpeningBaseline();
        if (typeof renderAirtmModule === 'function') renderAirtmModule();
      }
    };
    setInterval(__checkMidnightRollover, 60000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') __checkMidnightRollover();
    }, { passive: true });

    // ==========================================================
    // MODULE 1: ARQUEOS & AIRTM
    // ==========================================================
    // Último snapshot anterior al estado actual. Solo se usa para mostrar
    // la referencia numérica pequeña de Airtm / Bancos EUR / Bancos PEN.
    function renderAirtmModule() {
      const capitalTotal = calculateLiveCapitalTotal();
      const airtm = calculateAirtmBalance();
      const totalBancos = calculateTotalBancosEuro();
      const bancosSoles = calculateTotalBancosSoles();
      const loansEur = calculateConsolidatedLoansNetEUR();
      const capMadre = getCapitalSolesMadre();
      const difMadre = capMadre - bancosSoles;

      const cyc = calculatePersonalCycle();
      const pendingFijos = calculatePendingFixedExpensesSum(cyc.activeKey);

      const statCap = document.getElementById('stat-airtm-capital-total');
      if (statCap) animateNumericValue(statCap, capitalTotal, formatEUR);

      const statAirtm = document.getElementById('stat-airtm-balance');
      if (statAirtm) animateNumericValue(statAirtm, airtm, formatEUR);

      const statTotalBancos = document.getElementById('stat-total-bancos');
      if (statTotalBancos) animateNumericValue(statTotalBancos, totalBancos, formatEUR);

      const statBancosSoles = document.getElementById('stat-total-bancos-soles');
      if (statBancosSoles) animateNumericValue(statBancosSoles, bancosSoles, formatPEN, 560);

      const statAcc = document.getElementById('stat-acciones');
      if (statAcc) animateNumericValue(statAcc, state.acciones || 0, formatEUR);

      const statAccCount = document.getElementById('stat-acciones-count');
      if (statAccCount) statAccCount.innerText = `${(state.accionesLog || []).length} movs registrados`;

      const statLoans = document.getElementById('stat-loans-to-capital');
      if (statLoans) animateNumericValue(statLoans, loansEur, formatEUR);

      const statCapSoles = document.getElementById('stat-capital-soles');
      if (statCapSoles) animateNumericValue(statCapSoles, capMadre, formatPEN, 560);

      const statMadreCount = document.getElementById('stat-madre-count');
      if (statMadreCount) statMadreCount.innerText = `${(state.capitalMadreLog || []).length} movs registrados`;

      // Actualizar barra de distribución patrimonial estilo Apple Wallet (normalizada a 100%)
      const posAirtm = Math.max(0, airtm);
      const posEur = Math.max(0, totalBancos);
      const posLoans = Math.max(0, loansEur);
      const posAcc = Math.max(0, Number(state.acciones || 0));
      const positiveTotal = Math.max(1, posAirtm + posEur + posLoans + posAcc);
      const rawShares = [posAirtm, posEur, posLoans, posAcc].map(v => v > 0 ? Math.max(3, Math.round((v / positiveTotal) * 100)) : 0);
      const shareSum = rawShares.reduce((a, b) => a + b, 0);
      const [pAirtm, pEur, pLoans, pAcc] = shareSum > 100
        ? rawShares.map(v => Number(((v / shareSum) * 100).toFixed(2)))
        : rawShares;

      const segAirtm = document.getElementById('alloc-seg-airtm');
      const segEur = document.getElementById('alloc-seg-eur');
      const segLoans = document.getElementById('alloc-seg-loans');
      const segAcc = document.getElementById('alloc-seg-acc');
      if (segAirtm) segAirtm.style.width = `${pAirtm}%`;
      if (segEur) segEur.style.width = `${pEur}%`;
      if (segLoans) segLoans.style.width = `${pLoans}%`;
      if (segAcc) segAcc.style.width = `${pAcc}%`;

      const shareAirtm = document.getElementById('stat-airtm-share');
      if (shareAirtm) shareAirtm.innerText = `${Math.round((Math.max(0, airtm) / positiveTotal) * 100)}% del activo`;
      const shareEur = document.getElementById('stat-bancos-eur-share');
      if (shareEur) shareEur.innerText = `${Math.round((Math.max(0, totalBancos) / positiveTotal) * 100)}% en 12 cuentas`;
      const allocSummary = document.getElementById('wealth-allocation-summary');
      if (allocSummary) allocSummary.innerText = `Liquidez: ${formatEUR(airtm + totalBancos)}`;

      // Alerta de fijos pendientes en el balance general
      const alertBadge = document.getElementById('airtm-fijos-alert-badge');
      const alertText = document.getElementById('airtm-fijos-alert-text');
      if (alertBadge && alertText) {
        if (pendingFijos > 0) {
          alertBadge.classList.remove('hidden');
          alertText.innerText = `Fijos · ${formatEUR(pendingFijos)}`;
        } else {
          alertBadge.classList.add('hidden');
        }
      }

      const dailyRef = __computeTodayDailyReference(capitalTotal);
      const profitHoy = dailyRef.profitHoy;

      const profitElem = document.getElementById('stat-profit-hoy');
      if (profitElem) {
        if (profitHoy > 0.004) {
          profitElem.innerText = `+${formatEUR(profitHoy)}`;
          profitElem.className = 'stat-metric-number text-lg sm:text-xl font-black font-mono text-apple-green mt-1.5 leading-tight whitespace-nowrap tracking-tight';
        } else if (profitHoy < -0.004) {
          profitElem.innerText = formatEUR(profitHoy);
          profitElem.className = 'stat-metric-number text-lg sm:text-xl font-black font-mono text-apple-red mt-1.5 leading-tight whitespace-nowrap tracking-tight';
        } else {
          profitElem.innerText = formatEUR(0);
          profitElem.className = 'stat-metric-number text-lg sm:text-xl font-black font-mono text-apple-green mt-1.5 leading-tight whitespace-nowrap tracking-tight';
        }
      }

      const badgeMadre = document.getElementById('airtm-mother-badge');
      const halo = document.getElementById('airtm-halo');
      const badgeStatus = document.getElementById('airtm-status-badge');

      if (badgeMadre && halo && badgeStatus) {
        if (difMadre > 0) {
          badgeMadre.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-apple-red/10 text-apple-red border border-apple-red/20';
          badgeMadre.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-apple-red"></span> <span>-${formatPEN(difMadre)}</span>`;
          badgeStatus.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-apple-orange/15 text-apple-orange border border-apple-orange/20';
          badgeStatus.innerText = 'Soles comprometidos';
          halo.className = 'absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 bg-apple-red/15';
        } else if (difMadre < 0) {
          const excedente = Math.abs(difMadre);
          badgeMadre.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-apple-green/10 text-apple-green border border-apple-green/20';
          badgeMadre.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-apple-green"></span> <span>+${formatPEN(excedente)}</span>`;
          badgeStatus.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-apple-green/15 text-apple-green border border-apple-green/20';
          badgeStatus.innerText = 'Capital Operativo Libre';
          halo.className = 'absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 bg-apple-green/15';
        } else {
          badgeMadre.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-apple-gray-200/70 text-apple-gray-700 dark:bg-apple-gray-800 dark:text-gray-300 border border-black/5 dark:border-white/10';
          badgeMadre.innerHTML = `<span>${formatPEN(capMadre)}</span>`;
          badgeStatus.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-apple-gray-200/70 text-apple-gray-600 dark:bg-apple-gray-700/80 dark:text-apple-gray-300 border border-black/5 dark:border-white/10';
          badgeStatus.innerText = 'Equilibrio exacto';
          halo.className = 'absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 bg-apple-blue/10';
        }
      }

      const container = document.getElementById('bank-cards-grid');
      if (container && state.bancos) {
        container.innerHTML = '';
        const bankGradients = {
          'Airtm': 'from-blue-600 to-sky-400',
          'N26': 'from-teal-600 to-emerald-700',
          'Openbank': 'from-red-600 to-red-800',
          'BBVA': 'from-blue-700 to-indigo-900',
          'Imagin': 'from-sky-500 to-cyan-700',
          'Santander': 'from-red-600 to-rose-800',
          'Bunq': 'from-pink-500 to-purple-600',
          'Trade': 'from-zinc-700 to-black',
          'Wise': 'from-lime-500 to-emerald-600',
          'ING': 'from-orange-500 to-amber-600',
          'Vivid': 'from-violet-600 to-purple-800',
          'Sabadell': 'from-sky-700 to-blue-900',
          'Monzo': 'from-rose-500 to-orange-500',
          'BCP': 'from-blue-800 to-sky-900',
          'Interbank': 'from-emerald-600 to-teal-800'
        };

        // Variación del día natural actual (00:00 - 23:59) para cada bóveda/cuenta
        const dayReferenceBancos = dailyRef.refBancos || null;
        const fragCards = document.createDocumentFragment();

        for (const name of getOrderedBankNames(state.bancos)) {
          const balance = Number(state.bancos[name] || 0);
          const isZeroBalance = Math.abs(balance) < 0.005;
          const isSoles = (name === 'BCP' || name === 'Interbank');
          const grad = bankGradients[name] || 'from-gray-500 to-gray-700';
          const refBankBalance = (dayReferenceBancos && dayReferenceBancos[name] !== undefined)
            ? Number(dayReferenceBancos[name] || 0)
            : balance;
          const vaultDelta = Number((balance - refBankBalance).toFixed(2));
          const logo = getBankMiniLogo(name, grad);
          const hasDelta = Math.abs(vaultDelta) >= 0.005;
          const deltaText = !hasDelta
            ? '-'
            : vaultDelta > 0
              ? `+${isSoles ? formatPEN(vaultDelta) : formatEUR(vaultDelta)}`
              : `${isSoles ? formatPEN(vaultDelta) : formatEUR(vaultDelta)}`;
          const deltaClass = !hasDelta
            ? 'is-neutral'
            : vaultDelta > 0
              ? 'is-positive'
              : 'is-negative';

          const card = document.createElement('div');
          card.className = 'vault-bank-card vault-capsule-card ios-tap apple-card cursor-pointer';
          card.dataset.bank = name;
          card.onclick = () => openBankQuickEditor(name);
          card.innerHTML = `
            <div class="vault-capsule-left">
              ${logo}
              <div class="vault-capsule-info">
                <div class="vault-capsule-idle-slot"></div>
                <span class="vault-bank-name">${escapeHTML(name)}</span>
                <span class="vault-bank-currency">${isSoles ? 'PEN' : 'EUR'}</span>
              </div>
            </div>
            <div class="vault-capsule-right">
              <p class="vault-bank-balance${isZeroBalance ? ' is-zero-balance' : ''}">${isSoles ? formatPEN(balance) : formatEUR(balance)}</p>
              <span class="vault-bank-delta ${deltaClass}">${deltaText}</span>
            </div>
          `;
          fragCards.appendChild(card);
        }
        container.replaceChildren(fragCards);
      }

      renderCapitalEvolutionSparkline(capitalTotal);
      renderArqueoHistoryTable();
    }

    function renderCapitalEvolutionSparkline(liveCapital) {
      const svg = document.getElementById('capital-evolution-svg');
      const pill = document.getElementById('capital-evolution-pill');
      const rangeLabel = document.getElementById('capital-evolution-range-label');
      if (!svg) return;

      // Agrupar por fecha tomando el último cierre de cada día + punto en vivo actual
      const sorted = [...(state.arqueoHistory || [])]
        .filter(item => Number.isFinite(Number(item.capitalTotal)))
        .sort((a, b) => String(a.timestamp || '').localeCompare(String(b.timestamp || '')));

      const byDate = new Map();
      sorted.forEach(item => {
        const d = getArqueoDateOnly(item.timestamp);
        if (d) byDate.set(d, { date: d, value: Number(item.capitalTotal || 0) });
      });

      let points = Array.from(byDate.values()).slice(-24);
      const todayIso = getLocalDateISO(new Date());
      if (Number.isFinite(Number(liveCapital)) && Number(liveCapital) > 0) {
        if (points.length && points[points.length - 1].date === todayIso) {
          points[points.length - 1].value = Number(liveCapital);
        } else {
          points.push({ date: todayIso, value: Number(liveCapital) });
        }
      }

      if (points.length < 2) {
        const base = Number(liveCapital || 0);
        points = [
          { date: todayIso, value: base * 0.985 },
          { date: todayIso, value: base }
        ];
      }

      const values = points.map(p => p.value);
      const firstVal = values[0] || 0;
      const lastVal = values[values.length - 1] || 0;
      const delta = lastVal - firstVal;
      const pct = firstVal > 0 ? (delta / firstVal) * 100 : 0;
      const isPositive = delta >= -0.005;

      const isDarkTheme = document.documentElement.classList.contains('dark');
      const strokeColor = isPositive ? (isDarkTheme ? '#0A84FF' : '#34C759') : '#FF9500';
      const minVal = Math.min(...values);
      const maxVal = Math.max(...values);
      const span = Math.max(maxVal - minVal, Math.max(lastVal * 0.02, 10));

      const width = 640;
      const height = 160;
      const topPad = 18;
      const bottomPad = 14;
      const leftPad = 14;
      const rightPad = 18;
      const usableW = width - leftPad - rightPad;
      const usableH = height - topPad - bottomPad;

      const coords = points.map((p, idx) => {
        const x = leftPad + (idx / Math.max(1, points.length - 1)) * usableW;
        const norm = (p.value - minVal) / span;
        const y = topPad + (1 - norm) * usableH;
        return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), value: p.value, date: p.date };
      });

      // Curva suave Catmull-Rom / Bézier cúbica estilo Apple Stocks
      let dPath = `M ${coords[0].x} ${coords[0].y}`;
      for (let i = 0; i < coords.length - 1; i++) {
        const p0 = coords[i === 0 ? 0 : i - 1];
        const p1 = coords[i];
        const p2 = coords[i + 1];
        const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1];
        const cp1x = Number((p1.x + (p2.x - p0.x) / 6).toFixed(1));
        const cp1y = Number((p1.y + (p2.y - p0.y) / 6).toFixed(1));
        const cp2x = Number((p2.x - (p3.x - p1.x) / 6).toFixed(1));
        const cp2y = Number((p2.y - (p3.y - p1.y) / 6).toFixed(1));
        dPath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
      }

      const lastPt = coords[coords.length - 1];
      const areaPath = `${dPath} L ${lastPt.x} ${height} L ${coords[0].x} ${height} Z`;

      svg.innerHTML = `
        <defs>
          <linearGradient id="capitalSparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.30" />
            <stop offset="68%" stop-color="${strokeColor}" stop-opacity="0.10" />
            <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="capitalLineFade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.48" />
            <stop offset="35%" stop-color="${strokeColor}" stop-opacity="0.78" />
            <stop offset="100%" stop-color="${strokeColor}" stop-opacity="1" />
          </linearGradient>
        </defs>
        <path d="${areaPath}" fill="url(#capitalSparkGrad)" />
        <path d="${dPath}" fill="none" stroke="${strokeColor}" stroke-opacity="0.20" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" class="sparkline-glow-line" />
        <path d="${dPath}" fill="none" stroke="url(#capitalLineFade)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" class="sparkline-path-line" pathLength="1" />
        <circle cx="${lastPt.x}" cy="${lastPt.y}" r="7" fill="${strokeColor}" fill-opacity="0.16" />
        <circle cx="${lastPt.x}" cy="${lastPt.y}" r="4.2" fill="${strokeColor}" stroke="white" stroke-opacity="0.82" stroke-width="1.4" class="sparkline-dot-pulse" />
        <!-- V11 · Luz viajera por la curva real. SVG nativo, sin temporizadores por fotograma. -->
        <circle class="ledger-capital-traveler" r="3.2" fill="${strokeColor}" opacity="0" aria-hidden="true">
          <animateMotion dur="23s" repeatCount="indefinite" path="${dPath}" calcMode="linear" />
          <animate attributeName="opacity" dur="23s" repeatCount="indefinite" values="0;0;.75;.88;.7;0;0" keyTimes="0;.13;.20;.52;.68;.81;1" />
        </circle>
      `;

      if (pill) {
        if (points.length >= 2 && Math.abs(delta) >= 0.01) {
          pill.classList.remove('hidden');
          pill.className = `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono font-bold border ${
            isPositive
              ? 'bg-apple-green/10 text-apple-green border-apple-green/20'
              : 'bg-apple-orange/10 text-apple-orange border-apple-orange/20'
          }`;
          pill.innerHTML = `${isPositive ? '▲' : '▼'} ${isPositive ? '+' : ''}${formatEUR(delta)} (${isPositive ? '+' : ''}${pct.toFixed(1)}%)`;
        } else {
          pill.classList.add('hidden');
        }
      }

      if (rangeLabel) {
        if (points.length > 2) {
          rangeLabel.innerText = `Evolución últimos ${points.length} cierres`;
        } else {
          rangeLabel.innerText = '';
        }
      }
    }

    function renderArqueoHistoryTable(filter = '') {
      const tbody = document.getElementById('arqueo-table-body');
      if (!tbody) return;
      tbody.innerHTML = '';

      const query = filter.toLowerCase().trim();
      const list = (state.arqueoHistory || []).filter(item => {
        if (!query) return true;
        return (item.timestamp && item.timestamp.toLowerCase().includes(query));
      });

      const countPill = document.getElementById('arqueo-count-pill');
      if (countPill) countPill.innerText = `${list.length} snapshots`;

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="22" class="py-8 text-center text-xs text-apple-gray-400">Sin snapshots registrados en la base de datos</td></tr>`;
        return;
      }

      list.forEach((item) => {
        const tr = document.createElement('tr');
        tr.className = 'longpress-row hover:bg-apple-gray-50/70 dark:hover:bg-apple-gray-800/40 transition group';
        tr.id = `row-${item.id}`;

        const longPressIndicator = document.createElement('span');
        longPressIndicator.className = 'longpress-indicator';
        longPressIndicator.setAttribute('aria-hidden', 'true');

        let pressTimer = null;
        let pressStartX = 0;
        let pressStartY = 0;
        let longPressTriggered = false;

        const cancelLongPress = () => {
          if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
          }
          if (!longPressTriggered) tr.classList.remove('longpress-arming');
        };

        tr.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          pressStartX = e.clientX;
          pressStartY = e.clientY;
          longPressTriggered = false;
          tr.classList.add('longpress-arming');
          pressTimer = setTimeout(() => {
            longPressTriggered = true;
            tr.classList.remove('longpress-arming');
            tr.classList.add('longpress-ready');
            if (navigator.vibrate) navigator.vibrate(12);
            setTimeout(() => tr.classList.remove('longpress-ready'), 280);
            openEditArqueoModal(item.id);
            pressTimer = null;
          }, 650);
        });

        tr.addEventListener('pointermove', (e) => {
          if (!pressTimer) return;
          const movedX = Math.abs(e.clientX - pressStartX);
          const movedY = Math.abs(e.clientY - pressStartY);
          if (movedX > 10 || movedY > 10) cancelLongPress();
        });

        tr.addEventListener('pointerup', cancelLongPress);
        tr.addEventListener('pointercancel', cancelLongPress);
        tr.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'mouse') cancelLongPress();
        });

        const itemDate = getArqueoDateOnly(item.timestamp);
        const isLastOfDay = (state.arqueoHistory || [])
          .filter(x => getArqueoDateOnly(x.timestamp) === itemDate)
          .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))[0]?.id === item.id;

        const difVal = isLastOfDay ? Number(item.dif || 0) : 0;
        const difBadge = !isLastOfDay
          ? '<span class="text-apple-gray-300">—</span>'
          : (difVal >= 0
            ? `<span class="text-apple-green font-semibold">+${formatEUR(difVal)}</span>`
            : `<span class="text-apple-red font-semibold">${formatEUR(difVal)}</span>`);

        const gastosVal = isLastOfDay ? Number(item.gastosDia || 0) : 0;
        const gastosBadge = !isLastOfDay
          ? '<span class="text-apple-gray-300">—</span>'
          : (gastosVal > 0 ? formatEUR(gastosVal) : '—');

        const profitVal = isLastOfDay ? Number(item.profitHoy || 0) : 0;
        const profitBadge = !isLastOfDay
          ? '<span class="text-apple-gray-300">—</span>'
          : (profitVal >= 0
            ? `<span class="text-apple-green font-bold">+${formatEUR(profitVal)}</span>`
            : `<span class="text-apple-red font-bold">${formatEUR(profitVal)}</span>`);

        const b = item.bancos || {};

        tr.innerHTML = `
          <td class="arqueo-sticky-col py-3 px-3 font-semibold text-apple-gray-800 dark:text-gray-200">${escapeHTML(item.timestamp)}</td>
          <td class="py-3 px-3 text-right font-black text-apple-gray-900 dark:text-white">${formatEUR(item.capitalTotal)}</td>
          <td class="py-3 px-3 text-right" title="Capital actual − cierre anterior registrado">${difBadge}</td>
          <td class="py-3 px-3 text-right text-apple-gray-400">${gastosBadge}</td>
          <td class="py-3 px-3 text-right" title="Variación + gastos del día">${profitBadge}</td>
          <td class="py-3 px-2 text-right">${b['Airtm'] !== undefined ? formatEUR(b['Airtm']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['N26'] !== undefined ? formatEUR(b['N26']) : '—'}</td>
          <td class="py-3 px-2 text-right text-apple-red font-bold">${b['Openbank'] !== undefined ? formatEUR(b['Openbank']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['BBVA'] !== undefined ? formatEUR(b['BBVA']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['Imagin'] !== undefined ? formatEUR(b['Imagin']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['Santander'] !== undefined ? formatEUR(b['Santander']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['Bunq'] !== undefined ? formatEUR(b['Bunq']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['Trade'] !== undefined ? formatEUR(b['Trade']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['Wise'] !== undefined ? formatEUR(b['Wise']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['ING'] !== undefined ? formatEUR(b['ING']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['Vivid'] !== undefined ? formatEUR(b['Vivid']) : '—'}</td>
          <td class="py-3 px-2 text-right text-apple-blue font-bold">${b['Sabadell'] !== undefined ? formatEUR(b['Sabadell']) : '—'}</td>
          <td class="py-3 px-2 text-right text-apple-pink font-bold">${b['Monzo'] !== undefined ? formatEUR(b['Monzo']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['BCP'] !== undefined ? formatPEN(b['BCP']) : '—'}</td>
          <td class="py-3 px-2 text-right">${b['Interbank'] !== undefined ? formatPEN(b['Interbank']) : '—'}</td>
          <td class="py-3 px-2 text-right text-apple-blue">${formatEUR(item.porCobrarEur || 0)}</td>
          <td class="py-3 px-3 text-center">
            <button type="button" data-arqueo-edit-id="${escapeHTML(item.id)}" class="ios-tap px-2.5 py-1 rounded-lg text-apple-blue hover:bg-apple-blue/10 border border-apple-blue/20 transition flex items-center gap-1 mx-auto text-[11px] font-semibold" title="Editar snapshot o eliminarlo">
              <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
              <span>Editar</span>
            </button>
          </td>
        `;
        tr.firstElementChild?.appendChild(longPressIndicator);
        const editBtn = tr.querySelector('[data-arqueo-edit-id]');
        if (editBtn) editBtn.addEventListener('click', (ev) => { ev.stopPropagation(); openEditArqueoModal(item.id); });
        tbody.appendChild(tr);
      });
      refreshIcons(tbody);
    }

    function getArqueoDateOnly(timestamp) {
      if (!timestamp) return '';
      return String(timestamp).slice(0, 10);
    }

    function getPreviousArqueoReference(timestamp, excludeId = null) {
      const currentDate = getArqueoDateOnly(timestamp);
      return (state.arqueoHistory || [])
        .filter(item => item.id !== excludeId && getArqueoDateOnly(item.timestamp) < currentDate)
        .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))[0] || null;
    }

    function recalculateArqueoMetrics() {
      const sorted = [...(state.arqueoHistory || [])]
        .sort((a, b) => String(a.timestamp || '').localeCompare(String(b.timestamp || '')));

      const lastByDate = new Map();
      const difByDate = new Map();

      sorted.forEach((item, index) => {
        const date = getArqueoDateOnly(item.timestamp);
        lastByDate.set(date, item);

        const previous = index > 0 ? sorted[index - 1] : null;
        const dif = previous
          ? Number((Number(item.capitalTotal || 0) - Number(previous.capitalTotal || 0)).toFixed(2))
          : 0;

        item.dif = dif;
        item.gastosDia = 0;
        item.profitHoy = 0;

        difByDate.set(date, Number(((difByDate.get(date) || 0) + dif).toFixed(2)));
      });

      const dates = [...lastByDate.keys()].filter(Boolean).sort();

      dates.forEach((date, index) => {
        const item = lastByDate.get(date);
        const previousDate = index > 0 ? dates[index - 1] : null;
        const gastos = getExpensesForArqueoClosure(date, previousDate);
        const difDia = Number((difByDate.get(date) || 0).toFixed(2));

        item.gastosDia = gastos;
        item.profitHoy = Number((difDia + gastos).toFixed(2));
      });

      sorted.forEach(item => {
        const date = getArqueoDateOnly(item.timestamp);
        const cierre = lastByDate.get(date);
        if (cierre && item.id !== cierre.id) {
          item.gastosDia = 0;
          item.profitHoy = 0;
        }
      });
    }

    async function persistArqueoMetrics() {
      const prevMap = new Map(
        (state.arqueoHistory || []).map(item => [
          item.id,
          item._dbSig || `${Number(item.dif || 0).toFixed(2)}|${Number(item.profitHoy || 0).toFixed(2)}|${Number(item.gastosDia || 0).toFixed(2)}`
        ])
      );

      recalculateArqueoMetrics();
      safeLocalStorageSet(LOCAL_STORAGE_BACKUP, JSON.stringify(state));
      if (!supabaseClient) return;

      const changedItems = (state.arqueoHistory || []).filter(item => {
        const nextSig = `${Number(item.dif || 0).toFixed(2)}|${Number(item.profitHoy || 0).toFixed(2)}|${Number(item.gastosDia || 0).toFixed(2)}`;
        return prevMap.get(item.id) !== nextSig;
      });

      if (changedItems.length === 0) return;

      isPersistingArqueoMetrics = true;
      try {
        await Promise.all(changedItems.map(async (item) => {
          const difVal = Number(item.dif || 0);
          const profitVal = Number(item.profitHoy || 0);
          const gastoVal = Number(item.gastosDia || 0);
          const { error } = await supabaseClient.from('arqueos').update({
            dif: difVal,
            profit: profitVal,
            gasto_personal_dia: gastoVal
          }).eq('id', item.id);
          if (error) throw error;
          item._dbSig = `${difVal.toFixed(2)}|${profitVal.toFixed(2)}|${gastoVal.toFixed(2)}`;
        }));
        safeLocalStorageSet(LOCAL_STORAGE_BACKUP, JSON.stringify(state));
      } finally {
        isPersistingArqueoMetrics = false;
      }
    }

    async function takeArqueoSnapshot() {
      const btn = document.getElementById('btn-snapshot-trigger');
      const label = document.getElementById('snapshot-btn-label');
      if (btn && label) {
        btn.classList.add('opacity-75');
        btn.disabled = true;
        label.innerText = 'Verificando FX en vivo...';
      }

      try {
        await fetchLiveFxRates();

        const liveCap = calculateLiveCapitalTotal();
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const timeStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

        const sortedSnapshots = [...(state.arqueoHistory || [])]
          .sort((a, b) => String(a.timestamp || '').localeCompare(String(b.timestamp || '')));
        const previousSnap = sortedSnapshots.length ? sortedSnapshots[sortedSnapshots.length - 1] : null;
        const dif = previousSnap
          ? Number((liveCap - Number(previousSnap.capitalTotal || 0)).toFixed(2))
          : 0;

        const gastosDia = 0;
        const profitHoy = 0;
        const snapId = 'arq_' + Date.now();
        const capMadre = getCapitalSolesMadre();

        const newSnap = {
          id: snapId,
          fecha: timeStr,
          airtm: state.bancos['Airtm'] || 0,
          n26: state.bancos['N26'] || 0,
          openbank: state.bancos['Openbank'] || 0,
          bbva: state.bancos['BBVA'] || 0,
          imagin: state.bancos['Imagin'] || 0,
          santander: state.bancos['Santander'] || 0,
          bunq: state.bancos['Bunq'] || 0,
          trade: state.bancos['Trade'] || 0,
          wise: state.bancos['Wise'] || 0,
          ing: state.bancos['ING'] || 0,
          vivid: state.bancos['Vivid'] || 0,
          sabadell: state.bancos['Sabadell'] || 0,
          monzo: state.bancos['Monzo'] || 0,
          bcp: state.bancos['BCP'] || 0,
          interbank: state.bancos['Interbank'] || 0,
          por_cobrar: calculateConsolidatedLoansNetEUR(),
          deudas: 0,
          suma: Number(liveCap.toFixed(2)),
          profit: Number(profitHoy.toFixed(2)),
          acciones: Number((state.acciones || 0).toFixed(2)),
          capital_soles: Number(capMadre.toFixed(2)),
          gasto_personal_dia: Number(gastosDia.toFixed(2)),
          dif: Number(dif.toFixed(2))
        };

        if (supabaseClient) {
          let { error } = await supabaseClient.from('arqueos').insert(newSnap);
          if (error && String(error.message || '').toLowerCase().includes('monzo')) {
            const { monzo, ...snapCompat } = newSnap;
            const retry = await supabaseClient.from('arqueos').insert(snapCompat);
            error = retry.error;
          }
          if (error) throw error;
        } else {
          state.arqueoHistory.unshift({
            id: newSnap.id, timestamp: newSnap.fecha, capitalTotal: newSnap.suma, dif: newSnap.dif,
            gastosDia: newSnap.gasto_personal_dia, profitHoy: newSnap.profit,
            _dbSig: `${newSnap.dif.toFixed(2)}|${newSnap.profit.toFixed(2)}|${newSnap.gasto_personal_dia.toFixed(2)}`,
            fxPen: state.fxRates?.PEN || 3.88,
            fxUsd: state.fxRates?.USD || 1.08, bancos: {
              Airtm:newSnap.airtm,N26:newSnap.n26,Openbank:newSnap.openbank,BBVA:newSnap.bbva,Imagin:newSnap.imagin,Santander:newSnap.santander,
              Bunq:newSnap.bunq,Trade:newSnap.trade,Wise:newSnap.wise,ING:newSnap.ing,Vivid:newSnap.vivid,Sabadell:newSnap.sabadell,Monzo:newSnap.monzo,
              BCP:newSnap.bcp,Interbank:newSnap.interbank
            }, porCobrarEur:newSnap.por_cobrar, accionesEur:newSnap.acciones, capitalSolesMadre:newSnap.capital_soles
          });
        }
        await syncAllFromCloud();
        await persistArqueoMetrics();
        renderArqueoHistoryTable(document.getElementById('arqueo-search')?.value || '');
        showToast('Snapshot Guardado', `Arqueo subido con FX ${state.fxRates.PEN.toFixed(2)} S/.: ${formatEUR(liveCap)}`, true);
      } catch (err) {
        console.error('Error guardando snapshot:', err);
        showToast('No se guardó el snapshot', err?.message || 'Error al registrar el arqueo en la nube.', false);
      } finally {
        if (btn && label) {
          btn.classList.remove('opacity-75');
          btn.disabled = false;
          label.innerText = 'Registrar Snapshot';
        }
      }
    }

    function openEditArqueoModal(id) {
      const snap = (state.arqueoHistory || []).find(x => x.id === id);
      if (!snap) return;

      const idEl = document.getElementById('edit-arq-id');
      const tsEl = document.getElementById('edit-arq-timestamp');
      const gastosEl = document.getElementById('edit-arq-gastos');
      const profitEl = document.getElementById('edit-arq-profit');
      if (idEl) idEl.value = snap.id;
      if (tsEl) tsEl.value = snap.timestamp;
      if (gastosEl) gastosEl.value = snap.gastosDia || 0;
      if (profitEl) profitEl.value = Number(snap.profitHoy || 0).toFixed(2);

      const grid = document.getElementById('edit-arq-bancos-grid');
      if (grid) {
        grid.innerHTML = '';
        const banksList = getOrderedBankNames(snap.bancos || state.bancos);

        banksList.forEach(bName => {
          const isSoles = (bName === 'BCP' || bName === 'Interbank');
          const val = Number(snap.bancos ? (snap.bancos[bName] || 0) : 0);
          const safeBank = escapeHTML(bName);
          const col = document.createElement('div');
          col.innerHTML = `
            <label class="block text-[10px] font-semibold text-apple-gray-500 mb-0.5">${safeBank} (${isSoles ? 'S/.' : '€'})</label>
            <input type="number" step="0.01" name="edit_b_${safeBank}" value="${Number.isFinite(val) ? val : 0}" inputmode="decimal" class="w-full px-2 py-1.5 text-xs font-mono font-bold rounded-xl bg-apple-gray-100 dark:bg-apple-gray-800 border border-apple-gray-300 dark:border-apple-gray-700 focus:outline-none focus:border-apple-blue">
          `;
          grid.appendChild(col);
        });
      }

      openModal('modal-edit-arqueo');
    }

    async function handleSaveEditedArqueo(e) {
      e.preventDefault();
      const form = new FormData(e.target);
      const id = form.get('arqueo_id');
      const snap = (state.arqueoHistory || []).find(x => x.id === id);
      if (!snap) return;

      const nextTimestamp = form.get('timestamp');
      const updatedBanks = {};
      const banksList = getOrderedBankNames(snap.bancos || state.bancos);
      banksList.forEach(bName => {
        updatedBanks[bName] = parseFloat(form.get(`edit_b_${bName}`)) || 0;
      });

      const capMadre = getCapitalSolesMadre(snap.capitalSolesMadre !== undefined ? snap.capitalSolesMadre : state.capitalSolesMadre);
      const fx = Number(snap.fxPen || state.fxRates?.PEN || 3.88);
      const newTotal = calculateCapitalFromComponents({
        bancos: updatedBanks,
        acciones: snap.accionesEur || 0,
        loansEur: snap.porCobrarEur || 0,
        capitalMadre: capMadre,
        fx
      });
      const capitalTotal = Number(newTotal.toFixed(2));
      const referenceSnap = getPreviousArqueoReference(nextTimestamp, snap.id);
      const dif = Number(((referenceSnap ? capitalTotal - Number(referenceSnap.capitalTotal || 0) : 0)).toFixed(2));
      const editDate = getArqueoDateOnly(nextTimestamp);
      const editPreviousDate = referenceSnap ? getArqueoDateOnly(referenceSnap.timestamp) : null;
      const gastosDia = getExpensesForArqueoClosure(editDate, editPreviousDate);
      const profitHoy = Number((dif + gastosDia).toFixed(2));

      try {
        if (supabaseClient) {
          const updatePayload = {
            fecha: nextTimestamp,
            airtm: updatedBanks['Airtm'] || 0,
            n26: updatedBanks['N26'] || 0,
            openbank: updatedBanks['Openbank'] || 0,
            bbva: updatedBanks['BBVA'] || 0,
            imagin: updatedBanks['Imagin'] || 0,
            santander: updatedBanks['Santander'] || 0,
            bunq: updatedBanks['Bunq'] || 0,
            trade: updatedBanks['Trade'] || 0,
            wise: updatedBanks['Wise'] || 0,
            ing: updatedBanks['ING'] || 0,
            vivid: updatedBanks['Vivid'] || 0,
            sabadell: updatedBanks['Sabadell'] || 0,
            monzo: updatedBanks['Monzo'] || 0,
            bcp: updatedBanks['BCP'] || 0,
            interbank: updatedBanks['Interbank'] || 0,
            gasto_personal_dia: gastosDia,
            profit: profitHoy,
            dif: dif,
            suma: capitalTotal
          };
          let { error } = await supabaseClient.from('arqueos').update(updatePayload).eq('id', id);
          if (error && String(error.message || '').toLowerCase().includes('monzo')) {
            const { monzo, ...compatPayload } = updatePayload;
            const retry = await supabaseClient.from('arqueos').update(compatPayload).eq('id', id);
            error = retry.error;
          }
          if (error) throw error;
        }

        snap.timestamp = nextTimestamp;
        snap.bancos = updatedBanks;
        snap.capitalTotal = capitalTotal;
        snap.dif = dif;
        snap.gastosDia = gastosDia;
        snap.profitHoy = profitHoy;

        await syncAllFromCloud();
        await persistArqueoMetrics();
        renderArqueoHistoryTable(document.getElementById('arqueo-search')?.value || '');
        closeModal('modal-edit-arqueo');
        showToast('Snapshot Actualizado', 'Capital, variación, gastos y profit han quedado recalculados.', true);
      } catch (err) {
        console.error('Error actualizando snapshot:', err);
        showToast('No se actualizó el snapshot', err?.message || 'Supabase rechazó la actualización.', false);
      }
    }

    async function confirmDeleteFromEditModal() {
      const id = document.getElementById('edit-arq-id')?.value;
      if (!id) return;

      try {
        if (supabaseClient) {
          const { error } = await supabaseClient.from('arqueos').delete().eq('id', id);
          if (error) throw error;
        }

        state.arqueoHistory = (state.arqueoHistory || []).filter(item => String(item.id) !== String(id));
        recalculateArqueoMetrics();
        if (typeof __syncTodayOpeningBaselineFromCloud === 'function') {
          __syncTodayOpeningBaselineFromCloud();
        }
        safeLocalStorageSet(LOCAL_STORAGE_BACKUP, JSON.stringify(state));

        if (supabaseClient) {
          for (const item of state.arqueoHistory || []) {
            const { error: metricError } = await supabaseClient.from('arqueos').update({
              dif: Number(item.dif || 0),
              profit: Number(item.profitHoy || 0),
              gasto_personal_dia: Number(item.gastosDia || 0)
            }).eq('id', item.id);
            if (metricError) throw metricError;
          }
        }

        closeModal('modal-edit-arqueo');
        renderArqueoHistoryTable(document.getElementById('arqueo-search')?.value || '');
        await syncAllFromCloud();
        showToast('Snapshot Eliminado', 'La fila fue eliminada y las métricas posteriores fueron recalculadas.', true);
      } catch (err) {
        console.error('Error eliminando snapshot:', err);
        showToast('No se pudo eliminar', 'La fila no se eliminó porque Supabase devolvió un error.', false);
      }
    }

    function getCycleKeyForDate(dateObj, startDay = 15) {
      const yr = dateObj.getFullYear();
      const mo = dateObj.getMonth();
      const dt = dateObj.getDate();

      let cycleYear = yr;
      let cycleMonth = mo;

      if (dt < startDay) {
        cycleMonth = mo - 1;
        if (cycleMonth < 0) {
          cycleMonth = 11;
          cycleYear = yr - 1;
        }
      }
      const pad = (n) => String(n).padStart(2, '0');
      return `${cycleYear}-${pad(cycleMonth + 1)}`;
    }

    /* =========================================================================
       PERSONAL MEMOIZATION & 60FPS SECTION DIFFING ENGINE
       Evita recalcular totales, porcentajes y barras o repintar DOM intacto.
       ========================================================================= */
    const __personalPerfCache = {
      cycleSig: '',
      cycleResult: null,
      cycleExpensesSig: '',
      cycleExpensesList: [],
      fixedStateSig: '',
      paidExpenseCatMap: new Map(),
      expenseByIdMap: new Map(),
      expensesSigForIdMap: '',
      parsedConceptMap: new Map(),
      visualStyleMap: new Map(),
      fixedCatMap: new Map(),
      insightsSig: '',
      insightsModel: null,
      domHeroSig: '',
      domDropdownSig: '',
      domFixedSig: '',
      domBcpSig: '',
      domExpensesSig: '',
      domCategoriesSig: '',
      domWalletRingSig: '',
      expensesChunkRaf: 0
    };

    function __hashExpensesFast(list) {
      if (!Array.isArray(list) || !list.length) return '0';
      let h = 2166136261 >>> 0;
      let sum = 0;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        const amt = Number(e?.amount || 0);
        sum += amt;
        const s = `${e?.id}|${e?.date || e?.fecha || ''}|${amt}|${e?.originalAmount ?? ''}|${e?.source || ''}|${e?.concept || ''}|${e?.bank || ''}`;
        for (let j = 0; j < s.length; j++) {
          h ^= s.charCodeAt(j);
          h = Math.imul(h, 16777619) >>> 0;
        }
      }
      return `${list.length}:${sum.toFixed(2)}:${h}`;
    }

    function __hashFixedFast() {
      const fixed = Array.isArray(state.personalFixedExpenses) ? state.personalFixedExpenses : [];
      const fPart = fixed.map(f => `${f?.id}:${f?.amount}:${f?.concept}:${f?.bank}:${f?.chargeDay}:${f?.category || ''}:${f?.subcategory || ''}`).join(';');
      let sPart = '';
      const cs = state.fixedExpensesCycleState;
      if (cs && typeof cs === 'object') {
        const keys = Object.keys(cs).sort();
        for (let i = 0; i < keys.length; i++) {
          const ck = keys[i];
          const entries = cs[ck];
          if (!entries || typeof entries !== 'object') continue;
          const fIds = Object.keys(entries).sort();
          for (let j = 0; j < fIds.length; j++) {
            const p = entries[fIds[j]];
            if (p) sPart += `${ck}.${fIds[j]}:${p.paid ? 1 : 0}:${p.expenseId || ''}:${p.paidAmount ?? ''}:${p.bank || ''}:${p.paidCategory || ''}:${p.paidSubcategory || ''}:${p.paidConcept || ''}|`;
          }
        }
      }
      return `${fixed.length}#${fPart}#${sPart}`;
    }

    function __getExpenseByIdFast(id) {
      const expList = Array.isArray(state.personalExpenses) ? state.personalExpenses : [];
      const sig = __hashExpensesFast(expList);
      if (__personalPerfCache.expensesSigForIdMap !== sig) {
        const m = new Map();
        for (let i = 0; i < expList.length; i++) {
          const item = expList[i];
          if (item && item.id !== undefined) m.set(String(item.id), item);
        }
        __personalPerfCache.expenseByIdMap = m;
        __personalPerfCache.expensesSigForIdMap = sig;
      }
      return __personalPerfCache.expenseByIdMap.get(String(id)) || null;
    }

    function __getPersonalCycleSignature(activeKey, nowDayKey) {
      const startDay = state.cycleStartDay || 15;
      const budget = Number((state.cycleBudgets && state.cycleBudgets[activeKey]) || state.personalBudget || 600);
      return `${activeKey}|${startDay}|${nowDayKey}|${budget}|${__hashExpensesFast(state.personalExpenses)}|${__hashFixedFast()}`;
    }

    window.__getPersonalPerfCache = __personalPerfCache;

    function isFixedExpenseDueInCycle(f, cycleKey) {
      if (!f || f.frequency !== 'bimonthly') return true;
      const anchor = /^\d{4}-\d{2}$/.test(String(f.anchorCycle || '')) ? String(f.anchorCycle) : '2026-12';
      const target = /^\d{4}-\d{2}$/.test(String(cycleKey || '')) ? String(cycleKey) : anchor;
      const [ay, am] = anchor.split('-').map(Number);
      const [ty, tm] = target.split('-').map(Number);
      const diffMonths = (ty - ay) * 12 + (tm - am);
      return Math.abs(diffMonths) % 2 === 0;
    }

    function calculatePersonalCycle(targetCycleKey = null) {
      const now = new Date();
      const startDay = state.cycleStartDay || 15;
      const currentCycleKey = getCycleKeyForDate(now, startDay);
      const activeKey = targetCycleKey || (cycleSelectionIsManual ? selectedCycleKey : currentCycleKey) || currentCycleKey;
      selectedCycleKey = activeKey;

      const nowDayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${now.getHours()}`;
      const sig = __getPersonalCycleSignature(activeKey, nowDayKey);
      if (__personalPerfCache.cycleSig === sig && __personalPerfCache.cycleResult) {
        return __personalPerfCache.cycleResult;
      }

      const [cYr, cMo] = activeKey.split('-').map(Number);
      const cycleStart = new Date(cYr, cMo - 1, startDay);
      const nextMonth = cMo === 12 ? 1 : cMo + 1;
      const nextYear = cMo === 12 ? cYr + 1 : cYr;
      const cycleEnd = new Date(nextYear, nextMonth - 1, startDay - 1, 23, 59, 59);
      const startMs = cycleStart.getTime();
      const endMs = cycleEnd.getTime();

      if (!state.cycleBudgets) state.cycleBudgets = {};
      const budget = Number(state.cycleBudgets[activeKey] || state.personalBudget || 600);

      const cycState = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[activeKey]) || {};
      const fixedExpenseIdsInCycle = new Set();
      const cycValues = Object.values(cycState);
      for (let i = 0; i < cycValues.length; i++) {
        const info = cycValues[i];
        if (info && info.paid && info.expenseId) fixedExpenseIdsInCycle.add(String(info.expenseId));
      }

      let totalSpent = 0;
      const expList = state.personalExpenses || [];
      for (let i = 0; i < expList.length; i++) {
        const exp = expList[i];
        if (fixedExpenseIdsInCycle.has(String(exp.id))) continue;
        const ts = parseLedgerTimestamp(exp.date);
        if (ts >= startMs && ts <= endMs) {
          totalSpent += Number(exp.amount || 0);
        }
      }

      let totalFixed = 0;
      let totalFixedPaid = 0;
      let totalFixedPending = 0;
      let countPaid = 0;
      let countPending = 0;

      const fixedList = state.personalFixedExpenses || [];
      for (let i = 0; i < fixedList.length; i++) {
        const f = fixedList[i];
        const paymentInfo = cycState[f.id] || cycState[String(f.id)] || null;
        const isPaid = !!(paymentInfo && paymentInfo.paid);
        const isDue = isFixedExpenseDueInCycle(f, activeKey);
        if (!isDue && !isPaid) continue;
        const linkedPaidExpense = paymentInfo?.expenseId ? __getExpenseByIdFast(paymentInfo.expenseId) : null;
        const cycleAmount = isPaid
          ? Math.max(0, Number(paymentInfo.paidAmount ?? linkedPaidExpense?.amount ?? f.amount) || 0)
          : Math.max(0, Number(f.amount || 0));
        totalFixed += cycleAmount;
        if (isPaid) {
          totalFixedPaid += cycleAmount;
          countPaid++;
        } else {
          totalFixedPending += cycleAmount;
          countPending++;
        }
      }

      const variableBudget = Math.max(0, budget - totalFixed);
      const availableVariable = Math.max(0, variableBudget - totalSpent);
      const availableTotal = budget - (totalSpent + totalFixed);

      const msPerDay = 1000 * 60 * 60 * 24;
      const daysRemaining = Math.max(1, Math.ceil((cycleEnd - now) / msPerDay));
      const dailyAllowance = availableVariable > 0 ? (availableVariable / daysRemaining) : 0;

      const daysPassed = Math.max(1, Math.floor((now - cycleStart) / msPerDay));
      const burnRatePerDay = totalSpent / daysPassed;
      const projectedTotalSpent = totalFixed + totalSpent + (burnRatePerDay * daysRemaining);
      const projectedDifference = budget - projectedTotalSpent;

      const result = {
        activeKey,
        currentCycleKey,
        isCurrent: activeKey === currentCycleKey,
        budget,
        totalFixed,
        totalFixedPaid,
        totalFixedPending,
        countPaid,
        countPending,
        variableBudget,
        availableVariable,
        availableTotal,
        totalSpent,
        daysRemaining,
        dailyAllowance,
        burnRatePerDay,
        projectedDifference,
        cycleStart,
        cycleEnd,
        __sig: sig
      };
      __personalPerfCache.cycleSig = sig;
      __personalPerfCache.cycleResult = result;
      return result;
    }

    function changeActiveCycle(key) {
      selectedCycleKey = key;
      cycleSelectionIsManual = true;
      renderPersonalModule();
    }

    function populateCycleDropdown(activeKey) {
      const selects = [
        document.getElementById('select-active-cycle'),
        document.getElementById('select-active-cycle-mobile')
      ].filter(Boolean);
      if (!selects.length) return;

      const now = new Date();
      const startDay = state.cycleStartDay || 15;
      const dropSig = `${activeKey}|${startDay}|${now.getFullYear()}-${now.getMonth()}`;
      if (__personalPerfCache.domDropdownSig === dropSig && selects[0].options.length > 0) {
        selects.forEach(s => { if (s.value !== activeKey) s.value = activeKey; });
        return;
      }
      __personalPerfCache.domDropdownSig = dropSig;

      const months = [];
      for (let i = -3; i <= 3; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() + i, startDay);
        const pad = (n) => String(n).padStart(2, '0');
        const k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
        if (!months.includes(k)) months.push(k);
      }

      selects.forEach(select => {
        const frag = document.createDocumentFragment();
        months.forEach(k => {
          const opt = document.createElement('option');
          opt.value = k;
          const [yr, mo] = k.split('-');
          const monthName = new Date(parseInt(yr), parseInt(mo) - 1, 1).toLocaleString('es-ES', { month: 'short' });
          opt.textContent = `${monthName.toUpperCase()} ${yr}`;
          if (k === activeKey) opt.selected = true;
          frag.appendChild(opt);
        });
        select.replaceChildren(frag);
      });
    }

    function renderPersonalModule() {
      const cyc = calculatePersonalCycle();
      populateCycleDropdown(cyc.activeKey);

      if (__personalPerfCache.domHeroSig !== cyc.__sig) {
        __personalPerfCache.domHeroSig = cyc.__sig;

        const d1 = `${cyc.cycleStart.getDate()}/${cyc.cycleStart.getMonth()+1}`;
        const d2 = `${cyc.cycleEnd.getDate()}/${cyc.cycleEnd.getMonth()+1}`;
        const rangeLabel = document.getElementById('personal-cycle-range');
        if (rangeLabel) rangeLabel.textContent = `(${d1} al ${d2})`;
        const rangeLabelMob = document.getElementById('personal-cycle-range-mobile');
        if (rangeLabelMob) rangeLabelMob.textContent = `(${d1}–${d2})`;

        const circle = document.getElementById('personal-ring-circle');
        if (circle) {
          const circumference = 314.16;
          const totalComprometido = cyc.totalFixed + cyc.totalSpent;
          const pct = Math.min(100, Math.max(0, (totalComprometido / cyc.budget) * 100));
          const offset = circumference - (pct / 100) * circumference;
          circle.style.strokeDashoffset = offset;

          const ringStart = document.getElementById('personal-ring-gradient-start');
          const ringEnd = document.getElementById('personal-ring-gradient-end');
          const ringColors = pct > 90
            ? ['#FF453A', '#FF6961']
            : pct > 75
              ? ['#FF9500', '#FFD166']
              : ['#007AFF', '#5AC8FA'];
          if (ringStart) ringStart.setAttribute('stop-color', ringColors[0]);
          if (ringEnd) ringEnd.setAttribute('stop-color', ringColors[1]);
          circle.setAttribute('aria-label', `${Math.round(pct)}% del presupuesto comprometido`);

          const dispEl = document.getElementById('personal-disp-eur');
          if (dispEl) animateNumericValue(dispEl, cyc.availableVariable, formatEUR, 420);

          const ringPct = document.getElementById('personal-ring-percent');
          if (ringPct) ringPct.textContent = `${Math.min(100, Math.max(0, (totalComprometido / Math.max(1, cyc.budget)) * 100)).toLocaleString('es-ES', {maximumFractionDigits:0})}% comprometido`;

          const daysPill = document.getElementById('personal-days-remaining-pill');
          if (daysPill) {
            daysPill.textContent = cyc.isCurrent ? `${cyc.daysRemaining} días` : 'Histórico';
          }
          const daysPillMob = document.getElementById('personal-days-remaining-pill-mobile');
          if (daysPillMob) {
            daysPillMob.textContent = cyc.isCurrent ? `${cyc.daysRemaining} días` : 'Histórico';
          }

          const dailyAllow = document.getElementById('personal-daily-allowance');
          if (dailyAllow) dailyAllow.textContent = `${formatEUR(cyc.dailyAllowance)} / día`;
          const dailyAllowMob = document.getElementById('personal-daily-allowance-mobile');
          if (dailyAllowMob) dailyAllowMob.textContent = `${formatEUR(cyc.dailyAllowance)}/día`;

          const budgetFix = document.getElementById('personal-budget-fixed');
          if (budgetFix) animateNumericValue(budgetFix, cyc.budget, formatEUR, 420);

          const totFixedSpent = document.getElementById('personal-total-fixed-spent');
          if (totFixedSpent) animateNumericValue(totFixedSpent, cyc.totalFixed, formatEUR, 420);

          const fixedStatusMini = document.getElementById('personal-fixed-status-mini');
          if (fixedStatusMini) {
            fixedStatusMini.textContent = `${cyc.countPaid}/${cyc.countPaid + cyc.countPending} pagados`;
          }

          const totSpent = document.getElementById('personal-total-spent');
          if (totSpent) animateNumericValue(totSpent, cyc.totalSpent, formatEUR, 420);

          const varBudgetMini = document.getElementById('personal-var-budget-mini');
          if (varBudgetMini) {
            varBudgetMini.textContent = `De ${formatEUR(cyc.variableBudget)}`;
          }

          const projBanner = document.getElementById('personal-projection-banner');
          if (projBanner) {
            if (!cyc.isCurrent) {
              const balanceCiclo = cyc.budget - (cyc.totalFixed + cyc.totalSpent);
              projBanner.innerHTML = `
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full ${balanceCiclo >= 0 ? 'bg-apple-green' : 'bg-apple-red'}"></span>
                  <span class="text-apple-gray-600 dark:text-apple-gray-300">Resultado final del ciclo:</span>
                </div>
                <span class="font-bold font-mono ${balanceCiclo >= 0 ? 'text-apple-green' : 'text-apple-red'}">${balanceCiclo >= 0 ? '+' : ''}${formatEUR(balanceCiclo)}</span>
              `;
            } else if (cyc.projectedDifference >= 0) {
              projBanner.innerHTML = `
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-apple-green"></span>
                  <span class="text-apple-gray-600 dark:text-apple-gray-300">Ritmo saludable: Proyección de ahorro</span>
                </div>
                <span class="font-bold font-mono text-apple-green">+${formatEUR(cyc.projectedDifference)}</span>
              `;
            } else {
              projBanner.innerHTML = `
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-apple-red cloud-pulse"></span>
                  <span class="text-apple-gray-600 dark:text-apple-gray-300">Alerta: Proyección de desvío</span>
                </div>
                <span class="font-bold font-mono text-apple-red">-${formatEUR(Math.abs(cyc.projectedDifference))}</span>
              `;
            }
          }
        }
      }

      renderFixedExpensesList(cyc);
      renderPersonalCategoryInsights(cyc);

      const todayDay = new Date().getDate();
      const bcpSig = `${state.bcp?.pen || 0}|${state.bcp?.usd || 0}|${state.bcp?.cutDay || 20}|${todayDay}`;
      if (__personalPerfCache.domBcpSig !== bcpSig) {
        __personalPerfCache.domBcpSig = bcpSig;
        const bcpPen = document.getElementById('bcp-val-pen');
        if (bcpPen) bcpPen.textContent = formatPEN(state.bcp?.pen || 0);

        const bcpUsd = document.getElementById('bcp-val-usd');
        if (bcpUsd) bcpUsd.textContent = `$ ${(state.bcp?.usd || 0).toFixed(2)}`;

        const bcpCountdown = document.getElementById('bcp-days-countdown');
        if (bcpCountdown) {
          const cut = state.bcp?.cutDay || 20;
          const nowRef = new Date();
          const daysInMonth = new Date(nowRef.getFullYear(), nowRef.getMonth() + 1, 0).getDate();
          let daysToCut = cut - todayDay;
          if (daysToCut < 0) daysToCut += daysInMonth;
          bcpCountdown.textContent = daysToCut === 0 ? '¡Corte hoy!' : `Corte en ${daysToCut} días`;
        }
      }

      renderPersonalExpensesList();
    }

    function renderFixedExpensesList(precomputedCycle = null) {
      const list = document.getElementById('personal-fixed-expenses-list');
      const badge = document.getElementById('badge-fixed-count');
      if (!list) return;

      const items = state.personalFixedExpenses || [];
      const cyc = precomputedCycle || calculatePersonalCycle();
      const activeKey = cyc.activeKey;

      if (!state.fixedExpensesCycleState) state.fixedExpensesCycleState = {};
      const cycState = state.fixedExpensesCycleState[activeKey] || {};

      const fixedDomSig = `${activeKey}|${__hashFixedFast()}|${cyc.totalFixedPaid}`;
      if (__personalPerfCache.domFixedSig === fixedDomSig && list.childElementCount > 0) {
        return;
      }
      __personalPerfCache.domFixedSig = fixedDomSig;

      if (badge) {
        const dueItems = items.filter(f => isFixedExpenseDueInCycle(f, activeKey) || !!(cycState[f.id]?.paid || cycState[String(f.id)]?.paid));
        badge.textContent = `${dueItems.length} este ciclo`;
      }

      if (items.length === 0) {
        list.innerHTML = `<p class="col-span-full py-4 text-center text-xs text-apple-gray-400">Sin gastos fijos registrados</p>`;
        return;
      }

      const sortedItems = [...items].sort((a, b) => {
        const aDue = isFixedExpenseDueInCycle(a, activeKey) || !!(cycState[a.id]?.paid || cycState[String(a.id)]?.paid);
        const bDue = isFixedExpenseDueInCycle(b, activeKey) || !!(cycState[b.id]?.paid || cycState[String(b.id)]?.paid);
        return (aDue === bDue) ? 0 : (aDue ? -1 : 1);
      });

      const frag = document.createDocumentFragment();
      sortedItems.forEach(f => {
        const paymentInfo = cycState[f.id] || cycState[String(f.id)];
        const isPaid = !!(paymentInfo && paymentInfo.paid);
        const isDue = isFixedExpenseDueInCycle(f, activeKey);
        const isOffCycle = !isDue && !isPaid;
        const isBimonthly = f.frequency === 'bimonthly';
        const linkedPaidExpense = paymentInfo?.expenseId ? __getExpenseByIdFast(paymentInfo.expenseId) : null;
        const cycleAmount = isPaid ? Math.max(0, Number(paymentInfo.paidAmount ?? linkedPaidExpense?.amount ?? f.amount) || 0) : Number(f.amount || 0);
        const paidTemplateAmount = Number(paymentInfo?.paidRecurringAmount ?? paymentInfo?.paidAmount ?? f.amount) || 0;
        const paidTemplateConcept = paymentInfo?.paidRecurringConcept ?? paymentInfo?.paidConcept ?? f.concept;
        const paidTemplateCategory = paymentInfo?.paidRecurringCategory ?? (f.category || '');
        const paidTemplateSubcategory = paymentInfo?.paidRecurringSubcategory ?? (f.subcategory || '');
        const recurringDetailsChanged = isPaid && (
          Math.abs(Number(f.amount || 0) - paidTemplateAmount) >= 0.005 ||
          String(f.concept || '') !== String(paidTemplateConcept || '') ||
          String(f.category || '') !== String(paidTemplateCategory || '') ||
          String(f.subcategory || '') !== String(paidTemplateSubcategory || '') ||
          Number(f.chargeDay || 1) !== Number(paymentInfo?.paidChargeDay ?? f.chargeDay ?? 1) ||
          (paymentInfo?.paidRecurringBank && String(f.bank || '') !== String(paymentInfo.paidRecurringBank))
        );
        const fixedCatInfo = getFixedExpenseCategoryInfo(f);
        const displayConcept = isPaid ? (paymentInfo?.paidConcept || f.concept) : f.concept;
        const displayCategory = isPaid && paymentInfo?.paidCategory ? paymentInfo.paidCategory : fixedCatInfo.category;
        const displaySubcategory = isPaid && paymentInfo?.paidSubcategory ? paymentInfo.paidSubcategory : fixedCatInfo.subcategory;

        const card = document.createElement('div');
        card.className = `p-2.5 sm:p-3.5 rounded-2xl apple-card shadow-ios-sm border flex sm:flex-col items-center sm:items-stretch justify-between gap-2.5 ${isPaid ? 'border-apple-green/30 bg-apple-green/5 dark:bg-apple-green/5' : (isOffCycle ? 'opacity-55 border-apple-gray-200/40 dark:border-apple-gray-700/40' : 'border-apple-gray-200/50 dark:border-apple-gray-700/50 hover:border-apple-blue/40')}`;

        const checkHtml = isPaid
          ? `<button type="button" data-fixed-unpay-id="${escapeHTML(f.id)}" class="ios-tap w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-apple-green text-white flex items-center justify-center shadow-ios-sm shrink-0" title="Gasto pagado. Pulsa para desmarcar." aria-label="Desmarcar pago de ${escapeHTML(displayConcept)}">
               <i data-lucide="check" class="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]"></i>
             </button>`
          : (isOffCycle
              ? `<span class="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-dashed border-apple-gray-400/50 text-apple-gray-400 flex items-center justify-center shrink-0 text-[9px] font-bold" title="Bimestral: no toca en este ciclo">2M</span>`
              : `<button type="button" data-fixed-pay-id="${escapeHTML(f.id)}" class="ios-tap w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-apple-gray-400/80 hover:border-apple-blue hover:bg-apple-blue/10 flex items-center justify-center shrink-0 transition" title="Toca para confirmar pago" aria-label="Pagar ${escapeHTML(displayConcept)}">
                 </button>`);

        const freqTag = isBimonthly ? ' · Cada 2 meses' : '';
        const subtitleLine = isPaid
          ? `Pagado (${escapeHTML(paymentInfo.bank || f.bank)})${recurringDetailsChanged ? ` · Próximo: ${escapeHTML(f.concept)} · ${formatEUR(f.amount)}` : ''}`
          : (isOffCycle ? `No toca este ciclo · Día ${escapeHTML(f.chargeDay)} • ${escapeHTML(f.bank)}` : `Día ${escapeHTML(f.chargeDay)} • ${escapeHTML(f.bank)}${freqTag}`);

        card.innerHTML = `
          <div class="flex items-center justify-between gap-2 flex-1 min-w-0">
            <div class="flex items-center gap-2.5 flex-1 min-w-0">
              ${checkHtml}
              <div class="truncate">
                <span class="text-xs font-bold text-apple-gray-900 dark:text-white block truncate ${isPaid ? 'line-through text-apple-gray-400' : ''}">${escapeHTML(displayConcept)}</span>
                <span class="text-[9px] sm:text-[10px] text-apple-gray-400 block mt-0.5 ${isPaid && recurringDetailsChanged ? 'whitespace-normal' : 'truncate'}">
                  ${subtitleLine}
                </span>
                ${(displayCategory) ? `<span class="fixed-category-label">${escapeHTML(displayCategory)}${displaySubcategory ? ' › ' + escapeHTML(displaySubcategory) : ''}${isPaid && recurringDetailsChanged && fixedCatInfo.category && fixedCatInfo.category !== displayCategory ? ` · Próximo: ${escapeHTML(fixedCatInfo.category)}` : ''}</span>` : '<span class="fixed-category-label" style="background:rgba(120,120,128,.08);color:#8b8b93">Sin categoría</span>'}
              </div>
            </div>
          </div>

          <div class="sm:mt-3 sm:pt-2.5 sm:border-t border-apple-gray-200/40 dark:border-apple-gray-700/40 flex items-center gap-2 sm:justify-between shrink-0">
            <span class="hidden sm:inline text-[10px] font-semibold uppercase tracking-wider ${isPaid ? 'text-apple-green' : (isOffCycle ? 'text-apple-gray-400' : 'text-apple-orange')}">
              ${isPaid ? 'Liquidado' : (isOffCycle ? 'Próximo ciclo' : 'Por Pagar')}
            </span>
            <span class="font-mono font-bold text-xs sm:text-sm whitespace-nowrap ${isPaid ? 'text-apple-gray-400 line-through' : (isOffCycle ? 'text-apple-gray-400' : 'text-apple-gray-900 dark:text-white')}">
              ${formatEUR(cycleAmount)}
            </span>
            <button type="button" data-fixed-edit-id="${escapeHTML(f.id)}" class="ios-tap text-apple-blue hover:bg-apple-blue/10 rounded-lg p-1.5 shrink-0 transition" title="${isPaid ? 'Editar los siguientes cargos; el pago del ciclo actual se conserva' : 'Editar gasto fijo'}" aria-label="Editar ${escapeHTML(f.concept)}">
              <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" data-fixed-delete-id="${escapeHTML(f.id)}" class="text-apple-gray-300 hover:text-apple-red p-1.5 shrink-0 transition" title="Eliminar gasto fijo recurrente" aria-label="Eliminar ${escapeHTML(f.concept)}">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        `;
        card.querySelector('[data-fixed-unpay-id]')?.addEventListener('click', () => openUnpayFixedModal(f.id));
        card.querySelector('[data-fixed-pay-id]')?.addEventListener('click', () => openPayFixedModal(f.id));
        card.querySelector('[data-fixed-edit-id]')?.addEventListener('click', () => editFixedExpense(f.id));
        card.querySelector('[data-fixed-delete-id]')?.addEventListener('click', () => deleteFixedExpense(f.id));
        frag.appendChild(card);
      });
      list.replaceChildren(frag);
      refreshIcons(list);
    }

    function openPayFixedModal(fixedId) {
      const f = (state.personalFixedExpenses || []).find(x => String(x.id) === String(fixedId));
      if (!f) return;

      const idEl = document.getElementById('pay-fixed-id');
      const conceptEl = document.getElementById('pay-fixed-concept');
      const amtLabelEl = document.getElementById('pay-fixed-amount');
      const amtInput = document.getElementById('pay-fixed-amount-input');
      const dateInput = document.getElementById('pay-fixed-date');
      if (idEl) idEl.value = f.id;
      if (conceptEl) conceptEl.innerText = f.concept;
      if (amtLabelEl) amtLabelEl.innerText = formatEUR(f.amount);
      if (amtInput) amtInput.value = Number(f.amount || 0).toFixed(2);
      if (dateInput) {
        const cyc = calculatePersonalCycle();
        const now = new Date();
        let defaultDate = now;
        if (!cyc.isCurrent && cyc.cycleStart && cyc.cycleEnd) {
          defaultDate = now < cyc.cycleStart ? cyc.cycleStart : (now > cyc.cycleEnd ? cyc.cycleEnd : now);
        }
        dateInput.value = getLocalDateISO(defaultDate);
      }

      const selBank = document.getElementById('pay-fixed-bank-select');
      if (selBank) {
        selBank.value = f.bank || 'N26';
        updatePayFixedBankPreview();
      }

      openModal('modal-pay-fixed');
    }

    function updatePayFixedBankPreview() {
      const selBank = document.getElementById('pay-fixed-bank-select');
      const prev = document.getElementById('pay-fixed-bank-preview');
      if (!selBank || !prev) return;

      const bank = selBank.value;
      const bal = (state.bancos && state.bancos[bank]) || 0;
      prev.innerText = `Saldo actual en ${bank}: ${formatEUR(bal)}`;
    }

    document.getElementById('pay-fixed-bank-select')?.addEventListener('change', updatePayFixedBankPreview);

    async function handleConfirmPayFixed(e) {
      e.preventDefault();
      __lockTodayOpeningBaseline();
      const fixedId = parseInt(document.getElementById('pay-fixed-id')?.value, 10);
      const bank = document.getElementById('pay-fixed-bank-select')?.value || 'N26';
      const date = document.getElementById('pay-fixed-date')?.value || getLocalDateISO(new Date());
      const autodebit = !!document.getElementById('pay-fixed-autodebit')?.checked;

      const f = (state.personalFixedExpenses || []).find(x => x.id === fixedId);
      if (!f) return;

      const cyc = calculatePersonalCycle();
      const activeKey = cyc.activeKey;
      const amtInputVal = Number(document.getElementById('pay-fixed-amount-input')?.value);
      const amount = (Number.isFinite(amtInputVal) && amtInputVal > 0) ? Math.round(amtInputVal * 100) / 100 : Number(f.amount || 0);
      const fixedExpenseId = `g_fixed_${activeKey}_${fixedId}`;

      if (!state.fixedExpensesCycleState) state.fixedExpensesCycleState = {};
      if (!state.fixedExpensesCycleState[activeKey]) state.fixedExpensesCycleState[activeKey] = {};

      const previousPayment = state.fixedExpensesCycleState[activeKey][fixedId];
      if (previousPayment?.paid) {
        closeModal('modal-pay-fixed');
        showToast('Ya estaba pagado', `"${f.concept}" ya está registrado en este ciclo.`, false);
        return;
      }

      const curBal = Number(state.bancos?.[bank] || 0);
      const nextBal = autodebit ? Number(Math.max(0, curBal - amount).toFixed(2)) : curBal;
      const actualDebited = autodebit ? Number(Math.max(0, curBal - nextBal).toFixed(2)) : 0;

      try {
        const expenseObj = {
          id: fixedExpenseId,
          fecha: date,
          monto: amount,
          concepto: f.concept,
          banco: bank,
          descontar_cuenta: actualDebited > 0,
          monto_debitado: actualDebited
        };

        if (supabaseClient) {
          let { error } = await supabaseClient.from('gastos').insert(expenseObj);
          if (error && /descontar_cuenta|monto_debitado/i.test(String(error.message || ''))) {
            const { descontar_cuenta, monto_debitado, ...basicExpenseObj } = expenseObj;
            const retry = await supabaseClient.from('gastos').insert(basicExpenseObj);
            error = retry.error;
          }
          if (error) throw error;
        }

        if (!state.personalExpenses) state.personalExpenses = [];
        state.personalExpenses = [
          {
            id: expenseObj.id,
            date: expenseObj.fecha,
            amount: expenseObj.monto,
            concept: expenseObj.concepto,
            bank: expenseObj.banco,
            autoDebit: actualDebited > 0,
            debitAmount: actualDebited
          },
          ...state.personalExpenses.filter(x => String(x.id) !== String(expenseObj.id))
        ];

        const paidCategoryInfo = getFixedExpenseCategoryInfo(f);
        state.fixedExpensesCycleState[activeKey][fixedId] = {
          paid: true,
          paidAt: date,
          bank: bank,
          paidAmount: amount,
          paidConcept: f.concept,
          paidCategory: paidCategoryInfo.category || '',
          paidSubcategory: paidCategoryInfo.subcategory || '',
          paidRecurringAmount: amount,
          paidRecurringConcept: f.concept,
          paidRecurringCategory: f.category || '',
          paidRecurringSubcategory: f.subcategory || '',
          paidChargeDay: Number(f.chargeDay || 1),
          paidRecurringBank: f.bank || '',
          amountDebited: actualDebited,
          expenseId: fixedExpenseId
        };

        if (autodebit && actualDebited > 0) {
          state.bancos[bank] = nextBal;
        }

        await saveGlobalConfigToCloud();
        renderPersonalModule();
        renderAirtmModule();
        closeModal('modal-pay-fixed');
        showToast('Gasto Fijo Pagado', `"${f.concept}" añadido a Gastos Personales${actualDebited > 0 ? ` y debitado (${formatEUR(actualDebited)}) de ${bank}` : ''}.`, true);
      } catch (error) {
        console.error('Error registrando gasto fijo:', error);
        showToast('No se registró el gasto fijo', error?.message || 'La operación no pudo completarse.', false);
      }
    }

    function openUnpayFixedModal(fixedId) {
      const f = (state.personalFixedExpenses || []).find(x => String(x.id) === String(fixedId));
      if (!f) return;

      const idEl = document.getElementById('unpay-fixed-id');
      const conceptEl = document.getElementById('unpay-fixed-concept');
      if (idEl) idEl.value = f.id;
      if (conceptEl) conceptEl.innerText = `"${f.concept}" (${formatEUR(f.amount)})`;
      openModal('modal-unpay-fixed');
    }

    async function handleConfirmUnpayFixed() {
      __lockTodayOpeningBaseline();
      const fixedId = parseInt(document.getElementById('unpay-fixed-id')?.value, 10);
      const refund = !!document.getElementById('unpay-fixed-refund')?.checked;

      const f = (state.personalFixedExpenses || []).find(x => x.id === fixedId);
      if (!f) return;

      const cyc = calculatePersonalCycle();
      const activeKey = cyc.activeKey;
      const paymentInfo = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[activeKey]) ? state.fixedExpensesCycleState[activeKey][fixedId] : null;

      try {
        const expenseId = paymentInfo?.expenseId || `g_fixed_${activeKey}_${fixedId}`;
        if (supabaseClient) {
          const { error } = await supabaseClient.from('gastos').delete().eq('id', expenseId);
          if (error) throw error;
        }
        state.personalExpenses = (state.personalExpenses || []).filter(x => String(x.id) !== String(expenseId));

        if (refund && paymentInfo && paymentInfo.amountDebited > 0) {
          const bank = paymentInfo.bank || f.bank;
          const curBal = Number(state.bancos[bank] || 0);
          state.bancos[bank] = Number((curBal + Number(paymentInfo.amountDebited)).toFixed(2));
        }

        if (state.fixedExpensesCycleState && state.fixedExpensesCycleState[activeKey]) {
          delete state.fixedExpensesCycleState[activeKey][fixedId];
        }

        await saveGlobalConfigToCloud();
        renderPersonalModule();
        renderAirtmModule();
        closeModal('modal-unpay-fixed');
        showToast('Gasto Restituido', `"${f.concept}" vuelve a estar pendiente y se retiró de Gastos Personales.`, true);
      } catch (error) {
        console.error('Error deshaciendo gasto fijo:', error);
        showToast('No se pudo deshacer', error?.message || 'La operación no pudo completarse.', false);
      }
    }

    function getExpenseVisualStyle(concept = '') {
      const key = String(concept || '');
      const cached = __personalPerfCache.visualStyleMap.get(key);
      if (cached) return cached;
      const c = key.toLowerCase();
      let res;
      if (/(mercadona|d[ií]a|super|lidl|carrefour|alcampo|alimentaci[oó]n|mercado|compra)/.test(c)) {
        res = { icon: 'shopping-cart', cls: 'bg-apple-green/12 text-apple-green' };
      } else if (/(cena|almuerzo|comida|restaurante|hamburguesa|pizza|caf[eé]|bar|kebab|helado)/.test(c)) {
        res = { icon: 'utensils', cls: 'bg-apple-orange/12 text-apple-orange' };
      } else if (/(alquiler|piso|casa|luz|agua|internet|wifi)/.test(c)) {
        res = { icon: 'home', cls: 'bg-apple-indigo/12 text-apple-indigo' };
      } else if (/(bus|tren|metro|uber|taxi|gasolina|transporte|viaje|abono)/.test(c)) {
        res = { icon: 'bus', cls: 'bg-apple-blue/12 text-apple-blue' };
      } else if (/(gimnasio|gym|salud|farmacia|deporte)/.test(c)) {
        res = { icon: 'dumbbell', cls: 'bg-apple-pink/12 text-apple-pink' };
      } else if (/(icloud|spotify|netflix|suscripci|apple|juego|ps5|warzone|fortnite)/.test(c)) {
        res = { icon: 'sparkles', cls: 'bg-apple-purple/12 text-apple-purple' };
      } else {
        res = { icon: 'shopping-bag', cls: 'bg-apple-gray-200/70 dark:bg-apple-gray-800 text-apple-gray-600 dark:text-apple-gray-300' };
      }
      if (__personalPerfCache.visualStyleMap.size > 1500) __personalPerfCache.visualStyleMap.clear();
      __personalPerfCache.visualStyleMap.set(key, res);
      return res;
    }

    let personalExpenseFilter = 'all';
    let personalExpenseSearch = '';

    function setPersonalExpenseFilter(filterKey) {
      personalExpenseFilter = ['all', 'card', 'split', 'manual'].includes(filterKey) ? filterKey : 'all';
      document.querySelectorAll('#personal-expense-filter-pills [data-exp-filter]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.expFilter === personalExpenseFilter);
      });
      __personalPerfCache.domExpensesSig = '';
      renderPersonalExpensesList();
    }

    function setPersonalExpenseSearch(query) {
      personalExpenseSearch = String(query || '').trim().toLowerCase();
      __personalPerfCache.domExpensesSig = '';
      renderPersonalExpensesList();
    }

    function isExpenseSplit(exp) {
      const orig = Number(exp?.originalAmount || 0);
      const amt = Number(exp?.amount || 0);
      return Number.isFinite(orig) && orig > 0 && amt > 0 && Math.abs(orig - amt) >= 0.01 && amt < orig;
    }

    let __splitModalState = { mode: 'percent', paidByOther: false };

    function setSplitExpenseMode(mode) {
      __splitModalState.mode = mode === 'amount' ? 'amount' : 'percent';
      document.getElementById('split-mode-percent-btn')?.classList.toggle('is-active', __splitModalState.mode === 'percent');
      document.getElementById('split-mode-amount-btn')?.classList.toggle('is-active', __splitModalState.mode === 'amount');
      const wrap = document.getElementById('split-percent-wrap');
      if (wrap) wrap.classList.toggle('hidden', __splitModalState.mode === 'amount');
    }

    function setSplitPaidStatus(paid) {
      __splitModalState.paidByOther = !!paid;
      document.getElementById('split-status-debt-btn')?.classList.toggle('is-active', !__splitModalState.paidByOther);
      document.getElementById('split-status-paid-btn')?.classList.toggle('is-active', __splitModalState.paidByOther);
    }

    function __syncSplitLabels(total, myShare) {
      const otherShare = Math.max(0, Math.round((total - myShare) * 100) / 100);
      const myPct = total > 0 ? Math.round((myShare / total) * 100) : 100;
      const otherPct = Math.max(0, 100 - myPct);
      const myPctEl = document.getElementById('split-my-pct-label');
      const otherPctEl = document.getElementById('split-other-pct-label');
      const slider = document.getElementById('split-percent-slider');
      if (myPctEl) myPctEl.textContent = `${myPct}%`;
      if (otherPctEl) otherPctEl.textContent = `${otherPct}%`;
      if (slider) slider.value = String(Math.min(100, Math.max(1, myPct)));
      const personSec = document.getElementById('split-person-section');
      if (personSec) personSec.classList.toggle('hidden', otherShare < 0.01);
    }

    function setSplitPresetPercent(pct) {
      const total = Number(document.getElementById('split-expense-total')?.value || 0);
      if (!Number.isFinite(total) || total <= 0) return;
      const myShare = pct >= 99.9 ? total : Math.round((total * (pct / 100)) * 100) / 100;
      const otherShare = Math.max(0, Math.round((total - myShare) * 100) / 100);
      const myIn = document.getElementById('split-my-amount-input');
      const otherIn = document.getElementById('split-other-amount-input');
      if (myIn) myIn.value = myShare.toFixed(2);
      if (otherIn) otherIn.value = otherShare.toFixed(2);
      __syncSplitLabels(total, myShare);
    }

    function onSplitSliderInput(val) {
      setSplitPresetPercent(Number(val));
    }

    function onSplitMyAmountInput(val) {
      const total = Number(document.getElementById('split-expense-total')?.value || 0);
      const myShare = Math.min(total, Math.max(0.01, Number(val) || 0));
      const otherShare = Math.max(0, Math.round((total - myShare) * 100) / 100);
      const otherIn = document.getElementById('split-other-amount-input');
      if (otherIn) otherIn.value = otherShare.toFixed(2);
      __syncSplitLabels(total, myShare);
    }

    function onSplitOtherAmountInput(val) {
      const total = Number(document.getElementById('split-expense-total')?.value || 0);
      const otherShare = Math.min(Math.max(0, total - 0.01), Math.max(0, Number(val) || 0));
      const myShare = Math.max(0.01, Math.round((total - otherShare) * 100) / 100);
      const myIn = document.getElementById('split-my-amount-input');
      if (myIn) myIn.value = myShare.toFixed(2);
      __syncSplitLabels(total, myShare);
    }

    function quickToggleHalfExpense(id) {
      const exp = (state.personalExpenses || []).find(item => String(item.id) === String(id));
      if (!exp) return;

      const total = Number(exp.originalAmount || 0) > 0 ? Number(exp.originalAmount) : Number(exp.amount || 0);
      const meta = exp.splitMeta || {};
      const isAlreadySplit = isExpenseSplit(exp);
      const initialMyShare = isAlreadySplit ? Number(exp.amount) : Math.round((total / 2) * 100) / 100;
      const initialOtherShare = Math.max(0, Math.round((total - initialMyShare) * 100) / 100);

      document.getElementById('split-expense-id').value = String(exp.id);
      document.getElementById('split-expense-total').value = total.toFixed(2);

      const parsed = parseExpenseConcept(exp.concept);
      const titleName = parsed.description || exp.merchantName || exp.concept || 'Gasto';
      const subEl = document.getElementById('split-modal-subtitle');
      if (subEl) subEl.textContent = `${titleName} · Total ${formatEUR(total)}`;

      const myIn = document.getElementById('split-my-amount-input');
      const otherIn = document.getElementById('split-other-amount-input');
      if (myIn) myIn.value = initialMyShare.toFixed(2);
      if (otherIn) otherIn.value = initialOtherShare.toFixed(2);

      const personIn = document.getElementById('split-person-input');
      if (personIn) personIn.value = meta.person || '';

      const dl = document.getElementById('split-person-datalist');
      if (dl) {
        const people = Array.from(new Set((state.loans || []).map(l => String(l.person || '').trim()).filter(Boolean))).sort();
        dl.innerHTML = people.map(p => `<option value="${escapeHTML(p)}"></option>`).join('');
      }

      setSplitExpenseMode(meta.mode || 'percent');
      setSplitPaidStatus(!!meta.paidByOther);
      __syncSplitLabels(total, initialMyShare);
      openModal('modal-split-expense');
      refreshIcons(document.getElementById('modal-split-expense'));
    }

    async function handleConfirmSplitExpense(e) {
      e.preventDefault();
      const expId = String(document.getElementById('split-expense-id')?.value || '').trim();
      const total = Number(document.getElementById('split-expense-total')?.value || 0);
      const exp = (state.personalExpenses || []).find(item => String(item.id) === expId);
      if (!exp || !Number.isFinite(total) || total <= 0) return;

      const myShare = Math.round(Math.min(total, Math.max(0.01, Number(document.getElementById('split-my-amount-input')?.value || total))) * 100) / 100;
      const otherShare = Math.max(0, Math.round((total - myShare) * 100) / 100);
      const person = String(document.getElementById('split-person-input')?.value || '').trim();
      const paidByOther = __splitModalState.paidByOther;

      if (otherShare >= 0.01 && !paidByOther && !person) {
        showToast('¿Quién te debe su parte?', 'Escribe el nombre de la persona para agregarla a Deudores (o marca "Ya me pagó").', false);
        document.getElementById('split-person-input')?.focus();
        return;
      }

      const btn = document.getElementById('btn-save-split-expense');
      if (btn) { btn.disabled = true; btn.classList.add('opacity-70'); }

      try {
        const oldLoanId = exp.splitMeta?.loanId ? String(exp.splitMeta.loanId) : null;
        let nextLoanId = null;
        const parsed = parseExpenseConcept(exp.concept);
        const label = parsed.description || exp.merchantName || exp.concept || 'Gasto compartido';

        // Sync debtor record in public.prestamos
        if (otherShare >= 0.01 && !paidByOther && person) {
          const loanId = oldLoanId || ('p_split_' + Date.now());
          const loanRow = {
            id: loanId,
            fecha: String(exp.date || exp.fecha || getLocalDateISO(new Date())).slice(0, 10),
            persona: person,
            asunto: `Gasto compartido: ${label}`,
            categoria: 'Le presté',
            moneda: 'EUR',
            monto: otherShare
          };
          if (supabaseClient) {
            const { error: loanErr } = oldLoanId
              ? await supabaseClient.from('prestamos').update(loanRow).eq('id', oldLoanId)
              : await supabaseClient.from('prestamos').insert(loanRow);
            if (loanErr) throw loanErr;
          }
          if (!Array.isArray(state.loans)) state.loans = [];
          const mappedLoan = {
            id: loanId, date: loanRow.fecha, person: loanRow.persona,
            notes: loanRow.asunto, type: 'YO_PRESTE', currency: 'EUR', amount: otherShare, lockedRate: 1
          };
          state.loans = oldLoanId
            ? state.loans.map(l => String(l.id) === oldLoanId ? mappedLoan : l)
            : [mappedLoan, ...state.loans];
          nextLoanId = loanId;
        } else if (oldLoanId) {
          // If restored to 100% or marked "Ya me pagó", remove the pending auto-created loan
          if (supabaseClient) {
            const { error: delLoanErr } = await supabaseClient.from('prestamos').delete().eq('id', oldLoanId);
            if (delLoanErr) throw delLoanErr;
          }
          state.loans = (state.loans || []).filter(l => String(l.id) !== oldLoanId);
        }

        const nextSplitMeta = otherShare >= 0.01
          ? {
              mode: __splitModalState.mode,
              person,
              myShare,
              otherShare,
              myPercent: Math.round((myShare / total) * 100),
              paidByOther,
              loanId: nextLoanId
            }
          : null;

        const nextDebit = exp.autoDebit ? myShare : 0;
        const oldDebit = exp.autoDebit ? Math.max(0, Number(exp.debitAmount || exp.amount || 0)) : 0;

        if (supabaseClient) {
          const { error } = await supabaseClient
            .from('gastos')
            .update({
              monto: myShare,
              original_amount: total,
              monto_debitado: nextDebit,
              split_meta: nextSplitMeta
            })
            .eq('id', exp.id);
          if (error) throw error;
        }

        if (exp.autoDebit && exp.bank && state.bancos?.[exp.bank] !== undefined) {
          const delta = oldDebit - nextDebit;
          if (Math.abs(delta) > 0.0001) {
            state.bancos[exp.bank] = Number((Number(state.bancos[exp.bank] || 0) + delta).toFixed(2));
            await saveGlobalConfigToCloud();
          }
        }

        exp.amount = myShare;
        exp.originalAmount = total;
        exp.debitAmount = nextDebit;
        exp.splitMeta = nextSplitMeta;

        __personalPerfCache.domExpensesSig = '';
        __personalPerfCache.domHeroSig = '';
        renderPersonalModule();
        if (typeof renderLoansModule === 'function') renderLoansModule();
        closeModal('modal-split-expense');

        if (otherShare < 0.01) {
          showToast('Importe restaurado (100%)', `Vuelve a contar ${formatEUR(myShare)}.`, true);
        } else if (paidByOther) {
          showToast('Gasto dividido', `Tu parte: ${formatEUR(myShare)} (${person ? person + ' ya pagó' : 'pagado'}).`, true);
        } else {
          showToast('Dividido + Deudor añadido', `Tu parte: ${formatEUR(myShare)} · ${person} te debe ${formatEUR(otherShare)}.`, true);
        }

        setTimeout(() => { refreshProfitAfterExpenseChange().catch(() => {}); }, 60);
      } catch (err) {
        console.error('Error aplicando división:', err);
        showToast('Error al dividir', err?.message || 'No se pudo guardar.', false);
      } finally {
        if (btn) { btn.disabled = false; btn.classList.remove('opacity-70'); }
      }
    }

    function __buildPersonalExpenseNode(exp) {
      const item = document.createElement('div');
      item.className = 'personal-expense-item py-2 flex items-center justify-between gap-2.5 group hover:bg-apple-gray-50/60 dark:hover:bg-apple-gray-800/30 px-2 rounded-2xl transition cursor-pointer';
      item.dataset.expenseRowId = String(exp.id);
      const vis = getExpenseVisualStyle(exp.concept);
      const parsed = parseExpenseConcept(exp.concept);
      const rawConcept = parsed.description || exp.merchantName || (parsed.category ? parsed.category : (exp.concept || 'Gasto'));
      const shownConcept = String(rawConcept || '')
        .replace(/^Compra\s+Tarj\.\s*\d+[xX*]+\d+\s*/i, '')
        .replace(/^Pago\s+m[oó]vil\s+en\s+/i, '')
        .replace(/^Compra\s+en\s+/i, '')
        .trim() || rawConcept;
      const catInfo = getExpenseCategoryInfo(exp.concept, exp);
      const hasCategory = catInfo.category && catInfo.category !== 'Sin categoría';
      const hasSubcat = hasCategory && catInfo.subcategory && catInfo.subcategory !== 'Sin subcategoría' && catInfo.subcategory !== 'Otros';
      const shortCatLabel = hasSubcat ? catInfo.subcategory : (hasCategory ? catInfo.category : 'Sin categoría');
      const fullCatTitle = hasCategory ? `${catInfo.category}${hasSubcat ? ' · ' + catInfo.subcategory : ''}` : 'Asignar categoría';
      const isCardAuto = exp.source === 'bank_card';
      const splitActive = isExpenseSplit(exp);
      const origAmt = Number(exp.originalAmount || 0);
      const isHalf = splitActive && Math.abs((origAmt / 2) - Number(exp.amount || 0)) <= 0.02;
      const splitPerson = exp.splitMeta?.person ? String(exp.splitMeta.person) : '';
      const splitCaption = splitActive
        ? `${isHalf ? '50%' : Math.round((Number(exp.amount || 0) / Math.max(0.01, origAmt)) * 100) + '%'} de ${formatEUR(origAmt)}${splitPerson ? ' · ' + splitPerson : ''}`
        : '';

      item.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <div class="w-9 h-9 rounded-2xl ${vis.cls} flex items-center justify-center shrink-0">
            <i data-lucide="${vis.icon}" class="w-4 h-4"></i>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[12.5px] font-bold text-apple-gray-900 dark:text-white truncate leading-snug" title="${escapeHTML(shownConcept)}">${escapeHTML(shownConcept)}</p>
            <div class="flex items-center gap-1.5 mt-0.5 min-w-0">
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-apple-blue/10 text-apple-blue shrink-0">${escapeHTML(exp.bank || 'N26')}</span>
              ${isCardAuto ? `<span class="personal-expense-card-badge shrink-0" title="Compra con tarjeta"><i data-lucide="credit-card" class="w-2.5 h-2.5"></i></span>` : ''}
              <span class="text-[10.5px] text-apple-gray-400 dark:text-apple-gray-400 truncate" title="${escapeHTML(fullCatTitle)}">${escapeHTML(shortCatLabel)}</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <div class="text-right">
            <span class="block text-[12.5px] font-mono font-bold text-apple-red whitespace-nowrap">-${formatEUR(exp.amount)}</span>
            ${splitCaption ? `<span class="block text-[9.5px] font-mono text-apple-gray-400 whitespace-nowrap">${escapeHTML(splitCaption)}</span>` : ''}
          </div>
          <button type="button" data-expense-split-id="${escapeHTML(String(exp.id))}" class="personal-expense-split-btn ios-tap ${splitActive ? 'is-split' : ''}" aria-label="${splitActive ? 'Editar división del gasto' : 'Dividir gasto'}" title="${splitActive ? 'Dividido (' + formatEUR(origAmt) + ' orig.) — toca para editar' : 'Dividir gasto'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5" aria-hidden="true"><path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/></svg>
          </button>
        </div>
      `;
      return item;
    }

    let personalExpenseScope = 'cycle'; // 'cycle' | 'all'

    function togglePersonalExpenseScope() {
      personalExpenseScope = personalExpenseScope === 'cycle' ? 'all' : 'cycle';
      const badge = document.getElementById('personal-expenses-cycle-badge');
      const btn = document.getElementById('btn-toggle-expense-scope');
      if (badge) badge.textContent = personalExpenseScope === 'cycle' ? 'Este ciclo' : 'Historial';
      if (btn) btn.textContent = personalExpenseScope === 'cycle' ? 'Historial' : 'Solo ciclo';
      __personalPerfCache.domExpensesSig = '';
      renderPersonalExpensesList();
    }

    function toggleFixedExpensesCollapse(forceState = null) {
      const cardEl = document.getElementById('personal-fixed-card');
      const listEl = document.getElementById('personal-fixed-expenses-list');
      const btn = document.getElementById('btn-toggle-fixed-card');
      if (!listEl) return;
      const isCurrentlyCollapsed = cardEl ? cardEl.classList.contains('is-collapsed') : listEl.classList.contains('hidden');
      const nextCollapsed = typeof forceState === 'boolean' ? forceState : !isCurrentlyCollapsed;
      if (cardEl) cardEl.classList.toggle('is-collapsed', nextCollapsed);
      listEl.classList.toggle('hidden', nextCollapsed);
      if (btn) btn.setAttribute('aria-expanded', nextCollapsed ? 'false' : 'true');
      try { localStorage.setItem('CAPITAL_LEDGER_FIXED_COLLAPSED', nextCollapsed ? '1' : '0'); } catch (_) {}
    }

    (function initFixedCollapseState() {
      try {
        const saved = localStorage.getItem('CAPITAL_LEDGER_FIXED_COLLAPSED');
        const defaultCollapsed = saved !== null ? saved === '1' : (window.innerWidth < 680);
        if (defaultCollapsed) toggleFixedExpensesCollapse(true);
      } catch (_) {}
    })();

    function __formatExpenseDayGroupLabel(dayKey) {
      if (!dayKey || dayKey === 'sin-fecha') return 'Sin fecha';
      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const yestKey = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
      if (dayKey === todayKey) return 'Hoy';
      if (dayKey === yestKey) return 'Ayer';
      const parts = dayKey.split('-').map(Number);
      if (parts.length !== 3 || parts.some(Number.isNaN)) return dayKey;
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      const opts = parts[0] === now.getFullYear()
        ? { day: 'numeric', month: 'short' }
        : { day: 'numeric', month: 'short', year: 'numeric' };
      return d.toLocaleDateString('es-ES', opts);
    }

    function renderPersonalExpensesList() {
      const list = document.getElementById('personal-expenses-list');
      if (!list) return;

      if (!list.dataset.delegatedBound) {
        list.dataset.delegatedBound = '1';
        list.addEventListener('click', (ev) => {
          const splitBtn = ev.target.closest('[data-expense-split-id]');
          if (splitBtn) { ev.stopPropagation(); quickToggleHalfExpense(splitBtn.dataset.expenseSplitId); return; }
          const delBtn = ev.target.closest('[data-expense-delete-id]');
          if (delBtn) { ev.stopPropagation(); deleteExpense(delBtn.dataset.expenseDeleteId); return; }
          const editBtn = ev.target.closest('[data-expense-edit-id]');
          if (editBtn) { editExpense(editBtn.dataset.expenseEditId); return; }
          const row = ev.target.closest('[data-expense-row-id]');
          if (row) { editExpense(row.dataset.expenseRowId); }
        });
      }

      const cyc = calculatePersonalCycle();
      const baseExpenses = personalExpenseScope === 'cycle'
        ? getPersonalExpensesForCycle(cyc)
        : (Array.isArray(state.personalExpenses) ? state.personalExpenses : []);

      const expenses = baseExpenses.filter((exp) => {
        if (personalExpenseFilter === 'card' && exp.source !== 'bank_card') return false;
        if (personalExpenseFilter === 'manual' && exp.source === 'bank_card') return false;
        if (personalExpenseFilter === 'split' && !isExpenseSplit(exp)) return false;
        if (personalExpenseSearch) {
          const hay = `${exp.concept || ''} ${exp.merchantName || ''} ${exp.bank || ''} ${exp.date || ''}`.toLowerCase();
          if (!hay.includes(personalExpenseSearch)) return false;
        }
        return true;
      });

      const listSig = `${personalExpenseScope}|${cyc.activeKey}|${personalExpenseFilter}|${personalExpenseSearch}|${__hashExpensesFast(expenses)}|${__hashFixedFast()}`;
      if (__personalPerfCache.domExpensesSig === listSig && (list.childElementCount > 0 || !expenses.length)) {
        return;
      }
      __personalPerfCache.domExpensesSig = listSig;

      if (__personalPerfCache.expensesChunkRaf) {
        cancelAnimationFrame(__personalPerfCache.expensesChunkRaf);
        __personalPerfCache.expensesChunkRaf = 0;
      }

      if (!expenses.length) {
        const emptyMsg = personalExpenseScope === 'cycle' && (state.personalExpenses || []).length > 0 && !personalExpenseSearch && personalExpenseFilter === 'all'
          ? 'Sin gastos en este ciclo · Pulsa «Tarjetas» o «Historial»'
          : ((state.personalExpenses || []).length > 0
            ? 'No hay gastos que coincidan con ese filtro'
            : 'Sin gastos registrados en la nube');
        list.innerHTML = `<p class="py-5 text-center text-xs text-apple-gray-400">${escapeHTML(emptyMsg)}</p>`;
        return;
      }

      // Group expenses by day (YYYY-MM-DD) for Revolut/Wallet-style compact scannability
      const groups = [];
      const groupMap = new Map();
      const MAX_RENDER = personalExpenseScope === 'cycle' ? expenses.length : Math.min(expenses.length, 120);
      for (let i = 0; i < MAX_RENDER; i++) {
        const exp = expenses[i];
        const rawDate = String(exp.date || exp.fecha || '').slice(0, 10);
        const dayKey = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : 'sin-fecha';
        let grp = groupMap.get(dayKey);
        if (!grp) {
          grp = { dayKey, total: 0, items: [] };
          groupMap.set(dayKey, grp);
          groups.push(grp);
        }
        grp.total += Number(exp.amount || 0);
        grp.items.push(exp);
      }

      const frag = document.createDocumentFragment();
      for (const grp of groups) {
        const section = document.createElement('div');
        section.className = 'personal-day-group';
        const header = document.createElement('div');
        header.className = 'personal-day-group-head';
        header.innerHTML = `
          <span>${escapeHTML(__formatExpenseDayGroupLabel(grp.dayKey))}</span>
          <span class="font-mono">-${formatEUR(grp.total)}</span>
        `;
        section.appendChild(header);

        const body = document.createElement('div');
        body.className = 'divide-y divide-apple-gray-200/35 dark:divide-apple-gray-700/35';
        for (const exp of grp.items) {
          body.appendChild(__buildPersonalExpenseNode(exp));
        }
        section.appendChild(body);
        frag.appendChild(section);
      }

      list.replaceChildren(frag);
      refreshIcons(list);
    }

    function formatHeroCapitalHTML(val) {
      const formatted = formatEUR(val);
      const match = formatted.match(/^([+-]?\s*[\d\.]+)(,\d{2}\s*€)$/);
      if (!match) return escapeHTML(formatted);
      return `<span class="hero-amt-int">${escapeHTML(match[1])}</span><span class="hero-amt-dec">${escapeHTML(match[2])}</span>`;
    }

    function animateNumericValue(el, targetValue, formatter = formatEUR, duration = 620) {
      if (!el) return;
      const target = Number(targetValue) || 0;
      const hasPrev = el.dataset.numericValue !== undefined && el.dataset.numericValue !== '';
      const previous = hasPrev ? Number(el.dataset.numericValue) : NaN;
      const start = Number.isFinite(previous) ? previous : target;
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const isHiddenView = !!el.closest('.hidden');

      // Primer pintado instantáneo o vista oculta: sin rAF de 520ms ni reflow síncrono (offsetWidth)
      if (!hasPrev || isHiddenView || reducedMotion || Math.abs(start - target) < 0.005 || duration <= 0) {
        el.dataset.animationToken = '';
        el.dataset.numericValue = String(target);
        if (el.id === 'stat-airtm-capital-total') el.innerHTML = formatHeroCapitalHTML(target); else el.textContent = formatter(target);
        el.classList.remove('number-rolling');
        return;
      }

      const token = String(Date.now()) + Math.random();
      el.dataset.animationToken = token;
      el.classList.add('number-rolling');

      const startTime = performance.now();
      const ease = t => 1 - Math.pow(1 - t, 4);

      const tick = now => {
        if (el.dataset.animationToken !== token) return;
        const progress = Math.min(1, (now - startTime) / duration);
        const value = start + (target - start) * ease(progress);
        el.dataset.numericValue = String(value);
        if (el.id === 'stat-airtm-capital-total') el.innerHTML = formatHeroCapitalHTML(value); else el.textContent = formatter(value);
        if (progress < 1) requestAnimationFrame(tick);
        else {
          el.dataset.numericValue = String(target);
          if (el.id === 'stat-airtm-capital-total') el.innerHTML = formatHeroCapitalHTML(target); else el.textContent = formatter(target);
          setTimeout(() => el.classList.remove('number-rolling'), 80);
        }
      };

      requestAnimationFrame(tick);
    }

    function getLocalDateISO(date = new Date()) {
      const d = date instanceof Date ? date : new Date(date);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    }

    const DAILY_FUNDING_ROTATION = [
      'Santander', 'BBVA', 'Imagin', 'Sabadell',
      'ING', 'N26', 'Trade', 'Openbank', 'Monzo'
    ];

    function getDailyFundingBank(date = new Date()) {
      const rotation = DAILY_FUNDING_ROTATION;
      const start = new Date(2026, 9, 8, 12, 0, 0);
      const current = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
      const elapsed = Math.round((Date.UTC(current.getFullYear(),current.getMonth(),current.getDate()) - Date.UTC(start.getFullYear(),start.getMonth(),start.getDate())) / 86400000);
      const cutover = Date.UTC(2026,11,10);
      const days = Math.round((Date.UTC(current.getFullYear(),current.getMonth(),current.getDate())-cutover)/86400000);
      const index = days < 0 ? ((elapsed % 8)+8)%8 : ((7+days)%rotation.length+rotation.length)%rotation.length;
      return { bank: rotation[index], index, elapsed, rotation };
    }

    function openLiquidityCalculator() {
      document.getElementById('v252-cycle-dialog')?.close();
      window.__liquidityModalOpen = true;
      renderLiquidityAdvisor();
      document.body.classList.add('liquidity-modal-open');
    }

    function closeLiquidityCalculator() {
      window.__liquidityModalOpen = false;
      const modal = document.getElementById('liquidity-calculator-modal');
      if (modal) modal.classList.add('hidden');
      document.body.classList.remove('liquidity-modal-open');
    }

    function renderLiquidityAdvisor() {
      const host = document.getElementById('liquidity-advisor-content');
      if (!host) return;
      const previousTarget = document.getElementById('liquidity-target-bank')?.value;
      const previousAmount = document.getElementById('liquidity-amount')?.value;
      const previousReserve = document.getElementById('liquidity-reserve')?.value;
      document.getElementById('liquidity-calculator-modal')?.remove();
      const banks = state.bancos || {};
      const today = new Date();
      const todayRotation = getDailyFundingBank(today);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const rotation = getDailyFundingBank(tomorrow);
      const bankNames = DAILY_FUNDING_ROTATION;
      const dailyBank = rotation.bank;
      const targetBank = previousTarget || dailyBank;
      const amount = Math.max(0, Number(previousAmount ?? 350) || 0);
      const reserve = Math.max(0, Number(previousReserve ?? 50) || 0);
      const currentBalance = Math.max(0, Number(banks[targetBank] || 0));
      const needed = Math.max(0, amount - currentBalance);

      const sources = bankNames
        .filter(name => name !== targetBank)
        .map(name => ({ name, balance: Math.max(0, Number(banks[name] || 0)), surplus: Math.max(0, Number(banks[name] || 0) - reserve) }))
        .filter(item => item.surplus > 0)
        .sort((a, b) => b.surplus - a.surplus);
      let remaining = needed;
      const route = [];
      for (const source of sources) {
        if (remaining <= 0.005) break;
        const transfer = Math.min(source.surplus, remaining);
        if (transfer > 0.005) {
          route.push({ ...source, transfer: Math.round(transfer * 100) / 100, after: Math.round((source.balance - transfer) * 100) / 100 });
          remaining = Math.max(0, Math.round((remaining - transfer) * 100) / 100);
        }
      }
      const covered = remaining <= 0.005;
      const liqCycle = typeof calculatePersonalCycle === 'function' ? calculatePersonalCycle() : null;
      const liqPaidState = (liqCycle && state.fixedExpensesCycleState?.[liqCycle.activeKey]) || {};
      const fixed = (state.personalFixedExpenses || []).filter(x => {
        if (!(Number(x.amount) > 0)) return false;
        const isPaid = !!(liqPaidState[x.id] || liqPaidState[String(x.id)])?.paid;
        if (isPaid) return false;
        if (liqCycle && typeof isFixedExpenseDueInCycle === 'function' && !isFixedExpenseDueInCycle(x, liqCycle.activeKey)) return false;
        return true;
      });
      const day = today.getDate();
      const warnings = fixed.filter(x => Number(x.chargeDay || 1) >= day && Number(banks[x.bank] || 0) < Number(x.amount || 0));
      const fmt = value => formatEUR(Number(value) || 0);
      const dateText = tomorrow.toLocaleDateString('es-ES', { day: '2-digit', month: 'long' });
      const targetBalance = Math.max(0, Number(banks[dailyBank] || 0));
      const targetMissing = Math.max(0, 350 - targetBalance);
      const quickSources = bankNames
        .filter(name => name !== dailyBank)
        .map(name => ({ name, balance: Math.max(0, Number(banks[name] || 0)), surplus: Math.max(0, Number(banks[name] || 0) - 50) }))
        .filter(item => item.surplus > 0)
        .sort((a, b) => b.surplus - a.surplus);
      let quickRemaining = targetMissing;
      const quickRoute = [];
      for (const source of quickSources) {
        if (quickRemaining <= 0.005) break;
        const transfer = Math.min(source.surplus, quickRemaining);
        if (transfer > 0.005) {
          quickRoute.push({ ...source, transfer: Math.round(transfer * 100) / 100, after: Math.round((source.balance - transfer) * 100) / 100 });
          quickRemaining = Math.max(0, Math.round((quickRemaining - transfer) * 100) / 100);
        }
      }
      const modalOpen = !!window.__liquidityModalOpen;

      host.innerHTML = `
        <div class="liquidity-rotation-timeline" aria-label="Línea de tiempo de la rotación de bancos">
          ${DAILY_FUNDING_ROTATION.map((name, i) => `
            <div class="liquidity-rotation-step ${name === todayRotation.bank ? 'is-today' : ''}" aria-label="${name}${name === todayRotation.bank ? ', banco de hoy' : ''}">
              <div class="rotation-logo">${getBankMiniLogo(name)}</div>
            </div>
          `).join('')}
        </div>

        <div class="liquidity-bank-notices" aria-label="Rotación de bancos">
          <div class="liquidity-bank-notice is-today">
            <div class="notice-bank">${getBankMiniLogo(todayRotation.bank)}</div>
            <div class="notice-copy">
              <div class="notice-kicker">
                <span class="whitespace-nowrap">Hoy · ${today.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }).replace('.', '').toUpperCase()}</span>
              </div>
              <div class="notice-title">Utilizar ${todayRotation.bank}</div>
              <div class="notice-subtitle">Banco asignado para hoy</div>
            </div>
          </div>

          <div class="liquidity-bank-notice">
            <div class="notice-bank">${getBankMiniLogo(dailyBank)}</div>
            <div class="notice-copy">
              <div class="notice-kicker">
                <span class="whitespace-nowrap">Mañana · ${dateText}</span>
              </div>
              <div class="notice-title">Preparar ${dailyBank}</div>
              <div class="notice-subtitle">Siguiente banco de la rotación</div>
            </div>
          </div>
        </div>

        <div class="rounded-2xl p-3.5 sm:p-4 bg-apple-blue/8 dark:bg-apple-blue/10 border border-apple-blue/15">
          <div class="flex items-center gap-3">
            <div class="shrink-0">${getBankMiniLogo(dailyBank)}</div>
            <div class="min-w-0 flex-1">
              <p class="text-[10px] uppercase tracking-wider font-bold text-apple-gray-400">Preparación · ${dateText}</p>
              <p class="font-bold text-base sm:text-lg">Toca cargar ${dailyBank}</p>
              <p class="text-[11px] text-apple-gray-500 mt-0.5">Saldo actual: ${fmt(targetBalance)}</p>
            </div>
            <div class="text-right shrink-0">
              <p class="text-[9px] text-apple-gray-400">Objetivo</p>
              <p class="font-mono font-black text-base sm:text-lg">350 €</p>
              <p class="text-[10px] ${targetMissing > 0.005 ? 'text-apple-blue' : 'text-apple-green'} font-semibold">${targetMissing > 0.005 ? `+${fmt(targetMissing)}` : 'Cubierto'}</p>
            </div>
          </div>
          <button type="button" onclick="openLiquidityCalculator()" class="ios-tap mt-3 w-full flex items-center justify-center gap-2 rounded-xl bg-apple-blue text-white text-xs font-bold px-3 py-2.5 shadow-ios-sm hover:bg-blue-600 transition">
            <i data-lucide="calculator" class="w-4 h-4"></i> Ver operaciones recomendadas
            <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 opacity-80"></i>
          </button>
        </div>

        <div class="mt-3 rounded-2xl border border-apple-gray-200/70 dark:border-apple-gray-700/70 p-3">
          <div class="flex items-center justify-between gap-2 mb-2">
            <p class="text-[10px] uppercase tracking-wider font-bold text-apple-gray-500">Movimientos recomendados</p>
            <span class="text-[9px] text-apple-gray-400">Solo sugerencias</span>
          </div>
          ${targetMissing <= 0.005 ? `<div class="flex items-center gap-2 rounded-xl bg-apple-green/10 px-2.5 py-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-apple-green"></i><p class="text-[11px] font-semibold">${dailyBank} ya tiene al menos 350 €. No haría falta mover dinero.</p></div>` : quickRoute.length ? `<div class="space-y-1.5">${quickRoute.map(item => `<div class="flex items-center gap-2 rounded-xl px-2 py-2 bg-apple-gray-100/60 dark:bg-apple-gray-800/40"><div class="shrink-0">${getBankMiniLogo(item.name)}</div><div class="min-w-0 flex-1"><p class="text-[11px] font-semibold">${item.name} <span class="text-apple-gray-400 font-normal">→ ${dailyBank}</span></p><p class="text-[9px] text-apple-gray-500">Quedarían ${fmt(item.after)} en ${item.name}</p></div><p class="font-mono text-[11px] font-bold whitespace-nowrap">${fmt(item.transfer)}</p></div>`).join('')}</div>${quickRemaining > 0.005 ? `<p class="mt-2 text-[10px] text-apple-orange">Conservando 50 € por cuenta, aún faltarían ${fmt(quickRemaining)} para llegar a 350 €.</p>` : ''}` : `<p class="text-[11px] text-apple-gray-500">No hay saldo disponible para recomendar una transferencia sin bajar de la reserva de 50 €.</p>`}
          ${warnings.length ? `<div class="mt-2 pt-2 border-t border-apple-gray-200/70 dark:border-apple-gray-700/70 space-y-1">${warnings.slice(0, 3).map(x => `<div class="flex items-start gap-1.5 text-[10px] text-apple-orange"><i data-lucide="calendar-clock" class="w-3 h-3 mt-0.5 shrink-0"></i><span>${escapeHTML(x.concept)}: ${escapeHTML(x.bank)} tiene ${fmt(banks[x.bank] || 0)}; gasto previsto ${fmt(x.amount)} (día ${escapeHTML(x.chargeDay || 1)}).</span></div>`).join('')}</div>` : ''}
        </div>

        <div id="liquidity-calculator-modal" class="${modalOpen ? '' : 'hidden'} fixed inset-0 z-[10020] flex items-center justify-center p-3 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="liquidity-modal-title">
          <button type="button" aria-label="Cerrar calculadora" onclick="closeLiquidityCalculator()" class="absolute inset-0 bg-black/40 backdrop-blur-[3px]"></button>
          <div class="relative w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-3xl bg-white dark:bg-apple-gray-900 border border-apple-gray-200/70 dark:border-apple-gray-700 shadow-ios-float p-4 sm:p-5 animate-in">
            <div class="flex items-start gap-3 mb-4">
              <div class="w-10 h-10 rounded-2xl bg-apple-blue/10 flex items-center justify-center text-apple-blue"><i data-lucide="calculator" class="w-5 h-5"></i></div>
              <div class="min-w-0 flex-1"><h3 id="liquidity-modal-title" class="text-base font-bold">Calculadora de liquidez</h3><p class="text-[11px] text-apple-gray-500 mt-0.5">Ruta sugerida para cargar ${targetBank}. No realiza movimientos.</p></div>
              <button type="button" onclick="closeLiquidityCalculator()" class="ios-tap w-8 h-8 rounded-full bg-apple-gray-100 dark:bg-apple-gray-800 flex items-center justify-center text-apple-gray-500" aria-label="Cerrar"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
              <div class="rounded-2xl p-3 bg-apple-gray-100/70 dark:bg-apple-gray-800/60"><span class="text-[10px] text-apple-gray-400">Saldo destino</span><p class="font-mono font-black text-lg">${fmt(currentBalance)}</p><p class="text-[10px] text-apple-gray-400">${targetBank}</p></div>
              <div class="rounded-2xl p-3 bg-apple-gray-100/70 dark:bg-apple-gray-800/60"><span class="text-[10px] text-apple-gray-400">Disponible para mover</span><p class="font-mono font-black text-lg">${fmt(sources.reduce((sum, item) => sum + item.surplus, 0))}</p><p class="text-[10px] text-apple-gray-400">Tras reservar ${fmt(reserve)}</p></div>
              <div class="col-span-2 sm:col-span-1 rounded-2xl p-3 ${warnings.length ? 'bg-apple-orange/10' : 'bg-apple-gray-100/70 dark:bg-apple-gray-800/60'}"><span class="text-[10px] text-apple-gray-400">Gastos próximos</span><p class="font-semibold text-sm">${warnings.length ? `${warnings.length} por revisar` : 'Sin alertas'}</p></div>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label class="min-w-0"><span class="block text-[10px] text-apple-gray-400 mb-1">Destino</span><select id="liquidity-target-bank" onchange="renderLiquidityAdvisor()" class="w-full min-w-0 rounded-xl px-2.5 py-2 text-sm bg-apple-gray-100 dark:bg-apple-gray-800">${bankNames.map(name => `<option value="${name}" ${name === targetBank ? 'selected' : ''}>${name}${name === dailyBank ? ' · mañana' : ''}</option>`).join('')}</select></label>
              <label class="min-w-0"><span class="block text-[10px] text-apple-gray-400 mb-1">Objetivo (€)</span><input id="liquidity-amount" type="number" min="0" step="0.01" inputmode="decimal" value="${amount}" class="w-full min-w-0 rounded-xl px-2.5 py-2 text-sm bg-apple-gray-100 dark:bg-apple-gray-800" /></label>
              <label class="min-w-0"><span class="block text-[10px] text-apple-gray-400 mb-1">Reserva (€)</span><input id="liquidity-reserve" type="number" min="0" step="0.01" inputmode="decimal" value="${reserve}" class="w-full min-w-0 rounded-xl px-2.5 py-2 text-sm bg-apple-gray-100 dark:bg-apple-gray-800" /></label>
              <button type="button" onclick="window.__liquidityModalOpen=true;renderLiquidityAdvisor()" class="self-end rounded-xl bg-apple-blue text-white text-xs font-bold px-3 py-2.5">Calcular</button>
            </div>
            ${warnings.length ? `<div class="mt-3 rounded-xl bg-apple-orange/10 p-3 space-y-1">${warnings.map(x => `<p class="text-[10px] text-apple-orange">${escapeHTML(x.concept)}: ${escapeHTML(x.bank)} tiene ${fmt(banks[x.bank] || 0)} y el gasto es ${fmt(x.amount)} (día ${escapeHTML(x.chargeDay || 1)}).</p>`).join('')}</div>` : ''}
            <div class="mt-3 rounded-2xl p-3 ${needed <= 0.005 ? 'bg-apple-green/10' : covered ? 'bg-apple-blue/8 dark:bg-apple-blue/10' : 'bg-apple-orange/10'}">
              ${needed <= 0.005 ? `<p class="text-sm font-semibold">No necesitas transferir.</p><p class="text-xs text-apple-gray-500 mt-1">${targetBank} ya tiene ${fmt(currentBalance)}.</p>` : `
                <p class="text-sm font-semibold">${covered ? `Ruta sugerida: ${route.length} transferencia(s)` : 'Saldo insuficiente'}</p>
                <p class="text-xs text-apple-gray-500 mt-1">A ${targetBank} le faltan ${fmt(needed)} para llegar a ${fmt(amount)}.</p>
                ${route.length ? `<ol class="mt-3 space-y-2">${route.map((item, i) => `<li class="flex items-center gap-2 text-xs"><span class="w-5 h-5 shrink-0 rounded-full bg-apple-blue/10 text-apple-blue flex items-center justify-center font-bold">${i + 1}</span><span class="min-w-0 flex-1 flex items-center gap-2">${getBankMiniLogo(item.name)}<span><strong>${item.name}</strong><span class="text-apple-gray-500"> · ${fmt(item.balance)} → ${fmt(item.after)}</span></span></span><strong class="font-mono">${fmt(item.transfer)}</strong></li>`).join('')}</ol>` : ''}
                ${covered ? `<p class="text-xs text-apple-gray-500 mt-3">Saldo final estimado: ${fmt(currentBalance + needed)}.</p>` : `<p class="text-xs text-apple-orange mt-3">Faltarían ${fmt(remaining)}. Reduce el objetivo o la reserva.</p>`}`}
            </div>
            <p class="text-[10px] text-apple-gray-400 mt-3">Estimación basada en los saldos guardados. Las recomendaciones son informativas y no se marcan como realizadas.</p>
            <button type="button" onclick="closeLiquidityCalculator()" class="ios-tap mt-3 w-full rounded-xl px-4 py-2.5 text-xs font-bold bg-apple-gray-100 dark:bg-apple-gray-800">Cerrar</button>
          </div>
        </div>`;
      const compact = document.getElementById('v252-cycle-summary');
      if(compact){compact.replaceChildren(host.querySelector('.liquidity-rotation-timeline').cloneNode(true));const label=document.createElement('span');label.className='v252-cycle-label';label.textContent='Hoy · '+todayRotation.bank+'  →  Mañana · '+dailyBank;compact.append(label);}
      const liquidityModal = host.querySelector('#liquidity-calculator-modal');
      if (liquidityModal) document.body.appendChild(liquidityModal);
      refreshIcons(liquidityModal || host);
      if (modalOpen) document.body.classList.add('liquidity-modal-open');
      else document.body.classList.remove('liquidity-modal-open');
    }

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && window.__liquidityModalOpen) closeLiquidityCalculator();
    });

    function installOfflineSupport() {
      window.addEventListener('offline', () => {
        setCloudStatus(false, 'Sin conexión');
        showToast('Modo sin conexión', 'Puedes consultar la copia local; los cambios en la nube no se sincronizarán hasta recuperar internet.', false);
      });
      window.addEventListener('online', () => {
        setCloudStatus(true, 'Conexión recuperada');
        if (window.__ledgerAuthUnlocked) syncAllFromCloud(false);
      });
      // Reconexión silenciosa al desbloquear el iPhone o volver a la PWA desde segundo plano
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine && window.__ledgerAuthUnlocked && !isPersistingArqueoMetrics) {
          syncAllFromCloud(false).catch(() => {});
        }
      });
    }

    let __lastLoansRenderSig = '';
    function __computeLoansModuleSig() {
      const loans = Array.isArray(state.loans) ? state.loans : [];
      let h = 2166136261 >>> 0;
      for (let i = 0; i < loans.length; i++) {
        const l = loans[i];
        const s = `${l?.id}|${l?.date}|${l?.person}|${l?.type}|${l?.currency}|${l?.amount}|${l?.notes || ''}`;
        for (let j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = Math.imul(h, 16777619) >>> 0; }
      }
      const bObj = state.bancos || {};
      const bPart = Object.keys(bObj).sort().map(k => `${k}:${bObj[k]}`).join(',');
      const fxPart = `${state.fxRates?.PEN || 3.88}|${state.fxRates?.USD || 1.08}`;
      const filterPart = `${activeDebtorsDirectoryView}|${activeContactLoanFilter}|${activeContactLoanSide}|${activeLoanCycleFilter || ''}|${new Date().getDate()}`;
      return `${loans.length}:${h}|${fxPart}|${filterPart}|${bPart}|${__hashFixedFast()}`;
    }

    let activeDebtorsSearchQuery = '';

    function setDebtorsSearchQuery(q) {
      activeDebtorsSearchQuery = String(q || '').trim().toLowerCase();
      renderDebtorsDirectory();
    }

    function toggleLoansLedgerCollapse(forceState = null) {
      const card = document.getElementById('loans-ledger-card');
      const scroll = document.getElementById('loans-table-scroll');
      const btn = document.getElementById('btn-toggle-loans-ledger');
      if (!scroll) return;
      const isCurrentlyCollapsed = card ? card.classList.contains('is-collapsed') : scroll.classList.contains('hidden');
      const nextCollapsed = typeof forceState === 'boolean' ? forceState : !isCurrentlyCollapsed;
      if (card) card.classList.toggle('is-collapsed', nextCollapsed);
      scroll.classList.toggle('hidden', nextCollapsed);
      if (btn) btn.setAttribute('aria-expanded', nextCollapsed ? 'false' : 'true');
    }

    function renderLoansModule() {
      const sig = __computeLoansModuleSig();
      const dirList = document.getElementById('debtors-directory-list');
      if (__lastLoansRenderSig === sig && dirList && dirList.childNodes.length > 0 && !window.__liquidityModalOpen) {
        return;
      }
      __lastLoansRenderSig = sig;
      renderDebtorsDirectory();
      renderLoansTable();
      const ledgerBadge = document.getElementById('loans-ledger-count-badge');
      if (ledgerBadge) ledgerBadge.textContent = String((state.loans || []).length);
      renderLiquidityAdvisor();
      refreshIcons(document.getElementById('view-prestamos'));
    }

    function setDebtorsDirectoryView(view) {
      activeDebtorsDirectoryView = ['active', 'payable', 'history'].includes(view) ? view : 'active';
      renderDebtorsDirectory();
    }

    function getLoanEURValue(l) {
      const curPenRate = state.fxRates?.PEN || 3.88;
      const curUsdRate = state.fxRates?.USD || 1.08;
      const amount = Number(l.amount || 0);
      if (l.currency === 'PEN') return amount / curPenRate;
      if (l.currency === 'USD') return amount / curUsdRate;
      return amount;
    }

    function normalizeLoanContact(value) {
      return String(value || 'Sin nombre').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
    }

    // Reconstruye periodos de deuda sin modificar la estructura existente de Supabase.
    // Cada persona + sentido + moneda inicia un periodo nuevo cuando la deuda anterior
    // llegó exactamente a cero; cada pago se queda en el periodo que saldó.
    function buildLoanEpisodes(excludeId = '') {
      const records = (state.loans || [])
        .map((row, index) => ({ row, index }))
        .filter(({ row }) => !excludeId || String(row.id) !== String(excludeId));

      const idOrder = row => {
        const raw = String(row.id || '');
        const match = /^p_(\d+)(?:_(\d+))?$/.exec(raw);
        return match ? Number(match[1]) * 10 + Number(match[2] || 0) : NaN;
      };
      records.sort((a, b) => {
        const dt = String(a.row.date || '').localeCompare(String(b.row.date || ''));
        if (dt) return dt;
        const ai = idOrder(a.row), bi = idOrder(b.row);
        if (Number.isFinite(ai) && Number.isFinite(bi) && ai !== bi) return ai - bi;
        // Las filas de Supabase se solicitan de más recientes a más antiguas.
        return b.index - a.index;
      });

      const episodes = [];
      const byKey = new Map();
      const byRecord = new Map();
      for (const { row } of records) {
        const type = String(row.type || '');
        const origin = type === 'YO_PRESTE' || type === 'ME_PRESTARON';
        const payment = type === 'ME_PAGARON' || type === 'YO_PAGUE';
        if (!origin && !payment) continue;
        const side = (type === 'YO_PRESTE' || type === 'ME_PAGARON') ? 'receivable' : 'payable';
        const currency = ['EUR','PEN','USD'].includes(row.currency) ? row.currency : 'EUR';
        const person = String(row.person || 'Sin nombre').trim() || 'Sin nombre';
        const key = `${normalizeLoanContact(person)}\u0001${side}\u0001${currency}`;
        let episode = byKey.get(key);
        // Un préstamo nuevo posterior a saldo cero inicia otro periodo sin reabrir el anterior.
        if (!episode || episode.status === 'settled') {
          episode = {
            id: `ep_${String(row.id)}`, name: person, key, side, currency,
            originCents: 0, paymentCents: 0, balanceCents: 0,
            hasOrigin: false, rows: [], openedDate: String(row.date || ''),
            closedDate: '', orphan: !origin, status: 'active'
          };
          episodes.push(episode);
          byKey.set(key, episode);
        }
        episode.name = episode.name || person;
        const cents = Math.round(Math.max(0, Number(row.amount || 0)) * 100);
        if (origin) {
          episode.originCents += cents;
          episode.balanceCents += cents;
          episode.hasOrigin = true;
        } else {
          episode.paymentCents += cents;
          episode.balanceCents -= cents;
        }
        episode.rows.push(row);
        episode.closedDate = episode.balanceCents === 0 && episode.hasOrigin
          ? String(row.date || '') : '';
        episode.status = episode.balanceCents === 0 && episode.hasOrigin ? 'settled' : 'active';
        if (episode.balanceCents < 0) episode.status = 'review';
        byRecord.set(String(row.id), episode.id);
      }
      return { episodes, byRecord };
    }

    function buildLoanRelations() {
      const map = new Map();
      const EPSILON = 0.005;
      const penRate = Number(state.fxRates?.PEN || 3.88);
      const usdRate = Number(state.fxRates?.USD || 1.08);
      const createSide = () => ({
        originRealEur:0, paidRealEur:0, netRealEur:0,
        originPen:0, paidPen:0, netPen:0,
        originUsd:0, paidUsd:0, netUsd:0,
        originEqEur:0, paidEqEur:0, netEqEur:0,
        hasActivity:false, hasOpenDebt:false, isSettled:false
      });
      const addEpisode = (rel, ep) => {
        const orig = ep.originCents / 100;
        const paid = ep.paymentCents / 100;
        const curr = ep.currency;
        if (curr === 'PEN') { rel.originPen += orig; rel.paidPen += paid; }
        else if (curr === 'USD') { rel.originUsd += orig; rel.paidUsd += paid; }
        else { rel.originRealEur += orig; rel.paidRealEur += paid; }
      };
      const finalize = rel => {
        rel.netRealEur = Number((rel.originRealEur - rel.paidRealEur).toFixed(2));
        rel.netPen = Number((rel.originPen - rel.paidPen).toFixed(2));
        rel.netUsd = Number((rel.originUsd - rel.paidUsd).toFixed(2));
        rel.originEqEur = rel.originRealEur + rel.originPen / penRate + rel.originUsd / usdRate;
        rel.paidEqEur = rel.paidRealEur + rel.paidPen / penRate + rel.paidUsd / usdRate;
        rel.netEqEur = rel.netRealEur + rel.netPen / penRate + rel.netUsd / usdRate;
        rel.hasActivity = rel.originEqEur > EPSILON || rel.paidEqEur > EPSILON;
        rel.hasOpenDebt = [rel.netRealEur, rel.netPen, rel.netUsd].some(x => Math.abs(x) >= EPSILON);
        rel.isSettled = rel.hasActivity && !rel.hasOpenDebt;
        return rel;
      };
      const completedList = [];
      const { episodes } = buildLoanEpisodes();
      episodes.forEach(ep => {
        const key = normalizeLoanContact(ep.name);
        if (!map.has(key)) map.set(key, { name:ep.name, receivable:createSide(), payable:createSide() });
        const person = map.get(key);
        if (ep.status === 'settled') {
          const settled = createSide();
          addEpisode(settled, ep);
          finalize(settled);
          completedList.push({
            ...person, ...settled, side:ep.side, name:ep.name,
            episodeId:ep.id, currency:ep.currency,
            openedDate:ep.openedDate, closedDate:ep.closedDate,
            isSettled:true, hasOpenDebt:false
          });
        } else {
          addEpisode(person[ep.side], ep);
        }
      });
      const all = [...map.values()];
      all.forEach(person => { finalize(person.receivable); finalize(person.payable); });
      const receivableList = all
        .filter(p => p.receivable.hasOpenDebt)
        .map(p => ({ ...p, ...p.receivable, side:'receivable' }))
        .sort((a,b) => b.netEqEur - a.netEqEur);
      const payableList = all
        .filter(p => p.payable.hasOpenDebt)
        .map(p => ({ ...p, ...p.payable, side:'payable' }))
        .sort((a,b) => b.netEqEur - a.netEqEur);
      completedList.sort((a,b) => String(b.closedDate).localeCompare(String(a.closedDate)) || a.name.localeCompare(b.name));
      return {
        all, receivableList, payableList, completedList,
        totalTheyOwe:receivableList.reduce((sum,p) => sum + Math.max(0,p.netEqEur),0),
        totalIOwe:payableList.reduce((sum,p) => sum + Math.max(0,p.netEqEur),0)
      };
    }

    function renderDebtorsDirectory() {
      const container = document.getElementById('debtors-directory-list');
      if (!container) return;
      container.innerHTML = '';

      const { all, receivableList, payableList, completedList, totalTheyOwe, totalIOwe } = buildLoanRelations();
      const netBalance = totalTheyOwe - totalIOwe;

      const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.innerText = value;
      };
      const peopleLabel = n => `${n} ${n === 1 ? 'persona' : 'personas'}`;

      setText('debtors-total-receivable', formatEUR(totalTheyOwe));
      setText('debtors-total-payable', formatEUR(totalIOwe));
      setText('debtors-net-balance', `${netBalance >= 0 ? '+' : '-'}${formatEUR(Math.abs(netBalance))}`);
      setText('debtors-count-receivable', peopleLabel(receivableList.length));
      setText('debtors-count-payable', peopleLabel(payableList.length));
      setText('debtors-count-history', `${completedList.length} ${completedList.length === 1 ? 'saldada' : 'saldadas'}`);
      setText('debtors-history-count', String(completedList.length));

      const netEl = document.getElementById('debtors-net-balance');
      if (netEl) {
        netEl.className = `text-sm sm:text-base font-black font-mono mt-0.5 ${netBalance >= 0 ? 'text-apple-green' : 'text-apple-red'}`;
      }

      const currentExists = all.some(c => normalizeLoanContact(c.name) === normalizeLoanContact(activeContactLoanFilter));
      if (activeContactLoanFilter !== 'ALL' && !currentExists) {
        activeContactLoanFilter = 'ALL';
        activeContactLoanSide = 'ALL';
        activeLoanCycleFilter = null;
      }

      const activeBtn = document.getElementById('debtors-view-active');
      const payableBtn = document.getElementById('debtors-view-payable');
      const historyBtn = document.getElementById('debtors-view-history');
      [[activeBtn, 'active'], [payableBtn, 'payable'], [historyBtn, 'history']].forEach(([btn, view]) => {
        if (!btn) return;
        const active = activeDebtorsDirectoryView === view;
        btn.className = `flex-1 sm:flex-none px-3 sm:px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold transition-all duration-200 ${active ? 'bg-white dark:bg-apple-gray-700 text-apple-gray-900 dark:text-white shadow-sm' : 'text-apple-gray-400'}`;
      });

      const viewMap = {
        active: { list: receivableList, title: 'Deudores', color: 'text-apple-blue' },
        payable: { list: payableList, title: 'Deudas', color: 'text-apple-red' },
        history: { list: completedList, title: 'Saldadas', color: 'text-apple-gray-500' }
      };
      const currentView = viewMap[activeDebtorsDirectoryView] || viewMap.active;
      const filteredList = activeDebtorsSearchQuery
        ? currentView.list.filter(c => String(c.name || '').toLowerCase().includes(activeDebtorsSearchQuery))
        : currentView.list;
      setText('debtors-current-list-title', currentView.title);
      setText('debtors-current-list-count', String(filteredList.length));
      const listTitle = document.getElementById('debtors-current-list-title');
      if (listTitle) listTitle.className = `text-[9px] font-bold uppercase tracking-wider ${currentView.color}`;

      const renderPerson = (c, side) => {
        const isPayable = side === 'payable';
        const isCompleted = side === 'history';
        const isSelected = normalizeLoanContact(activeContactLoanFilter) === normalizeLoanContact(c.name) && activeContactLoanSide === (isCompleted ? c.side : side) && (isCompleted ? activeLoanCycleFilter === c.episodeId : !activeLoanCycleFilter);
        const nativeBalanceLabel = formatNativeCurrencyBreakdown(c.netRealEur, c.netPen, c.netUsd);
        const displayAmount = isCompleted ? 'Saldado' : nativeBalanceLabel;
        const hasNonEuro = Math.abs(c.netPen || 0) >= 0.005 || Math.abs(c.netUsd || 0) >= 0.005;
        const amountClass = isCompleted ? 'text-apple-gray-400' : (isPayable ? 'text-apple-red' : 'text-apple-blue');
        const borderClass = isSelected
          ? 'bg-apple-blue/15 border border-apple-blue/30'
          : 'bg-apple-gray-100/60 dark:bg-apple-gray-800/40 hover:bg-apple-gray-200/50 border border-transparent';

        const item = document.createElement('div');
        item.className = `p-2.5 sm:p-3 rounded-2xl cursor-pointer transition flex items-center justify-between gap-2 ${borderClass}`;
        item.onclick = () => filterLoanByPerson(c.name, isCompleted ? c.side : side, isCompleted ? c.episodeId : null);
        const paidPercent = c.originEqEur > 0 ? Math.max(0, Math.min(100, (c.paidEqEur / c.originEqEur) * 100)) : (isCompleted ? 100 : 0);
        const originLabel = formatNativeCurrencyBreakdown(c.originRealEur, c.originPen, c.originUsd);
        const paidLabel = formatNativeCurrencyBreakdown(c.paidRealEur, c.paidPen, c.paidUsd);
        const progressMarkup = isCompleted ? '' : `
          <div class="h-1 rounded-full bg-apple-gray-200/80 dark:bg-apple-gray-700/80 overflow-hidden mt-2 max-w-[230px]">
            <div class="h-full rounded-full ${isPayable ? 'bg-apple-red' : 'bg-apple-blue'} transition-all duration-500" style="width:${paidPercent.toFixed(1)}%"></div>
          </div>
          <p class="text-[9px] text-apple-gray-400 mt-1">${Math.round(paidPercent)}% devuelto/pagado</p>`;
        item.innerHTML = `
          <div class="min-w-0 flex-1">
            <p class="text-xs font-bold text-apple-gray-900 dark:text-white truncate">${escapeHTML(c.name)}</p>
            <div class="debtor-meta-row flex flex-wrap items-center gap-1 mt-1 text-[9.5px] text-apple-gray-400">
              ${isPayable ? '<span class="debtor-meta-role is-payable text-apple-red font-bold">Tú debes</span>' : isCompleted ? `<span class="debtor-meta-role">${c.side === 'payable' ? 'Tú debías' : 'Te debía'}</span>` : '<span class="debtor-meta-role is-receivable text-apple-blue font-bold">Te debe</span>'}
              ${isCompleted ? `<span class="debtor-meta-chip">${escapeHTML(c.currency)} · ${escapeHTML(c.closedDate || 'Sin fecha')}</span>` : ''}
              ${c.originEqEur > 0 ? `<span class="debtor-meta-chip">Origen ${originLabel}</span>` : ''}
              ${c.paidEqEur > 0 ? `<span class="debtor-meta-chip">Pagos ${paidLabel}</span>` : ''}
            </div>
            ${progressMarkup}
          </div>
          <div class="text-right shrink-0 flex flex-col items-end gap-1">
            <span class="debtor-row-amount font-mono font-extrabold text-[13px] whitespace-nowrap block ${amountClass}">${displayAmount}</span>
            ${(!isCompleted && hasNonEuro) ? `<span class="text-[9px] font-mono text-apple-gray-400 block">≈ ${formatEUR(Math.abs(c.netEqEur))}</span>` : ''}
            ${!isCompleted && c.netEqEur > .005 ? `<button type="button" data-quick-settle class="ios-tap px-2 py-0.5 rounded-full text-[9px] font-bold bg-apple-green/12 hover:bg-apple-green/25 text-apple-green border border-apple-green/25 transition">Liquidar</button>` : ''}
          </div>
        `;
        const settleBtn = item.querySelector('[data-quick-settle]');
        if (settleBtn) {
          settleBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            quickSettlePersonRelation(String(c.name || ''), side);
          });
        }
        return item;
      };

      const emptyMessage = side => side === 'payable'
        ? 'No tienes deudas pendientes.'
        : side === 'history'
          ? 'Sin deudas saldadas.'
          : 'No hay personas que te deban.';

      if (!filteredList.length) {
        container.innerHTML = `<p class="text-[10px] text-apple-gray-400 py-4 text-center">${activeDebtorsSearchQuery ? 'Sin coincidencias para esa búsqueda.' : emptyMessage(activeDebtorsDirectoryView === 'active' ? 'receivable' : activeDebtorsDirectoryView)}</p>`;
      } else {
        filteredList.forEach(c => container.appendChild(renderPerson(c, activeDebtorsDirectoryView === 'active' ? 'receivable' : activeDebtorsDirectoryView)));
      }

      refreshIcons(container);
    }

    function closeMobileDebtorDossier() {
      const view = document.getElementById('view-prestamos');
      if (view) view.classList.remove('mobile-dossier-open');
    }

    function filterLoanByPerson(personName, side = 'ALL', episodeId = null) {
      activeContactLoanFilter = personName || 'ALL';
      activeContactLoanSide = ['receivable','payable'].includes(side) ? side : 'ALL';
      activeLoanCycleFilter = episodeId || null;
      renderLoansModule();
      const view = document.getElementById('view-prestamos');
      if (view && window.innerWidth < 1024) {
        const showDossier = !!(personName && personName !== 'ALL');
        view.classList.toggle('mobile-dossier-open', showDossier);
        if (showDossier) {
          requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
        }
      }
    }

    function renderLoansTable() {
      const tbody = document.getElementById('loans-table-body');
      if (!tbody) return;
      tbody.innerHTML = '';

      const curPenRate = state.fxRates?.PEN || 3.88;
      const curUsdRate = state.fxRates?.USD || 1.08;

      const episodeData = buildLoanEpisodes();
      const selectedEpisode = activeLoanCycleFilter
        ? episodeData.episodes.find(ep => ep.id === activeLoanCycleFilter) : null;
      const activeRecordIds = new Set(
        episodeData.episodes
          .filter(ep => ep.status !== 'settled' && normalizeLoanContact(ep.name) === normalizeLoanContact(activeContactLoanFilter)
            && (activeContactLoanSide === 'ALL' || ep.side === activeContactLoanSide))
          .flatMap(ep => ep.rows.map(row => String(row.id)))
      );
      const filtered = (state.loans || []).filter(l => {
        if (activeContactLoanFilter === 'ALL') return true;
        if (normalizeLoanContact(l.person) !== normalizeLoanContact(activeContactLoanFilter)) return false;
        if (activeContactLoanSide === 'receivable' && l.type !== 'YO_PRESTE' && l.type !== 'ME_PAGARON') return false;
        if (activeContactLoanSide === 'payable' && l.type !== 'ME_PRESTARON' && l.type !== 'YO_PAGUE') return false;
        if (activeLoanCycleFilter) return selectedEpisode ? selectedEpisode.rows.some(row => String(row.id) === String(l.id)) : false;
        return activeRecordIds.has(String(l.id));
      });

      const dName = document.getElementById('dossier-person-name');
      const dLabelPrest = document.getElementById('dossier-label-prestado');
      const dLabelPag = document.getElementById('dossier-label-pagado');
      const dOriginHeading = document.querySelector('#list-dossier-prestamos')?.parentElement?.querySelector('h4');
      const dPaymentsHeading = document.querySelector('#list-dossier-pagos')?.parentElement?.querySelector('h4');
      const dSub = document.getElementById('dossier-person-subtitle');
      if (dName) dName.innerText = activeContactLoanFilter === 'ALL' ? 'Todas las relaciones' : activeContactLoanFilter;
      if (dSub) dSub.innerText = activeContactLoanFilter === 'ALL'
        ? 'Viendo la totalidad de operaciones'
        : (activeContactLoanSide === 'payable'
          ? 'Relación independiente · Tú debes'
          : activeContactLoanSide === 'receivable'
            ? 'Relación independiente · Te debe'
            : `Periodos activos de ${activeContactLoanFilter}`);
      if (dSub && activeLoanCycleFilter) dSub.innerText = `Periodo saldado · ${selectedEpisode?.currency || ''} · ${selectedEpisode?.openedDate || ''} a ${selectedEpisode?.closedDate || ''}`;
      const dossierNewLoanLabel = document.getElementById('dossier-new-loan-label');
      if (dossierNewLoanLabel) dossierNewLoanLabel.innerText = activeLoanCycleFilter ? 'Nuevo préstamo (otro periodo)' : activeContactLoanFilter === 'ALL'
        ? 'Nuevo movimiento'
        : activeContactLoanSide === 'receivable' ? 'Registrar devolución'
        : activeContactLoanSide === 'payable' ? 'Registrar pago' : `Nuevo con ${activeContactLoanFilter}`;

      let totalPrestadoEur = 0;
      let totalPrestadoPen = 0;
      let totalPrestadoUsd = 0;
      let totalPagadoEur = 0;
      let totalPagadoPen = 0;
      let totalPagadoUsd = 0;

      const listPrestamos = document.getElementById('list-dossier-prestamos');
      const listPagos = document.getElementById('list-dossier-pagos');
      if (listPrestamos) listPrestamos.innerHTML = '';
      if (listPagos) listPagos.innerHTML = '';

      let countPrestado = 0;
      let countPagado = 0;

      filtered.forEach(l => {
        const isPrestamo = (l.type === 'YO_PRESTE' || l.type === 'ME_PRESTARON');
        const curr = l.currency || 'EUR';
        const amt = Number(l.amount || 0);

        if (isPrestamo) {
          countPrestado++;
          if (curr === 'PEN') totalPrestadoPen += amt;
          else if (curr === 'USD') totalPrestadoUsd += amt;
          else totalPrestadoEur += amt;

          if (listPrestamos) {
            const item = document.createElement('div');
            item.className = 'p-2.5 rounded-xl bg-apple-gray-100/70 dark:bg-apple-gray-800/50 shadow-ios-sm border border-apple-orange/20 flex items-center justify-between text-xs';
            item.innerHTML = `
              <div>
                <p class="font-bold text-apple-gray-900 dark:text-white">${escapeHTML(l.notes || 'Préstamo')}</p>
                <div class="flex items-center gap-2 mt-0.5 text-[10px] text-apple-gray-400">
                  <span class="whitespace-nowrap">${escapeHTML(l.date)}</span><span class="debtor-meta-chip font-semibold text-apple-orange">${l.type === 'YO_PRESTE' ? 'Le presté' : 'Me prestó'}</span>
                </div>
              </div>
              <span class="dossier-row-amount font-mono font-extrabold text-apple-orange whitespace-nowrap">
                ${curr === 'EUR' ? formatEUR(amt) : (curr === 'PEN' ? formatPEN(amt) : formatUSD(amt))}
              </span>
            `;
            listPrestamos.appendChild(item);
          }
        } else {
          countPagado++;
          if (curr === 'PEN') totalPagadoPen += amt;
          else if (curr === 'USD') totalPagadoUsd += amt;
          else totalPagadoEur += amt;

          if (listPagos) {
            const item = document.createElement('div');
            item.className = 'p-2.5 rounded-xl bg-apple-gray-100/70 dark:bg-apple-gray-800/50 shadow-ios-sm border border-apple-green/20 flex items-center justify-between text-xs';
            item.innerHTML = `
              <div>
                <p class="font-bold text-apple-gray-900 dark:text-white">${escapeHTML(l.notes || 'Devolución / Pago')}</p>
                <div class="flex items-center gap-2 mt-0.5 text-[10px] text-apple-gray-400">
                  <span class="whitespace-nowrap">${escapeHTML(l.date)}</span><span class="debtor-meta-chip font-semibold text-apple-green">${l.type === 'ME_PAGARON' ? 'Me devolvió' : 'Le pagué'}</span>
                </div>
              </div>
              <span class="dossier-row-amount font-mono font-extrabold text-apple-green whitespace-nowrap">
                ${curr === 'EUR' ? formatEUR(amt) : (curr === 'PEN' ? formatPEN(amt) : formatUSD(amt))}
              </span>
            `;
            listPagos.appendChild(item);
          }
        }
      });

      if (listPrestamos && countPrestado === 0) listPrestamos.innerHTML = '<p class="text-[11px] text-apple-gray-400 text-center py-4">Sin cargos registrados</p>';
      if (listPagos && countPagado === 0) listPagos.innerHTML = '<p class="text-[11px] text-apple-gray-400 text-center py-4">Sin devoluciones registradas</p>';

      const bCountPrest = document.getElementById('badge-count-prestado');
      if (bCountPrest) bCountPrest.innerText = countPrestado;

      const bCountPag = document.getElementById('badge-count-pagado');
      if (bCountPag) bCountPag.innerText = countPagado;

      const equivPrestado = totalPrestadoEur + (totalPrestadoPen / curPenRate) + (totalPrestadoUsd / curUsdRate);
      const equivPagado = totalPagadoEur + (totalPagadoPen / curPenRate) + (totalPagadoUsd / curUsdRate);

      const isPayableDossier = activeContactLoanSide === 'payable';
      if (dLabelPrest) dLabelPrest.innerText = activeContactLoanFilter === 'ALL' ? 'Origen de movimientos' : (isPayableDossier ? 'Me prestaron' : 'Yo presté');
      if (dLabelPag) dLabelPag.innerText = activeContactLoanFilter === 'ALL' ? 'Pagos y devoluciones' : (isPayableDossier ? 'Yo pagué' : 'Me pagaron');
      if (dOriginHeading) {
        dOriginHeading.innerHTML = `<i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>${activeContactLoanFilter === 'ALL' ? 'Origen de la relación' : (isPayableDossier ? 'Origen de lo que debes' : 'Origen de lo que te deben')}`;
      }
      if (dPaymentsHeading) {
        dPaymentsHeading.innerHTML = `<i data-lucide="arrow-down-left" class="w-3.5 h-3.5"></i>${activeContactLoanFilter === 'ALL' ? 'Pagos y devoluciones' : (isPayableDossier ? 'Pagos que hiciste' : 'Pagos recibidos')}`;
      }

      const dosTotPrest = document.getElementById('dossier-total-prestado');
      if (dosTotPrest) dosTotPrest.textContent = formatNativeCurrencyBreakdown(totalPrestadoEur, totalPrestadoPen, totalPrestadoUsd).split(' + ').join('\n');

      const dosPrestBreak = document.getElementById('dossier-prestado-breakdown');
      if (dosPrestBreak) {
        dosPrestBreak.innerText = (totalPrestadoPen > 0 || totalPrestadoUsd > 0)
          ? `≈ ${formatEUR(equivPrestado)} al cambio actual`
          : 'En euros';
      }

      const dosTotPag = document.getElementById('dossier-total-pagado');
      if (dosTotPag) dosTotPag.textContent = formatNativeCurrencyBreakdown(totalPagadoEur, totalPagadoPen, totalPagadoUsd).split(' + ').join('\n');

      const dosPagBreak = document.getElementById('dossier-pagado-breakdown');
      if (dosPagBreak) {
        dosPagBreak.innerText = (totalPagadoPen > 0 || totalPagadoUsd > 0)
          ? `≈ ${formatEUR(equivPagado)} al cambio actual`
          : 'En euros';
      }

      const nativeNet = { EUR: 0, PEN: 0, USD: 0 };
      filtered.forEach(l => {
        const sign = activeContactLoanFilter === 'ALL'
          ? ((l.type === 'YO_PRESTE' || l.type === 'YO_PAGUE') ? 1 : -1)
          : (isPayableDossier
              ? (l.type === 'ME_PRESTARON' ? 1 : l.type === 'YO_PAGUE' ? -1 : 0)
              : (l.type === 'YO_PRESTE' ? 1 : l.type === 'ME_PAGARON' ? -1 : 0));
        if (sign) nativeNet[l.currency || 'EUR'] = (nativeNet[l.currency || 'EUR'] || 0) + sign * Number(l.amount || 0);
      });
      const restaEquiv = nativeNet.EUR + (nativeNet.PEN / curPenRate) + (nativeNet.USD / curUsdRate);
      const activeCurrencies = Object.keys(nativeNet).filter(c => Math.abs(nativeNet[c]) >= 0.005);
      const nativeParts = activeCurrencies.map(c => c === 'PEN' ? formatPEN(nativeNet[c]) : c === 'USD' ? formatUSD(nativeNet[c]) : formatEUR(nativeNet[c]));
      const elResta = document.getElementById('dossier-resta');
      if (elResta) {
        elResta.textContent = nativeParts.length ? nativeParts.join('\n') : formatEUR(0);
        elResta.className = `text-sm sm:text-base font-black font-mono mt-0.5 ${isPayableDossier ? 'text-apple-red' : (restaEquiv >= 0 ? 'text-apple-blue' : 'text-apple-red')}`;
      }

      const dosRestaBreak = document.getElementById('dossier-resta-breakdown');
      if (dosRestaBreak) {
        const hasForeignNet = Math.abs(nativeNet.PEN) >= 0.005 || Math.abs(nativeNet.USD) >= 0.005;
        const contextLabel = activeContactLoanFilter === 'ALL'
          ? 'Balance neto por moneda'
          : (isPayableDossier
              ? (activeCurrencies.length ? 'Debes este monto' : 'Deuda saldada')
              : (activeCurrencies.length ? 'Te debe este monto' : 'Deuda saldada'));
        dosRestaBreak.innerText = hasForeignNet ? `≈ ${formatEUR(restaEquiv)} · ${contextLabel}` : contextLabel;
      }

      const settleBtn = document.getElementById('btn-settle-full-debt');
      const settleBtnLabel = document.getElementById('btn-settle-full-debt-label');
      const positiveCurrencies = ['EUR', 'PEN', 'USD'].filter(c => (nativeNet[c] || 0) > 0.005);
      if (settleBtn && settleBtnLabel) {
        if (activeContactLoanFilter !== 'ALL' && !activeLoanCycleFilter && ['receivable', 'payable'].includes(activeContactLoanSide) && positiveCurrencies.length > 0) {
          settleBtn.classList.remove('hidden');
          const breakdownLabel = formatNativeCurrencyBreakdown(
            Math.max(0, nativeNet.EUR || 0),
            Math.max(0, nativeNet.PEN || 0),
            Math.max(0, nativeNet.USD || 0)
          );
          settleBtnLabel.innerText = `Liquidar (${breakdownLabel})`;
        } else {
          settleBtn.classList.add('hidden');
        }
      }

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-6 text-center text-xs text-apple-gray-400">Sin movimientos que mostrar</td></tr>`;
        return;
      }

      const flowTags = {
        'YO_PRESTE': { label: 'Le presté', cls: 'text-apple-orange bg-apple-orange/10' },
        'ME_PAGARON': { label: 'Me devolvió', cls: 'text-apple-green bg-apple-green/10' },
        'ME_PRESTARON': { label: 'Me prestó', cls: 'text-apple-purple bg-apple-purple/10' },
        'YO_PAGUE': { label: 'Le pagué', cls: 'text-apple-blue bg-apple-blue/10' }
      };

      filtered.forEach(l => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-apple-gray-50/70 dark:hover:bg-apple-gray-800/40 transition';
        const tag = flowTags[l.type] || { label: l.type, cls: 'text-apple-gray-500 bg-apple-gray-100' };

        const eqEur = getLoanEURValue(l);

        let amtFormatted = formatEUR(l.amount);
        if (l.currency === 'PEN') amtFormatted = formatPEN(l.amount);
        if (l.currency === 'USD') amtFormatted = formatUSD(l.amount);

        const rowSide = (l.type === 'YO_PRESTE' || l.type === 'ME_PAGARON') ? 'receivable' : 'payable';
        tr.innerHTML = `
          <td class="py-3 px-3 font-mono text-[11px] text-apple-gray-500">${escapeHTML(l.date)}</td>
          <td class="py-3 px-3 font-bold text-apple-gray-900 dark:text-white cursor-pointer hover:text-apple-blue" data-loan-person-cell>${escapeHTML(l.person)}</td>
          <td class="py-3 px-3 text-apple-gray-700 dark:text-apple-gray-300 font-medium">${escapeHTML(l.notes || '—')}</td>
          <td class="py-3 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${tag.cls}">${escapeHTML(tag.label)}</span></td>
          <td class="py-3 px-3 font-medium text-apple-gray-600 dark:text-apple-gray-300">${escapeHTML(l.currency)}</td>
          <td class="py-3 px-3 text-right font-mono font-bold">${amtFormatted}</td>
          <td class="py-3 px-3 text-right font-mono text-apple-gray-400">${formatEUR(eqEur)}</td>
          <td class="py-3 px-3 text-center">
            <div class="flex items-center justify-center gap-1">
              <button type="button" data-loan-edit class="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue transition" title="Editar movimiento" aria-label="Editar movimiento">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" data-loan-delete class="p-1 rounded-lg text-apple-gray-400 hover:text-apple-red transition" title="Eliminar movimiento" aria-label="Eliminar movimiento">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </td>
        `;
        tr.querySelector('[data-loan-person-cell]')?.addEventListener('click', () => filterLoanByPerson(String(l.person || ''), rowSide));
        tr.querySelector('[data-loan-edit]')?.addEventListener('click', () => openLoanModal(l.id));
        tr.querySelector('[data-loan-delete]')?.addEventListener('click', () => deleteLoan(l.id));
        tbody.appendChild(tr);
      });
      refreshIcons(tbody);
      initArqueoTableScrollHint();
    }

    function initArqueoTableScrollHint() {
      const scroll = document.getElementById('arqueo-table-scroll');
      const shell = document.getElementById('arqueo-table-shell');
      const hint = document.getElementById('arqueo-scroll-hint');
      if (!scroll || !shell) return;

      const update = () => {
        const canScroll = scroll.scrollWidth > scroll.clientWidth + 4;
        const hasScrolled = scroll.scrollLeft > 8;
        shell.classList.toggle('is-scrolled', hasScrolled || !canScroll);
        if (hint) hint.classList.toggle('hidden', !canScroll || hasScrolled);
      };

      if (!scroll.dataset.hintBound) {
        scroll.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update, { passive: true });
        scroll.dataset.hintBound = '1';
      }
      update();
    }

    function updateMobileNavIndicator(tabId) {
      const nav = document.querySelector('.ios-bottom-tabbar');
      const indicator = nav?.querySelector('.ios-bottom-tab-indicator');
      const active = document.getElementById(`tab-mobile-${tabId}`);
      if (!nav || !indicator || !active) return;
      if (nav.classList.contains('is-scrubbing')) return;

      const buttons = Array.from(nav.querySelectorAll('.ios-bottom-tab'));
      const index = Math.max(0, buttons.indexOf(active));
      indicator.style.transform = `translate3d(${index * 100}%, 0, 0)`;
    }

    // iOS 26 Liquid Glass Draggable Bottom Bar + Scroll-Reactive Floating Header Bubbles
    (function initLiquidGlassNavigation() {
      const nav = document.querySelector('.ios-bottom-tabbar');
      const indicator = nav?.querySelector('.ios-bottom-tab-indicator');
      const buttons = nav ? Array.from(nav.querySelectorAll('.ios-bottom-tab[id^="tab-mobile-"]')) : [];
      const tabIds = buttons.map(b => b.id.replace('tab-mobile-', ''));

      if (nav && indicator && buttons.length === 3) {
        let pointerDown = false;
        let isDragging = false;
        let pointerId = null;
        let startX = 0;
        let lastX = 0;
        let lastTime = 0;
        let hoveredIndex = 0;
        let suppressClickUntil = 0;
        let trackLeft = 0;
        let slotW = 1;
        let rafId = 0;
        let currentPos = 0;
        let targetPos = 0;
        let targetVx = 0;
        const DRAG_THRESHOLD_PX = 6;

        const cacheTrackMetrics = () => {
          const inner = nav.querySelector(':scope > .flex') || nav;
          const rect = inner.getBoundingClientRect();
          const pad = 4;
          const usable = Math.max(1, rect.width - pad * 2);
          trackLeft = rect.left + pad;
          slotW = usable / buttons.length;
        };

        const setHoverTab = (idx) => {
          if (idx === hoveredIndex) return;
          hoveredIndex = idx;
          buttons.forEach((b, i) => b.classList.toggle('is-scrub-hover', i === idx));
        };

        const tickScrubLens = () => {
          rafId = 0;
          if (!isDragging) return;
          const diff = targetPos - currentPos;
          currentPos += diff * 0.34;
          const stretch = Math.min(Math.abs(targetVx) * 0.0055, 0.11);
          const sx = (1.06 + stretch).toFixed(3);
          const sy = (1.13 - stretch * 0.38).toFixed(3);
          indicator.style.transform = `translate3d(${(currentPos * 100).toFixed(2)}%, 0, 0) scale(${sx}, ${sy})`;
          if (Math.abs(diff) > 0.002 || Math.abs(targetVx) > 0.05) {
            targetVx *= 0.85;
            rafId = requestAnimationFrame(tickScrubLens);
          }
        };

        const scheduleLensTick = () => {
          if (!rafId) rafId = requestAnimationFrame(tickScrubLens);
        };

        nav.addEventListener('pointerdown', (ev) => {
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          const btn = ev.target.closest('.ios-bottom-tab');
          if (!btn) return;

          pointerDown = true;
          isDragging = false;
          pointerId = ev.pointerId;
          startX = lastX = ev.clientX;
          lastTime = performance.now();

          cacheTrackMetrics();
          const activeIdx = Math.max(0, buttons.findIndex(b => b.classList.contains('active')));
          currentPos = activeIdx;
          targetPos = activeIdx;
          targetVx = 0;
          hoveredIndex = Math.max(0, buttons.indexOf(btn));
        });

        nav.addEventListener('pointermove', (ev) => {
          if (!pointerDown || ev.pointerId !== pointerId) return;
          const now = performance.now();
          const dt = Math.max(6, now - lastTime);
          const dxFromStart = Math.abs(ev.clientX - startX);

          if (!isDragging) {
            if (dxFromStart < DRAG_THRESHOLD_PX) return;
            isDragging = true;
            nav.classList.remove('is-scroll-compact');
            nav.classList.add('is-scrubbing');
            try { nav.setPointerCapture(ev.pointerId); } catch (_) {}
            setHoverTab(hoveredIndex);
          }

          targetVx = ((ev.clientX - lastX) / dt) * 16;
          lastX = ev.clientX;
          lastTime = now;

          const rawPos = (ev.clientX - trackLeft) / slotW - 0.5;
          if (rawPos < 0) targetPos = rawPos * 0.22;
          else if (rawPos > buttons.length - 1) targetPos = (buttons.length - 1) + (rawPos - (buttons.length - 1)) * 0.22;
          else targetPos = rawPos;

          const idx = Math.max(0, Math.min(buttons.length - 1, Math.round(rawPos)));
          setHoverTab(idx);
          scheduleLensTick();
        });

        const finishScrub = (ev) => {
          if (!pointerDown || (ev && ev.pointerId !== undefined && ev.pointerId !== pointerId)) return;
          const wasDragging = isDragging;
          pointerDown = false;
          isDragging = false;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          try { if (pointerId !== null) nav.releasePointerCapture(pointerId); } catch (_) {}
          pointerId = null;

          const finalIdx = Math.max(0, hoveredIndex);
          const targetTab = tabIds[finalIdx];

          nav.classList.remove('is-scrubbing', 'is-scroll-compact');
          buttons.forEach(b => b.classList.remove('is-scrub-hover'));
          indicator.style.transform = `translate3d(${finalIdx * 100}%, 0, 0)`;

          if (targetTab && targetTab !== activeTabId && typeof window.switchTab === 'function') {
            window.switchTab(targetTab);
            suppressClickUntil = performance.now() + 280;
          } else if (wasDragging) {
            suppressClickUntil = performance.now() + 280;
          }
        };

        nav.addEventListener('pointerup', finishScrub);
        nav.addEventListener('pointercancel', finishScrub);
        nav.addEventListener('click', (ev) => {
          if (performance.now() < suppressClickUntil) {
            ev.preventDefault();
            ev.stopPropagation();
          }
        }, true);
      }

      // Scroll-reactive floating Liquid Glass header bubbles + subtle bottom bar compaction
      const header = document.querySelector('#app-shell header.apple-glass');
      let lastScrollY = window.scrollY || 0;
      let scrollRaf = false;

      const onScrollFrame = () => {
        scrollRaf = false;
        if (window.innerWidth > 679) {
          header?.classList.remove('header-floating-bubbles');
          nav?.classList.remove('is-scroll-compact');
          return;
        }
        const y = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
        const dy = y - lastScrollY;

        if (header) {
          header.classList.toggle('header-floating-bubbles', y > 14);
        }

        if (nav && !nav.classList.contains('is-scrubbing')) {
          if (y <= 20) {
            nav.classList.remove('is-scroll-compact');
          } else if (dy > 3 && y > 36) {
            nav.classList.add('is-scroll-compact');
          } else if (dy < -3) {
            nav.classList.remove('is-scroll-compact');
          }
        }
        lastScrollY = y;
      };

      window.addEventListener('scroll', () => {
        if (!scrollRaf) {
          scrollRaf = true;
          requestAnimationFrame(onScrollFrame);
        }
      }, { passive: true });
    })();

    window.addEventListener('resize', () => {
      const active = document.querySelector('.ios-bottom-tab.active');
      if (active) {
        const id = active.id.replace('tab-mobile-', '');
        updateMobileNavIndicator(id);
      }
    }, { passive: true });

    const tabScrollPositions = Object.create(null);
    function switchTab(tabId) {
      if (activeTabId === tabId && !document.getElementById(`view-${tabId}`)?.classList.contains('hidden')) return;

      if (activeTabId) tabScrollPositions[activeTabId] = window.scrollY || document.documentElement.scrollTop || 0;
      activeTabId = tabId;

      ['airtm', 'personal', 'prestamos'].forEach(t => {
        const v = document.getElementById(`view-${t}`);
        if (v) {
          v.classList.add('hidden');
          v.classList.remove('tab-view-enter-right', 'tab-view-enter-left', 'tab-enter-right', 'tab-enter-left');
        }
      });

      ['airtm', 'personal', 'prestamos'].forEach(t => {
        const isTarget = t === tabId;
        const dBtn = document.getElementById(`tab-desktop-${t}`);
        if (dBtn) {
          dBtn.classList.toggle('font-bold', isTarget);
          dBtn.classList.toggle('font-medium', !isTarget);
          dBtn.classList.toggle('text-apple-gray-900', isTarget);
          dBtn.classList.toggle('dark:text-white', isTarget);
          dBtn.classList.toggle('bg-white', isTarget);
          dBtn.classList.toggle('dark:bg-apple-gray-700', isTarget);
          dBtn.classList.toggle('shadow-sm', isTarget);
          dBtn.classList.toggle('text-apple-gray-500', !isTarget);
          dBtn.classList.toggle('hover:text-apple-gray-800', !isTarget);
          dBtn.classList.toggle('dark:text-apple-gray-400', !isTarget);
          dBtn.classList.toggle('dark:hover:text-white', !isTarget);
        }
        const mBtn = document.getElementById(`tab-mobile-${t}`);
        if (mBtn) {
          mBtn.classList.toggle('active', isTarget);
        }
      });

      const nextView = document.getElementById(`view-${tabId}`);
      if (!nextView) return;
      nextView.classList.remove('hidden');
      const personalFab = document.getElementById('fab-add-personal-expense');
      if (personalFab) {
        personalFab.classList.toggle('hidden', tabId !== 'personal');
      }
      updateMobileNavIndicator(tabId);

      window.scrollTo({ top: Number(tabScrollPositions[tabId] || 0), behavior: 'instant' });
      if (tabId === 'airtm') {
        requestAnimationFrame(initArqueoTableScrollHint);
      }
    }

    function getLocalDateTimeInputValue(date = new Date()) {
      const pad = (n) => String(n).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    function formatExpenseDateTime(value) {
      if (!value) return '';
      const raw = String(value).replace('T', ' ');
      const datePart = raw.slice(0, 10);
      const timePart = raw.length >= 16 ? raw.slice(11, 16) : '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return value;
      const [y, m, d] = datePart.split('-');
      return timePart ? `${d}/${m}/${y} ${timePart}` : `${d}/${m}/${y}`;
    }

    function getBankMiniLogo(name, grad = 'from-gray-500 to-gray-700') {
      const cleanName = String(name || '').trim();
      const safeName = escapeHTML(cleanName);
      const fallback = escapeHTML(cleanName.slice(0, 2).toUpperCase());
      const domain = BANK_DOMAINS[cleanName];
      const cachedSrc = BANK_LOGO_CACHE.get(cleanName);
      const src = cachedSrc || BANK_CUSTOM_LOGOS[cleanName] || (domain ? `https://cdn.brandfetch.io/${domain}/w/128/h/128` : '');
      const fallbackSrc = domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : '';
      return `<span class="bank-mini-logo bank-mini-logo-real w-8 h-8 shrink-0 rounded-[10px] bg-white dark:bg-white flex items-center justify-center shadow-sm ring-1 ring-black/5 dark:ring-white/10 overflow-hidden" title="${safeName}">` +
        (src ? `<img src="${escapeHTML(src)}" data-bank="${safeName}" data-fallback-src="${escapeHTML(fallbackSrc)}" alt="${safeName}" width="32" height="32" class="bank-mini-logo-img" loading="lazy" decoding="async" fetchpriority="low" referrerpolicy="no-referrer" onload="BANK_LOGO_CACHE.set(this.dataset.bank,this.src);this.nextElementSibling.style.display='none'" onerror="if(this.dataset.fallbackTried!=='1'&&this.dataset.fallbackSrc){this.dataset.fallbackTried='1';BANK_LOGO_CACHE.set(this.dataset.bank,this.dataset.fallbackSrc);this.src=this.dataset.fallbackSrc;}else{this.style.display='none';this.nextElementSibling.style.display='flex';}">` : '') +
        `<span class="bank-mini-logo-fallback bank-logo-fallback text-[10px] font-bold text-apple-gray-700" style="${src ? 'display:none;' : 'display:flex;'}">${fallback}</span></span>`;
    }

    function openAllBankEditor() {
      state.quickBalanceBank = null;
      openModal('modal-quick-balance');
    }

    function openBankQuickEditor(name) {
      state.quickBalanceBank = name;
      openModal('modal-quick-balance');
    }

    // Helper: fluid parser for both comma (,) and dot (.)
    function parseLocaleNumber(str) {
      if (!str) return 0;
      const clean = String(str).replace(/\s/g, '').replace(',', '.');
      const val = parseFloat(clean);
      return Number.isFinite(val) ? val : 0;
    }

    let fixedExpenseModalReturnFocus = null;
    let fixedExpenseModalEditId = '';
    function updateModalTabbarVisibility() {
      const anyOpen = Array.from(document.querySelectorAll('[id^="modal-"]')).some(el => !el.classList.contains('hidden'));
      document.body.classList.toggle('any-modal-open', anyOpen);
    }

    function openModal(id) {
      const m = document.getElementById(id);
      if (!m) return;
      document.body.classList.add('any-modal-open');
      if (id === 'modal-add-fixed-expense') {
        if (!m.contains(document.activeElement)) fixedExpenseModalReturnFocus = document.activeElement;
        fixedExpenseModalEditId = String(document.querySelector('#form-fixed-expense [name="editId"]')?.value || '');
        m.setAttribute('aria-hidden', 'false');
      }

      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const dExp = document.getElementById('input-expense-date');
      if (dExp && !dExp.value) dExp.value = getLocalDateTimeInputValue(now);
      const dLoan = document.getElementById('input-loan-date');
      if (dLoan && !dLoan.value) dLoan.value = todayStr;

      if (id === 'modal-quick-balance') {
        const title = document.getElementById('quick-balance-title');
        const kicker = document.getElementById('quick-balance-kicker');
        const logoWrap = document.getElementById('bank-editor-logo');
        const deltaPill = document.getElementById('bank-editor-delta-pill');
        const deltaIcon = document.getElementById('bank-editor-delta-icon');
        const deltaText = document.getElementById('bank-editor-delta-text');
        const previousEl = document.getElementById('quick-balance-previous');
        const snapshotDate = document.getElementById('quick-balance-snapshot-date');
        const projectedCapitalEl = document.getElementById('quick-balance-projected-capital');
        const capitalDiffEl = document.getElementById('quick-balance-capital-diff');
        const currencyChip = document.getElementById('bank-editor-currency-chip');
        const currencyPrefix = document.getElementById('bank-hero-currency-prefix');
        const saveLabel = document.getElementById('bank-editor-save-label');
        const saveButton = document.getElementById('bank-editor-save-button');
        const mainInput = document.getElementById('bank-interactive-input');
        const revertBtn = document.getElementById('btn-revert-bank-snapshot');

        const selected = state.quickBalanceBank || 'Airtm';
        state.quickBalanceBank = selected;

        const latest = [...(state.arqueoHistory || [])]
          .sort((a,b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))[0] || null;

        const gradMap = {
          Airtm:'from-blue-600 to-sky-400', N26:'from-teal-600 to-emerald-700',
          Openbank:'from-red-600 to-red-800', BBVA:'from-blue-700 to-indigo-900', Imagin:'from-sky-500 to-cyan-700',
          Santander:'from-red-600 to-rose-800', Bunq:'from-pink-500 to-purple-600',
          Trade:'from-zinc-700 to-black', Wise:'from-lime-500 to-emerald-600',
          ING:'from-orange-500 to-amber-600', Vivid:'from-violet-600 to-purple-800',
          Sabadell:'from-sky-700 to-blue-900', Monzo:'from-rose-500 to-orange-500', BCP:'from-blue-800 to-sky-900',
          Interbank:'from-emerald-600 to-teal-800'
        };

        const formatSnapshotDate = (value) => {
          if (!value) return 'Sin fecha previa';
          const raw = String(value).replace('T',' ');
          return raw.length >= 16 ? raw.slice(0,16) : raw;
        };

        const val = Number(state.bancos[selected] || 0);
        const isSoles = selected === 'BCP' || selected === 'Interbank';
        const previous = latest?.bancos?.[selected] === undefined ? null : Number(latest.bancos[selected] || 0);
        const previousFormatted = previous === null ? 'Sin snapshot' : (isSoles ? formatPEN(previous) : formatEUR(previous));

        if (title) title.innerText = selected;
        if (kicker) kicker.innerText = `BÓVEDA · ${isSoles ? 'SOLES' : 'EUROS'}`;
        if (logoWrap) logoWrap.innerHTML = getBankMiniLogo(selected, gradMap[selected] || 'from-gray-500 to-gray-700');
        if (currencyChip) currencyChip.innerText = isSoles ? 'PEN' : 'EUR';
        if (currencyPrefix) currencyPrefix.innerText = isSoles ? 'S/.' : '€';
        if (previousEl) previousEl.innerText = previousFormatted;
        if (snapshotDate) snapshotDate.innerText = formatSnapshotDate(latest?.timestamp);
        if (saveLabel) saveLabel.innerText = 'Guardar cambios';

        // Pre-fill input value
        if (mainInput) {
          mainInput.value = val.toFixed(2);
          mainInput.dataset.originalValue = String(val);
          mainInput.dataset.previousSnapshot = previous !== null ? String(previous) : String(val);
          mainInput.dataset.isSoles = isSoles ? '1' : '0';
          mainInput.dataset.bankName = selected;
        }

        // Live calculation callback
        const updateInteractiveState = () => {
          const currentTyped = parseLocaleNumber(mainInput.value);
          const basePrev = previous !== null ? previous : val;
          const delta = Number((currentTyped - basePrev).toFixed(2));
          const deltaFormatted = delta > 0
            ? `+${isSoles ? formatPEN(delta) : formatEUR(delta)}`
            : delta < 0
              ? `${isSoles ? formatPEN(delta) : formatEUR(delta)}`
              : 'Sin cambio';

          if (deltaPill) {
            deltaPill.className = `bank-editor-delta ${delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral'}`;
          }
          if (deltaIcon) {
            deltaIcon.innerHTML = delta > 0
              ? '<i data-lucide="arrow-up" class="w-3.5 h-3.5"></i>'
              : delta < 0
                ? '<i data-lucide="arrow-down" class="w-3.5 h-3.5"></i>'
                : '<i data-lucide="minus" class="w-3.5 h-3.5"></i>';
          }
          if (deltaText) deltaText.innerText = deltaFormatted;

          // Projected Capital Impact (Point 5)
          const fx = (state.fxRates?.PEN && state.fxRates.PEN > 0) ? state.fxRates.PEN : 3.88;
          const simBancos = { ...state.bancos, [selected]: currentTyped };
          const projectedCap = calculateCapitalFromComponents({
            bancos: simBancos,
            acciones: state.acciones || 0,
            loansEur: calculateConsolidatedLoansNetEUR(),
            capitalMadre: getCapitalSolesMadre(),
            fx
          });

          const currentCap = calculateLiveCapitalTotal();
          const capDiff = projectedCap - currentCap;

          if (projectedCapitalEl) projectedCapitalEl.innerText = formatEUR(projectedCap);
          if (capitalDiffEl) {
            if (Math.abs(capDiff) < 0.005) {
              capitalDiffEl.innerText = 'Sin variación total';
              capitalDiffEl.className = 'text-apple-gray-400';
            } else if (capDiff > 0) {
              capitalDiffEl.innerText = `+${formatEUR(capDiff)} en capital total`;
              capitalDiffEl.className = 'text-apple-green font-bold';
            } else {
              capitalDiffEl.innerText = `${formatEUR(capDiff)} en capital total`;
              capitalDiffEl.className = 'text-apple-red font-bold';
            }
          }

          if (revertBtn) {
            revertBtn.classList.toggle('hidden', previous === null || Math.abs(currentTyped - previous) < 0.005);
          }
          if (deltaIcon) refreshIcons(deltaIcon);
        };

        // Attach listener for fluid typing (Point 2)
        mainInput.oninput = updateInteractiveState;
        updateInteractiveState();

        if (saveButton) {
          saveButton.classList.remove('is-saving', 'is-saved');
          saveButton.disabled = false;
        }

        // Smart Autofocus & Select All without forcing viewport jump (Point 1)
        requestAnimationFrame(() => {
          refreshIcons(m);
          setTimeout(() => {
            if (mainInput) {
              try {
                mainInput.focus({ preventScroll: true });
                mainInput.select();
              } catch (e) {
                mainInput.focus();
              }
            }
          }, 50);
        });
      }

      if (id === 'modal-edit-budget') {
        const inBudget = document.getElementById('input-new-budget');
        if (inBudget) inBudget.value = state.personalBudget || 600;
      }

      if (id === 'modal-edit-acciones') {
        const dAccDate = document.getElementById('input-acc-delta-date');
        if (dAccDate) dAccDate.value = todayStr;
        const curAcc = document.getElementById('acciones-modal-current');
        if (curAcc) animateNumericValue(curAcc, state.acciones || 0, formatEUR);
        updateAccionesProjectedPreview();
        renderAccionesHistoryLog();
      }

      if (id === 'modal-edit-madre') {
        const dMadreDate = document.getElementById('input-madre-delta-date');
        if (dMadreDate) dMadreDate.value = todayStr;
        const curMadre = document.getElementById('madre-modal-current');
        if (curMadre) curMadre.innerText = formatPEN(getCapitalSolesMadre());
        updateMadreProjectedPreview();
        renderMadreHistoryLog();
      }

      if (id === 'modal-config-cycle') {
        const inCycleDay = document.getElementById('input-cycle-start-day');
        if (inCycleDay) inCycleDay.value = state.cycleStartDay || 15;
      }

      if (id === 'modal-bcp-edit') {
        const bcpPen = document.getElementById('input-bcp-pen');
        const bcpUsd = document.getElementById('input-bcp-usd');
        const bcpCut = document.getElementById('input-bcp-cut');
        if (bcpPen) bcpPen.value = state.bcp?.pen || 0;
        if (bcpUsd) bcpUsd.value = state.bcp?.usd || 0;
        if (bcpCut) bcpCut.value = state.bcp?.cutDay || 20;
      }

      if (id === 'modal-add-expense') {
        if (dExp) dExp.value = getLocalDateTimeInputValue(now);
        const bankSel = document.getElementById('expense-bank-select');
        if (bankSel && typeof getDailyFundingBank === 'function') {
          const todayRot = getDailyFundingBank(now);
          if (todayRot && todayRot.bank && Array.from(bankSel.options).some(o => o.value === todayRot.bank)) {
            bankSel.value = todayRot.bank;
          }
        }
        updateExpenseAutoDebitUI();
        if (typeof updateExpenseSplitHintUI === 'function') updateExpenseSplitHintUI();
        refreshIcons(m);
      }

      // Collapse any history accordions by default so initial form stays compact above mobile keyboard
      m.querySelectorAll('.ux-history').forEach((hist) => {
        hist.classList.remove('is-open');
        const btn = hist.querySelector('.ux-history-toggle');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });

      // Enforce inputMode="decimal" on all monetary / decimal inputs inside the modal
      m.querySelectorAll('input[inputmode="decimal"], input[step="0.01"], input[step="10"], #bank-interactive-input, #airtm-usdc-input, #expense-amount-input').forEach((inp) => {
        inp.setAttribute('inputmode', 'decimal');
        try { inp.inputMode = 'decimal'; } catch (_) {}
      });

      m.classList.remove('hidden');
      m.setAttribute('aria-hidden', 'false');
      if (!m._returnFocusEl && document.activeElement && !m.contains(document.activeElement)) {
        m._returnFocusEl = document.activeElement;
      }
      if (!m.dataset.backdropCloseBound) {
        m.dataset.backdropCloseBound = '1';
        m.addEventListener('click', (ev) => {
          if (ev.target === m) closeModal(id);
        });
      }
      refreshIcons(m);

      if (id === 'modal-quick-balance') {
        document.body.classList.add('bank-editor-open');
      }
      if (id === 'modal-add-expense') {
        document.body.classList.add('expense-editor-open');
      }
      requestAnimationFrame(syncUnifiedModalVisualViewport);
    }

    function toggleModalHistory(btn) {
      const wrap = btn && btn.closest ? btn.closest('.ux-history') : null;
      if (!wrap) return;
      const isOpen = wrap.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      setTimeout(syncUnifiedModalVisualViewport, 260);
    }
    window.toggleModalHistory = toggleModalHistory;

    function getActiveOpenModals() {
      return Array.from(document.querySelectorAll('[id^="modal-"]:not(.hidden), #liquidity-calculator-modal:not(.hidden), dialog.v252-dialog[open]'));
    }

    function syncUnifiedModalVisualViewport() {
      const vv = window.visualViewport;
      const top = vv ? Math.max(0, vv.offsetTop || 0) : 0;
      const height = vv ? Math.max(220, vv.height) : window.innerHeight;
      const kbHeight = Math.max(0, window.innerHeight - height - top);
      const isMobile = window.matchMedia('(max-width: 767px)').matches;
      const keyboardOpen = !!(isMobile && (window.innerHeight - height) > 95);

      const root = document.documentElement;
      root.style.setProperty('--ux-vv-top', `${top}px`);
      root.style.setProperty('--ux-vv-height', `${height}px`);
      root.style.setProperty('--ux-kb-height', `${kbHeight}px`);

      const openModals = getActiveOpenModals();
      if (!openModals.length) return;

      openModals.forEach((modal) => {
        modal.style.setProperty('--ux-vv-top', `${top}px`);
        modal.style.setProperty('--ux-vv-height', `${height}px`);
        modal.style.setProperty('--ux-kb-height', `${kbHeight}px`);
        modal.style.setProperty('--bank-editor-visual-top', `${top}px`);
        modal.style.setProperty('--bank-editor-visual-height', `${height}px`);

        const isNativeDialog = modal.tagName === 'DIALOG';
        const card = isNativeDialog ? modal : modal.querySelector('.bank-editor-sheet, .expense-editor-sheet, .apple-card');
        if (keyboardOpen) {
          modal.dataset.keyboardOpen = 'true';
        } else {
          modal.removeAttribute('data-keyboard-open');
          if (card && !isNativeDialog) card.style.setProperty('--ux-kb-shift', '0px');
        }

        if (!card) return;
        const active = document.activeElement;
        if (isMobile && active && modal.contains(active) && active.matches('input:not([type="radio"]):not([type="checkbox"]), select, textarea')) {
          requestAnimationFrame(() => {
            if (!active.isConnected) return;
            // Collapse open history accordion automatically if keyboard opens on a small screen so Save button stays visible
            if (keyboardOpen) {
              modal.querySelectorAll('.ux-history.is-open').forEach((hist) => {
                hist.classList.remove('is-open');
                const t = hist.querySelector('.ux-history-toggle');
                if (t) t.setAttribute('aria-expanded', 'false');
              });
            }
            const cardRect = card.getBoundingClientRect();
            const viewportBottom = top + height - 8;
            if (!isNativeDialog) {
              if (cardRect.bottom > viewportBottom && cardRect.top > top + 8) {
                const upward = Math.min(cardRect.top - (top + 8), cardRect.bottom - viewportBottom);
                card.style.setProperty('--ux-kb-shift', `${-Math.round(upward)}px`);
              } else {
                card.style.setProperty('--ux-kb-shift', '0px');
              }
            }

            const actions = modal.querySelector('.bank-editor-actions, .ux-modal-actions');
            const actionsRect = actions ? actions.getBoundingClientRect() : null;
            const field = active.getBoundingClientRect();
            const safeTop = Math.max(top + 12, cardRect.top + 12);
            const safeBottom = actionsRect
              ? Math.min(viewportBottom - 8, actionsRect.top - 10)
              : (viewportBottom - 64);

            if (field.bottom > safeBottom) {
              card.scrollTop += (field.bottom - safeBottom);
            } else if (field.top < safeTop) {
              card.scrollTop -= (safeTop - field.top);
            }
          });
        }
      });
    }

    function syncBankEditorVisualViewport() {
      syncUnifiedModalVisualViewport();
    }
    window.__syncModalViewport = syncUnifiedModalVisualViewport;

    function initBankEditorViewportSync() {
      let viewportRaf = 0;
      const scheduleSync = () => {
        cancelAnimationFrame(viewportRaf);
        viewportRaf = requestAnimationFrame(() => {
          syncUnifiedModalVisualViewport();
          setTimeout(syncUnifiedModalVisualViewport, 110);
        });
      };

      window.addEventListener('resize', scheduleSync, { passive: true });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', scheduleSync, { passive: true });
        window.visualViewport.addEventListener('scroll', scheduleSync, { passive: true });
      }

      document.addEventListener('focusin', (event) => {
        const target = event.target;
        if (!target || !target.closest || !target.closest('[id^="modal-"], #liquidity-calculator-modal, dialog.v252-dialog')) return;
        if (target.matches && target.matches('input[step="0.01"], input[step="10"], input[inputmode="decimal"]')) {
          try { target.inputMode = 'decimal'; } catch (_) {}
        }
        requestAnimationFrame(syncUnifiedModalVisualViewport);
        setTimeout(syncUnifiedModalVisualViewport, 90);
        setTimeout(syncUnifiedModalVisualViewport, 240);
      });

      document.addEventListener('focusout', (event) => {
        const target = event.target;
        if (!target || !target.closest || !target.closest('[id^="modal-"], #liquidity-calculator-modal, dialog.v252-dialog')) return;
        setTimeout(syncUnifiedModalVisualViewport, 120);
      });
    }

    initBankEditorViewportSync();

    // Accesibilidad global para modales: cierre con Escape y trampa de foco con Tab
    document.addEventListener('keydown', (event) => {
      const openModals = Array.from(document.querySelectorAll('[id^="modal-"]:not(.hidden)'));
      if (!openModals.length) return;
      const topModal = openModals[openModals.length - 1];
      if (event.key === 'Escape') {
        if (topModal.id === 'modal-category-budgets') return;
        event.preventDefault();
        closeModal(topModal.id);
        return;
      }
      if (event.key === 'Tab') {
        const focusables = Array.from(topModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
          .filter(el => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first || !topModal.contains(document.activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !topModal.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    function closeModal(id) {
      const m = document.getElementById(id);
      const restoreFixedFocus = id === 'modal-add-fixed-expense';
      const fixedEditIdToRestore = restoreFixedFocus ? String(document.querySelector('#form-fixed-expense [name="editId"]')?.value || fixedExpenseModalEditId || '') : '';
      if (m) {
        m.classList.add('hidden');
        m.setAttribute('aria-hidden', 'true');
        m.removeAttribute('data-keyboard-open');
        const c = m.querySelector('.bank-editor-sheet, .expense-editor-sheet, .apple-card');
        if (c) c.style.removeProperty('--ux-kb-shift');
        if (id !== 'modal-add-fixed-expense' && m._returnFocusEl && typeof m._returnFocusEl.focus === 'function' && m._returnFocusEl.isConnected) {
          const prevEl = m._returnFocusEl;
          m._returnFocusEl = null;
          requestAnimationFrame(() => { try { prevEl.focus({ preventScroll: true }); } catch (_) {} });
        } else {
          m._returnFocusEl = null;
        }
      }
      updateModalTabbarVisibility();
      if (id === 'modal-add-fixed-expense') {
        const form = document.getElementById('form-fixed-expense');
        if (form) form.reset();
        resetFixedExpenseFormMode();
        updateFixedExpenseSubcategories();
      }
      if (id === 'modal-add-expense') {
        document.body.classList.remove('expense-editor-open');
        const expenseForm = document.getElementById('form-expense');
        if (expenseForm) {
          expenseForm.reset();
          expenseForm.dataset.saving = '0';
          const title = document.getElementById('expense-modal-title');
          const submitLabel = document.getElementById('expense-submit-label');
          if (title) title.textContent = 'Registrar Gasto Personal';
          if (submitLabel) submitLabel.textContent = 'Guardar gasto';
          const autoDebit = document.getElementById('expense-autodebit');
          if (autoDebit) autoDebit.checked = false;
          const origInput = document.getElementById('expense-original-amount-input');
          if (origInput) origInput.value = '';
          const delModalBtn = document.getElementById('expense-modal-delete-btn');
          if (delModalBtn) delModalBtn.classList.add('hidden');
          clearExpenseCategorySelection();
          updateExpenseAutoDebitUI();
          if (typeof updateExpenseSplitHintUI === 'function') updateExpenseSplitHintUI();
        }
        if (m) {
          m.style.removeProperty('--expense-visual-height');
          m.style.removeProperty('--expense-visual-top');
          m.removeAttribute('data-keyboard-open');
        }
      }
      if (id === 'modal-add-fixed-expense') {
        if (m) m.setAttribute('aria-hidden', 'true');
        const opener = fixedExpenseModalReturnFocus;
        fixedExpenseModalReturnFocus = null;
        fixedExpenseModalEditId = '';
        requestAnimationFrame(() => {
          const editButton = fixedEditIdToRestore
            ? Array.from(document.querySelectorAll('#personal-fixed-expenses-list [data-fixed-edit-id]')).find(el => el.dataset.fixedEditId === fixedEditIdToRestore)
            : null;
          const target = editButton || (opener?.isConnected ? opener : null);
          if (target && !target.closest('.hidden')) target.focus({preventScroll:true});
        });
      }
      if (id === 'modal-quick-balance') {
        const form = document.getElementById('form-banks');
        if (form) form.dataset.saving = '0';
        const saveButton = document.getElementById('bank-editor-save-button');
        if (saveButton) {
          saveButton.classList.remove('is-saving','is-saved');
          saveButton.disabled = false;
        }
        document.body.classList.remove('bank-editor-open');
        if (m) {
          m.style.removeProperty('--bank-editor-visual-height');
          m.style.removeProperty('--bank-editor-visual-top');
          m.removeAttribute('data-keyboard-open');
        }
        state.quickBalanceBank = null;
      }
    }

    function revertBankToSnapshot() {
      const mainInput = document.getElementById('bank-interactive-input');
      if (!mainInput) return;
      const prev = parseFloat(mainInput.dataset.previousSnapshot || '0');
      mainInput.value = prev.toFixed(2);
      mainInput.dispatchEvent(new Event('input'));
      mainInput.focus();
      mainInput.select();
    }

    async function handleSaveBanks(e) {
      e.preventDefault();

      const form = e.target;
      const selected = state.quickBalanceBank;
      const mainInput = document.getElementById('bank-interactive-input');
      const saveButton = document.getElementById('bank-editor-save-button');
      const saveLabel = document.getElementById('bank-editor-save-label');
      const saveIcon = document.getElementById('bank-editor-save-icon');

      if (!selected || !mainInput) return;
      if (form.dataset.saving === '1') return;
      form.dataset.saving = '1';
      __lockTodayOpeningBaseline();

      if (saveButton) {
        saveButton.classList.add('is-saving');
        saveButton.disabled = true;
      }
      if (saveLabel) saveLabel.innerText = 'Guardando…';
      if (saveIcon) {
        saveIcon.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i>';
        refreshIcons(saveIcon);
      }

      try {
        const nextValue = parseLocaleNumber(mainInput.value);
        state.bancos[selected] = nextValue;

        await saveGlobalConfigToCloud();
        renderAirtmModule();

        if (saveButton) {
          saveButton.classList.remove('is-saving');
          saveButton.classList.add('is-saved');
        }
        if (saveLabel) saveLabel.innerText = 'Guardado';
        if (saveIcon) {
          saveIcon.innerHTML = '<i data-lucide="check" class="w-4 h-4"></i>';
          refreshIcons(saveIcon);
        }

        showToast(
          `${selected} actualizado`,
          `Saldo guardado: ${selected === 'BCP' || selected === 'Interbank' ? formatPEN(nextValue) : formatEUR(nextValue)}`,
          true
        );

        setTimeout(() => {
          closeModal('modal-quick-balance');
          form.dataset.saving = '0';
          if (saveButton) {
            saveButton.classList.remove('is-saving','is-saved');
            saveButton.disabled = false;
          }
        }, 360);

      } catch (error) {
        console.error('Error guardando saldo:', error);
        form.dataset.saving = '0';
        if (saveButton) {
          saveButton.classList.remove('is-saving','is-saved');
          saveButton.disabled = false;
        }
        if (saveLabel) saveLabel.innerText = 'Guardar cambios';
        if (saveIcon) {
          saveIcon.innerHTML = '<i data-lucide="check" class="w-4 h-4"></i>';
          refreshIcons(saveIcon);
        }
        showToast('No se guardó el saldo', error?.message || 'Supabase rechazó la operación.', false);
      }
    }

    async function refreshProfitAfterExpenseChange() {
      await syncAllFromCloud();
      recalculateArqueoMetrics();
      await persistArqueoMetrics();
      renderAirtmModule();
      renderPersonalModule();
      renderArqueoHistoryTable(document.getElementById('arqueo-search')?.value || '');
    }

    const EXPENSE_PRESET_CATEGORIES = [
      'Supermercado',
      'Comida y Ocio',
      'Transporte',
      'Hogar',
      'Salud y Deporte',
      'Compras y Otros'
    ];

    const EXPENSE_SUBCATEGORIES = {
      'Supermercado': ['Fruta y verdura','Carnes y pescado','Despensa','Bebidas','Limpieza','Otros'],
      'Comida y Ocio': ['Restaurantes','Cafés y snacks','Delivery','Cine y eventos','Salidas','Otros'],
      'Transporte': ['Transporte público','Combustible','Taxi / VTC','Parking','Mantenimiento','Otros'],
      'Hogar': ['Alquiler','Suministros','Internet y móvil','Muebles y decoración','Limpieza del hogar','Otros'],
      'Salud y Deporte': ['Farmacia','Médico y dentista','Gimnasio','Deporte','Cuidado personal','Otros'],
      'Compras y Otros': ['Ropa y calzado','Tecnología','Suscripciones','Regalos','Viajes','Otros']
    };

    function updateExpenseSubcategoryOptions(category, selected = '') {
      const select = document.getElementById('expense-subcategory-select');
      if (!select) return;
      select.innerHTML = '';
      const first = document.createElement('option');
      first.value = '';
      first.textContent = category ? 'Sin subcategoría' : 'Elige una categoría principal primero';
      select.appendChild(first);
      (EXPENSE_SUBCATEGORIES[category] || []).forEach(label => {
        const option = document.createElement('option');
        option.value = label;
        option.textContent = label;
        select.appendChild(option);
      });
      select.disabled = !category;
      select.value = selected;
    }

    function selectExpenseCategory(catName) {
      const catInput = document.getElementById('expense-category-input');
      const conceptInput = document.getElementById('expense-concept-input');
      const badge = document.getElementById('expense-selected-cat-badge');
      const buttons = document.querySelectorAll('#expense-categories-grid .expense-cat-block');
      const currentCat = catInput ? catInput.value : '';
      const nextCat = currentCat === catName ? '' : catName;
      if (catInput) catInput.value = nextCat;
      buttons.forEach(btn => btn.classList.toggle('is-selected', btn.getAttribute('data-cat') === nextCat));
      if (badge) {
        badge.textContent = nextCat;
        badge.classList.toggle('hidden', !nextCat);
      }
      updateExpenseSubcategoryOptions(nextCat);
      if (conceptInput) {
        const currentConcept = conceptInput.value.trim();
        if (nextCat && (!currentConcept || EXPENSE_PRESET_CATEGORIES.includes(currentConcept))) conceptInput.value = nextCat;
        else if (!nextCat && EXPENSE_PRESET_CATEGORIES.includes(currentConcept)) conceptInput.value = '';
      }
    }

    function clearExpenseCategorySelection() {
      const catInput = document.getElementById('expense-category-input');
      const badge = document.getElementById('expense-selected-cat-badge');
      if (catInput) catInput.value = '';
      if (badge) { badge.textContent = ''; badge.classList.add('hidden'); }
      updateExpenseSubcategoryOptions('');
      document.querySelectorAll('#expense-categories-grid .expense-cat-block').forEach(btn => btn.classList.remove('is-selected'));
    }

    const PERSONAL_BUDGET_STORAGE_KEY = 'capitalLedger.personalCategoryBudgets.v1';
    function getPersonalCategoryBudgets(cycleKey = null) {
      const activeKey = cycleKey || selectedCycleKey || (typeof calculatePersonalCycle === 'function' ? calculatePersonalCycle()?.activeKey : null);
      if (activeKey && state.personalCategoryBudgetsByCycle && state.personalCategoryBudgetsByCycle[activeKey] && Object.keys(state.personalCategoryBudgetsByCycle[activeKey]).length > 0) {
        return { ...state.personalCategoryBudgetsByCycle[activeKey] };
      }
      if (state.personalCategoryBudgets && typeof state.personalCategoryBudgets === 'object' && Object.keys(state.personalCategoryBudgets).length > 0) {
        return { ...state.personalCategoryBudgets };
      }
      try {
        const parsed = JSON.parse(localStorage.getItem(PERSONAL_BUDGET_STORAGE_KEY) || '{}');
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Object.keys(parsed).length > 0) {
          state.personalCategoryBudgets = { ...parsed };
          return { ...parsed };
        }
      } catch (_) {}
      return {};
    }
    let categoryBudgetOpener = null;
    function ensureCategoryBudgetModalRoot() {
      const modal = document.getElementById('modal-category-budgets');
      if (modal && modal.parentElement !== document.body) document.body.appendChild(modal);
      return modal;
    }
    function getPersonalGeneralBudget(cycle) {
      const cyc = cycle || calculatePersonalCycle();
      const candidate = Number(cyc?.budget ?? state.personalBudget ?? 600);
      return Number.isFinite(candidate) && candidate >= 0 ? candidate : 600;
    }
    function getExpenseCycleUsageByCategory(cycle) {
      const cyc = cycle || calculatePersonalCycle();
      const start = cyc?.cycleStart ? new Date(cyc.cycleStart) : null;
      const end = cyc?.cycleEnd ? new Date(cyc.cycleEnd) : null;
      if (end) end.setHours(23, 59, 59, 999);
      const usage = new Map();
      const ensure = name => { if (!usage.has(name)) usage.set(name, {spent:0, committed:0}); return usage.get(name); };
      (state.personalExpenses || []).forEach(exp => {
        const amount = Number(exp.amount || 0);
        if (!(amount > 0)) return;
        const ts = parseLedgerTimestamp(exp.date || exp.fecha);
        if (start && end && (Number.isNaN(ts) || ts < start.getTime() || ts > end.getTime())) return;
        const category = getExpenseCategoryInfo(exp.concept, exp).category || 'Sin categoría';
        ensure(category).spent += amount;
      });
      const paidState = (state.fixedExpensesCycleState || {})[cyc.activeKey] || {};
      (state.personalFixedExpenses || []).forEach(fixed => {
        const amount = Math.max(0, Number(fixed.amount || 0));
        if (!(amount > 0)) return;
        if (typeof isFixedExpenseDueInCycle === 'function' && !isFixedExpenseDueInCycle(fixed, cyc.activeKey)) return;
        const paid = !!(paidState[fixed.id] || paidState[String(fixed.id)])?.paid;
        if (paid) return;
        const category = getFixedExpenseCategoryInfo(fixed).category || 'Sin categoría';
        ensure(category).committed += amount;
      });
      return usage;
    }

    function parseBudgetEditorValue(raw) {
      let value = String(raw ?? '').trim().replace(/[€\s]/g, '');
      if (!value) return { valid: true, value: 0 };
      const comma = value.lastIndexOf(',');
      const dot = value.lastIndexOf('.');
      if (comma >= 0 && dot >= 0) {
        value = comma > dot ? value.replace(/\./g, '').replace(',', '.') : value.replace(/,/g, '');
      } else if (comma >= 0) {
        value = value.replace(',', '.');
      }
      if (!/^\d+(?:\.\d{0,2})?$/.test(value)) return { valid: false, value: 0 };
      const number = Number(value);
      return { valid: Number.isFinite(number) && number >= 0 && number <= 1000000, value: number };
    }

    function openCategoryBudgetEditor() {
      const modal = ensureCategoryBudgetModalRoot();
      if (modal && !modal.contains(document.activeElement)) categoryBudgetOpener = document.activeElement;
      const host = document.getElementById('category-budget-editor-rows');
      if (!modal || !host) {
        showToast('No se pudo abrir el editor', 'Recarga la aplicación e inténtalo de nuevo.', false);
        return;
      }
      const cycle = calculatePersonalCycle();
      const generalBudget = getPersonalGeneralBudget(cycle);
      const budgets = getPersonalCategoryBudgets();
      const currentTotal = Object.values(budgets).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
      const usage = getExpenseCycleUsageByCategory(cycle);
      const iconMap = {'Supermercado':'shopping-basket','Comida y Ocio':'utensils','Transporte':'car-front','Hogar':'house','Salud y Deporte':'heart-pulse','Compras y Otros':'shopping-bag'};
      const descMap = {'Supermercado':'Compra diaria y despensa','Comida y Ocio':'Restaurantes, cafés y planes','Transporte':'Desplazamientos y vehículo','Hogar':'Casa, facturas y suministros','Salud y Deporte':'Bienestar y actividad física','Compras y Otros':'Compras personales y suscripciones'};
      modal.dataset.generalBudget = String(generalBudget);
      host.innerHTML = `
        <section class="budget-editor-summary">
          <div class="budget-editor-summary-top"><div><span class="budget-editor-kicker">Tu plan de este ciclo</span><p class="budget-editor-summary-title">Presupuesto general</p></div><strong id="budget-editor-general">${formatEUR(generalBudget)}</strong></div>
          <div class="budget-editor-stats">
            <div><span>Distribuido</span><strong id="budget-editor-total">${formatEUR(currentTotal)}</strong></div>
            <div><span>Sin repartir</span><strong id="budget-editor-unallocated">${formatEUR(generalBudget-currentTotal)}</strong></div>
          </div>
          <div class="budget-editor-track"><div id="budget-editor-progress" style="width:${generalBudget>0?Math.min(100,currentTotal/generalBudget*100):0}%"></div></div>
          <p id="budget-editor-warning" class="budget-editor-warning" role="status" aria-live="polite">Reparte el presupuesto entre tus categorías.</p>
        </section>
        <div class="budget-editor-section-heading"><div><h4>Por categoría</h4><p>La suma de los límites no puede superar el presupuesto general.</p></div><span class="budget-editor-cycle-pill"><i data-lucide="calendar-days" class="w-3 h-3"></i> Ciclo actual</span></div>
        <div class="budget-editor-list">${EXPENSE_PRESET_CATEGORIES.map(cat => {
          const current = usage.get(cat) || {spent:0,committed:0};
          const consumed = Number(current.spent||0) + Number(current.committed||0);
          const budget = Math.max(0, Number(budgets[cat]||0));
          const pct = budget > 0 ? Math.min(100, consumed / budget * 100) : 0;
          return `<div class="budget-editor-row" data-budget-row="${escapeHTML(cat)}">
            <div class="budget-editor-category-icon"><i data-lucide="${iconMap[cat]||'layers-3'}" class="w-4 h-4"></i></div>
            <div class="budget-editor-category-main">
              <div class="budget-editor-category-name">${escapeHTML(cat)}</div>
              <div class="budget-editor-category-desc">${escapeHTML(descMap[cat]||'Gastos de esta categoría')}</div>
              <div class="budget-editor-category-usage"><span data-budget-usage>${formatEUR(consumed)} usados</span>${current.committed>0?`<span>· ${formatEUR(current.committed)} fijos pendientes</span>`:''}</div>
              <div class="budget-editor-row-track"><div data-budget-row-progress style="width:${pct}%;"></div></div>
            </div>
            <label class="budget-editor-input-wrap"><span class="budget-editor-input-label">LÍMITE</span><span class="budget-editor-input-shell"><span class="budget-editor-euro">€</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-budget-category="${escapeHTML(cat)}" data-budget-spent="${Number(current.spent||0)}" data-budget-committed="${Number(current.committed||0)}" value="${budget>0?budget.toFixed(2).replace('.',','):''}" placeholder="Sin límite" aria-label="Límite para ${escapeHTML(cat)}" /></span></label>
          </div>`;
        }).join('')}</div>
        <p class="budget-editor-footer-note"><i data-lucide="info" class="w-3.5 h-3.5 shrink-0"></i><span>Los fijos pendientes cuentan como dinero reservado.</span></p>
      `;
      host.querySelectorAll('[data-budget-category]').forEach(input => input.addEventListener('input', updateBudgetEditorTotal));
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
      modal.style.zIndex = '10050';
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('liquidity-modal-open');
      updateBudgetEditorTotal();
      refreshIcons(modal);
      if (window.matchMedia('(min-width:680px)').matches) requestAnimationFrame(() => host.querySelector('[data-budget-category]')?.focus({preventScroll:true}));
    }
    function updateBudgetEditorTotal() {
      const modal = ensureCategoryBudgetModalRoot();
      const totalEl = document.getElementById('budget-editor-total');
      const remainingEl = document.getElementById('budget-editor-unallocated');
      const warningEl = document.getElementById('budget-editor-warning');
      const progressEl = document.getElementById('budget-editor-progress');
      const saveButton = modal?.querySelector('[data-budget-save]');
      if (!totalEl || !modal) return;
      const inputs = [...document.querySelectorAll('#category-budget-editor-rows [data-budget-category]')];
      let hasInvalid = false;
      const total = inputs.reduce((sum, input) => {
        const parsed = parseBudgetEditorValue(input.value);
        input.setAttribute('aria-invalid', parsed.valid ? 'false' : 'true');
        if (!parsed.valid) hasInvalid = true;
        return sum + (parsed.valid ? parsed.value : 0);
      }, 0);
      const generalBudget = Math.max(0, Number(modal.dataset.generalBudget || 0));
      const remaining = generalBudget - total;
      totalEl.textContent = formatEUR(total);
      if (remainingEl) {
        remainingEl.textContent = formatEUR(remaining);
        remainingEl.classList.toggle('is-negative', remaining < -0.005);
        remainingEl.classList.toggle('is-positive', remaining >= -0.005);
      }
      if (progressEl) {
        progressEl.style.width = `${generalBudget > 0 ? Math.min(100, total / generalBudget * 100) : (total > 0 ? 100 : 0)}%`;
        progressEl.classList.toggle('is-over', total > generalBudget + 0.005);
      }
      inputs.forEach(input => {
        const row = input.closest('[data-budget-row]');
        if (!row) return;
        const parsedRow = parseBudgetEditorValue(input.value);
        const limit = parsedRow.valid ? Math.max(0, parsedRow.value) : 0;
        const consumed = Math.max(0, Number(input.dataset.budgetSpent)||0) + Math.max(0, Number(input.dataset.budgetCommitted)||0);
        const bar = row.querySelector('[data-budget-row-progress]');
        const usageLabel = row.querySelector('[data-budget-usage]');
        const pct = limit > 0 ? Math.min(100, consumed / limit * 100) : 0;
        if (bar) {
          bar.style.width = `${pct}%`;
          bar.classList.toggle('is-over', limit > 0 && consumed > limit + 0.005);
          bar.classList.toggle('is-empty', limit <= 0);
        }
        row.classList.toggle('is-over', limit > 0 && consumed > limit + 0.005);
        row.classList.toggle('is-unlimited', limit <= 0);
        if (usageLabel) usageLabel.textContent = limit > 0 && consumed > limit + 0.005 ? `${formatEUR(consumed-limit)} por encima · ${formatEUR(consumed)} usados` : `${formatEUR(consumed)} usados`;
      });
      const exceeds = total > generalBudget + 0.005;
      if (warningEl) {
        warningEl.textContent = hasInvalid
          ? 'Revisa el importe de alguna categoría.'
          : exceeds
            ? `Excedes el presupuesto general por ${formatEUR(total-generalBudget)}.`
            : remaining > 0.005
              ? `${formatEUR(remaining)} sin repartir.`
              : 'Presupuesto distribuido.';
        warningEl.classList.toggle('is-error', exceeds || hasInvalid);
        warningEl.classList.toggle('is-ok', !exceeds && !hasInvalid && remaining <= 0.005);
      }
      if (saveButton) {
        saveButton.disabled = exceeds || hasInvalid;
        saveButton.setAttribute('aria-disabled', (exceeds || hasInvalid) ? 'true' : 'false');
        saveButton.title = hasInvalid ? 'Revisa los importes' : exceeds ? 'Reduce los límites para ajustarte al presupuesto general' : '';
      }
    }
    function closeCategoryBudgetEditor() {
      const modal = ensureCategoryBudgetModalRoot();
      if (!modal) return;
      modal.classList.add('hidden');
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('liquidity-modal-open');
      const focusTarget = categoryBudgetOpener;
      categoryBudgetOpener = null;
      requestAnimationFrame(() => { if (focusTarget?.isConnected && !focusTarget.closest('.hidden')) focusTarget.focus({preventScroll:true}); });
    }
    async function saveCategoryBudgets() {
      const modal = ensureCategoryBudgetModalRoot();
      const saveBtn = modal?.querySelector('[data-budget-save]');
      const inputs = [...document.querySelectorAll('#category-budget-editor-rows [data-budget-category]')];
      const budgets = {};
      let total = 0;
      for (const input of inputs) {
        const raw = String(input.value || '').trim();
        if (!raw) { input.removeAttribute('aria-invalid'); continue; }
        const parsed = parseBudgetEditorValue(raw);
        if (!parsed.valid) {
          input.focus(); input.setAttribute('aria-invalid', 'true');
          showToast('Revisa el límite', 'Usa un importe entre 0 y 1.000.000 € con hasta dos decimales.', false);
          return;
        }
        const val = parsed.value;
        input.setAttribute('aria-invalid', 'false');
        if (val > 0) {
          const clean = Math.round(val * 100) / 100;
          budgets[input.dataset.budgetCategory] = clean;
          total += clean;
        }
      }
      const cyc = calculatePersonalCycle();
      const generalBudget = Math.max(0, Number(modal?.dataset.generalBudget || getPersonalGeneralBudget(cyc)));
      if (total > generalBudget + 0.005) {
        updateBudgetEditorTotal();
        showToast('Superas el límite general', `Los límites de categoría suman ${formatEUR(total)} y el presupuesto general es ${formatEUR(generalBudget)}.`, false);
        return;
      }

      // Persistir en el estado global, por ciclo, en localStorage y en Supabase Cloud (app_config)
      state.personalCategoryBudgets = { ...budgets };
      if (!state.personalCategoryBudgetsByCycle || typeof state.personalCategoryBudgetsByCycle !== 'object') {
        state.personalCategoryBudgetsByCycle = {};
      }
      if (cyc?.activeKey) {
        state.personalCategoryBudgetsByCycle[cyc.activeKey] = { ...budgets };
      }

      try {
        localStorage.setItem(PERSONAL_BUDGET_STORAGE_KEY, JSON.stringify(budgets));
        localStorage.setItem(LOCAL_STORAGE_BACKUP, JSON.stringify(state));
      } catch (err) {
        console.warn('Aviso localStorage:', err);
      }

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Guardando...';
      }

      try {
        await saveGlobalConfigToCloud();
        if (window.triggerHaptic) window.triggerHaptic('success');
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Guardar límites';
        }
      }

      closeCategoryBudgetEditor();
      renderPersonalModule();
      showToast('Límites sincronizados', `${formatEUR(total)} asignados de ${formatEUR(generalBudget)} y guardados en Supabase.`, true);
    }
    document.addEventListener('keydown', event => {
      const modal = document.getElementById('modal-category-budgets');
      if (event.key === 'Escape' && modal && !modal.classList.contains('hidden')) closeCategoryBudgetEditor();
    });
    function updateFixedExpenseSubcategories() {
      const cat = document.getElementById('fixed-expense-category')?.value || '';
      const select = document.getElementById('fixed-expense-subcategory'); if (!select) return;
      const options = ['<option value="">Sin subcategoría</option>', ...(EXPENSE_SUBCATEGORIES[cat] || []).map(x => `<option value="${escapeHTML(x)}">${escapeHTML(x)}</option>`)];
      select.innerHTML = options.join(''); select.disabled = !cat;
    }
    document.getElementById('fixed-expense-category')?.addEventListener('change', updateFixedExpenseSubcategories);

    function parseExpenseConcept(concept) {
      const value = String(concept || '').trim();
      if (!value) return {category:'', subcategory:'', description:''};
      const cached = __personalPerfCache.parsedConceptMap.get(value);
      if (cached) return cached;
      let res = null;
      for (const category of EXPENSE_PRESET_CATEGORIES) {
        if (value === category) { res = {category, subcategory:'', description:''}; break; }
        if (value.startsWith(category + ' › ')) {
          const tail = value.slice(category.length + 3);
          const separator = tail.indexOf(' · ');
          res = separator < 0
            ? {category, subcategory:tail.trim(), description:''}
            : {category, subcategory:tail.slice(0,separator).trim(), description:tail.slice(separator+3).trim()};
          break;
        }
        if (value.startsWith(category + ' · ')) {
          res = {category, subcategory:'', description:value.slice(category.length+3).trim()};
          break;
        }
      }
      if (!res) res = {category:'', subcategory:'', description:value};
      if (__personalPerfCache.parsedConceptMap.size > 2000) __personalPerfCache.parsedConceptMap.clear();
      __personalPerfCache.parsedConceptMap.set(value, res);
      return res;
    }

    function __getPaidFixedExpenseCategoryMap() {
      const fSig = __hashFixedFast();
      if (__personalPerfCache.fixedStateSig === fSig) {
        return __personalPerfCache.paidExpenseCatMap;
      }
      const map = new Map();
      const fixedById = new Map();
      (state.personalFixedExpenses || []).forEach(item => {
        if (item && item.id !== undefined) fixedById.set(String(item.id), item);
      });
      if (state.fixedExpensesCycleState && typeof state.fixedExpensesCycleState === 'object') {
        for (const cycleState of Object.values(state.fixedExpensesCycleState)) {
          for (const [fixedId, paymentInfo] of Object.entries(cycleState || {})) {
            const expId = paymentInfo?.expenseId !== undefined && paymentInfo?.expenseId !== null ? String(paymentInfo.expenseId) : '';
            if (!expId) continue;
            if (paymentInfo?.paidCategory) {
              map.set(expId, { category: paymentInfo.paidCategory, subcategory: paymentInfo.paidSubcategory || 'Sin subcategoría' });
              continue;
            }
            const fixed = fixedById.get(String(fixedId));
            if (fixed) {
              const info = getFixedExpenseCategoryInfo(fixed);
              if (info.category) {
                map.set(expId, { category: info.category, subcategory: info.subcategory || 'Sin subcategoría' });
              }
            }
          }
        }
      }
      __personalPerfCache.fixedStateSig = fSig;
      __personalPerfCache.paidExpenseCatMap = map;
      return map;
    }

    function getExpenseCategoryInfo(concept, expenseRecord = null) {
      const expenseId = expenseRecord?.id !== undefined && expenseRecord?.id !== null ? String(expenseRecord.id) : '';
      if (expenseId) {
        const mapped = __getPaidFixedExpenseCategoryMap().get(expenseId);
        if (mapped) return mapped;
      }
      const parsed = parseExpenseConcept(concept);
      return { category: parsed.category || 'Sin categoría', subcategory: parsed.subcategory || 'Sin subcategoría' };
    }

    function getFixedExpenseCategoryInfo(f) {
      const cacheKey = `${f?.id ?? ''}|${f?.category ?? ''}|${f?.subcategory ?? ''}|${f?.concept ?? ''}`;
      const cached = __personalPerfCache.fixedCatMap.get(cacheKey);
      if (cached) return cached;
      let res;
      if (f?.category) res = { category: f.category, subcategory: f.subcategory || '' };
      else {
        const concept = String(f?.concept || '').toLowerCase();
        if (concept.includes('alquiler') || concept.includes('internet') || concept.includes('luz') || concept.includes('agua')) res = { category: 'Hogar', subcategory: concept.includes('alquiler') ? 'Alquiler' : 'Suministros' };
        else if (concept.includes('gimnasio') || concept.includes('deporte')) res = { category: 'Salud y Deporte', subcategory: 'Gimnasio' };
        else if (concept.includes('spotify') || concept.includes('netflix') || concept.includes('icloud') || concept.includes('suscrip')) res = { category: 'Compras y Otros', subcategory: 'Suscripciones' };
        else if (concept.includes('seguro') || concept.includes('combustible') || concept.includes('parking')) res = { category: 'Transporte', subcategory: 'Otros' };
        else res = { category: '', subcategory: '' };
      }
      if (__personalPerfCache.fixedCatMap.size > 500) __personalPerfCache.fixedCatMap.clear();
      __personalPerfCache.fixedCatMap.set(cacheKey, res);
      return res;
    }

    let personalSelectedCategory = '';

    function getPersonalExpensesForCycle(cycle) {
      const cyc = cycle || calculatePersonalCycle();
      const sig = `${cyc.activeKey}|${cyc.__sig || __hashExpensesFast(state.personalExpenses)}`;
      if (__personalPerfCache.cycleExpensesSig === sig) {
        return __personalPerfCache.cycleExpensesList;
      }
      const startMs = cyc?.cycleStart ? new Date(cyc.cycleStart).getTime() : null;
      let endMs = null;
      if (cyc?.cycleEnd) {
        const end = new Date(cyc.cycleEnd);
        end.setHours(23, 59, 59, 999);
        endMs = end.getTime();
      }
      const filtered = (state.personalExpenses || []).filter(exp => {
        const amount = Number(exp.amount || 0);
        if (!(amount > 0)) return false;
        if (startMs === null || endMs === null) return true;
        const ts = parseLedgerTimestamp(exp.date || exp.fecha);
        return !Number.isNaN(ts) && ts >= startMs && ts <= endMs;
      });
      __personalPerfCache.cycleExpensesSig = sig;
      __personalPerfCache.cycleExpensesList = filtered;
      return filtered;
    }

    function showPersonalCategoryOverview() {
      personalSelectedCategory = '';
      const overview = document.getElementById('personal-category-overview');
      const detail = document.getElementById('personal-category-detail');
      if (overview) overview.classList.remove('hidden');
      if (detail) { detail.classList.add('hidden'); detail.innerHTML = ''; }
    }

    function openPersonalCategoryDetail(category) {
      const name = String(category || '').trim();
      if (!name) return;
      personalSelectedCategory = name;
      renderPersonalCategoryDetail(name, calculatePersonalCycle());
      const overview = document.getElementById('personal-category-overview');
      const detail = document.getElementById('personal-category-detail');
      if (overview) overview.classList.add('hidden');
      if (detail) detail.classList.remove('hidden');
    }

    function renderPersonalCategoryDetail(category, cycle) {
      const host = document.getElementById('personal-category-detail');
      if (!host) return;
      const cyc = cycle || calculatePersonalCycle();
      const expenses = getPersonalExpensesForCycle(cyc)
        .filter(exp => getExpenseCategoryInfo(exp.concept, exp).category === category)
        .sort((a,b) => new Date(b.date || b.fecha || 0) - new Date(a.date || a.fecha || 0));
      const spent = expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
      const budgets = getPersonalCategoryBudgets();
      const budget = Math.max(0, Number(budgets[category] || 0));
      const paidState = (state.fixedExpensesCycleState || {})[cyc.activeKey] || {};
      const pendingFixed = (state.personalFixedExpenses || []).filter(f => {
        const info = getFixedExpenseCategoryInfo(f);
        return (info.category || 'Sin categoría') === category && Number(f.amount || 0) > 0 && !(paidState[f.id] || paidState[String(f.id)])?.paid;
      });
      const committed = pendingFixed.reduce((sum, f) => sum + Math.max(0, Number(f.amount || 0)), 0);
      const remaining = budget - spent - committed;
      const percent = budget > 0 ? Math.min(100, (spent + committed) / budget * 100) : 0;
      const totalCycleSpent = getPersonalExpensesForCycle(cyc).reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
      const share = totalCycleSpent > 0 ? spent / totalCycleSpent * 100 : 0;
      const categoryIcons = {'Supermercado':'shopping-basket','Comida y Ocio':'utensils','Transporte':'car-front','Hogar':'house','Salud y Deporte':'heart-pulse','Compras y Otros':'shopping-bag','Sin categoría':'circle-dashed'};
      const statusColor = budget > 0 && remaining < -0.005 ? 'text-apple-red' : budget > 0 && percent >= 75 ? 'text-apple-orange' : 'text-apple-green';
      const subTotals = new Map();
      expenses.forEach(exp => {
        const info = getExpenseCategoryInfo(exp.concept, exp);
        const sub = info.subcategory || 'Sin subcategoría';
        subTotals.set(sub, (subTotals.get(sub) || 0) + Number(exp.amount || 0));
      });
      const maxSub = Math.max(1, ...Array.from(subTotals.values()));
      const subHtml = subTotals.size ? [...subTotals.entries()].sort((a,b)=>b[1]-a[1]).map(([sub,amount]) => {
        const pct = spent > 0 ? amount / spent * 100 : 0;
        return `<div class="personal-detail-sub-row"><div class="flex items-center justify-between gap-3"><span class="text-xs font-semibold text-apple-gray-800 dark:text-apple-gray-100">${escapeHTML(sub)}</span><span class="text-xs font-bold font-mono text-apple-gray-900 dark:text-white">${formatEUR(amount)}</span></div><div class="personal-detail-track"><div style="width:${Math.max(0,Math.min(100,pct))}%"></div></div><p class="text-[9px] text-apple-gray-400 mt-1">${pct.toLocaleString('es-ES',{maximumFractionDigits:1})}% de ${escapeHTML(category)}</p></div>`;
      }).join('') : `<div class="personal-insight-empty"><p class="text-xs text-apple-gray-500 dark:text-apple-gray-400">Todavía no hay gastos registrados en esta categoría durante el ciclo.</p><p class="text-[10px] text-apple-gray-400 mt-1">Cuando registres gastos aquí aparecerá el reparto por subcategoría.</p></div>`;

      const expenseRows = expenses.length ? expenses.map(exp => {
        const parsed = parseExpenseConcept(exp.concept);
        const title = parsed.description || (parsed.category ? (parsed.subcategory || parsed.category) : (exp.concept || 'Gasto'));
        const info = getExpenseCategoryInfo(exp.concept, exp);
        const when = formatExpenseDateTime(exp.date || exp.fecha);
        return `<div class="personal-detail-expense-row"><div class="min-w-0 flex-1"><p class="text-xs font-bold text-apple-gray-900 dark:text-white truncate" title="${escapeHTML(title)}">${escapeHTML(title)}</p><div class="flex flex-wrap items-center gap-1.5 mt-1"><span class="text-[9px] text-apple-gray-400">${escapeHTML(when)}</span><span class="text-[9px] text-apple-gray-300">·</span><span class="text-[9px] text-apple-gray-500 dark:text-apple-gray-400">${escapeHTML(info.subcategory || 'Sin subcategoría')}</span><span class="text-[9px] text-apple-gray-400">· ${escapeHTML(exp.bank || 'N26')}</span></div></div><div class="flex items-center gap-1.5 shrink-0"><span class="text-xs font-bold font-mono text-apple-red">−${formatEUR(exp.amount)}</span><button type="button" data-category-detail-edit="${escapeHTML(String(exp.id))}" class="p-2 rounded-xl text-apple-blue hover:bg-apple-blue/10" aria-label="Editar gasto ${escapeHTML(title)}" title="Editar gasto"><i data-lucide="pencil-line" class="w-3.5 h-3.5"></i></button></div></div>`;
      }).join('') : `<div class="personal-insight-empty"><p class="text-xs text-apple-gray-500 dark:text-apple-gray-400">No hay movimientos para mostrar en este ciclo.</p></div>`;

      const fixedHtml = pendingFixed.length ? `<div class="personal-detail-fixed-list">${pendingFixed.map(f => `<div class="flex items-center justify-between gap-3"><div class="min-w-0"><p class="text-xs font-semibold text-apple-gray-800 dark:text-apple-gray-100 truncate">${escapeHTML(f.concept || 'Gasto fijo')}</p><p class="text-[9px] text-apple-gray-400 mt-0.5">Pendiente de pago · día ${escapeHTML(String(f.chargeDay || '—'))}</p></div><span class="text-xs font-bold font-mono text-apple-gray-900 dark:text-white shrink-0">${formatEUR(f.amount)}</span></div>`).join('')}</div>` : `<p class="text-[10px] text-apple-gray-400">No hay gastos fijos pendientes asignados a esta categoría.</p>`;
      const budgetInfo = budget > 0
        ? `<div class="personal-detail-budget-progress"><div class="flex items-center justify-between gap-3"><span class="text-[10px] text-apple-gray-500 dark:text-apple-gray-400">Consumido + comprometido</span><strong class="text-xs font-bold ${statusColor}">${Math.round(percent)}%</strong></div><div class="personal-detail-track"><div style="width:${percent}%;background:${remaining < -0.005 ? '#ff453a' : percent >= 75 ? '#ff9f0a' : '#0a84ff'}"></div></div><div class="flex items-center justify-between gap-2 mt-2"><span class="text-[9px] text-apple-gray-400">Límite ${formatEUR(budget)}</span><span class="text-[10px] font-bold ${statusColor}">${remaining < -0.005 ? `Exceso ${formatEUR(Math.abs(remaining))}` : `${formatEUR(remaining)} disponibles`}</span></div></div>`
        : `<div class="personal-detail-budget-progress"><div class="flex items-center justify-between gap-3"><span class="text-[10px] text-apple-gray-500 dark:text-apple-gray-400">Presupuesto de categoría</span><button type="button" onclick="openCategoryBudgetEditor()" class="personal-budget-edit">Definir límite</button></div><p class="text-[10px] text-apple-gray-400 mt-2">Esta categoría no tiene un límite individual. El presupuesto general sigue aplicándose.</p></div>`;

      host.innerHTML = `
        <div class="personal-detail-topline"><button type="button" onclick="showPersonalCategoryOverview()" class="personal-detail-back"><i data-lucide="arrow-left" class="w-4 h-4"></i><span>Todas las categorías</span></button><span class="personal-budget-pill">${share.toLocaleString('es-ES',{maximumFractionDigits:1})}% del gasto del ciclo</span></div>
        <div class="personal-detail-hero"><div class="flex items-start gap-3 min-w-0"><div class="personal-detail-icon"><i data-lucide="${categoryIcons[category]||'layers-3'}" class="w-5 h-5"></i></div><div class="min-w-0 flex-1"><div class="personal-studio-eyebrow">Detalle de categoría</div><h4 class="text-xl sm:text-2xl font-extrabold tracking-tight text-apple-gray-900 dark:text-white mt-1">${escapeHTML(category)}</h4><p class="text-[10px] text-apple-gray-400 mt-1">Distribución del ciclo actual</p></div></div><div class="personal-detail-spent"><span>Gasto registrado</span><strong>${formatEUR(spent)}</strong><small>${expenses.length} movimiento${expenses.length===1?'':'s'}</small></div></div>
        <div class="personal-detail-metrics"><div><span>Fijos pendientes</span><strong>${formatEUR(committed)}</strong></div><div><span>Parte del gasto</span><strong>${share.toLocaleString('es-ES',{maximumFractionDigits:1})}%</strong></div><div><span>Subcategorías</span><strong>${subTotals.size}</strong></div></div>
        ${budgetInfo}
        <section class="personal-detail-section"><div class="flex items-end justify-between gap-3 mb-2"><div><h5 class="text-sm font-extrabold text-apple-gray-900 dark:text-white">¿En qué se reparte?</h5><p class="text-[10px] text-apple-gray-400 mt-1">Cada importe representa su parte del gasto de la categoría.</p></div><span class="text-[9px] text-apple-gray-400">${formatEUR(spent)} total</span></div><div class="personal-detail-sub-list">${subHtml}</div></section>
        <section class="personal-detail-section"><div class="flex items-end justify-between gap-3 mb-2"><div><h5 class="text-sm font-extrabold text-apple-gray-900 dark:text-white">Movimientos incluidos</h5><p class="text-[10px] text-apple-gray-400 mt-1">Puedes editar cualquier gasto para corregir su categoría.</p></div><span class="text-[9px] font-bold text-apple-gray-500 dark:text-apple-gray-400">${expenses.length}</span></div><div class="personal-detail-expenses">${expenseRows}</div></section>
        <section class="personal-detail-section"><div class="mb-2"><h5 class="text-sm font-extrabold text-apple-gray-900 dark:text-white">Gastos fijos pendientes</h5><p class="text-[10px] text-apple-gray-400 mt-1">Se muestran aparte para no duplicar los gastos ya registrados.</p></div>${fixedHtml}</section>
      `;
      host.querySelectorAll('[data-category-detail-edit]').forEach(button => button.addEventListener('click', () => editExpense(button.dataset.categoryDetailEdit)));
      refreshIcons(host);
    }

    function renderPersonalCategoryInsights(cycle) {
      const host = document.getElementById('personal-category-breakdown');
      const totalEl = document.getElementById('personal-category-total');
      const periodEl = document.getElementById('personal-category-period');
      if (!host) return;
      const cyc = cycle || calculatePersonalCycle();
      const expenses = getPersonalExpensesForCycle(cyc);
      const total = expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
      if (totalEl) totalEl.textContent = formatEUR(total);
      const start = cyc?.cycleStart ? new Date(cyc.cycleStart) : null;
      const end = cyc?.cycleEnd ? new Date(cyc.cycleEnd) : null;
      if (periodEl && start && end) periodEl.textContent = 'Ciclo ' + start.toLocaleDateString('es-ES', {day:'numeric', month:'short'}) + ' – ' + end.toLocaleDateString('es-ES', {day:'numeric', month:'short'});
      const groups = new Map();
      expenses.forEach(exp => { const info = getExpenseCategoryInfo(exp.concept, exp); if (!groups.has(info.category)) groups.set(info.category, { total:0, subs:new Map(), count:0 }); const group=groups.get(info.category), amount=Number(exp.amount||0); group.total+=amount; group.count++; group.subs.set(info.subcategory,(group.subs.get(info.subcategory)||0)+amount); });
      const paidState = (state.fixedExpensesCycleState || {})[cyc.activeKey] || {};
      const fixedByCat = new Map();
      let pendingFixedTotal = 0;
      (state.personalFixedExpenses || []).forEach(f => {
        const fixedInfo = getFixedExpenseCategoryInfo(f);
        const amount = Math.max(0, Number(f.amount || 0));
        if (!(amount > 0)) return;
        const paid = !!(paidState[f.id] || paidState[String(f.id)])?.paid;
        if (paid) return;
        pendingFixedTotal += amount;
        const category = fixedInfo.category || 'Sin categoría';
        fixedByCat.set(category, (fixedByCat.get(category)||0) + amount);
      });
      const budgets = getPersonalCategoryBudgets();
      const allNames = new Set([...groups.keys(), ...Object.keys(budgets), ...fixedByCat.keys()]);
      const generalBudget = getPersonalGeneralBudget(cyc);
      const remaining = Number.isFinite(Number(cyc.availableVariable)) ? Number(cyc.availableVariable) : (generalBudget - total - pendingFixedTotal);
      const budgetTotalEl = document.getElementById('personal-budget-total'); if (budgetTotalEl) budgetTotalEl.textContent = formatEUR(generalBudget);
      const remainingEl = document.getElementById('personal-budget-remaining'); if (remainingEl) { remainingEl.textContent = formatEUR(remaining); remainingEl.className = 'text-' + (remaining < -0.005 ? 'apple-red' : 'apple-green'); }
      const countEl = document.getElementById('personal-category-count'); if (countEl) countEl.textContent = `${allNames.size} categoría${allNames.size===1?'':'s'}`;
      const allocatedTotal = Object.values(budgets).reduce((a,b) => a + Math.max(0,Number(b)||0), 0);
      const caption = document.getElementById('personal-budget-caption'); if (caption) caption.textContent = remaining < -0.005 ? 'Presupuesto superado' : `${formatEUR(allocatedTotal)} asignados por categorías`;
      if (!allNames.size) {
        host.innerHTML = '<div class="personal-insight-empty"><div class="mx-auto mb-2 w-9 h-9 rounded-2xl bg-apple-blue/10 text-apple-blue flex items-center justify-center"><i data-lucide="chart-no-axes-column" class="w-4 h-4"></i></div><p class="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-200">Tu mapa financiero empieza aquí</p><p class="text-[10px] text-apple-gray-400 mt-1">Registra un gasto o define límites para ver cómo se distribuye tu dinero.</p><button onclick="openCategoryBudgetEditor()" class="personal-budget-edit mt-3">Configurar límites</button></div>';
        showPersonalCategoryOverview(); refreshIcons(host); return;
      }
      const sorted = [...allNames].sort((a,b) => ((groups.get(b)?.total||0)+(fixedByCat.get(b)||0)) - ((groups.get(a)?.total||0)+(fixedByCat.get(a)||0)));
      host.innerHTML = sorted.map(name => {
        const group = groups.get(name) || {total:0,subs:new Map(),count:0};
        const spent = group.total;
        const budget = Math.max(0, Number(budgets[name]||0));
        const committed = Number(fixedByCat.get(name)||0);
        const consumed = spent + committed;
        const pct = budget > 0 ? consumed / budget * 100 : (total > 0 ? spent / total * 100 : 0);
        const over = budget > 0 && consumed > budget + 0.005;
        const near = budget > 0 && pct >= 75;
        const color = over ? '#ff453a' : near ? '#ff9f0a' : '#0a84ff';
        const subCount = group.subs.size;
        const status = budget > 0 ? (over ? `Superado por ${formatEUR(consumed-budget)}` : `${formatEUR(Math.max(0,budget-consumed))} disponible`) : `${pct.toLocaleString('es-ES',{maximumFractionDigits:1})}% del gasto`;
        const icon = ({'Supermercado':'shopping-basket','Comida y Ocio':'utensils','Transporte':'car-front','Hogar':'house','Salud y Deporte':'heart-pulse','Compras y Otros':'shopping-bag','Sin categoría':'circle-dashed'})[name] || 'layers-3';
        return `<div class="personal-category-row" role="button" tabindex="0" data-category="${escapeHTML(name)}" aria-label="Ver distribución de ${escapeHTML(name)}" onclick="openPersonalCategoryDetail(this.dataset.category)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openPersonalCategoryDetail(this.dataset.category)}"><div class="flex items-start gap-3"><div class="w-9 h-9 rounded-[13px] bg-apple-gray-100 dark:bg-white/5 flex items-center justify-center text-apple-gray-600 dark:text-apple-gray-300 shrink-0"><i data-lucide="${icon}" class="w-4 h-4"></i></div><div class="min-w-0 flex-1"><div class="flex items-start justify-between gap-2"><div class="min-w-0"><p class="text-[11px] font-extrabold text-apple-gray-900 dark:text-white truncate">${escapeHTML(name)}</p><p class="text-[9px] mt-1 ${over?'text-apple-red':near?'text-apple-orange':'text-apple-gray-400'}">${status}</p></div><div class="text-right shrink-0"><p class="text-xs font-extrabold font-mono text-apple-gray-900 dark:text-white">${formatEUR(spent)}</p><p class="text-[9px] text-apple-gray-400 mt-1">${budget>0?'de '+formatEUR(budget):pct.toLocaleString('es-ES',{maximumFractionDigits:1})+'% del total'}</p></div></div><div class="personal-category-track mt-2.5"><div style="width:${Math.min(100,Math.max(0,pct))}%;background:${color}"></div></div>${committed>0?`<p class="text-[9px] text-apple-gray-400 mt-2">${formatEUR(committed)} comprometidos en gastos fijos pendientes</p>`:''}<div class="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-apple-gray-200/50 dark:border-apple-gray-700/50"><span class="text-[9px] text-apple-gray-400">${subCount} subcategoría${subCount===1?'':'s'} · ${group.count} movimiento${group.count===1?'':'s'}</span><span class="inline-flex items-center gap-1 text-[9px] font-bold text-apple-blue">Ver distribución <i data-lucide="arrow-up-right" class="w-3 h-3"></i></span></div></div></div></div>`;
      }).join('');
      refreshIcons(host);
      if (personalSelectedCategory && allNames.has(personalSelectedCategory)) {
        renderPersonalCategoryDetail(personalSelectedCategory, cyc);
        const overview = document.getElementById('personal-category-overview');
        const detail = document.getElementById('personal-category-detail');
        if (overview) overview.classList.add('hidden');
        if (detail) detail.classList.remove('hidden');
      } else {
        personalSelectedCategory = '';
        const overview = document.getElementById('personal-category-overview');
        const detail = document.getElementById('personal-category-detail');
        if (overview) overview.classList.remove('hidden');
        if (detail) detail.classList.add('hidden');
      }
    }

    function syncExpenseModalVisualViewport() {
      // Delegated to syncUnifiedModalVisualViewport via initBankEditorViewportSync
    }

    function updateExpenseAutoDebitUI() {
      const toggle = document.getElementById('expense-autodebit');
      const select = document.getElementById('expense-bank-select');
      const preview = document.getElementById('expense-bank-preview');
      if (!preview || !select) return;

      const bankName = select.value || 'N26';
      const bal = Number(state.bancos?.[bankName] || 0);
      const rawAmount = document.querySelector('#form-expense [name="amount"]')?.value || '';
      const typedAmount = parseLocaleNumber(rawAmount);
      const enabled = !!(toggle && toggle.checked);

      if (enabled) {
        preview.textContent = `Descontará de ${bankName}: ${formatEUR(bal)} → ${formatEUR(bal - typedAmount)}`;
        preview.className = 'text-[10px] font-semibold text-apple-green truncate mt-0.5';
      } else {
        preview.innerHTML = 'Se guarda en Supabase (tabla <code>gastos</code>)';
        preview.className = 'text-[10px] text-apple-gray-400 truncate mt-0.5';
      }
    }

    document.getElementById('expense-autodebit')?.addEventListener('change', updateExpenseAutoDebitUI);
    document.getElementById('expense-bank-select')?.addEventListener('change', updateExpenseAutoDebitUI);
    document.querySelector('#form-expense [name="amount"]')?.addEventListener('input', updateExpenseAutoDebitUI);

    function updateExpenseSplitHintUI() {
      const amountInput = document.getElementById('expense-amount-input');
      const origInput = document.getElementById('expense-original-amount-input');
      const hintEl = document.getElementById('expense-original-amount-hint');
      const resetBtn = document.getElementById('expense-split-reset-btn');
      if (!amountInput || !origInput) return;

      const origVal = parseLocaleNumber(origInput.value);
      const curVal = parseLocaleNumber(amountInput.value);
      const hasSplit = Number.isFinite(origVal) && origVal > 0 && Number.isFinite(curVal) && Math.abs(origVal - curVal) >= 0.01;
      if (hintEl) {
        hintEl.textContent = hasSplit ? `Original: ${formatEUR(origVal)}` : '';
        hintEl.classList.toggle('hidden', !hasSplit);
      }
      if (resetBtn) {
        resetBtn.classList.toggle('hidden', !hasSplit);
      }
    }

    function applyExpenseSplitFactor(factor) {
      const amountInput = document.getElementById('expense-amount-input');
      const origInput = document.getElementById('expense-original-amount-input');
      if (!amountInput || !origInput) return;

      let baseOriginal = parseLocaleNumber(origInput.value);
      const currentVal = parseLocaleNumber(amountInput.value);
      if (!Number.isFinite(baseOriginal) || baseOriginal <= 0) {
        if (!Number.isFinite(currentVal) || currentVal <= 0) {
          showToast('Introduce un monto primero', 'Escribe el importe total antes de dividirlo.', false);
          return;
        }
        baseOriginal = currentVal;
        origInput.value = baseOriginal.toFixed(2);
      }

      const nextVal = Math.round(baseOriginal * factor * 100) / 100;
      if (Number.isFinite(nextVal) && nextVal > 0) {
        amountInput.value = nextVal.toFixed(2);
        updateExpenseSplitHintUI();
      }
    }

    document.getElementById('expense-amount-input')?.addEventListener('input', updateExpenseSplitHintUI);

    function editExpense(id) {
      const exp = (state.personalExpenses || []).find(item => String(item.id) === String(id));
      if (!exp) {
        showToast('No se encontró el gasto', 'Actualiza la lista e inténtalo de nuevo.', false);
        return;
      }
      const form = document.getElementById('form-expense');
      if (!form) return;
      form.reset();
      form.dataset.saving = '0';
      // openModal applies the normal new-expense defaults (today and today's rotating bank),
      // so open it before restoring the saved record values when editing.
      openModal('modal-add-expense');
      form.elements.namedItem('editId').value = String(exp.id);
      form.elements.namedItem('amount').value = Number(exp.amount || 0).toFixed(2);
      const baseOriginal = Number(exp.originalAmount || 0) > 0 ? Number(exp.originalAmount) : Number(exp.amount || 0);
      const origInput = document.getElementById('expense-original-amount-input');
      if (origInput) origInput.value = baseOriginal > 0 ? baseOriginal.toFixed(2) : '';
      form.elements.namedItem('date').value = String(exp.date || exp.fecha || getLocalDateTimeInputValue(new Date()));
      form.elements.namedItem('bank').value = exp.bank || 'N26';
      const autoDebit = document.getElementById('expense-autodebit');
      if (autoDebit) autoDebit.checked = !!exp.autoDebit;
      const parsed = parseExpenseConcept(exp.concept);
      form.elements.namedItem('concept').value = parsed.description || (parsed.category ? '' : (exp.concept || ''));
      const catInput = document.getElementById('expense-category-input');
      if (catInput) catInput.value = parsed.category || '';
      const badge = document.getElementById('expense-selected-cat-badge');
      if (badge) {
        badge.textContent = parsed.category || '';
        badge.classList.toggle('hidden', !parsed.category);
      }
      document.querySelectorAll('#expense-categories-grid .expense-cat-block').forEach(btn => btn.classList.toggle('is-selected', btn.getAttribute('data-cat') === parsed.category));
      updateExpenseSubcategoryOptions(parsed.category || '', parsed.subcategory || '');
      const title = document.getElementById('expense-modal-title');
      const submitLabel = document.getElementById('expense-submit-label');
      const delModalBtn = document.getElementById('expense-modal-delete-btn');
      if (title) title.textContent = exp.source === 'bank_card' ? 'Editar gasto de tarjeta' : 'Editar gasto registrado';
      if (submitLabel) submitLabel.textContent = 'Guardar cambios';
      if (delModalBtn) delModalBtn.classList.remove('hidden');
      updateExpenseAutoDebitUI();
      updateExpenseSplitHintUI();
      requestAnimationFrame(() => document.getElementById('expense-amount-input')?.focus({preventScroll:true}));
    }

    async function deleteEditingExpenseFromModal() {
      const form = document.getElementById('form-expense');
      const editId = String(form?.elements?.namedItem('editId')?.value || '').trim();
      if (!editId) return;
      closeModal('modal-add-expense');
      await deleteExpense(editId);
    }

    async function handleSaveExpense(e) {
      e.preventDefault();
      const form = e.target;
      const saveButton = form.querySelector('button[type="submit"]');
      if (form.dataset.saving === '1') return;
      form.dataset.saving = '1';
      __lockTodayOpeningBaseline();

      const originalButtonHTML = saveButton ? saveButton.innerHTML : '';
      if (saveButton) {
        saveButton.disabled = true;
        saveButton.classList.add('opacity-70');
        saveButton.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>Guardando...</span>';
        refreshIcons(saveButton);
      }
      const editId = String(form.elements.namedItem('editId')?.value || '').trim();
      const existing = editId ? (state.personalExpenses || []).find(item => String(item.id) === editId) : null;
      if (editId && !existing) {
        form.dataset.saving = '0';
        if (saveButton) { saveButton.disabled=false; saveButton.classList.remove('opacity-70'); saveButton.innerHTML=originalButtonHTML; refreshIcons(saveButton); }
        showToast('No se encontró el gasto', 'Puede que el registro ya haya sido eliminado. Actualiza los datos.', false);
        return;
      }

      const parsedAmount = parseLocaleNumber(form.amount.value);
      const selectedCat = (document.getElementById('expense-category-input')?.value || '').trim();
      const selectedSubcategory = (document.getElementById('expense-subcategory-select')?.value || '').trim();
      let description = (form.concept.value || '').trim();
      if (!description && selectedCat) description = '';
      const categoryLabel = selectedCat ? selectedCat + (selectedSubcategory ? ' › ' + selectedSubcategory : '') : '';
      let rawConcept = description;
      if (categoryLabel) rawConcept = description ? `${categoryLabel} · ${description}` : categoryLabel;
      else if (!rawConcept && existing) rawConcept = existing.concept || '';

      const autodebitEl = document.getElementById('expense-autodebit');
      const shouldDebit = !!(autodebitEl && autodebitEl.checked);
      const dateVal = form.date?.value || getLocalDateTimeInputValue(new Date());
      const selectedBank = (document.getElementById('expense-bank-select')?.value || 'N26');
      const origInputVal = parseLocaleNumber(document.getElementById('expense-original-amount-input')?.value || '');
      const resolvedOriginalAmount = (Number.isFinite(origInputVal) && origInputVal > 0)
        ? origInputVal
        : (existing && Number(existing.originalAmount || 0) > 0 ? Number(existing.originalAmount) : parsedAmount);
      const resolvedMerchantName = (existing?.merchantName || description || '').trim() || null;
      const expenseObj = {
        id: existing ? existing.id : ('g_' + Date.now()),
        fecha: dateVal,
        monto: parsedAmount,
        original_amount: resolvedOriginalAmount,
        merchant_name: resolvedMerchantName,
        concepto: rawConcept,
        banco: selectedBank,
        descontar_cuenta: shouldDebit,
        monto_debitado: shouldDebit ? parsedAmount : 0
      };

      if (!expenseObj.concepto || expenseObj.monto <= 0 || !Number.isFinite(expenseObj.monto)) {
        showToast('Revisa el gasto', 'Introduce un monto mayor que 0 y escribe un concepto o selecciona una categoría.', false);
        form.dataset.saving = '0';
        if (saveButton) { saveButton.disabled=false; saveButton.classList.remove('opacity-70'); saveButton.innerHTML=originalButtonHTML; refreshIcons(saveButton); }
        return;
      }

      try {
        const dbPayload = {
          fecha: expenseObj.fecha,
          monto: expenseObj.monto,
          original_amount: expenseObj.original_amount,
          merchant_name: expenseObj.merchant_name,
          concepto: expenseObj.concepto,
          banco: expenseObj.banco,
          descontar_cuenta: expenseObj.descontar_cuenta,
          monto_debitado: expenseObj.monto_debitado
        };
        if (supabaseClient) {
          const result = existing
            ? await supabaseClient.from('gastos').update(dbPayload).eq('id', existing.id)
            : await supabaseClient.from('gastos').insert(expenseObj);
          if (result.error) throw result.error;

          // Learn merchant -> category mapping so future card charges at the same merchant auto-classify
          if (selectedCat && resolvedMerchantName && !EXPENSE_PRESET_CATEGORIES.includes(resolvedMerchantName)) {
            const normKey = resolvedMerchantName
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase()
              .replace(/[^a-z0-9\s]/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            if (normKey.length >= 2) {
              supabaseClient
                .from('app_config')
                .select('value')
                .eq('key', 'merchant_category_rules')
                .maybeSingle()
                .then(({ data: ruleRow }) => {
                  const cur = (ruleRow?.value && typeof ruleRow.value === 'object') ? { ...ruleRow.value } : {};
                  cur[normKey] = { category: selectedCat, subcategory: selectedSubcategory || '', label: resolvedMerchantName };
                  return supabaseClient.from('app_config').upsert({ key: 'merchant_category_rules', value: cur });
                })
                .catch(() => {});
            }
          }
        }

        const oldDebit = existing && existing.autoDebit ? Math.max(0, Number(existing.debitAmount || existing.amount || 0)) : 0;
        const oldBank = existing?.bank || '';
        const newDebit = shouldDebit ? parsedAmount : 0;
        const bankDeltas = new Map();
        if (oldDebit > 0 && oldBank) bankDeltas.set(oldBank, (bankDeltas.get(oldBank)||0) + oldDebit);
        if (newDebit > 0 && selectedBank) bankDeltas.set(selectedBank, (bankDeltas.get(selectedBank)||0) - newDebit);
        let changedBankBalance = false;
        bankDeltas.forEach((delta, bank) => {
          if (state.bancos && state.bancos[bank] !== undefined && Math.abs(delta) > 0.0001) {
            state.bancos[bank] = Number((Number(state.bancos[bank] || 0) + delta).toFixed(2));
            changedBankBalance = true;
          }
        });

        const updatedRecord = {
          id: expenseObj.id,
          date: expenseObj.fecha,
          amount: expenseObj.monto,
          originalAmount: expenseObj.original_amount,
          concept: expenseObj.concepto,
          bank: expenseObj.banco,
          autoDebit: !!expenseObj.descontar_cuenta,
          debitAmount: Number(expenseObj.monto_debitado || 0),
          source: existing?.source || 'manual',
          merchantName: expenseObj.merchant_name,
          splitMeta: existing?.splitMeta || null,
          bankTxId: existing?.bankTxId || null,
          bankTxFingerprint: existing?.bankTxFingerprint || null
        };
        if (!Array.isArray(state.personalExpenses)) state.personalExpenses = [];
        state.personalExpenses = existing
          ? state.personalExpenses.map(item => String(item.id) === String(expenseObj.id) ? updatedRecord : item)
          : [updatedRecord, ...state.personalExpenses.filter(item => String(item.id) !== String(expenseObj.id))];

        // If this record is linked to a fixed-expense payment, keep its chosen category in the audit metadata too.
        let changedFixedPaymentCategory = false;
        Object.values(state.fixedExpensesCycleState || {}).forEach(cycleState => {
          Object.values(cycleState || {}).forEach(paymentInfo => {
            if (String(paymentInfo?.expenseId || '') !== String(expenseObj.id)) return;
            if (selectedCat) {
              paymentInfo.paidCategory = selectedCat;
              paymentInfo.paidSubcategory = selectedSubcategory || '';
            } else {
              delete paymentInfo.paidCategory;
              delete paymentInfo.paidSubcategory;
            }
            changedFixedPaymentCategory = true;
          });
        });
        if (changedBankBalance || changedFixedPaymentCategory) await saveGlobalConfigToCloud();

        renderPersonalModule();
        form.dataset.saving = '0';
        if (saveButton) { saveButton.disabled=false; saveButton.classList.remove('opacity-70'); saveButton.innerHTML=originalButtonHTML; refreshIcons(saveButton); }
        closeModal('modal-add-expense');
        showToast(existing ? 'Gasto actualizado' : 'Gasto registrado', `${existing ? 'Cambios guardados' : '-' + formatEUR(expenseObj.monto)} · ${rawConcept}. Actualizando análisis…`, true);
        setTimeout(async () => {
          try {
            await refreshProfitAfterExpenseChange();
            showToast(existing ? 'Análisis actualizado' : 'Gasto sincronizado', existing ? 'El análisis y el historial se han actualizado.' : `-${formatEUR(expenseObj.monto)} · Profit actualizado en la nube.`, true);
          } catch (syncError) {
            console.error('Error recalculando después de guardar gasto:', syncError);
            showToast('Gasto guardado', 'El registro se guardó, pero la actualización de métricas falló. Puedes sincronizar de nuevo.', false);
          }
        }, 50);
      } catch (error) {
        console.error('Error guardando gasto:', error);
        form.dataset.saving = '0';
        showToast('No se guardó el gasto', error?.message || 'No se pudo guardar el registro.', false);
        if (saveButton) { saveButton.disabled=false; saveButton.classList.remove('opacity-70'); saveButton.innerHTML=originalButtonHTML; refreshIcons(saveButton); }
      }
    }

    async function deleteExpense(id) {
      const expense = (state.personalExpenses || []).find(x => String(x.id) === String(id));
      if (supabaseClient) {
        const { error } = await supabaseClient.from('gastos').delete().eq('id', id);
        if (error) {
          console.error('Error eliminando gasto:', error);
          showToast('No se eliminó el gasto', error.message || 'Supabase rechazó la operación.', false);
          return;
        }
        // If this was an auto-imported card expense, mark its bank_transaction as dismissed so it is never re-imported
        if (expense?.bankTxFingerprint) {
          const { error: txErr } = await supabaseClient
            .from('bank_transactions')
            .update({ expense_status: 'dismissed', expense_id: null })
            .eq('expense_fingerprint', expense.bankTxFingerprint);
          if (txErr) console.warn('No se pudo marcar bank_transaction como dismissed:', txErr);
        } else if (expense?.bankTxId) {
          const { error: txErr } = await supabaseClient
            .from('bank_transactions')
            .update({ expense_status: 'dismissed', expense_id: null })
            .eq('id', expense.bankTxId);
          if (txErr) console.warn('No se pudo marcar bank_transaction como dismissed:', txErr);
        }
        // If this was a split expense linked to a debtor loan, remove the orphan loan too
        if (expense?.splitMeta?.loanId) {
          const linkedLoanId = String(expense.splitMeta.loanId);
          const { error: loanDelErr } = await supabaseClient.from('prestamos').delete().eq('id', linkedLoanId);
          if (loanDelErr) console.warn('No se pudo eliminar préstamo vinculado:', loanDelErr);
          else state.loans = (state.loans || []).filter(l => String(l.id) !== linkedLoanId);
        }
      } else if (expense?.splitMeta?.loanId) {
        const linkedLoanId = String(expense.splitMeta.loanId);
        state.loans = (state.loans || []).filter(l => String(l.id) !== linkedLoanId);
      }

      let configChanged = false;
      if (expense?.autoDebit && expense?.debitAmount > 0 && state.bancos?.[expense.bank] !== undefined) {
        state.bancos[expense.bank] = Number((Number(state.bancos[expense.bank] || 0) + Number(expense.debitAmount)).toFixed(2));
        configChanged = true;
      }
      // If this expense was the linked record of a paid fixed expense, clear its paid state cleanly
      Object.values(state.fixedExpensesCycleState || {}).forEach(cycleState => {
        if (!cycleState || typeof cycleState !== 'object') return;
        Object.keys(cycleState).forEach(fixedKey => {
          const paymentInfo = cycleState[fixedKey];
          if (String(paymentInfo?.expenseId || '') === String(id)) {
            if (!expense?.autoDebit && paymentInfo?.amountDebited > 0 && state.bancos?.[paymentInfo.bank] !== undefined) {
              state.bancos[paymentInfo.bank] = Number((Number(state.bancos[paymentInfo.bank] || 0) + Number(paymentInfo.amountDebited)).toFixed(2));
            }
            delete cycleState[fixedKey];
            configChanged = true;
          }
        });
      });
      if (configChanged) {
        try {
          await saveGlobalConfigToCloud();
        } catch (cfgErr) {
          console.error('Error sincronizando saldo tras eliminar gasto:', cfgErr);
          showToast('Gasto eliminado con aviso', 'El gasto se eliminó, pero no se pudo actualizar el saldo en la nube.', false);
        }
      }
      await refreshProfitAfterExpenseChange();
    }

    function editFixedExpense(id) {
      const f = (state.personalFixedExpenses || []).find(item => String(item.id) === String(id));
      if (!f) {
        showToast('No se encontró el gasto fijo', 'Actualiza la lista e inténtalo de nuevo.', false);
        return;
      }
      const cyc = calculatePersonalCycle();
      const paymentInfo = state.fixedExpensesCycleState?.[cyc.activeKey]?.[f.id] || state.fixedExpensesCycleState?.[cyc.activeKey]?.[String(f.id)];
      const isPaidThisCycle = !!paymentInfo?.paid;
      const form = document.getElementById('form-fixed-expense');
      if (!form) {
        showToast('No se pudo abrir el editor', 'No se encontró el formulario de gastos fijos.', false);
        return;
      }
      form.reset();
      form.elements.namedItem('editId').value = String(f.id);
      form.elements.namedItem('concept').value = f.concept || '';
      form.elements.namedItem('amount').value = Number(f.amount || 0).toFixed(2);
      form.elements.namedItem('chargeDay').value = String(f.chargeDay || 1);
      form.elements.namedItem('bank').value = f.bank || 'N26';
      const freqSel = document.getElementById('fixed-expense-frequency');
      if (freqSel) freqSel.value = f.frequency === 'bimonthly' ? 'bimonthly' : 'monthly';
      const anchorInput = document.getElementById('fixed-expense-anchor-cycle');
      if (anchorInput) anchorInput.value = /^\d{4}-\d{2}$/.test(String(f.anchorCycle || '')) ? f.anchorCycle : cyc.activeKey;
      toggleFixedAnchorVisibility();
      const catInfo = getFixedExpenseCategoryInfo(f);
      form.elements.namedItem('category').value = f.category || catInfo.category || '';
      updateFixedExpenseSubcategories();
      form.elements.namedItem('subcategory').value = f.subcategory || catInfo.subcategory || '';
      const title = document.getElementById('fixed-expense-modal-title');
      const linkedPaidExpense = paymentInfo?.expenseId ? (state.personalExpenses || []).find(exp => String(exp.id) === String(paymentInfo.expenseId)) : null;
      const paidCycleAmount = Number(paymentInfo?.paidAmount ?? linkedPaidExpense?.amount ?? f.amount) || 0;
      const subtitle = document.getElementById('fixed-expense-modal-subtitle');
      const submit = form.querySelector('button[type="submit"]');
      if (title) title.textContent = 'Editar gasto fijo';
      if (subtitle) subtitle.textContent = isPaidThisCycle
        ? `El pago de ${formatEUR(paidCycleAmount)} de este ciclo se conserva. Los cambios son para los próximos cargos.`
        : 'Actualiza importe, vencimiento, banco o categoría';
      if (submit) submit.textContent = isPaidThisCycle ? 'Guardar próximos cargos' : 'Guardar cambios';
      form.dataset.editPaidThisCycle = isPaidThisCycle ? '1' : '0';
      openModal('modal-add-fixed-expense');
      setTimeout(() => form.elements.namedItem('concept')?.focus({preventScroll:true}), 120);
    }

    function toggleFixedAnchorVisibility() {
      const freq = document.getElementById('fixed-expense-frequency')?.value || 'monthly';
      const wrap = document.getElementById('fixed-anchor-cycle-wrap');
      const anchorInput = document.getElementById('fixed-expense-anchor-cycle');
      if (wrap) wrap.classList.toggle('hidden', freq !== 'bimonthly');
      if (freq === 'bimonthly' && anchorInput && !anchorInput.value) {
        const cyc = calculatePersonalCycle();
        anchorInput.value = cyc.activeKey || getLocalMonthKey();
      }
    }

    function resetFixedExpenseFormMode() {
      const form = document.getElementById('form-fixed-expense');
      if (!form) return;
      form.elements.namedItem('editId').value = '';
      form.dataset.editPaidThisCycle = '0';
      const freqSel = document.getElementById('fixed-expense-frequency');
      if (freqSel) freqSel.value = 'monthly';
      toggleFixedAnchorVisibility();
      const title = document.getElementById('fixed-expense-modal-title');
      const subtitle = document.getElementById('fixed-expense-modal-subtitle');
      const submit = form.querySelector('button[type="submit"]');
      if (title) title.textContent = 'Nuevo Gasto Fijo';
      if (subtitle) subtitle.textContent = 'Compromiso recurrente';
      if (submit) submit.textContent = 'Guardar Fijo';
    }

    async function handleSaveFixedExpense(e) {
      e.preventDefault();
      const form = e.target;
      const saveButton = form.querySelector('button[type="submit"]');
      if (form.dataset.saving === '1') return;
      const amount = Number(form.elements.namedItem('amount')?.value);
      const chargeDay = Number(form.elements.namedItem('chargeDay')?.value);
      const concept = String(form.elements.namedItem('concept')?.value || '').trim();
      if (!concept || !Number.isFinite(amount) || amount <= 0 || amount > 1000000 || !Number.isFinite(chargeDay) || chargeDay < 1 || chargeDay > 31) {
        showToast('Revisa los datos', 'Añade un concepto, un importe mayor que cero y un día entre 1 y 31.', false);
        return;
      }
      const editId = String(form.elements.namedItem('editId')?.value || '').trim();
      const existing = editId ? (state.personalFixedExpenses || []).find(x => String(x.id) === editId) : null;
      if (editId && !existing) {
        showToast('No se encontró el gasto fijo', 'No se guardaron cambios. Actualiza la lista e inténtalo de nuevo.', false);
        return;
      }
      const frequency = form.elements.namedItem('frequency')?.value === 'bimonthly' ? 'bimonthly' : 'monthly';
      const anchorCycleRaw = String(form.elements.namedItem('anchorCycle')?.value || '').trim();
      const obj = {
        id: editId ? existing.id : Date.now(),
        concept,
        amount: Math.round(amount * 100) / 100,
        chargeDay: Math.trunc(chargeDay),
        bank: form.elements.namedItem('bank')?.value || 'N26',
        category: form.elements.namedItem('category')?.value || '',
        subcategory: form.elements.namedItem('subcategory')?.value || '',
        frequency,
        anchorCycle: frequency === 'bimonthly'
          ? (/^\d{4}-\d{2}$/.test(anchorCycleRaw) ? anchorCycleRaw : (calculatePersonalCycle().activeKey || getLocalMonthKey()))
          : ''
      };
      const previous = existing ? { ...existing } : null;
      const paidChangesApplyForward = editId && form.dataset.editPaidThisCycle === '1';
      if (saveButton) { saveButton.disabled = true; saveButton.classList.add('opacity-60'); }
      form.dataset.saving = '1';
      try {
        if (editId) {
          const index = (state.personalFixedExpenses || []).findIndex(x => String(x.id) === editId);
          if (index < 0) throw new Error('No se encontró el gasto fijo en la lista actual.');
          state.personalFixedExpenses[index] = { ...state.personalFixedExpenses[index], ...obj };
        } else {
          if (!state.personalFixedExpenses) state.personalFixedExpenses = [];
          state.personalFixedExpenses.push(obj);
        }
        await saveGlobalConfigToCloud();
        renderPersonalModule();
        closeModal('modal-add-fixed-expense');
        showToast(editId ? 'Gasto fijo actualizado' : 'Gasto fijo guardado',
          editId
            ? (paidChangesApplyForward ? 'Se conserva el pago ya realizado; los cambios se aplican a los próximos ciclos.' : 'Los cambios se han guardado.')
            : `${obj.concept} mensual añadido.`, true);
      } catch (err) {
        if (editId && previous) {
          const index = (state.personalFixedExpenses || []).findIndex(x => String(x.id) === editId);
          if (index >= 0) state.personalFixedExpenses[index] = previous;
        } else {
          state.personalFixedExpenses = (state.personalFixedExpenses || []).filter(x => String(x.id) !== String(obj.id));
        }
        console.error('Error guardando gasto fijo:', err);
        showToast('No se pudo guardar', err?.message || 'Comprueba la conexión e inténtalo de nuevo.', false);
        renderPersonalModule();
      } finally {
        form.dataset.saving = '0';
        if (saveButton) { saveButton.disabled = false; saveButton.classList.remove('opacity-60'); }
      }
    }

    async function deleteFixedExpense(id) {
      const prev = [...(state.personalFixedExpenses || [])];
      state.personalFixedExpenses = prev.filter(x => String(x.id) !== String(id));
      try {
        await saveGlobalConfigToCloud();
        renderPersonalModule();
      } catch (err) {
        state.personalFixedExpenses = prev;
        renderPersonalModule();
        showToast('No se pudo eliminar', err?.message || 'Error al sincronizar con Supabase.', false);
      }
    }

    async function handleSaveNewBudget() {
      const val = parseLocaleNumber(document.getElementById('input-new-budget')?.value || '');
      if (!Number.isFinite(val) || val <= 0 || val > 1000000) {
        showToast('Revisa el presupuesto', 'Introduce un importe mayor que 0 y hasta 1.000.000 €.', false);
        return;
      }
      const allocated = Object.values(getPersonalCategoryBudgets()).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
      if (allocated > val + 0.005) {
        showToast('Presupuesto general insuficiente', `Tienes ${formatEUR(allocated)} asignados por categorías. Reduce esos límites antes de bajar el presupuesto general a ${formatEUR(val)}.`, false);
        return;
      }
      const cyc = calculatePersonalCycle();
      const prevCycleBudget = state.cycleBudgets?.[cyc.activeKey];
      const prevPersonalBudget = state.personalBudget;
      if (!state.cycleBudgets) state.cycleBudgets = {};
      state.cycleBudgets[cyc.activeKey] = Math.round(val * 100) / 100;
      state.personalBudget = Math.round(val * 100) / 100;
      try {
        await saveGlobalConfigToCloud();
        renderPersonalModule();
        closeModal('modal-edit-budget');
        showToast('Presupuesto actualizado', `Límite general: ${formatEUR(val)}.`, true);
      } catch (err) {
        if (prevCycleBudget === undefined) delete state.cycleBudgets[cyc.activeKey];
        else state.cycleBudgets[cyc.activeKey] = prevCycleBudget;
        state.personalBudget = prevPersonalBudget;
        renderPersonalModule();
        showToast('No se guardó el presupuesto', err?.message || 'Error al guardar en Supabase.', false);
      }
    }

    async function handleSaveCycleConfig() {
      const val = parseInt(document.getElementById('input-cycle-start-day')?.value, 10);
      if (!isNaN(val) && val >= 1 && val <= 28) {
        const prev = state.cycleStartDay;
        state.cycleStartDay = val;
        try {
          await saveGlobalConfigToCloud();
          renderPersonalModule();
          closeModal('modal-config-cycle');
          showToast('Ciclo Configurado', `Inicia el día ${val} de cada mes`, true);
        } catch (err) {
          state.cycleStartDay = prev;
          renderPersonalModule();
          showToast('No se guardó el ciclo', err?.message || 'Error al guardar en Supabase.', false);
        }
      }
    }

    async function handleSaveBcp(e) {
      e.preventDefault();
      const form = e.target;
      const prev = state.bcp ? { ...state.bcp } : null;
      state.bcp = {
        pen: parseFloat(form.pen.value) || 0,
        usd: parseFloat(form.usd.value) || 0,
        cutDay: parseInt(form.cutDay.value, 10) || 20
      };
      try {
        await saveGlobalConfigToCloud();
        renderPersonalModule();
        closeModal('modal-bcp-edit');
        showToast('Recordatorio BCP Guardado', `Corte día ${state.bcp.cutDay}`, true);
      } catch (err) {
        if (prev) state.bcp = prev;
        renderPersonalModule();
        showToast('No se guardó BCP', err?.message || 'Error al guardar en Supabase.', false);
      }
    }

    function updateMadreProjectedPreview() {
      const current = getCapitalSolesMadre();
      const inDelta = document.getElementById('input-madre-delta-amount');
      const val = parseFloat(inDelta ? inDelta.value : 0) || 0;
      const typeElem = document.querySelector('input[name="madre_type"]:checked');
      const type = typeElem ? typeElem.value : 'APORTE';

      const projected = type === 'APORTE'
        ? Number((current + val).toFixed(2))
        : Number(Math.max(0, current - val).toFixed(2));
      const prjElem = document.getElementById('madre-modal-projected');
      if (prjElem) prjElem.innerText = formatPEN(projected);
    }

    async function handleSaveMadreDelta(e) {
      e.preventDefault();
      const form = e.target;
      const type = form.madre_type.value;
      const deltaAmt = Number((parseFloat(form.delta_amount.value) || 0).toFixed(2));
      const concept = form.concept.value.trim();
      const date = form.date.value;

      if (deltaAmt <= 0) {
        showToast("Monto inválido", "El monto de la variación debe ser mayor a 0.", false);
        return;
      }
      __lockTodayOpeningBaseline();

      const current = getCapitalSolesMadre();
      const newCapital = type === 'APORTE'
        ? Number((current + deltaAmt).toFixed(2))
        : Number(Math.max(0, current - deltaAmt).toFixed(2));

      if (!state.capitalMadreLog) state.capitalMadreLog = [];
      const logEntry = {
        id: 'cml_' + Date.now(),
        date: date,
        type: type,
        amount: deltaAmt,
        concept: concept,
        balanceAfter: newCapital
      };

      const prevCapital = state.capitalSolesMadre;
      state.capitalMadreLog.unshift(logEntry);
      state.capitalSolesMadre = newCapital;

      try {
        await saveGlobalConfigToCloud();
        renderAirtmModule();
        form.reset();
        closeModal('modal-edit-madre');
        showToast('Capital Madre Actualizado', `${type === 'APORTE' ? '+' : '-'}${formatPEN(deltaAmt)} (${concept}). Nuevo fondo: ${formatPEN(newCapital)}`, true);
      } catch (err) {
        state.capitalMadreLog = state.capitalMadreLog.filter(x => x.id !== logEntry.id);
        state.capitalSolesMadre = prevCapital;
        renderAirtmModule();
        showToast('No se guardó Capital Madre', err?.message || 'Error al guardar en Supabase.', false);
      }
    }

    function renderMadreHistoryLog() {
      const container = document.getElementById('list-madre-history-log');
      const badge = document.getElementById('badge-madre-log-count');
      if (!container) return;

      const log = state.capitalMadreLog || [];
      if (badge) badge.innerText = log.length;

      container.innerHTML = '';
      if (log.length === 0) {
        container.innerHTML = '<p class="text-[11px] text-apple-gray-400 text-center py-3">Sin movimientos registrados</p>';
        return;
      }

      log.forEach(item => {
        const isAporte = item.type === 'APORTE';
        const div = document.createElement('div');
        div.className = 'p-2.5 rounded-xl bg-apple-gray-100/70 dark:bg-apple-gray-800/50 flex items-center justify-between text-xs border border-apple-gray-200/40 dark:border-apple-gray-700/40';
        div.innerHTML = `
          <div>
            <div class="flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full ${isAporte ? 'bg-apple-green' : 'bg-apple-red'}"></span>
              <p class="font-bold text-apple-gray-900 dark:text-white">${escapeHTML(item.concept)}</p>
            </div>
            <div class="flex items-center gap-2 mt-0.5 text-[10px] text-apple-gray-400">
              <span>${escapeHTML(item.date)}</span>
              <span>•</span>
              <span class="font-semibold ${isAporte ? 'text-apple-green' : 'text-apple-red'}">${isAporte ? 'Aporte recibido' : 'Retiro efectuado'}</span>
            </div>
          </div>
          <div class="text-right font-mono">
            <span class="font-bold ${isAporte ? 'text-apple-green' : 'text-apple-red'}">${isAporte ? '+' : '-'}${formatPEN(item.amount)}</span>
            <span class="block text-[9px] text-apple-gray-400">Quedó: ${formatPEN(item.balanceAfter)}</span>
          </div>
        `;
        container.appendChild(div);
      });
    }

    function updateAccionesProjectedPreview() {
      const current = Number(state.acciones || 0);
      const inDelta = document.getElementById('input-acc-delta-amount');
      const val = parseFloat(inDelta ? inDelta.value : 0) || 0;
      const typeElem = document.querySelector('input[name="acc_type"]:checked');
      const type = typeElem ? typeElem.value : 'APORTE';

      const projected = type === 'RETIRO'
        ? Number(Math.max(0, current - val).toFixed(2))
        : Number((current + val).toFixed(2));
      const prjElem = document.getElementById('acciones-modal-projected');
      if (prjElem) animateNumericValue(prjElem, projected, formatEUR);
    }

    async function handleSaveAccionesDelta(e) {
      e.preventDefault();
      const form = e.target;
      const type = form.acc_type.value;
      const deltaAmt = Number((parseFloat(form.delta_amount.value) || 0).toFixed(2));
      const concept = form.concept.value.trim();
      const date = form.date.value;

      if (deltaAmt <= 0) {
        showToast("Monto inválido", "El monto de la variación debe ser mayor a 0.", false);
        return;
      }
      __lockTodayOpeningBaseline();

      const current = Number(state.acciones || 0);
      const newAcciones = type === 'RETIRO'
        ? Number(Math.max(0, current - deltaAmt).toFixed(2))
        : Number((current + deltaAmt).toFixed(2));

      if (!state.accionesLog) state.accionesLog = [];
      const logEntry = {
        id: 'acc_' + Date.now(),
        date: date,
        type: type,
        amount: deltaAmt,
        concept: concept,
        balanceAfter: newAcciones
      };

      const prevAcciones = state.acciones;
      state.accionesLog.unshift(logEntry);
      state.acciones = newAcciones;

      try {
        await saveGlobalConfigToCloud();
        renderAirtmModule();
        form.reset();
        closeModal('modal-edit-acciones');
        showToast('Cartera Actualizada', `${type === 'RETIRO' ? '-' : '+'}${formatEUR(deltaAmt)} (${concept}). Total: ${formatEUR(newAcciones)}`, true);
      } catch (err) {
        state.accionesLog = state.accionesLog.filter(x => x.id !== logEntry.id);
        state.acciones = prevAcciones;
        renderAirtmModule();
        showToast('No se guardó la cartera', err?.message || 'Error al guardar en Supabase.', false);
      }
    }

    function renderAccionesHistoryLog() {
      const container = document.getElementById('list-acciones-history-log');
      const badge = document.getElementById('badge-acciones-log-count');
      if (!container) return;

      const log = state.accionesLog || [];
      if (badge) badge.innerText = log.length;

      container.innerHTML = '';
      if (log.length === 0) {
        container.innerHTML = '<p class="text-[11px] text-apple-gray-400 text-center py-3">Sin movimientos registrados</p>';
        return;
      }

      log.forEach(item => {
        const isRetiro = item.type === 'RETIRO';
        const div = document.createElement('div');
        div.className = 'p-2.5 rounded-xl bg-apple-gray-100/70 dark:bg-apple-gray-800/50 flex items-center justify-between text-xs border border-apple-gray-200/40 dark:border-apple-gray-700/40';
        div.innerHTML = `
          <div>
            <div class="flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full ${isRetiro ? 'bg-apple-orange' : (item.type === 'REVALORIZACION' ? 'bg-apple-purple' : 'bg-apple-green')}"></span>
              <p class="font-bold text-apple-gray-900 dark:text-white">${escapeHTML(item.concept)}</p>
            </div>
            <div class="flex items-center gap-2 mt-0.5 text-[10px] text-apple-gray-400">
              <span>${escapeHTML(item.date)}</span>
              <span>•</span>
              <span class="font-semibold ${isRetiro ? 'text-apple-orange' : (item.type === 'REVALORIZACION' ? 'text-apple-purple' : 'text-apple-green')}">${escapeHTML(item.type)}</span>
            </div>
          </div>
          <div class="text-right font-mono">
            <span class="font-bold ${isRetiro ? 'text-apple-orange' : 'text-apple-green'}">${isRetiro ? '-' : '+'}${formatEUR(item.amount)}</span>
            <span class="block text-[9px] text-apple-gray-400">Quedó: ${formatEUR(item.balanceAfter)}</span>
          </div>
        `;
        container.appendChild(div);
      });
    }

    function refreshLoanContactsList() {
      const list = document.getElementById('contacts-datalist');
      if (!list) return;
      const names = new Map();
      // Conservar las sugerencias precargadas y añadir los contactos del historial.
      [...list.querySelectorAll('option')].forEach(option => {
        const name = String(option.value || '').trim();
        if (name) names.set(normalizeLoanContact(name), name);
      });
      (state.loans || []).forEach(record => {
        const name = String(record.person || '').trim();
        if (name) names.set(normalizeLoanContact(name), name);
      });
      list.replaceChildren(...[...names.values()].sort((a,b) => a.localeCompare(b,'es')).map(name => {
        const option = document.createElement('option');
        option.value = name;
        return option;
      }));
    }

    function openNewDebtorFlow() {
      activeContactLoanFilter = 'ALL';
      activeLoanCycleFilter = null;
      activeContactLoanSide = 'ALL';
      openLoanModal();
      requestAnimationFrame(() => {
        const person = document.querySelector('#form-loan [name="person"]');
        if (person) person.focus();
      });
      const title = document.getElementById('loan-modal-title');
      const subtitle = document.getElementById('loan-modal-subtitle');
      if (title) title.innerText = 'Nuevo préstamo';
      if (subtitle) subtitle.innerText = 'Puedes elegir una persona antigua: comenzará una deuda nueva si la anterior está saldada.';
    }

    function openLoanModal(id = null) {
      const form = document.getElementById('form-loan');
      const title = document.getElementById('loan-modal-title');
      const subtitle = document.getElementById('loan-modal-subtitle');
      const saveLabel = document.getElementById('btn-save-loan-label');
      const editId = document.getElementById('loan-edit-id');
      if (!form) return;
      refreshLoanContactsList();

      form.reset();
      if (editId) editId.value = '';

      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const dateInput = form.querySelector('[name="date"]');
      if (dateInput) dateInput.value = todayStr;

      if (id) {
        const loan = (state.loans || []).find(item => String(item.id) === String(id));
        if (!loan) {
          showToast('Movimiento no encontrado', 'No se pudo localizar el préstamo para editar.', false);
          return;
        }

        if (editId) editId.value = loan.id;
        form.person.value = loan.person || '';
        form.type.value = loan.type || 'YO_PRESTE';
        form.currency.value = loan.currency || 'EUR';
        form.amount.value = Number(loan.amount || 0);
        form.notes.value = loan.notes || '';
        form.date.value = loan.date || todayStr;

        if (title) title.innerText = 'Editar Movimiento de Préstamo';
        if (subtitle) subtitle.innerText = 'Corrige los datos y guarda los cambios.';
        if (saveLabel) saveLabel.innerText = 'Guardar cambios';
      } else {
        if (activeContactLoanFilter && activeContactLoanFilter !== 'ALL') {
          form.person.value = activeContactLoanFilter;
          if (activeContactLoanSide === 'receivable') form.type.value = 'YO_PRESTE';
          if (activeContactLoanSide === 'payable') form.type.value = 'ME_PRESTARON';
          if (title) title.innerText = `Nuevo movimiento · ${activeContactLoanFilter}`;
          if (subtitle) subtitle.innerText = activeContactLoanSide === 'receivable'
            ? 'Añade un préstamo o una devolución en la misma moneda.'
            : activeContactLoanSide === 'payable'
              ? 'Añade dinero recibido o un pago en la misma moneda.'
              : 'La persona seleccionada ya está preseleccionada';
        } else {
          if (title) title.innerText = 'Nuevo Movimiento de Préstamo';
          if (subtitle) subtitle.innerText = 'Cada deuda se salda en su propia moneda (EUR, PEN o USD)';
        }
        if (saveLabel) saveLabel.innerText = 'Guardar Movimiento';
      }

      openModal('modal-add-loan');
      syncLoanModalRemainingHelper();
    }

    function openRelationPaymentModal() {
      if (activeLoanCycleFilter) {
        showToast('Periodo ya saldado', 'Selecciona una deuda activa para registrar un pago.', false);
        return;
      }
      if (!activeContactLoanFilter || activeContactLoanFilter === 'ALL' || !['receivable', 'payable'].includes(activeContactLoanSide)) {
        openLoanModal();
        return;
      }
      openLoanModal();
      const form = document.getElementById('form-loan');
      const title = document.getElementById('loan-modal-title');
      const subtitle = document.getElementById('loan-modal-subtitle');
      if (!form) return;
      form.person.value = activeContactLoanFilter;

      const penDebt = getRelationNativeBalance(activeContactLoanFilter, activeContactLoanSide, 'PEN');
      const eurDebt = getRelationNativeBalance(activeContactLoanFilter, activeContactLoanSide, 'EUR');
      const usdDebt = getRelationNativeBalance(activeContactLoanFilter, activeContactLoanSide, 'USD');
      if (eurDebt <= 0.005 && penDebt > 0.005) form.currency.value = 'PEN';
      else if (eurDebt <= 0.005 && usdDebt > 0.005) form.currency.value = 'USD';
      else form.currency.value = 'EUR';

      if (activeContactLoanSide === 'receivable') {
        form.type.value = 'ME_PAGARON';
        if (title) title.innerText = `Registrar devolución · ${activeContactLoanFilter}`;
        if (subtitle) subtitle.innerText = 'El importe se descontará en la misma moneda en que te debe.';
      } else {
        form.type.value = 'YO_PAGUE';
        if (title) title.innerText = `Registrar pago · ${activeContactLoanFilter}`;
        if (subtitle) subtitle.innerText = 'El importe se descontará en la misma moneda en que tú debes.';
      }
      syncLoanModalRemainingHelper();
    }

    function getRelationNativeBalance(person, side, currency = 'EUR', excludeId = '') {
      const cents = buildLoanEpisodes(excludeId).episodes
        .filter(ep => ep.status !== 'settled'
          && normalizeLoanContact(ep.name) === normalizeLoanContact(person)
          && ep.side === side && ep.currency === currency)
        .reduce((sum,ep) => sum + Math.max(0, ep.balanceCents), 0);
      return Number((cents / 100).toFixed(2));
    }

    function syncLoanModalRemainingHelper() {
      const form = document.getElementById('form-loan');
      const btnFill = document.getElementById('btn-fill-remaining-debt');
      if (!form || !btnFill) return;

      const person = (form.person?.value || '').trim();
      const type = form.type?.value || 'YO_PRESTE';
      const currency = form.currency?.value || 'EUR';
      const editId = form.editId?.value?.trim() || '';
      const side = type === 'ME_PAGARON' ? 'receivable' : (type === 'YO_PAGUE' ? 'payable' : null);

      if (!person || !side) {
        btnFill.classList.add('hidden');
        return;
      }

      const remaining = getRelationNativeBalance(person, side, currency, editId);
      if (remaining > 0.005) {
        const fmt = currency === 'PEN' ? formatPEN(remaining) : (currency === 'USD' ? formatUSD(remaining) : formatEUR(remaining));
        btnFill.innerText = `Saldar todo (${fmt})`;
        btnFill.dataset.remainingAmount = String(Number(remaining.toFixed(2)));
        btnFill.classList.remove('hidden');
      } else {
        btnFill.classList.add('hidden');
      }
    }

    function fillRemainingDebtInLoanModal() {
      const form = document.getElementById('form-loan');
      const btnFill = document.getElementById('btn-fill-remaining-debt');
      if (!form || !btnFill) return;
      const val = parseFloat(btnFill.dataset.remainingAmount || '0');
      if (val > 0) {
        form.amount.value = val.toFixed(2);
        if (!form.notes.value.trim()) {
          form.notes.value = 'Liquidación total de deuda';
        }
      }
    }

    async function settleCurrentRelationDebt() {
      if (!activeContactLoanFilter || activeContactLoanFilter === 'ALL' || !['receivable', 'payable'].includes(activeContactLoanSide)) {
        return;
      }
      await quickSettlePersonRelation(activeContactLoanFilter, activeContactLoanSide);
    }

    async function quickSettlePersonRelation(personName, side) {
      const person = String(personName || '').trim();
      if (!person || !['receivable', 'payable'].includes(side)) return;

      const curEur = getRelationNativeBalance(person, side, 'EUR');
      const curPen = getRelationNativeBalance(person, side, 'PEN');
      const curUsd = getRelationNativeBalance(person, side, 'USD');

      const pendingItems = [];
      if (curEur > 0.005) pendingItems.push({ currency: 'EUR', amount: Number(curEur.toFixed(2)), label: formatEUR(curEur) });
      if (curPen > 0.005) pendingItems.push({ currency: 'PEN', amount: Number(curPen.toFixed(2)), label: formatPEN(curPen) });
      if (curUsd > 0.005) pendingItems.push({ currency: 'USD', amount: Number(curUsd.toFixed(2)), label: formatUSD(curUsd) });

      if (pendingItems.length === 0) {
        showToast('Sin deuda pendiente', `${person} no tiene saldo pendiente en esta relación.`, false);
        return;
      }

      const isReceivable = side === 'receivable';
      const categoryLabel = isReceivable ? 'Me devolvió' : 'Le pagué';
      const flowType = isReceivable ? 'ME_PAGARON' : 'YO_PAGUE';
      const summaryText = pendingItems.map(x => x.label).join(' + ');

      const todayStr = getLocalDateISO(new Date());
      const settleBtn = document.getElementById('btn-settle-full-debt');
      if (settleBtn) settleBtn.disabled = true;

      try {
        const payloads = pendingItems.map((item, idx) => ({
          id: `p_${Date.now()}_${idx}`,
          fecha: todayStr,
          persona: person,
          asunto: 'Liquidación total de deuda',
          categoria: categoryLabel,
          moneda: item.currency,
          monto: item.amount
        }));

        if (supabaseClient) {
          const { error } = await supabaseClient.from('prestamos').insert(payloads);
          if (error) throw error;
        } else {
          payloads.forEach(p => {
            state.loans.unshift({
              id: p.id,
              date: p.fecha,
              person: p.persona,
              notes: p.asunto,
              type: flowType,
              currency: p.moneda,
              amount: p.monto,
              lockedRate: 1
            });
          });
        }

        await syncAllFromCloud();
        showToast('Deuda liquidada', `${person}: ${summaryText} saldado correctamente.`, true);
        document.dispatchEvent(new CustomEvent('ledger:debt-settled', { detail: { person, side } }));
      } catch (err) {
        console.error('Error liquidando deuda:', err);
        showToast('No se pudo liquidar', err?.message || 'Supabase rechazó la operación.', false);
      } finally {
        if (settleBtn) settleBtn.disabled = false;
      }
    }

    async function handleSaveLoan(e) {
      e.preventDefault();
      const form = e.target;
      const editId = form.editId?.value?.trim() || '';
      const btn = document.getElementById('btn-save-loan-submit');
      const btnLabel = document.getElementById('btn-save-loan-label');

      __lockTodayOpeningBaseline();
      if (btn) {
        btn.classList.add('opacity-75');
        btn.disabled = true;
      }
      if (btnLabel) btnLabel.innerText = 'Guardando...';

      try {
        const catMap = {
          'YO_PRESTE': 'Le presté',
          'ME_PAGARON': 'Me devolvió',
          'ME_PRESTARON': 'Me prestó',
          'YO_PAGUE': 'Le pagué'
        };

        const currency = form.currency.value || 'EUR';
        const fmtCurr = (val) => currency === 'PEN' ? formatPEN(val) : (currency === 'USD' ? formatUSD(val) : formatEUR(val));

        const loanObj = {
          fecha: form.date.value,
          persona: form.person.value.trim(),
          asunto: form.notes.value.trim() || 'Préstamo',
          categoria: catMap[form.type.value] || 'Yo presté',
          moneda: currency,
          monto: parseFloat(form.amount.value) || 0
        };

        if (!loanObj.persona || loanObj.monto <= 0) {
          throw new Error('Completa la persona y un monto válido.');
        }
        // Si una persona ya existe (incluso con el préstamo cerrado), reutiliza su nombre.
        const knownPerson = (state.loans || []).find(row => normalizeLoanContact(row.person) === normalizeLoanContact(loanObj.persona));
        if (knownPerson) loanObj.persona = knownPerson.person;
        if (form.type.value === 'ME_PAGARON' || form.type.value === 'YO_PAGUE') {
          const side = form.type.value === 'ME_PAGARON' ? 'receivable' : 'payable';
          const pending = getRelationNativeBalance(loanObj.persona, side, currency, editId);
          if (pending <= 0.005) throw new Error('No existe una deuda activa en esta moneda. Crea un préstamo nuevo en lugar de reabrir uno ya saldado.');
          if (loanObj.monto > pending + 0.005) {
            throw new Error(`El pago (${fmtCurr(loanObj.monto)}) supera lo pendiente (${fmtCurr(pending)}).`);
          }
        }

        if (supabaseClient) {
          if (editId) {
            const { error } = await supabaseClient
              .from('prestamos')
              .update(loanObj)
              .eq('id', editId);
            if (error) throw error;
          } else {
            const { error } = await supabaseClient
              .from('prestamos')
              .insert({
                id: 'p_' + Date.now(),
                ...loanObj
              });
            if (error) throw error;
          }
        } else {
          if (editId) {
            const idx = (state.loans || []).findIndex(item => String(item.id) === String(editId));
            if (idx >= 0) {
              state.loans[idx] = {
                ...state.loans[idx],
                id: editId,
                date: loanObj.fecha,
                person: loanObj.persona,
                notes: loanObj.asunto,
                type: form.type.value,
                currency: loanObj.moneda,
                amount: loanObj.monto,
                lockedRate: 1
              };
            }
          } else {
            state.loans.unshift({
              id: 'p_' + Date.now(),
              date: loanObj.fecha,
              person: loanObj.persona,
              notes: loanObj.asunto,
              type: form.type.value,
              currency: loanObj.moneda,
              amount: loanObj.monto,
              lockedRate: 1
            });
          }
        }

        await syncAllFromCloud();

        form.reset();
        if (document.getElementById('loan-edit-id')) document.getElementById('loan-edit-id').value = '';
        closeModal('modal-add-loan');

        showToast(
          editId ? 'Movimiento actualizado' : 'Préstamo guardado',
          editId
            ? `${loanObj.persona}: los datos fueron corregidos correctamente.`
            : `${loanObj.persona}: ${fmtCurr(loanObj.monto)} registrado en ${loanObj.moneda}`,
          true
        );
      } catch (err) {
        console.error('Error guardando préstamo:', err);
        showToast('No se pudo guardar', err?.message || 'Supabase devolvió un error al guardar el movimiento.', false);
      } finally {
        if (btn) {
          btn.classList.remove('opacity-75');
          btn.disabled = false;
        }
        if (btnLabel) {
          btnLabel.innerText = editId ? 'Guardar cambios' : 'Guardar Movimiento';
        }
      }
    }

    async function deleteLoan(id) {
      const loan = (state.loans || []).find(item => String(item.id) === String(id));
      if (!loan) return;

      try {
        if (supabaseClient) {
          const { error } = await supabaseClient.from('prestamos').delete().eq('id', id);
          if (error) throw error;
        } else {
          state.loans = (state.loans || []).filter(item => String(item.id) !== String(id));
        }

        await syncAllFromCloud();
        showToast('Movimiento eliminado', 'El préstamo fue eliminado y los totales se actualizaron.', true);
      } catch (err) {
        console.error('Error eliminando préstamo:', err);
        showToast('No se pudo eliminar', err?.message || 'Supabase devolvió un error.', false);
      }
    }

    function applyThemeMode(isDark) {
      if (typeof renderCapitalEvolutionSparkline === 'function') {
        requestAnimationFrame(() => renderCapitalEvolutionSparkline(calculateLiveCapitalTotal()));
      }
      const root = document.documentElement;
      root.classList.toggle('dark', isDark);
      root.dataset.themeMode = isDark ? 'dark' : 'light';
      try { localStorage.setItem('CAPITAL_LEDGER_THEME', isDark ? 'dark' : 'light'); } catch (e) {}

      // Actualiza solo el icono del tema. Recrear todos los iconos Lucide en cada cambio
      // producía parpadeos y pequeñas pausas en toda la interfaz.
      const icon = document.getElementById('theme-icon');
      if (icon) {
        const className = icon.getAttribute('class') || 'w-4 h-4';
        const shape = isDark
          ? '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path>'
          : '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6.5 6.5 0 0 0 8.268 8.268c.344-.215.825-.003.803.401"></path>';
        icon.outerHTML = `<svg id="theme-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${className}" aria-hidden="true">${shape}</svg>`;
      }
      const lightButton = document.getElementById('theme-option-light');
      const darkButton = document.getElementById('theme-option-dark');
      if (lightButton) lightButton.setAttribute('aria-pressed', String(!isDark));
      if (darkButton) darkButton.setAttribute('aria-pressed', String(isDark));
      const themeColor = document.querySelector('meta[name="theme-color"][data-dynamic-theme]');
      if (themeColor) themeColor.setAttribute('content', isDark ? '#0b1018' : '#f5f7fb');
    }

    function setThemeMode(mode) {
      const root = document.documentElement;
      const isDark = mode === 'dark';
      const alreadyThere = root.classList.contains('dark') === isDark;
      if (alreadyThere) {
        applyThemeMode(isDark);
        return;
      }

      const update = () => {
        root.classList.add('theme-switching');
        applyThemeMode(isDark);
      };

      // Un solo cross-fade del lienzo completo evita que cada tarjeta, texto e icono
      // haga una transición distinta. En navegadores antiguos usamos un cambio limpio.
      if (typeof document.startViewTransition === 'function') {
        try {
          const transition = document.startViewTransition(update);
          transition.finished.then(() => root.classList.remove('theme-switching'), () => root.classList.remove('theme-switching'));
          return;
        } catch (e) { /* continúa con el modo compatible */ }
      }
      update();
      window.setTimeout(() => root.classList.remove('theme-switching'), 90);
    }

    function toggleDarkMode() {
      setThemeMode(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
    }

    function syncThemeControls() {
      applyThemeMode(document.documentElement.classList.contains('dark'));
    }

    function exportBackupJSON() {
      const str = JSON.stringify(state, null, 2);
      const blob = new Blob([str], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Capital_Ledger_Supabase_Backup_${getLocalDateISO(new Date())}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    let sheetJsLoadPromise = null;
    async function ensureSheetJS() {
      if (window.XLSX) return window.XLSX;
      if (!sheetJsLoadPromise) sheetJsLoadPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
        script.async = true;
        script.onload = () => window.XLSX ? resolve(window.XLSX) : reject(new Error('SheetJS no se inicializó.'));
        script.onerror = () => { sheetJsLoadPromise = null; reject(new Error('No se pudo cargar el importador Excel. Comprueba tu conexión.')); };
        document.head.appendChild(script);
      });
      return sheetJsLoadPromise;
    }

    async function handleExcelFileUpload(event) {
      try { await ensureSheetJS(); }
      catch (err) { showToast('Importador no disponible', err.message || 'Conéctate a internet e inténtalo de nuevo.', false); event.target.value = ''; return; }

      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async function(e) {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array', cellDates: true });

          if (workbook.SheetNames.includes('PRESTAMOS')) {
            const wsPrest = workbook.Sheets['PRESTAMOS'];
            const jsonPrest = XLSX.utils.sheet_to_json(wsPrest, { header: 1, defval: null });
            for (let r = 6; r < jsonPrest.length; r++) {
              const row = jsonPrest[r];
              if (!row || !row[0] || !row[1] || row[5] === null) continue;
              let fechaVal = row[0] instanceof Date ? getLocalDateISO(row[0]) : String(row[0]).split(' ')[0];
              const persona = String(row[1]).trim();
              const asunto = row[2] ? String(row[2]).trim() : 'Préstamo';
              let categoria = row[3] ? String(row[3]).trim() : 'Yo presté';
              const moneda = row[4] ? String(row[4]).trim().toUpperCase() : 'EUR';
              const monto = parseFloat(row[5]) || 0;

              if (supabaseClient) {
                const { error: pErr } = await supabaseClient.from('prestamos').upsert({
                  id: `p_mig_${r}`,
                  fecha: fechaVal,
                  persona: persona,
                  asunto: asunto,
                  categoria: categoria,
                  moneda: moneda,
                  monto: monto
                });
                if (pErr) throw pErr;
              }
            }
          }

          if (workbook.SheetNames.includes('PERSONAL')) {
            const wsPers = workbook.Sheets['PERSONAL'];
            const jsonPers = XLSX.utils.sheet_to_json(wsPers, { header: 1, defval: null });
            for (let r = 8; r < jsonPers.length; r++) {
              const row = jsonPers[r];
              if (!row || !row[0] || row[1] === null) continue;
              let fechaVal = row[0] instanceof Date ? getLocalDateISO(row[0]) : String(row[0]).split(' ')[0];
              const gasto = parseFloat(row[1]) || 0;
              const concepto = row[2] ? String(row[2]).trim() : 'Gasto personal';
              const banco = row[3] ? String(row[3]).trim() : 'N26';

              if (supabaseClient) {
                const { error: gErr } = await supabaseClient.from('gastos').upsert({
                  id: `g_mig_${r}`,
                  fecha: fechaVal,
                  monto: gasto,
                  concepto: concepto,
                  banco: banco
                });
                if (gErr) throw gErr;
              }
            }
          }

          if (workbook.SheetNames.includes('AIRTM')) {
            const wsAirtm = workbook.Sheets['AIRTM'];
            const jsonAirtm = XLSX.utils.sheet_to_json(wsAirtm, { header: 1, defval: null });
            let latestImported = null;
            for (let r = 7; r < jsonAirtm.length; r++) {
              const row = jsonAirtm[r];
              if (!row || (!row[0] && row[1] === null)) continue;
              let ts = row[0];
              if (ts instanceof Date) {
                const pad = (n) => String(n).padStart(2, '0');
                ts = `${ts.getFullYear()}-${pad(ts.getMonth() + 1)}-${pad(ts.getDate())} ${pad(ts.getHours())}:${pad(ts.getMinutes())}:${pad(ts.getSeconds())}`;
              } else if (ts) {
                ts = String(ts).trim();
              } else continue;

              const airtm = parseFloat(row[1]) || 0;
              const n26 = parseFloat(row[2]) || 0;
              const openbank = Number(state.bancos?.Openbank || 0);
              const bbva = parseFloat(row[3]) || 0;
              const imagin = parseFloat(row[4]) || 0;
              const santan = parseFloat(row[5]) || 0;
              const bunq = parseFloat(row[6]) || 0;
              const trade = parseFloat(row[7]) || 0;
              const wise = parseFloat(row[8]) || 0;
              const ing = parseFloat(row[9]) || 0;
              const vivid = parseFloat(row[10]) || 0;
              const bcp = parseFloat(row[11]) || 0;
              const interbank = parseFloat(row[12]) || 0;
              const porCobrar = parseFloat(row[14]) || 0;
              const capTotal = parseFloat(row[16]) || 0;
              const profit = parseFloat(row[17]) || 0;
              const dif = parseFloat(row[35]) || 0;

              latestImported = {
                timestamp: ts,
                bancos: { Airtm: airtm, N26: n26, Openbank: openbank, BBVA: bbva, Imagin: imagin, Santander: santan, Bunq: bunq, Trade: trade, Wise: wise, ING: ing, Vivid: vivid, Sabadell: 0, Monzo: 0, BCP: bcp, Interbank: interbank },
                acciones: parseFloat(row[25]) || 0,
                capitalSolesMadre: parseFloat(row[27]) || 1365
              };

              if (supabaseClient) {
                const { error: upsertError } = await supabaseClient.from('arqueos').upsert({
                  id: `arq_mig_${r}`,
                  fecha: ts,
                  airtm, n26, openbank, bbva, imagin, santander: santan, bunq, trade, wise, ing, vivid, sabadell: 0, monzo: Number(state.bancos?.Monzo || 0), bcp, interbank,
                  por_cobrar: porCobrar,
                  deudas: 0,
                  suma: capTotal,
                  profit: profit,
                  acciones: parseFloat(row[25]) || 0,
                  capital_soles: parseFloat(row[27]) || 1365,
                  gasto_personal_dia: 0,
                  dif: dif
                });
                if (upsertError) throw upsertError;
              }
            }

            if (supabaseClient && latestImported) {
              const mainStateFromExcel = {
                bancos: {
                  ...latestImported.bancos,
                  Openbank: Number(state.bancos?.Openbank || 0)
                },
                acciones: latestImported.acciones,
                accionesLog: state.accionesLog || [],
                capitalSolesMadre: latestImported.capitalSolesMadre,
                capitalMadreLog: state.capitalMadreLog || [],
                personalBudget: state.personalBudget,
                cycleStartDay: state.cycleStartDay,
                cycleBudgets: state.cycleBudgets,
                personalFixedExpenses: state.personalFixedExpenses,
                fixedExpensesCycleState: state.fixedExpensesCycleState || {},
                bcp: state.bcp
              };
              const { error: configError } = await supabaseClient.from('app_config').upsert({
                key: 'main_state',
                value: mainStateFromExcel
              });
              if (configError) throw configError;
            }
          }

          await syncAllFromCloud(true);
          showToast('¡Excel Migrado a Supabase!', 'Todos los registros históricos están sincronizados.', true);
        } catch (err) {
          console.error(err);
          showToast('Error', 'No se pudo procesar el archivo Excel.', false);
        }
      };
      reader.readAsArrayBuffer(file);
    }

    document.getElementById('arqueo-search')?.addEventListener('input', (e) => {
      renderArqueoHistoryTable(e.target.value);
    });

    ['person', 'type', 'currency'].forEach(fieldName => {
      const field = document.querySelector(`#form-loan [name="${fieldName}"]`);
      if (field) {
        field.addEventListener('input', syncLoanModalRemainingHelper);
        field.addEventListener('change', syncLoanModalRemainingHelper);
      }
    });

    __onLedgerDOMReady(() => {
      syncThemeControls();
      installOfflineSupport();

      const themeIcon = document.getElementById('theme-icon');
      if (themeIcon) {
        themeIcon.setAttribute('data-lucide', document.documentElement.classList.contains('dark') ? 'sun' : 'moon');
      }

      const hydrateAndStart = () => {
        try {
          const cached = localStorage.getItem(LOCAL_STORAGE_BACKUP);
          if (cached) {
            state = JSON.parse(cached);
            if (state.bancos && state.bancos['Sabadell'] === undefined) state.bancos['Sabadell'] = 0.00;
            if (state.bancos && state.bancos['Monzo'] === undefined) state.bancos['Monzo'] = 0.00;
            if (state.bancos && state.bancos['Openbank'] === undefined) state.bancos['Openbank'] = 0.00;
            if (!state.fixedExpensesCycleState) state.fixedExpensesCycleState = {};
          }
        } catch (e) {}

        // Montaje en memoria de las 3 vistas solo tras superar ledgerAuthGate para evitar fugas pre-auth en DOM
        __ensureTodayOpeningBaseline();
        renderAirtmModule();
        try { renderPersonalModule(); } catch (e) {}
        refreshIcons();

        requestAnimationFrame(() => {
          try { renderLoansModule(); } catch (e) {}
          if ('requestIdleCallback' in window) {
            requestIdleCallback(preloadBankLogosIdle, { timeout: 800 });
          } else {
            setTimeout(preloadBankLogosIdle, 60);
          }
        });

        try { setupSupabaseRealtime(); } catch (e) { console.warn('Realtime inicial:', e); }
        try { fetchLiveFxRates().catch?.(e => console.warn('FX inicial:', e)); } catch (e) {}
        if (supabaseClient) {
          syncAllFromCloud().catch(e => console.warn('Sincronización inicial:', e));
        }
      };

      requestAnimationFrame(() => {
        setTimeout(() => ledgerAuthGate(hydrateAndStart), document.documentElement.classList.contains('ios-standalone') ? 220 : 40);
      });
    });


/* --- [inline-block-6] --- */
// Mobile UX: configure numeric keyboards without forcing scrollIntoView on every focus.
    // The old smooth-scroll handler repeatedly moved the page when switching between fields,
    // especially while the iOS keyboard was opening or closing.
    document.addEventListener('focusin', function (event) {
      const el = event.target;
      if (!el || el.tagName !== 'INPUT') return;
      if (el.type === 'number' && !el.hasAttribute('inputmode')) {
        el.setAttribute('inputmode', el.step && el.step !== '1' ? 'decimal' : 'numeric');
      }
    });


/* --- [inline-block-7] --- */
(function initCupertinoProMotionV11() {
    // 1. Subtle iOS Haptic Engine
    window.triggerHaptic = function(style = 'light') {
      try {
        if (!navigator.vibrate) return;
        if (style === 'light') navigator.vibrate(8);
        else if (style === 'selection') navigator.vibrate(5);
        else if (style === 'success') navigator.vibrate([10, 35, 16]);
      } catch (e) {}
    };

    document.addEventListener('touchstart', function(e) {
      const btn = e.target.closest('button, .ios-tap, .expense-cat-block, .vault-bank-card, .personal-category-row');
      if (btn) window.triggerHaptic('selection');
    }, { passive: true });

    // 2. Ultra-Fluid Instant Tab Switching (No main-thread blocking during animation)
    const TAB_ORDER = ['airtm', 'personal', 'prestamos'];
    let lastTabIndex = 0;
    const origSwitchTab = window.switchTab;
    if (typeof origSwitchTab === 'function') {
      window.switchTab = function(tabId) {
        if (activeTabId === tabId) return;
        const nextIndex = TAB_ORDER.indexOf(tabId);
        const dirClass = nextIndex >= lastTabIndex ? 'tab-enter-right' : 'tab-enter-left';
        lastTabIndex = nextIndex >= 0 ? nextIndex : 0;
        window.triggerHaptic('light');

        const nextView = document.getElementById(`view-${tabId}`);
        if (nextView) {
          nextView.classList.remove('view-native-enter', 'tab-enter-right', 'tab-enter-left');
        }
        origSwitchTab(tabId);
        if (nextView) {
          nextView.classList.add(dirClass);
        }
      };
    }

    // 3. Pure Non-Interactive Animated Hero Sparkline
    window.renderCapitalEvolutionSparkline = function(liveCapital) {
      const svg = document.getElementById('capital-evolution-svg');
      const pill = document.getElementById('capital-evolution-pill');
      const rangeLabel = document.getElementById('capital-evolution-range-label');
      if (!svg) return;

      // Remove any leftover scrub tooltip if present
      document.querySelectorAll('.sparkline-scrub-tooltip').forEach(el => el.remove());

      const sorted = [...(state.arqueoHistory || [])]
        .filter(item => Number.isFinite(Number(item.capitalTotal)))
        .sort((a, b) => String(a.timestamp || '').localeCompare(String(b.timestamp || '')));

      const byDate = new Map();
      sorted.forEach(item => {
        const d = getArqueoDateOnly(item.timestamp);
        if (d) byDate.set(d, { date: d, value: Number(item.capitalTotal || 0) });
      });

      let points = Array.from(byDate.values()).slice(-28);
      const todayIso = getLocalDateISO(new Date());
      if (Number.isFinite(Number(liveCapital)) && Number(liveCapital) > 0) {
        if (points.length && points[points.length - 1].date === todayIso) {
          points[points.length - 1].value = Number(liveCapital);
        } else {
          points.push({ date: todayIso, value: Number(liveCapital) });
        }
      }

      if (points.length < 2) {
        const base = Number(liveCapital || 0);
        points = [
          { date: todayIso, value: base * 0.985 },
          { date: todayIso, value: base }
        ];
      }

      const values = points.map(p => p.value);
      const firstVal = values[0] || 0;
      const lastVal = values[values.length - 1] || 0;
      const delta = lastVal - firstVal;
      const pct = firstVal > 0 ? (delta / firstVal) * 100 : 0;
      const isPositive = delta >= -0.005;

      const strokeColor = isPositive ? '#34C759' : '#FF9500';
      const accentSecondary = isPositive ? '#007AFF' : '#FF3B30';
      const minVal = Math.min(...values);
      const maxVal = Math.max(...values);
      const span = Math.max(maxVal - minVal, Math.max(lastVal * 0.02, 10));

      const width = 640;
      const height = 160;
      const topPad = 16;
      const bottomPad = 14;
      const leftPad = 14;
      const rightPad = 20;
      const usableW = width - leftPad - rightPad;
      const usableH = height - topPad - bottomPad;

      const coords = points.map((p, idx) => {
        const x = leftPad + (idx / Math.max(1, points.length - 1)) * usableW;
        const norm = (p.value - minVal) / span;
        const y = topPad + (1 - norm) * usableH;
        return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), value: p.value, date: p.date };
      });

      let dPath = `M ${coords[0].x} ${coords[0].y}`;
      for (let i = 0; i < coords.length - 1; i++) {
        const p0 = coords[i === 0 ? 0 : i - 1];
        const p1 = coords[i];
        const p2 = coords[i + 1];
        const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1];
        const cp1x = Number((p1.x + (p2.x - p0.x) / 6).toFixed(1));
        const cp1y = Number((p1.y + (p2.y - p0.y) / 6).toFixed(1));
        const cp2x = Number((p2.x - (p3.x - p1.x) / 6).toFixed(1));
        const cp2y = Number((p2.y - (p3.y - p1.y) / 6).toFixed(1));
        dPath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
      }

      const lastPt = coords[coords.length - 1];
      const areaPath = `${dPath} L ${lastPt.x} ${height} L ${coords[0].x} ${height} Z`;

      svg.innerHTML = `
        <defs>
          <linearGradient id="capitalSparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.34" />
            <stop offset="55%" stop-color="${accentSecondary}" stop-opacity="0.11" />
            <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="capitalLineFade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${accentSecondary}" stop-opacity="0.42" />
            <stop offset="38%" stop-color="${strokeColor}" stop-opacity="0.86" />
            <stop offset="100%" stop-color="${strokeColor}" stop-opacity="1" />
          </linearGradient>
        </defs>
        <line x1="${leftPad}" y1="${lastPt.y}" x2="${width - rightPad}" y2="${lastPt.y}" stroke="${strokeColor}" stroke-opacity="0.16" stroke-dasharray="3 5" stroke-width="1" />
        <path d="${areaPath}" fill="url(#capitalSparkGrad)" />
        <path d="${dPath}" fill="none" stroke="${strokeColor}" stroke-opacity="0.22" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" class="sparkline-glow-line" />
        <path d="${dPath}" fill="none" stroke="url(#capitalLineFade)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" class="sparkline-path-line" pathLength="1" />
        <path d="${dPath}" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="sparkline-energy-beam" pathLength="1" style="color: ${strokeColor}" />
        <circle cx="${lastPt.x}" cy="${lastPt.y}" r="8" fill="${strokeColor}" fill-opacity="0.28" class="sparkline-radar-ring" />
        <circle cx="${lastPt.x}" cy="${lastPt.y}" r="4.5" fill="${strokeColor}" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="1.6" class="sparkline-dot-pulse" />
      `;

      if (pill) {
        if (points.length >= 2 && Math.abs(delta) >= 0.01) {
          pill.classList.remove('hidden');
          pill.className = `inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono font-bold border ${
            isPositive
              ? 'bg-apple-green/12 text-apple-green border-apple-green/25'
              : 'bg-apple-orange/12 text-apple-orange border-apple-orange/25'
          }`;
          pill.innerHTML = `${isPositive ? '▲' : '▼'} ${isPositive ? '+' : ''}${formatEUR(delta)} (${isPositive ? '+' : ''}${pct.toFixed(1)}%)`;
        } else {
          pill.classList.add('hidden');
        }
      }

      if (rangeLabel) {
        rangeLabel.innerText = points.length > 2 ? `Evolución últimos ${points.length} cierres` : '';
      }
    };

    // Initial trigger (sparkline only; Personal insights already rendered once by memoized boot)
    requestAnimationFrame(() => {
      try {
        if (typeof calculateLiveCapitalTotal === 'function') {
          window.renderCapitalEvolutionSparkline(calculateLiveCapitalTotal());
        }
      } catch (e) {}
    });
  })();


/* --- [v11-logic-upgrade] --- */
(function() {
  const AIRTM_META_KEY = 'CAPITAL_LEDGER_AIRTM_USDC_META_V1';

  function loadAirtmMeta() {
    try {
      const raw = localStorage.getItem(AIRTM_META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return { usdc: 0, rateUsdcPerEur: 0, rateEurPerUsdc: 0, updatedAt: '' };
  }

  function saveAirtmMeta(meta) {
    state.airtmUsdcMeta = meta;
    try {
      localStorage.setItem(AIRTM_META_KEY, JSON.stringify(meta));
    } catch (e) {}
  }

  state.airtmUsdcMeta = state.airtmUsdcMeta || loadAirtmMeta();

  // 1. Panel minimalista y directo de USDC dentro de #modal-quick-balance (sin textos largos)
  function ensureAirtmUsdcPanel() {
    const hero = document.getElementById('bank-editor-hero');
    if (!hero) return;
    let panel = document.getElementById('airtm-usdc-panel');
    if (panel) return;

    panel = document.createElement('div');
    panel.id = 'airtm-usdc-panel';
    panel.className = 'hidden';
    panel.innerHTML = `
      <div class="flex items-center gap-2.5 flex-1 min-w-0">
        <span class="px-2.5 py-1 rounded-xl bg-apple-green/20 text-apple-green text-[11px] font-black font-mono shrink-0 tracking-tight">USDC</span>
        <input id="airtm-usdc-input" type="text" inputmode="decimal" autocomplete="off" placeholder="Saldo en USDC..."
               class="w-full bg-transparent text-base font-extrabold font-mono text-apple-gray-900 dark:text-white placeholder-apple-gray-400/70 focus:outline-none">
      </div>
      <div class="text-right font-mono shrink-0 pl-3 border-l border-apple-green/25 flex items-center">
        <span id="airtm-usdc-rate-badge" class="block text-xs font-black text-apple-green leading-tight whitespace-nowrap">1 USDC = — €</span>
      </div>
    `;
    hero.insertAdjacentElement('afterend', panel);
  }

  function updateAirtmUsdcCalculation() {
    const eurInput = document.getElementById('bank-interactive-input');
    const usdcInput = document.getElementById('airtm-usdc-input');
    const badge = document.getElementById('airtm-usdc-rate-badge');
    const invDetail = document.getElementById('airtm-usdc-inverse-detail');
    if (!eurInput || !usdcInput) return;

    const eur = parseLocaleNumber(eurInput.value);
    const usdc = parseLocaleNumber(usdcInput.value);

    if (eur > 0 && usdc > 0) {
      const eurPerUsdc = eur / usdc;
      if (badge) badge.textContent = `1 USDC = ${eurPerUsdc.toFixed(3)} €`;
    } else {
      if (badge) badge.textContent = '1 USDC = — €';
    }
  }

  function refreshAirtmSubtitleDisplay() {
    const meta = state.airtmUsdcMeta || loadAirtmMeta();
    const eurRate = meta && meta.rateEurPerUsdc > 0
      ? Number(meta.rateEurPerUsdc)
      : (meta && meta.usdc > 0 && meta.eurSnapshot > 0 ? Number(meta.eurSnapshot) / Number(meta.usdc) : 0);
    const shareAirtm = document.getElementById('stat-airtm-share');
    if (shareAirtm && meta && meta.usdc > 0 && eurRate > 0) {
      shareAirtm.textContent = `${meta.usdc.toFixed(2)} USDC · 1 USDC = ${eurRate.toFixed(3)} €`;
    }
    // Eliminar cualquier chip inferior en la bóveda de Airtm para mantener las 15 tarjetas con idéntica altura
    document.querySelectorAll('#bank-cards-grid .airtm-usdc-chip').forEach(el => el.remove());
  }

  const origRenderAirtmModule = window.renderAirtmModule;
  if (typeof origRenderAirtmModule === 'function') {
    window.renderAirtmModule = function() {
      const res = origRenderAirtmModule.apply(this, arguments);
      refreshAirtmSubtitleDisplay();
      return res;
    };
  }

  const origSaveGlobalConfig = window.saveGlobalConfigToCloud;
  if (typeof origSaveGlobalConfig === 'function') {
    window.saveGlobalConfigToCloud = async function() {
      await origSaveGlobalConfig.apply(this, arguments);
      try {
        if (supabaseClient && state.airtmUsdcMeta) {
          const { error: metaErr } = await supabaseClient.from('app_config').upsert({
            key: 'airtm_usdc_meta',
            value: state.airtmUsdcMeta
          });
          if (metaErr) console.warn('No se pudo guardar airtm_usdc_meta:', metaErr);
        }
      } catch (e) {
        console.warn('Error guardando airtm_usdc_meta:', e);
      }
    };
  }

  const origSyncAll = window.syncAllFromCloud;
  if (typeof origSyncAll === 'function') {
    window.syncAllFromCloud = async function() {
      const res = await origSyncAll.apply(this, arguments);
      try {
        if (state.airtmUsdcMeta && typeof state.airtmUsdcMeta === 'object') {
          saveAirtmMeta(state.airtmUsdcMeta);
          refreshAirtmSubtitleDisplay();
        }
      } catch (e) {
        console.warn('Error refrescando airtm_usdc_meta:', e);
      }
      return res;
    };
  }

  const origOpenModal = window.openModal;
  if (typeof origOpenModal === 'function') {
    window.openModal = function(id) {
      ensureAirtmUsdcPanel();
      origOpenModal.apply(this, arguments);
      if (id === 'modal-quick-balance') {
        const selected = state.quickBalanceBank || 'Airtm';
        const panel = document.getElementById('airtm-usdc-panel');
        const usdcInput = document.getElementById('airtm-usdc-input');
        const eurInput = document.getElementById('bank-interactive-input');
        if (panel) {
          if (selected === 'Airtm') {
            panel.classList.remove('hidden');
            const meta = state.airtmUsdcMeta || loadAirtmMeta();
            if (usdcInput) {
              usdcInput.value = meta && meta.usdc > 0 ? Number(meta.usdc).toFixed(2) : '';
              usdcInput.oninput = updateAirtmUsdcCalculation;
            }
            if (eurInput) {
              const prevHandler = eurInput.oninput;
              eurInput.oninput = function(ev) {
                if (typeof prevHandler === 'function') prevHandler.call(this, ev);
                updateAirtmUsdcCalculation();
              };
            }
            updateAirtmUsdcCalculation();
          } else {
            panel.classList.add('hidden');
          }
        }
      }
      if (id === 'modal-add-loan') {
        syncModernLoanUI();
      }
    };
  }

  const origHandleSaveBanks = window.handleSaveBanks;
  if (typeof origHandleSaveBanks === 'function') {
    window.handleSaveBanks = async function(e) {
      const selected = state.quickBalanceBank;
      const eurInput = document.getElementById('bank-interactive-input');
      const usdcInput = document.getElementById('airtm-usdc-input');
      if (selected === 'Airtm' && eurInput && usdcInput) {
        const eur = parseLocaleNumber(eurInput.value);
        const usdc = parseLocaleNumber(usdcInput.value);
        if (usdc > 0 && eur > 0) {
          saveAirtmMeta({
            usdc: Number(usdc.toFixed(2)),
            eurSnapshot: Number(eur.toFixed(2)),
            rateUsdcPerEur: Number((usdc / eur).toFixed(6)),
            rateEurPerUsdc: Number((eur / usdc).toFixed(6)),
            updatedAt: new Date().toISOString()
          });
        } else if (usdc === 0) {
          saveAirtmMeta({ usdc: 0, rateUsdcPerEur: 0, rateEurPerUsdc: 0, updatedAt: new Date().toISOString() });
        }
      }
      const res = await origHandleSaveBanks.apply(this, arguments);
      refreshAirtmSubtitleDisplay();
      return res;
    };
  }

  // 2. Modernizar el Modal de Préstamos (#modal-add-loan)
  function upgradeLoanModalDOM() {
    const form = document.getElementById('form-loan');
    if (!form || form.dataset.upgradedV10 === '1') return;
    form.dataset.upgradedV10 = '1';

    form.innerHTML = `
      <input type="hidden" name="editId" id="loan-edit-id" value="">
      <select name="type" id="loan-hidden-type" class="hidden">
        <option value="YO_PRESTE">YO_PRESTE</option>
        <option value="ME_PAGARON">ME_PAGARON</option>
        <option value="ME_PRESTARON">ME_PRESTARON</option>
        <option value="YO_PAGUE">YO_PAGUE</option>
      </select>
      <select name="currency" id="loan-hidden-currency" class="hidden">
        <option value="EUR">EUR</option>
        <option value="PEN">PEN</option>
        <option value="USD">USD</option>
      </select>

      <div>
        <label class="block text-xs font-semibold text-apple-gray-500 mb-1.5">Persona / Contacto</label>
        <input type="text" required name="person" list="contacts-datalist" placeholder="Nombre de la persona..."
               class="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl bg-apple-gray-100 dark:bg-apple-gray-800 border border-apple-gray-300 dark:border-apple-gray-700 focus:outline-none focus:border-apple-blue">
        <datalist id="contacts-datalist">
          <option value="Amor"><option value="Kily"><option value="Madre"><option value="Coco">
          <option value="Denis"><option value="Tata"><option value="Onel"><option value="UNIVERSIDAD">
          <option value="Lesly"><option value="emely"><option value="PayPal">
        </datalist>
      </div>

      <div>
        <label class="block text-xs font-semibold text-apple-gray-500 mb-1.5">Tipo de Flujo</label>
        <div class="grid grid-cols-2 gap-2" id="loan-flow-cards-grid">
          <button type="button" data-flow="YO_PRESTE" class="loan-flow-card is-active">
            <i data-lucide="arrow-up-right" class="w-4 h-4 shrink-0 text-apple-orange"></i>
            <div class="min-w-0">
              <span class="text-xs font-bold block leading-tight">Le presté (+)</span>
              <span class="text-[9px] text-apple-gray-400 block truncate">Aumenta lo que me debe</span>
            </div>
          </button>
          <button type="button" data-flow="ME_PAGARON" class="loan-flow-card">
            <i data-lucide="arrow-down-left" class="w-4 h-4 shrink-0 text-apple-green"></i>
            <div class="min-w-0">
              <span class="text-xs font-bold block leading-tight">Me devolvió (-)</span>
              <span class="text-[9px] text-apple-gray-400 block truncate">Reduce lo que me debe</span>
            </div>
          </button>
          <button type="button" data-flow="ME_PRESTARON" class="loan-flow-card">
            <i data-lucide="plus-circle" class="w-4 h-4 shrink-0 text-apple-purple"></i>
            <div class="min-w-0">
              <span class="text-xs font-bold block leading-tight">Me prestó (+)</span>
              <span class="text-[9px] text-apple-gray-400 block truncate">Aumenta lo que le debo</span>
            </div>
          </button>
          <button type="button" data-flow="YO_PAGUE" class="loan-flow-card">
            <i data-lucide="check-circle-2" class="w-4 h-4 shrink-0 text-apple-blue"></i>
            <div class="min-w-0">
              <span class="text-xs font-bold block leading-tight">Le pagué (-)</span>
              <span class="text-[9px] text-apple-gray-400 block truncate">Reduce lo que le debo</span>
            </div>
          </button>
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-apple-gray-500 mb-1.5">Moneda de la Operación</label>
        <div class="flex items-center gap-2" id="loan-currency-pills-group">
          <button type="button" data-curr="EUR" class="loan-currency-pill is-active">€ EUR</button>
          <button type="button" data-curr="PEN" class="loan-currency-pill">S/. PEN</button>
          <button type="button" data-curr="USD" class="loan-currency-pill">$ USD</button>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2.5">
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="block text-xs font-semibold text-apple-gray-500">Monto</label>
            <button type="button" id="btn-fill-remaining-debt" onclick="fillRemainingDebtInLoanModal()" class="hidden text-[10px] font-bold text-apple-green hover:underline">
              Saldar todo
            </button>
          </div>
          <input type="number" step="0.01" required name="amount" placeholder="0.00" inputmode="decimal"
                 class="w-full px-3 py-2 text-lg font-bold font-mono rounded-xl bg-apple-gray-100 dark:bg-apple-gray-800 border border-apple-gray-300 dark:border-apple-gray-700 focus:outline-none focus:border-apple-blue">
        </div>
        <div>
          <label class="block text-xs font-semibold text-apple-gray-500 mb-1">Fecha</label>
          <input type="date" required name="date" id="input-loan-date"
                 class="w-full px-2.5 py-2 text-xs font-semibold rounded-xl bg-apple-gray-100 dark:bg-apple-gray-800 border border-apple-gray-300 dark:border-apple-gray-700 focus:outline-none">
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-apple-gray-500 mb-1">Detalle / Motivo</label>
        <input type="text" name="notes" placeholder="Ej: Adelanto, compras, transferencia..."
               class="w-full px-3 py-2 text-xs rounded-xl bg-apple-gray-100 dark:bg-apple-gray-800 border border-apple-gray-300 dark:border-apple-gray-700 focus:outline-none">
      </div>

      <div class="pt-3 border-t border-apple-gray-200/50 dark:border-apple-gray-700/50 flex justify-end gap-2.5">
        <button type="button" onclick="closeModal('modal-add-loan')" class="px-4 py-2 rounded-xl text-xs font-semibold text-apple-gray-500">
          Cancelar
        </button>
        <button type="submit" id="btn-save-loan-submit" class="ios-tap px-5 py-2.5 rounded-xl text-xs font-bold bg-apple-blue text-white shadow-ios-sm flex items-center gap-1.5">
          <span id="btn-save-loan-label">Guardar Movimiento</span>
        </button>
      </div>
    `;

    form.querySelectorAll('.loan-flow-card').forEach(btn => {
      btn.addEventListener('click', () => {
        form.type.value = btn.dataset.flow;
        syncModernLoanUI();
        if (typeof syncLoanModalRemainingHelper === 'function') syncLoanModalRemainingHelper();
      });
    });

    form.querySelectorAll('.loan-currency-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        form.currency.value = btn.dataset.curr;
        syncModernLoanUI();
        if (typeof syncLoanModalRemainingHelper === 'function') syncLoanModalRemainingHelper();
      });
    });

    const personField = form.querySelector('[name="person"]');
    if (personField) {
      personField.addEventListener('input', () => {
        if (typeof syncLoanModalRemainingHelper === 'function') syncLoanModalRemainingHelper();
      });
      personField.addEventListener('change', () => {
        if (typeof syncLoanModalRemainingHelper === 'function') syncLoanModalRemainingHelper();
      });
    }

    refreshIcons(form);
  }

  function syncModernLoanUI() {
    const form = document.getElementById('form-loan');
    if (!form) return;
    const curType = form.type?.value || 'YO_PRESTE';
    const curCurr = form.currency?.value || 'EUR';

    form.querySelectorAll('.loan-flow-card').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.flow === curType);
    });
    form.querySelectorAll('.loan-currency-pill').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.curr === curCurr);
    });
  }

  const origOpenLoanModal = window.openLoanModal;
  if (typeof origOpenLoanModal === 'function') {
    window.openLoanModal = function() {
      upgradeLoanModalDOM();
      const res = origOpenLoanModal.apply(this, arguments);
      syncModernLoanUI();
      return res;
    };
  }

  const origOpenRelationPaymentModal = window.openRelationPaymentModal;
  if (typeof origOpenRelationPaymentModal === 'function') {
    window.openRelationPaymentModal = function() {
      upgradeLoanModalDOM();
      const res = origOpenRelationPaymentModal.apply(this, arguments);
      syncModernLoanUI();
      return res;
    };
  }

  // 3. REDISEÑO INTUITIVO ESTILO COPILOT MONEY / MONZO PARA "TU DINERO, EN PERSPECTIVA"
  // Unifica las cifras para que no haya contradicciones (13,99 € vs 340,79 €) y separa claramente:
  // - Gastado Real (Pagado: Variables + Fijos ya pagados)
  // - Fijos por Pagar (Reserva comprometida)
  // - Disponible Libre (de un Tope General claro)
  const CAT_COLORS = {
    'Hogar': '#5856D6',
    'Supermercado': '#34C759',
    'Comida y Ocio': '#FF9500',
    'Transporte': '#007AFF',
    'Salud y Deporte': '#FF2D55',
    'Compras y Otros': '#AF52DE',
    'Sin categoría': '#8E8E93'
  };
  const CAT_ICONS = {
    'Supermercado': 'shopping-cart',
    'Comida y Ocio': 'utensils',
    'Transporte': 'bus',
    'Hogar': 'home',
    'Salud y Deporte': 'dumbbell',
    'Compras y Otros': 'shopping-bag',
    'Sin categoría': 'tag'
  };

  function setupCopilotSummaryHeader() {
    const summaryWrap = document.querySelector('#personal-category-insights .personal-budget-summary');
    if (!summaryWrap || summaryWrap.dataset.copilotUpgraded === '1') return;
    summaryWrap.dataset.copilotUpgraded = '1';

    // Convertir de 3 a 4 indicadores claros y autoexplicativos
    summaryWrap.className = 'grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-4 mb-3';
    summaryWrap.innerHTML = `
      <div class="personal-budget-stat">
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-apple-blue"></span>Pagado</span>
        <strong id="copilot-stat-paid" class="text-apple-gray-900 dark:text-white">€0,00</strong>
        <small id="copilot-sub-paid" class="block text-[9px] text-apple-gray-400 mt-0.5 truncate">Variables + fijos pagados</small>
      </div>
      <div class="personal-budget-stat">
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-apple-orange"></span>Fijos pendientes</span>
        <strong id="copilot-stat-committed" class="text-apple-orange">€0,00</strong>
        <small id="copilot-sub-committed" class="block text-[9px] text-apple-gray-400 mt-0.5 truncate">Reservado del ciclo</small>
      </div>
      <div class="personal-budget-stat">
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-apple-green"></span>Disponible libre</span>
        <strong id="copilot-stat-free" class="text-apple-green">€0,00</strong>
        <small id="copilot-sub-free" class="block text-[9px] text-apple-gray-400 mt-0.5 truncate">Para gastar sin desvíos</small>
      </div>
      <div class="personal-budget-stat cursor-pointer hover:border-apple-blue/40 transition" onclick="openModal('modal-edit-budget')" title="Editar presupuesto del ciclo">
        <span class="flex items-center justify-between"><span>Presupuesto</span><i data-lucide="pencil" class="w-2.5 h-2.5 text-apple-blue"></i></span>
        <strong id="copilot-stat-budget" class="text-apple-blue">€0,00</strong>
        <small id="copilot-sub-budget" class="block text-[9px] text-apple-gray-400 mt-0.5 truncate">Tope total del ciclo</small>
      </div>
    `;

    // Añadir barra maestra segmentada justo debajo de las 4 tarjetas (visible en móvil y escritorio)
    const masterBar = document.createElement('div');
    masterBar.id = 'copilot-master-bar-container';
    masterBar.className = 'copilot-master-bar-wrap';
    masterBar.innerHTML = `
      <div class="flex items-center justify-between text-[10px] font-bold mb-1.5 gap-2">
        <span id="copilot-master-status-left" class="text-apple-gray-700 dark:text-apple-gray-200">0% del presupuesto utilizado</span>
        <span id="copilot-master-status-right" class="font-mono text-apple-blue">€0,00 / €0,00</span>
      </div>
      <div class="copilot-segmented-track">
        <div id="copilot-seg-paid" class="copilot-seg bg-apple-blue" style="width: 0%" title="Ya pagado"></div>
        <div id="copilot-seg-committed" class="copilot-seg bg-apple-orange" style="width: 0%" title="Fijos pendientes"></div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 mt-2 text-[9px] text-apple-gray-400">
        <div class="flex items-center gap-3">
          <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-apple-blue"></span><strong id="copilot-leg-paid" class="text-apple-gray-700 dark:text-apple-gray-200">€0,00</strong> pagados</span>
          <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-apple-orange"></span><strong id="copilot-leg-comm" class="text-apple-gray-700 dark:text-apple-gray-200">€0,00</strong> en fijos por pagar</span>
        </div>
        <span id="copilot-leg-daily" class="font-mono font-semibold text-apple-green">Ritmo: €0,00/día</span>
      </div>
    `;
    summaryWrap.insertAdjacentElement('afterend', masterBar);
  }

  function __getMemoizedInsightsModel(cycle) {
    const cyc = cycle || calculatePersonalCycle();
    const budgets = getPersonalCategoryBudgets(cyc.activeKey);
    const bKeys = Object.keys(budgets).sort();
    let bSig = '';
    for (let i = 0; i < bKeys.length; i++) bSig += `${bKeys[i]}:${budgets[bKeys[i]]};`;
    const sig = `${cyc.__sig || cyc.activeKey}|${bSig}`;

    const perf = window.__getPersonalPerfCache;
    if (perf && perf.insightsSig === sig && perf.insightsModel) {
      return perf.insightsModel;
    }

    const expenses = getPersonalExpensesForCycle(cyc);
    let totalPaid = 0;
    const groups = new Map();
    for (let i = 0; i < expenses.length; i++) {
      const exp = expenses[i];
      const info = getExpenseCategoryInfo(exp.concept, exp);
      const cat = info.category || 'Sin categoría';
      let g = groups.get(cat);
      if (!g) { g = { total: 0, subs: new Map(), count: 0 }; groups.set(cat, g); }
      const amt = Number(exp.amount || 0);
      totalPaid += amt;
      g.total += amt;
      g.count++;
      const subKey = info.subcategory || 'General';
      g.subs.set(subKey, (g.subs.get(subKey) || 0) + amt);
    }

    const paidState = (state.fixedExpensesCycleState || {})[cyc.activeKey] || {};
    const fixedByCat = new Map();
    const ringFixedByCat = new Map();
    let pendingFixedTotal = 0;
    const fixedArr = state.personalFixedExpenses || [];
    for (let i = 0; i < fixedArr.length; i++) {
      const f = fixedArr[i];
      const amount = Math.max(0, Number(f.amount || 0));
      if (!(amount > 0)) continue;
      if (typeof isFixedExpenseDueInCycle === 'function' && !isFixedExpenseDueInCycle(f, cyc.activeKey)) continue;
      const isPaid = !!(paidState[f.id] || paidState[String(f.id)])?.paid;
      if (isPaid) continue;
      pendingFixedTotal += amount;
      const rawCat = getFixedExpenseCategoryInfo(f).category;
      const cat = rawCat || 'Hogar';
      const ringCat = rawCat || 'Sin categoría';
      fixedByCat.set(cat, (fixedByCat.get(cat) || 0) + amount);
      ringFixedByCat.set(ringCat, (ringFixedByCat.get(ringCat) || 0) + amount);
    }

    const generalBudget = Math.max(1, getPersonalGeneralBudget(cyc));
    const rawBudget = Number(getPersonalGeneralBudget(cyc)) || 0;
    const totalComprometido = totalPaid + pendingFixedTotal;
    const freeRemaining = generalBudget - totalComprometido;
    const allocatedTotal = bKeys.reduce((a, k) => a + Math.max(0, Number(budgets[k]) || 0), 0);
    const paidPct = Math.min(100, Math.max(0, (totalPaid / generalBudget) * 100));
    const commPct = Math.min(Math.max(0, 100 - paidPct), Math.max(0, (pendingFixedTotal / generalBudget) * 100));
    const totalPct = Math.round((totalComprometido / generalBudget) * 100);

    const allNames = new Set([...groups.keys(), ...bKeys, ...fixedByCat.keys()]);
    const sorted = [...allNames].sort((a, b) => {
      const totB = (groups.get(b)?.total || 0) + (fixedByCat.get(b) || 0);
      const totA = (groups.get(a)?.total || 0) + (fixedByCat.get(a) || 0);
      return totB - totA;
    });

    // Ring allocations (used by wallet-v6 ring & legend without rescanning expenses)
    const ringTotals = new Map();
    groups.forEach((g, cat) => { if (g.total > 0) ringTotals.set(cat, (ringTotals.get(cat) || 0) + g.total); });
    ringFixedByCat.forEach((amt, cat) => { if (amt > 0) ringTotals.set(cat, (ringTotals.get(cat) || 0) + amt); });
    const ringList = [...ringTotals.entries()].filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
    const ringTotal = ringList.reduce((s, v) => s + v[1], 0);

    const model = {
      sig, cyc, expenses, totalPaid, groups, fixedByCat, pendingFixedTotal,
      budgets, allocatedTotal, generalBudget, rawBudget, totalComprometido, freeRemaining,
      paidPct, commPct, totalPct, allNames, sorted, ringList, ringTotal
    };
    if (perf) {
      perf.insightsSig = sig;
      perf.insightsModel = model;
    }
    return model;
  }
  window.__getMemoizedInsightsModel = __getMemoizedInsightsModel;

  window.renderPersonalCategoryInsights = function(cycle) {
    setupCopilotSummaryHeader();
    const host = document.getElementById('personal-category-breakdown');
    const periodEl = document.getElementById('personal-category-period');
    if (!host) return;

    const model = __getMemoizedInsightsModel(cycle);
    const {
      sig, cyc, expenses, totalPaid, groups, fixedByCat, pendingFixedTotal,
      budgets, allocatedTotal, generalBudget, totalComprometido, freeRemaining,
      paidPct, commPct, totalPct, allNames, sorted
    } = model;

    const perf = window.__getPersonalPerfCache;
    if (perf && perf.domCategoriesSig === sig && host.childElementCount > 0) {
      if (personalSelectedCategory && allNames.has(personalSelectedCategory)) {
        renderPersonalCategoryDetail(personalSelectedCategory, cyc);
        document.getElementById('personal-category-overview')?.classList.add('hidden');
        document.getElementById('personal-category-detail')?.classList.remove('hidden');
      } else {
        personalSelectedCategory = '';
        document.getElementById('personal-category-overview')?.classList.remove('hidden');
        document.getElementById('personal-category-detail')?.classList.add('hidden');
      }
      return;
    }
    if (perf) perf.domCategoriesSig = sig;

    const start = cyc?.cycleStart ? new Date(cyc.cycleStart) : null;
    const end = cyc?.cycleEnd ? new Date(cyc.cycleEnd) : null;
    if (periodEl && start && end) {
      const cycleStatus = cyc.isCurrent ? `${cyc.daysRemaining} días restantes` : 'Ciclo histórico';
      periodEl.textContent = `Ciclo ${start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} · ${cycleStatus}`;
    }

    // Actualizar las 4 tarjetas superiores coherentes con el Hero Card
    const elPaid = document.getElementById('copilot-stat-paid');
    const subPaid = document.getElementById('copilot-sub-paid');
    const elComm = document.getElementById('copilot-stat-committed');
    const subComm = document.getElementById('copilot-sub-committed');
    const elFree = document.getElementById('copilot-stat-free');
    const subFree = document.getElementById('copilot-sub-free');
    const elBudget = document.getElementById('copilot-stat-budget');
    const subBudget = document.getElementById('copilot-sub-budget');

    if (elPaid) elPaid.textContent = formatEUR(totalPaid);
    if (subPaid) subPaid.textContent = `${expenses.length} mov. (${formatEUR(cyc.totalSpent)} var. + ${formatEUR(cyc.totalFixedPaid)} fijos)`;
    if (elComm) elComm.textContent = formatEUR(pendingFixedTotal);
    if (subComm) subComm.textContent = `${cyc.countPending} fijo${cyc.countPending === 1 ? '' : 's'} por pagar`;
    if (elFree) {
      elFree.textContent = formatEUR(freeRemaining);
      elFree.className = freeRemaining < -0.005 ? 'text-apple-red' : 'text-apple-green';
    }
    if (subFree) subFree.textContent = `${formatEUR(cyc.dailyAllowance)} / día disponible`;
    if (elBudget) elBudget.textContent = formatEUR(generalBudget);
    if (subBudget) subBudget.textContent = allocatedTotal > 0 ? `${formatEUR(allocatedTotal)} en límites` : 'Toca para editar tope';

    // Actualizar Barra Maestra Segmentada
    const segPaid = document.getElementById('copilot-seg-paid');
    const segComm = document.getElementById('copilot-seg-committed');
    if (segPaid) segPaid.style.width = `${paidPct.toFixed(1)}%`;
    if (segComm) segComm.style.width = `${commPct.toFixed(1)}%`;

    const stLeft = document.getElementById('copilot-master-status-left');
    const stRight = document.getElementById('copilot-master-status-right');
    const legPaid = document.getElementById('copilot-leg-paid');
    const legComm = document.getElementById('copilot-leg-comm');
    const legDaily = document.getElementById('copilot-leg-daily');

    if (stLeft) stLeft.textContent = `${totalPct}% comprometido del ciclo (${Math.max(0, 100 - totalPct)}% libre)`;
    if (stRight) stRight.textContent = `${formatEUR(totalComprometido)} de ${formatEUR(generalBudget)}`;
    if (legPaid) legPaid.textContent = formatEUR(totalPaid);
    if (legComm) legComm.textContent = formatEUR(pendingFixedTotal);
    if (legDaily) legDaily.textContent = `Límite sano: ${formatEUR(cyc.dailyAllowance)}/día`;

    const countEl = document.getElementById('personal-category-count');
    if (countEl) countEl.textContent = `${allNames.size} categoría${allNames.size === 1 ? '' : 's'}`;
    const caption = document.getElementById('personal-budget-caption');
    if (caption) {
      caption.textContent = 'Barra sólida = ya pagado · Barra ámbar = fijo reservado · Toca una tarjeta para ver movimientos';
    }

    if (!allNames.size) {
      host.innerHTML = `<div class="personal-insight-empty col-span-full"><p class="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-200">Sin movimientos en este ciclo</p><p class="text-[10px] text-apple-gray-400 mt-1">Registra un gasto con el botón "+ Nuevo Gasto" o configura tus límites por categoría.</p></div>`;
      showPersonalCategoryOverview();
      refreshIcons(host);
      return;
    }

    host.innerHTML = sorted.map(name => {
      const group = groups.get(name) || { total: 0, subs: new Map(), count: 0 };
      const spent = group.total;
      const committed = Number(fixedByCat.get(name) || 0);
      const consumed = spent + committed;
      const limit = Math.max(0, Number(budgets[name] || 0));
      const baseColor = CAT_COLORS[name] || '#0A84FF';
      const icon = CAT_ICONS[name] || 'layers';

      const refBase = limit > 0 ? limit : Math.max(1, totalComprometido);
      const spentBarPct = Math.min(100, (spent / refBase) * 100);
      const commBarPct = Math.min(Math.max(0, 100 - spentBarPct), (committed / refBase) * 100);
      const over = limit > 0 && consumed > limit + 0.005;
      const shareOfCycle = totalComprometido > 0 ? Math.round((consumed / totalComprometido) * 100) : 0;

      const statusPill = limit > 0
        ? (over
            ? `<span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-apple-red/12 text-apple-red">Exceso +${formatEUR(consumed - limit)}</span>`
            : `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-apple-green/12 text-apple-green">Quedan ${formatEUR(limit - consumed)}</span>`)
        : `<span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-apple-gray-200/70 dark:bg-white/10 text-apple-gray-500 dark:text-apple-gray-300">${shareOfCycle}% del ciclo</span>`;

      return `
        <div class="copilot-cat-card" role="button" tabindex="0" data-category="${escapeHTML(name)}"
             onclick="openPersonalCategoryDetail(this.dataset.category)"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openPersonalCategoryDetail(this.dataset.category);}">
          <div>
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0" style="background:${baseColor}1F; color:${baseColor}">
                  <i data-lucide="${icon}" class="w-4 h-4"></i>
                </div>
                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-apple-gray-900 dark:text-white truncate">${escapeHTML(name)}</p>
                  <p class="text-[10px] text-apple-gray-400 mt-0.5 truncate">
                    ${group.count} mov.${committed > 0 ? ` · +${formatEUR(committed)} fijo` : ''}
                  </p>
                </div>
              </div>
              <div class="text-right shrink-0">
                <p class="text-sm font-black font-mono text-apple-gray-900 dark:text-white leading-tight">${formatEUR(consumed)}</p>
                <p class="text-[9px] font-mono text-apple-gray-400 mt-0.5">${limit > 0 ? `de ${formatEUR(limit)}` : 'Sin tope fijo'}</p>
              </div>
            </div>

            <div class="copilot-cat-dual-track">
              <div style="width:${spentBarPct.toFixed(1)}%; background:${over ? '#FF3B30' : baseColor}" title="Gastado: ${formatEUR(spent)}"></div>
              ${committed > 0 ? `<div style="width:${commBarPct.toFixed(1)}%; background:#FF9500" title="Fijo reservado: ${formatEUR(committed)}"></div>` : ''}
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-apple-gray-200/50 dark:border-white/5">
            ${statusPill}
            <span class="inline-flex items-center gap-1 text-[10px] font-bold text-apple-blue">
              Detalle <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
            </span>
          </div>
        </div>
      `;
    }).join('');

    if (typeof renderDesktopCategoryAnalytics === 'function') {
      try {
        renderDesktopCategoryAnalytics(cyc, groups, fixedByCat, budgets);
      } catch (e) {}
    }

    refreshIcons(document.getElementById('personal-category-insights'));

    if (personalSelectedCategory && allNames.has(personalSelectedCategory)) {
      renderPersonalCategoryDetail(personalSelectedCategory, cyc);
      document.getElementById('personal-category-overview')?.classList.add('hidden');
      document.getElementById('personal-category-detail')?.classList.remove('hidden');
    } else {
      personalSelectedCategory = '';
      document.getElementById('personal-category-overview')?.classList.remove('hidden');
      document.getElementById('personal-category-detail')?.classList.add('hidden');
    }
  };

  __onLedgerDOMReady(() => {
      ensureAirtmUsdcPanel();
      upgradeLoanModalDOM();
      refreshAirtmSubtitleDisplay();
    });
})();


/* --- [capital-unified-logic-v17] --- */
(function initCapitalUnifiedV17() {
  const BANK_INFLOW_KEY = 'CAPITAL_LEDGER_BANK_LAST_INFLOW_V1';
  const MAIN_PRIVACY_KEY = 'CAPITAL_LEDGER_HIDE_MAIN_BALANCE_V1';

  // Garantizar que Monzo exista siempre con saldo 0.00 por defecto si aún no estaba en el estado
  if (typeof state === 'object' && state && state.bancos) {
    if (state.bancos['Monzo'] === undefined) {
      state.bancos['Monzo'] = 0.00;
    }
  }

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJsonStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function getBankLastInflowMap() {
    const stored = loadJsonStorage(BANK_INFLOW_KEY, {});
    const latestInflowDates = { ...stored };

    const registerInflowDate = (bank, dateStr) => {
      if (!bank || !dateStr) return;
      const cleanDate = String(dateStr).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return;
      if (!latestInflowDates[bank] || cleanDate > latestInflowDates[bank]) {
        latestInflowDates[bank] = cleanDate;
      }
    };

    const sortedArq = [...(state.arqueoHistory || [])]
      .sort((a, b) => String(a.timestamp || '').localeCompare(String(b.timestamp || '')));

    for (let i = 0; i < sortedArq.length; i++) {
      const curr = sortedArq[i];
      const prev = i > 0 ? sortedArq[i - 1] : null;
      const dateOnly = String(curr.timestamp || '').slice(0, 10);
      const banksObj = curr.bancos || {};

      Object.keys(banksObj).forEach(bankName => {
        const currVal = Number(banksObj[bankName] || 0);
        const prevVal = prev && prev.bancos ? Number(prev.bancos[bankName] || 0) : null;
        if (prevVal !== null && (currVal - prevVal) >= 0.01) {
          registerInflowDate(bankName, dateOnly);
        } else if (prevVal === null && currVal > 0 && !latestInflowDates[bankName]) {
          registerInflowDate(bankName, dateOnly);
        }
      });
    }

    if (state.bancos) {
      const todayIso = getLocalDateISO(new Date());
      const todayRef = typeof window.__computeTodayDailyReference === 'function'
        ? window.__computeTodayDailyReference(calculateLiveCapitalTotal())
        : null;
      const refBanks = todayRef?.refBancos || (sortedArq.length ? sortedArq[sortedArq.length - 1].bancos : null);
      if (refBanks) {
        Object.keys(state.bancos).forEach(bankName => {
          const liveVal = Number(state.bancos[bankName] || 0);
          const snapVal = Number(refBanks[bankName] || 0);
          if ((liveVal - snapVal) >= 0.01) {
            registerInflowDate(bankName, todayIso);
          }
        });
      }
    }

    return latestInflowDates;
  }

  function markBankReceivedMoneyToday(bankName) {
    if (!bankName) return;
    const today = getLocalDateISO(new Date());
    const stored = loadJsonStorage(BANK_INFLOW_KEY, {});
    stored[bankName] = today;
    saveJsonStorage(BANK_INFLOW_KEY, stored);
  }

  function computeDaysWithoutInflow(lastDateStr) {
    if (!lastDateStr) return null;
    const parts = String(lastDateStr).slice(0, 10).split('-').map(Number);
    if (parts.length !== 3) return null;
    const last = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
    return Math.max(0, Math.round((today - last) / 86400000));
  }

  function injectBankIdleCounters() {
    const cards = document.querySelectorAll('#bank-cards-grid .vault-bank-card');
    if (!cards.length) return;
    const lastInflowMap = getBankLastInflowMap();

    cards.forEach(card => {
      const nameEl = card.querySelector('.vault-bank-name');
      if (!nameEl) return;
      const bankName = nameEl.textContent.trim();
      const days = computeDaysWithoutInflow(lastInflowMap[bankName]);

      const idleSlot = card.querySelector('.vault-capsule-idle-slot');
      let hostContainer = idleSlot;
      if (!hostContainer) {
        const headerRow = card.firstElementChild;
        if (!headerRow) return;
        let rightWrap = headerRow.querySelector('.vault-header-right');
        if (!rightWrap) {
          rightWrap = document.createElement('div');
          rightWrap.className = 'vault-header-right';
          headerRow.appendChild(rightWrap);
        }
        hostContainer = rightWrap;
      }

      let pill = hostContainer.querySelector('.vault-idle-pill');
      if (!pill) {
        pill = document.createElement('span');
        pill.className = 'vault-idle-pill';
        hostContainer.appendChild(pill);
      }

      if (days === null) {
        pill.className = 'vault-idle-pill';
        pill.innerHTML = `<span class="vault-idle-dot"></span><span>—</span>`;
        pill.title = 'Cuenta nueva / sin ingresos registrados aún';
      } else if (days === 0) {
        pill.className = 'vault-idle-pill is-active-today';
        pill.innerHTML = `<span class="vault-idle-dot"></span><span>Hoy</span>`;
        pill.title = 'Recibió dinero hoy';
      } else if (days >= 7) {
        pill.className = 'vault-idle-pill is-stale';
        pill.innerHTML = `<span class="vault-idle-dot"></span><span>${days}d</span>`;
        pill.title = `${days} días sin recibir dinero`;
      } else {
        pill.className = 'vault-idle-pill';
        pill.innerHTML = `<span class="vault-idle-dot"></span><span>${days}d</span>`;
        pill.title = `Último ingreso hace ${days} día${days === 1 ? '' : 's'}`;
      }
    });
  }

  function isMainBalanceHidden() {
    try {
      return localStorage.getItem(MAIN_PRIVACY_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function applyMainBalancePrivacyState() {
    const statCap = document.getElementById('stat-airtm-capital-total');
    const btn = document.getElementById('btn-toggle-main-privacy');
    const iconSlot = document.getElementById('hero-privacy-icon-slot');
    const hidden = isMainBalanceHidden();

    const heroCard = document.getElementById('hero-capital-card');
    if (heroCard) heroCard.classList.toggle('is-privacy-active', hidden);
    const sparkBackdrop = document.querySelector('#hero-capital-card .hero-sparkline-backdrop');
    if (sparkBackdrop && !sparkBackdrop.dataset.privacyTapBound) {
      sparkBackdrop.dataset.privacyTapBound = '1';
      sparkBackdrop.addEventListener('click', (e) => {
        e.stopPropagation();
        window.toggleMainCapitalPrivacy();
      });
    }
    if (statCap) {
      statCap.classList.toggle('is-privacy-masked', hidden);
      statCap.title = hidden ? 'Toca el número o la gráfica para mostrar' : 'Toca para ocultar el saldo';
      if (!statCap.dataset.privacyTapBound) {
        statCap.dataset.privacyTapBound = '1';
        statCap.addEventListener('click', (e) => {
          e.stopPropagation();
          window.toggleMainCapitalPrivacy();
        });
      }
    }
    if (btn) {
      btn.classList.toggle('is-active', hidden);
      btn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
    }
    if (iconSlot) {
      iconSlot.innerHTML = hidden
        ? '<i data-lucide="eye-off" class="w-3 h-3 stroke-[2.4]"></i>'
        : '<i data-lucide="eye" class="w-3 h-3 stroke-[2.4]"></i>';
      refreshIcons(iconSlot);
    }
  }

  
  window.jumpToDebtorsSection = function() {
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic('light');
    if (typeof window.switchTab === 'function') {
      window.switchTab('prestamos');
    }
    if (typeof window.setDebtorsDirectoryView === 'function') {
      window.setDebtorsDirectoryView('active');
    }
    requestAnimationFrame(() => {
      setTimeout(() => {
        const card = document.getElementById('debtors-directory-card') || document.getElementById('debtors-directory-list');
        if (card) {
          const headerOffset = 76;
          const rect = card.getBoundingClientRect();
          const targetY = Math.max(0, (window.scrollY || window.pageYOffset || 0) + rect.top - headerOffset);
          window.scrollTo({ top: targetY, behavior: 'smooth' });
          card.classList.remove('debtors-focus-pulse');
          void card.offsetWidth;
          card.classList.add('debtors-focus-pulse');
          setTimeout(() => card.classList.remove('debtors-focus-pulse'), 950);
        }
      }, 65);
    });
  };

  window.toggleMainCapitalPrivacy = function() {
    const nextState = !isMainBalanceHidden();
    try {
      localStorage.setItem(MAIN_PRIVACY_KEY, nextState ? '1' : '0');
    } catch (e) {}
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic('selection');
    applyMainBalancePrivacyState();
  };

  const _prevOpenModal = window.openModal;
  if (typeof _prevOpenModal === 'function') {
    window.openModal = function(id) {
      _prevOpenModal.apply(this, arguments);
      if (id === 'modal-quick-balance') {
        const selected = state.quickBalanceBank || 'Airtm';
        const hero = document.getElementById('bank-editor-hero');
        const kicker = document.getElementById('quick-balance-kicker');
        const isAirtm = selected === 'Airtm';
        if (hero) hero.classList.toggle('is-airtm-mode', isAirtm);
        if (isAirtm && kicker) {
          kicker.textContent = 'BÓVEDA AIRTM · USDC → EUR';
        }
      }
    };
  }

  const _prevHandleSaveBanks = window.handleSaveBanks;
  if (typeof _prevHandleSaveBanks === 'function') {
    window.handleSaveBanks = async function(e) {
      const selected = state.quickBalanceBank;
      const mainInput = document.getElementById('bank-interactive-input');
      const prevBal = selected && state.bancos ? Number(state.bancos[selected] || 0) : 0;
      const nextBal = mainInput ? parseLocaleNumber(mainInput.value) : prevBal;

      if (selected && (nextBal - prevBal) >= 0.01) {
        markBankReceivedMoneyToday(selected);
      }

      const res = await _prevHandleSaveBanks.apply(this, arguments);
      injectBankIdleCounters();
      return res;
    };
  }

  const _prevRenderAirtm = window.renderAirtmModule;
  if (typeof _prevRenderAirtm === 'function') {
    window.renderAirtmModule = function() {
      if (state.bancos && state.bancos['Monzo'] === undefined) {
        state.bancos['Monzo'] = 0.00;
      }
      const res = _prevRenderAirtm.apply(this, arguments);
      applyMainBalancePrivacyState();
      injectBankIdleCounters();
      return res;
    };
  }

  requestAnimationFrame(() => {
    if (typeof renderAirtmModule === 'function') {
      renderAirtmModule();
    } else {
      applyMainBalancePrivacyState();
      injectBankIdleCounters();
    }
  });
})();


/* --- [personal-redesign-v4-script] --- */
(function(){
  function ensureHeaderRemoved(){
    const heading = document.querySelector('#view-personal .personal-page-heading');
    if (heading) heading.remove();
  }

  function highlightCategoryCard(activeName){
    document.querySelectorAll('#personal-category-breakdown .copilot-cat-card').forEach(card => {
      const same = String(card.dataset.category || '').trim() === String(activeName || '').trim();
      card.classList.toggle('is-active', !!activeName && same);
    });
  }

  function getSafeDate(value){
    const raw = String(value || '');
    if (!raw) return null;
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + 'T12:00:00') : new Date(raw);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  function renderPersonalRhythmCard(cycle){
    const overview = document.getElementById('personal-category-overview');
    const breakdown = document.getElementById('personal-category-breakdown');
    if (!overview || !breakdown) return;

    let rhythm = document.getElementById('personal-cycle-rhythm-card');
    if (!rhythm){
      rhythm = document.createElement('div');
      rhythm.id = 'personal-cycle-rhythm-card';
      overview.insertBefore(rhythm, breakdown);
    }

    const cyc = cycle || calculatePersonalCycle();
    const expenses = (typeof getPersonalExpensesForCycle === 'function' ? getPersonalExpensesForCycle(cyc) : []);
    const labels = ['L','M','X','J','V','S','D'];
    const buckets = labels.map((label, idx) => ({ label, idx, amount: 0, count: 0 }));
    expenses.forEach(exp => {
      const dt = getSafeDate(exp.date || exp.fecha);
      if (!dt) return;
      const day = (dt.getDay() + 6) % 7;
      const amt = Math.max(0, Number(exp.amount || 0));
      buckets[day].amount += amt;
      if (amt > 0) buckets[day].count += 1;
    });
    const maxAmt = Math.max(1, ...buckets.map(b => b.amount));
    const top = buckets.reduce((best, item) => item.amount > best.amount ? item : best, buckets[0] || {amount:0});
    const total = buckets.reduce((sum, b) => sum + b.amount, 0);
    rhythm.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-[11px] font-extrabold uppercase tracking-[0.16em] text-apple-blue">Ritmo del ciclo</p>
          <h4 class="text-sm font-extrabold text-apple-gray-900 dark:text-white mt-1">¿En qué días se concentra más tu gasto?</h4>
          <p class="text-[10px] text-apple-gray-400 mt-1">Vista semanal rápida para que detectes picos y días tranquilos.</p>
        </div>
        <div class="text-right shrink-0">
          <p class="text-[9px] text-apple-gray-400">Día más fuerte</p>
          <p class="text-xs font-black text-apple-gray-900 dark:text-white mt-1">${top && top.amount > 0 ? top.label : '—'}</p>
          <p class="text-[9px] text-apple-blue font-bold mt-1">${total > 0 ? formatEUR(top.amount) : 'Sin gasto'}</p>
        </div>
      </div>
      <div class="personal-rhythm-bars">
        ${buckets.map(bucket => {
          const pct = Math.max(10, Math.round((bucket.amount / maxAmt) * 100));
          return `
            <div class="personal-rhythm-day">
              <div class="personal-rhythm-bar-shell" title="${bucket.label}: ${formatEUR(bucket.amount)}">
                <div class="personal-rhythm-bar" style="height:${bucket.amount > 0 ? pct : 10}%; opacity:${bucket.amount > 0 ? 1 : .28}"></div>
              </div>
              <div class="personal-rhythm-amount">${bucket.amount > 0 ? formatEUR(bucket.amount) : '—'}</div>
              <span>${bucket.label}</span>
            </div>
          `;
        }).join('')}
      </div>`;
  }

  const originalRenderInsights = window.renderPersonalCategoryInsights;
  if (typeof originalRenderInsights === 'function') {
    window.renderPersonalCategoryInsights = function(cycle){
      ensureHeaderRemoved();
      originalRenderInsights(cycle);
      document.getElementById('personal-cycle-rhythm-card')?.remove();
      const overview = document.getElementById('personal-category-overview');
      const detail = document.getElementById('personal-category-detail');
      if (overview) overview.classList.remove('hidden');
      if (personalSelectedCategory) {
        if (detail) detail.classList.remove('hidden');
        highlightCategoryCard(personalSelectedCategory);
      } else {
        if (detail) detail.classList.add('hidden');
        highlightCategoryCard('');
      }
      refreshIcons(document.getElementById('personal-category-insights'));
    };
  }

  window.showPersonalCategoryOverview = function(){
    personalSelectedCategory = '';
    const detail = document.getElementById('personal-category-detail');
    if (detail){ detail.classList.add('hidden'); detail.innerHTML = ''; }
    const overview = document.getElementById('personal-category-overview');
    if (overview) overview.classList.remove('hidden');
    highlightCategoryCard('');
  };

  window.openPersonalCategoryDetail = function(category){
    const name = String(category || '').trim();
    if (!name) return;
    personalSelectedCategory = name;
    const overview = document.getElementById('personal-category-overview');
    if (overview) overview.classList.remove('hidden');
    renderPersonalCategoryDetail(name, calculatePersonalCycle());
    const detail = document.getElementById('personal-category-detail');
    if (detail) detail.classList.remove('hidden');
    highlightCategoryCard(name);
    if (detail && window.innerWidth < 680) {
      requestAnimationFrame(() => detail.scrollIntoView({ behavior:'smooth', block:'nearest' }));
    }
  };

  window.renderPersonalCategoryDetail = function(category, cycle){
    const host = document.getElementById('personal-category-detail');
    if (!host) return;
    const cyc = cycle || calculatePersonalCycle();
    const categoryName = String(category || '').trim();
    const budgets = (typeof getPersonalCategoryBudgets === 'function') ? getPersonalCategoryBudgets() : {};
    const budget = Math.max(0, Number(budgets[categoryName] || 0));

    const expenses = (typeof getPersonalExpensesForCycle === 'function' ? getPersonalExpensesForCycle(cyc) : []).filter(exp => {
      const info = getExpenseCategoryInfo(exp.concept, exp);
      return info.category === categoryName;
    }).sort((a,b) => {
      const ad = getSafeDate(a.date || a.fecha)?.getTime() || 0;
      const bd = getSafeDate(b.date || b.fecha)?.getTime() || 0;
      return bd - ad;
    });

    const subTotals = new Map();
    let spent = 0;
    expenses.forEach(exp => {
      const info = getExpenseCategoryInfo(exp.concept, exp);
      const key = info.subcategory || 'Sin subcategoría';
      const amt = Math.max(0, Number(exp.amount || 0));
      spent += amt;
      subTotals.set(key, (subTotals.get(key) || 0) + amt);
    });

    const paidState = (state.fixedExpensesCycleState || {})[cyc.activeKey] || {};
    const pendingFixed = (state.personalFixedExpenses || []).filter(f => {
      const info = getFixedExpenseCategoryInfo(f);
      const paid = !!(paidState[f.id] || paidState[String(f.id)])?.paid;
      const due = typeof isFixedExpenseDueInCycle === 'function' ? isFixedExpenseDueInCycle(f, cyc.activeKey) : true;
      return info.category === categoryName && !paid && due && Number(f.amount || 0) > 0;
    });

    const committed = pendingFixed.reduce((sum, f) => sum + Math.max(0, Number(f.amount || 0)), 0);
    const totalCycle = (typeof getPersonalExpensesForCycle === 'function' ? getPersonalExpensesForCycle(cyc) : []).reduce((sum, exp) => sum + Math.max(0, Number(exp.amount || 0)), 0);
    const share = totalCycle > 0 ? (spent / totalCycle) * 100 : 0;
    const consumed = spent + committed;
    const remaining = budget > 0 ? budget - consumed : 0;
    const percent = budget > 0 ? Math.min(100, Math.max(0, (consumed / budget) * 100)) : Math.min(100, share);
    const statusColor = remaining < -0.005 ? 'text-apple-red' : consumed >= budget * 0.8 && budget > 0 ? 'text-apple-orange' : 'text-apple-green';
    const budgetBar = remaining < -0.005 ? '#ff453a' : percent >= 80 && budget > 0 ? '#ff9f0a' : '#0a84ff';
    const icon = ({'Hogar':'home','Supermercado':'shopping-cart','Comida y Ocio':'utensils','Transporte':'bus','Salud y Deporte':'dumbbell','Compras y Otros':'shopping-bag'})[categoryName] || 'layers-3';
    const color = ({'Hogar':'#5856D6','Supermercado':'#34C759','Comida y Ocio':'#FF9500','Transporte':'#007AFF','Salud y Deporte':'#FF2D55','Compras y Otros':'#AF52DE'})[categoryName] || '#8E8E93';

    const subRows = [...subTotals.entries()].sort((a,b) => b[1]-a[1]).map(([name, value]) => {
      const pct = spent > 0 ? Math.max(8, (value / spent) * 100) : 0;
      return `
        <div class="personal-inline-sub-item">
          <div class="top">
            <strong>${escapeHTML(name)}</strong>
            <span>${formatEUR(value)}</span>
          </div>
          <div class="track"><div style="width:${Math.min(100, pct)}%; background:${color}"></div></div>
          <div class="foot"><span>${spent > 0 ? (value / spent * 100).toLocaleString('es-ES',{maximumFractionDigits:1}) + '% de la categoría' : 'Sin peso'}</span><span>${expenses.filter(exp => (getExpenseCategoryInfo(exp.concept, exp).subcategory || 'Sin subcategoría') === name).length} mov.</span></div>
        </div>`;
    }).join('') || `<div class="personal-inline-sub-item"><div class="top"><strong>Sin subcategorías</strong><span>—</span></div><div class="foot"><span>No hay datos que distribuir.</span></div></div>`;

    const expenseRows = expenses.length ? expenses.map(exp => {
      const info = getExpenseCategoryInfo(exp.concept, exp);
      const dt = getSafeDate(exp.date || exp.fecha);
      const when = dt ? dt.toLocaleDateString('es-ES', { day:'numeric', month:'short' }) : 'Sin fecha';
      const parsedConcept = typeof parseExpenseConcept === 'function' ? parseExpenseConcept(exp.concept) : { description: '' };
      const title = parsedConcept.description || exp.merchantName || exp.detail || exp.motivo || exp.description || exp.concept || info.subcategory || categoryName || 'Gasto';
      return `
        <div class="personal-inline-expense-item">
          <div class="left min-w-0">
            <p class="truncate">${escapeHTML(title)}</p>
            <p class="truncate">${escapeHTML(when)} · ${escapeHTML(info.subcategory || 'Sin subcategoría')} · ${escapeHTML(exp.bank || 'N26')}</p>
          </div>
          <div class="right">
            <span class="amt">−${formatEUR(exp.amount)}</span>
            <button type="button" data-category-detail-edit="${escapeHTML(String(exp.id))}" class="personal-inline-edit" aria-label="Editar gasto ${escapeHTML(title)}">
              <i data-lucide="pencil-line" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>`;
    }).join('') : `<div class="personal-inline-expense-item"><div class="left"><p>No hay movimientos</p><p>Esta categoría aún no tiene gastos cargados en el ciclo actual.</p></div></div>`;

    const fixedHtml = pendingFixed.length ? pendingFixed.map(f => `
      <div class="personal-inline-fixed-pill">
        <p>${escapeHTML(f.concept || 'Gasto fijo')}</p>
        <strong>${formatEUR(f.amount)}</strong>
        <p>Pendiente · día ${escapeHTML(String(f.chargeDay || '—'))}</p>
      </div>`).join('') : `<div class="personal-inline-fixed-pill"><p>Sin pendientes</p><strong>Todo en orden</strong><p>No quedan fijos por cargar en esta categoría.</p></div>`;

    host.innerHTML = `
      <div class="personal-inline-detail">
        <div class="personal-inline-head">
          <div class="personal-inline-head-top">
            <div class="personal-inline-title min-w-0">
              <div class="personal-inline-icon" style="background:${color}22; color:${color}">
                <i data-lucide="${icon}" class="w-5 h-5"></i>
              </div>
              <div class="min-w-0">
                <p class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-apple-blue">DENTRO DE TU ESTUDIO</p>
                <h4 class="truncate">${escapeHTML(categoryName)}</h4>
                <p>Movimientos y subcategorías de este ciclo.</p>
              </div>
            </div>
            <button type="button" onclick="showPersonalCategoryOverview()" class="personal-inline-close"><i data-lucide="x" class="w-4 h-4"></i><span>Cerrar detalle</span></button>
          </div>
          <div class="personal-inline-pills">
            <span class="personal-inline-pill">Gastado <strong>${formatEUR(spent)}</strong></span>
            <span class="personal-inline-pill">Comprometido <strong>${formatEUR(committed)}</strong></span>
            <span class="personal-inline-pill">Peso del ciclo <strong>${share.toLocaleString('es-ES',{maximumFractionDigits:1})}%</strong></span>
            <span class="personal-inline-pill">Movimientos <strong>${expenses.length}</strong></span>
          </div>
          <div class="personal-inline-budget">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-[10px] font-bold text-apple-gray-500 dark:text-apple-gray-400">Control del límite de categoría</p>
                <p class="text-[10px] text-apple-gray-400 mt-1">${budget > 0 ? 'Incluye lo gastado y los compromisos pendientes.' : 'Todavía no has definido un límite para esta categoría.'}</p>
              </div>
              ${budget > 0 ? `<div class="text-right shrink-0 flex flex-col items-end gap-1"><p class="text-xs font-black ${statusColor}">${remaining < -0.005 ? 'Exceso ' + formatEUR(Math.abs(remaining)) : formatEUR(remaining) + ' libres'}</p><p class="text-[9px] text-apple-gray-400">Límite ${formatEUR(budget)}</p><button type="button" onclick="openCategoryBudgetEditor()" class="personal-inline-close" style="padding:4px 9px;font-size:10px;min-height:0">Editar límite</button></div>` : `<button type="button" onclick="openCategoryBudgetEditor()" class="personal-inline-close">Definir límite</button>`}
            </div>
            ${budget > 0 ? `<div class="personal-inline-budget-track"><div style="width:${percent}%; background:${budgetBar}"></div></div>` : ''}
          </div>
        </div>
        <div class="personal-inline-grid">
          <section class="personal-inline-pane">
            <h5>Subcategorías</h5>
            <p class="meta">Distribución de esta categoría.</p>
            <div class="personal-inline-sub-list">${subRows}</div>
          </section>
          <section class="personal-inline-pane">
            <h5>Movimientos del ciclo</h5>
            <p class="meta">Edita un gasto desde su fila.</p>
            <div class="personal-inline-expense-list">${expenseRows}</div>
          </section>
        </div>
        <div class="personal-inline-footer">
          <div class="personal-inline-pane">
            <h5>Fijos pendientes vinculados</h5>
            <p class="meta">Se mantienen aparte para que distingas lo ya pagado de lo aún comprometido.</p>
            <div class="personal-inline-fixed-strip mt-3">${fixedHtml}</div>
          </div>
        </div>
      </div>`;
    host.classList.remove('hidden');
    host.querySelectorAll('[data-category-detail-edit]').forEach(btn => btn.addEventListener('click', () => editExpense(btn.dataset.categoryDetailEdit)));
    refreshIcons(host);
    highlightCategoryCard(categoryName);
  };

  function boot(){
    ensureHeaderRemoved();
  }

  __onLedgerDOMReady(boot);
})();


/* --- [personal-wallet-mobile-v5-behavior] --- */
(function(){
  function mobile(){return window.matchMedia('(max-width:679px)').matches;}
  function syncSheet(){
    const detail=document.getElementById('personal-category-detail');
    const open=!!(mobile() && detail && !detail.classList.contains('hidden') && detail.innerHTML.trim());
    document.body.classList.toggle('personal-wallet-sheet-open',open);
  }
  function init(){
    const detail=document.getElementById('personal-category-detail');
    if(!detail)return;
    const observer=new MutationObserver(syncSheet);
    observer.observe(detail,{attributes:true,attributeFilter:['class'],childList:true,subtree:false});
    detail.addEventListener('click',ev=>{
      if(ev.target===detail && mobile() && typeof showPersonalCategoryOverview==='function')showPersonalCategoryOverview();
    });
    document.addEventListener('keydown',ev=>{
      if(ev.key==='Escape' && document.body.classList.contains('personal-wallet-sheet-open') && typeof showPersonalCategoryOverview==='function') showPersonalCategoryOverview();
    });
    window.addEventListener('resize',syncSheet,{passive:true});
    syncSheet();
  }
  __onLedgerDOMReady(init);
})();


/* --- [personal-wallet-v6-unified-map-script] --- */
(function(){
 const mobile=()=>window.matchMedia('(max-width:679px)').matches;
 const palette=['#568DFA','#38C6A7','#FFA83C','#B389F5','#FF617E','#58B9D8','#A4B155','#8397AC'];
 const categoryColors={'Hogar':'#5856D6','Supermercado':'#34C759','Comida y Ocio':'#FF9500','Transporte':'#007AFF','Salud y Deporte':'#FF2D55','Compras y Otros':'#AF52DE','Sin categoría':'#8E8E93'};
 const fmt=(v)=>typeof formatEUR==='function'?formatEUR(v):new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(v);
 function activeCycle(){try{return calculatePersonalCycle();}catch(_){return null;}}
 function collect(cycleHint){
   if(typeof window.__getMemoizedInsightsModel==='function'){
     const m=window.__getMemoizedInsightsModel(cycleHint);
     return m?{sig:m.sig,cyc:m.cyc,list:m.ringList,budget:m.rawBudget,total:m.ringTotal}:null;
   }
   const cyc=cycleHint||activeCycle();
   if(!cyc)return null;
   const exp=typeof getPersonalExpensesForCycle==='function'?getPersonalExpensesForCycle(cyc):[];
   const totals=new Map();
   exp.forEach(e=>{
     const cat=(typeof getExpenseCategoryInfo==='function'?getExpenseCategoryInfo(e.concept,e):{}).category || 'Sin categoría';
     const amt=Math.max(0,Number(e.amount||0));
     totals.set(cat,(totals.get(cat)||0)+amt);
   });
   const paid=(state.fixedExpensesCycleState||{})[cyc.activeKey]||{};
   (state.personalFixedExpenses||[]).forEach(f=>{
      if(typeof isFixedExpenseDueInCycle==='function' && !isFixedExpenseDueInCycle(f,cyc.activeKey))return;
      if(!!(paid[f.id]||paid[String(f.id)])?.paid)return;
      const amt=Math.max(0,Number(f.amount||0));
      if(amt===0)return;
      const cat=(typeof getFixedExpenseCategoryInfo==='function'?getFixedExpenseCategoryInfo(f):{}).category || 'Sin categoría';
      totals.set(cat,(totals.get(cat)||0)+amt);
   });
   const list=[...totals.entries()].filter(e=>e[1]>0).sort((a,b)=>b[1]-a[1]);
   let budget=0;
   try{budget=Number(getPersonalGeneralBudget(cyc))||0;}catch(_){budget=Number(cyc.budget||0);}
   const total=list.reduce((s,v)=>s+v[1],0);
   return {sig:'',cyc,list,budget,total};
 }
 function ensure(){
   const hero=document.getElementById('personal-hero-card');
   if(!hero)return null;
   if(!document.getElementById('wallet-v6-title')){
     const head=document.createElement('div');head.id='wallet-v6-title';
     head.innerHTML='<div><span>MI CARTERA · PRESUPUESTO</span><strong style="display:block;margin-top:3px">Distribución del ciclo</strong></div><button type="button" onclick="openModal(\'modal-edit-budget\')">Editar</button>';
     hero.insertBefore(head,hero.firstChild);
   }
   let svg=document.getElementById('wallet-v6-rings');
   const ring=hero.querySelector('.personal-ring-svg');
   if(ring&&!svg){
     svg=document.createElementNS('http://www.w3.org/2000/svg','g');svg.setAttribute('id','wallet-v6-rings');
     svg.setAttribute('transform','rotate(0 60 60)');
     ring.appendChild(svg);
   }
   if(!document.getElementById('wallet-v6-map')){
     const map=document.createElement('div');map.id='wallet-v6-map';
     map.innerHTML='<div id="wallet-v6-legend" aria-label="Categorías de gasto"></div><div id="wallet-v6-footer"></div>';
     const flex=hero.querySelector(':scope > .flex');
     if(flex)flex.insertAdjacentElement('afterend',map);else hero.appendChild(map);
   }
   const analytics=document.getElementById('personal-category-insights');
   if(analytics&&!document.getElementById('wallet-v6-expand')){
     const btn=document.createElement('button');btn.id='wallet-v6-expand';btn.type='button';btn.textContent='Mostrar categorías';
     btn.addEventListener('click',()=>{
       analytics.classList.toggle('wallet-v6-expanded');
       btn.textContent=analytics.classList.contains('wallet-v6-expanded')?'Ocultar categorías':'Mostrar categorías';
     });
     analytics.querySelector('#personal-category-overview')?.insertAdjacentElement('afterbegin',btn);
   }
   return svg;
 }
 function draw(cycleHint){
   const svg=ensure();if(!svg)return;
   const data=collect(cycleHint);if(!data)return;
   const {sig,cyc,list,budget,total}=data;
   const isMob=mobile();
   const perf=window.__getPersonalPerfCache;
   const ringDomKey=sig?`${sig}|${isMob?1:0}`:'';
   const legendNode=document.getElementById('wallet-v6-legend');
   if(perf&&ringDomKey&&perf.domWalletRingSig===ringDomKey&&(svg.childNodes.length>0||(legendNode&&legendNode.childNodes.length>0)))return;
   if(perf&&ringDomKey)perf.domWalletRingSig=ringDomKey;
   const circumference=2*Math.PI*50;
   const base=Math.max(budget,total,1);
   const allocations=list.map(([name,amount],i)=>({name,amount,color:categoryColors[name] || palette[i%palette.length]}));
   let cursor=0;
   svg.innerHTML=allocations.map((item,idx)=>{
     const available=Math.max(0,circumference-cursor);
     const actual=(item.amount/base)*circumference;
     const value=Math.min(available,actual);
     if(value<=0)return '';
     const gap=Math.min(2.1,value*.17);
     const dash=Math.max(0,value-gap);
     const safeName=typeof escapeHTML==='function'?escapeHTML(item.name):String(item.name).replace(/[&<>"']/g,'');
     const markup=`<circle cx="60" cy="60" r="50" fill="none" stroke="${item.color}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${dash.toFixed(2)} ${(circumference-dash).toFixed(2)}" stroke-dashoffset="${(-cursor).toFixed(2)}" class="wallet-v6-ring-segment" data-wallet-category-index="${idx}" role="button" tabindex="0" aria-label="Ver detalle de ${safeName}"><title>${safeName}: ${fmt(item.amount)}</title></circle>`;
     cursor+=value;
     return markup;
   }).join('')+(total>budget&&budget>0?'<circle cx="60" cy="60" r="59" fill="none" stroke="#f16a6b" stroke-width="2" stroke-dasharray="3 6" opacity=".75"><title>Presupuesto superado</title></circle>':'');
   svg.querySelectorAll('.wallet-v6-ring-segment').forEach(segment=>{
     const open=()=>{
       const item=allocations[Number(segment.dataset.walletCategoryIndex)];
       if(item && typeof openPersonalCategoryDetail==='function')openPersonalCategoryDetail(item.name);
     };
     segment.addEventListener('click',open);
     segment.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();open();}});
   });
   const legend=document.getElementById('wallet-v6-legend');
   if(legend){
     const limitsChip='<button type="button" class="wallet-v6-legend-item wallet-v6-limits-chip" data-wallet-limits="1" aria-label="Editar límites por categoría"><span class="name"><i style="background:#007AFF"></i><span>Límites</span></span><strong class="value">Editar</strong></button>';
     legend.innerHTML=(allocations.length
       ? allocations.map((item,i)=>`<button type="button" class="wallet-v6-legend-item" data-wallet-cat="${i}"><span class="name"><i style="background:${item.color}"></i><span></span></span><strong class="value">${fmt(item.amount)}</strong></button>`).join('') + limitsChip
       : '<p class="text-xs text-apple-gray-400" style="grid-column:1/-1;padding:8px">Todavía no hay gastos en este ciclo.</p>' + limitsChip);
     legend.querySelectorAll('button[data-wallet-cat]').forEach(btn=>{
       const n=Number(btn.dataset.walletCat);
       btn.querySelector('.name span').textContent=allocations[n].name;
       btn.addEventListener('click',()=>{
         const name=allocations[n]?.name;
         if(name&&typeof openPersonalCategoryDetail==='function')openPersonalCategoryDetail(name);
       });
     });
     legend.querySelector('button[data-wallet-limits]')?.addEventListener('click',()=>{
       if(typeof openCategoryBudgetEditor==='function')openCategoryBudgetEditor();
     });
     if(!legend.dataset.touchIsolated){
       legend.dataset.touchIsolated='1';
       const stopIfScrollable=(ev)=>{
         if(legend.scrollWidth>legend.clientWidth+2)ev.stopPropagation();
       };
       legend.addEventListener('touchstart',stopIfScrollable,{passive:true});
       legend.addEventListener('touchmove',stopIfScrollable,{passive:true});
     }
   }
   const footer=document.getElementById('wallet-v6-footer');
   if(footer){
     const daily=Number(cyc.dailyAllowance)||0;
     footer.innerHTML=`<div><small>Presupuesto</small><strong>${fmt(budget)}</strong></div><div><small>Comprometido</small><strong>${fmt(total)}</strong></div><div><small>Límite diario</small><strong class="${daily<0?'danger':'safe'}">${fmt(daily)}</strong></div>`;
   }
   const pct=document.getElementById('personal-ring-percent');
   if(pct&&mobile())pct.textContent=`${Math.min(100,Math.round(total/base*100))}% asignado`;
 }
 const old=window.renderPersonalCategoryInsights;
 if(typeof old==='function'){
   window.renderPersonalCategoryInsights=function(cycle){old(cycle);try{draw(cycle);}catch(err){console.warn('Wallet map',err);}};
 }
 function boot(){try{draw();}catch(err){console.warn('Wallet map',err);}}
 window.addEventListener('resize',()=>{const p=window.__getPersonalPerfCache;if(p&&p.domWalletRingSig&&!p.domWalletRingSig.endsWith(mobile()?'|1':'|0'))draw();},{passive:true});
 __onLedgerDOMReady(boot);
})();


/* --- [personal-audit-v8-behavior] --- */
(function(){
  // UI-only: collapse an empty 'pending fixed expenses' container within inline category details.
  function tidyDetails(){
    const host=document.getElementById('personal-category-detail');
    if(!host)return;
    const foot=host.querySelector('.personal-inline-footer');
    if(foot){
      const none=foot.querySelector('.personal-inline-fixed-pill p:first-child');
      foot.classList.toggle('has-no-pending',!!none && none.textContent.trim()==='Sin pendientes');
    }
  }
  function boot(){
    const host=document.getElementById('personal-category-detail');
    if(host){
      const obs=new MutationObserver(tidyDetails);
      obs.observe(host,{childList:true,subtree:false});
      tidyDetails();
    }
    // Exposes the editing controls in the intended location without duplicating actions.
    const btn=document.getElementById('wallet-v6-expand');
    if(btn){btn.setAttribute('aria-controls','personal-category-breakdown');btn.setAttribute('aria-expanded','false');
      btn.addEventListener('click',()=>btn.setAttribute('aria-expanded',String(!!document.getElementById('personal-category-insights')?.classList.contains('wallet-v6-expanded'))));}
  }
  __onLedgerDOMReady(boot);
})();


/* --- [ledger-v9-v10-scroll-and-layout-boot] --- */
(function(){
  function boot(){
    const arqueo = document.getElementById('arqueo-table-scroll');
    const expenses = document.getElementById('personal-expenses-list');
    if(arqueo){
      arqueo.tabIndex = 0;
      arqueo.setAttribute('role','region');
      arqueo.setAttribute('aria-label','Historial de arqueos, desplazable horizontal y verticalmente');
    }
    if(expenses){
      expenses.tabIndex = 0;
      expenses.setAttribute('role','region');
      expenses.setAttribute('aria-label','Historial de gastos personales con desplazamiento interno');
    }
    const workspace = document.getElementById('personal-workspace');
    const analysis = document.getElementById('personal-category-insights');
    const expensesCard = document.getElementById('personal-expenses-card');
    if(workspace && analysis && expensesCard){
      let left = document.getElementById('personal-left-stack');
      if(!left){
        left = document.createElement('div');
        left.id = 'personal-left-stack';
        workspace.insertBefore(left, analysis);
      }
      left.append(analysis, expensesCard);
    }
  }
  __onLedgerDOMReady(boot);
})();


/* --- [ledger-v11-ambient-boot] --- */
(function(){
  'use strict';
  const personal=document.getElementById('view-personal');
  const hero=document.getElementById('hero-capital-card');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const smallData=window.matchMedia('(prefers-reduced-data: reduce)');
  const enabled=()=>!reduced.matches && !smallData.matches && document.visibilityState==='visible';
  let visiblePersonal=false;
  let visibleHero=false;
  function refresh(){
    if(personal)personal.classList.toggle('ledger-ambient-visible', enabled() && visiblePersonal && !personal.classList.contains('hidden'));
    if(hero){
      // Pausa SMIL solo cuando no se ve, evitando actividad innecesaria.
      const svg=hero.querySelector('#capital-evolution-svg');
      if(svg && typeof svg.pauseAnimations==='function' && typeof svg.unpauseAnimations==='function'){
        try{if(enabled()&&visibleHero&&!hero.closest('.hidden'))svg.unpauseAnimations();else svg.pauseAnimations();}catch(_){}
      }
    }
  }
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{for(const e of entries){
      if(e.target===personal)visiblePersonal=e.isIntersecting;
      if(e.target===hero)visibleHero=e.isIntersecting;
    }refresh();},{threshold:0.01});
    if(personal)io.observe(personal);
    if(hero)io.observe(hero);
  }else{visiblePersonal=true;visibleHero=true;}
  document.addEventListener('visibilitychange',refresh,{passive:true});
  for(const mq of [reduced,smallData]){if(mq.addEventListener)mq.addEventListener('change',refresh);}
  // Cambiar de pestaña no debe dejar animaciones en secciones ocultas.
  document.addEventListener('click',e=>{if(e.target.closest('[id^="tab-desktop-"],[id^="tab-mobile-"]'))requestAnimationFrame(refresh);},{passive:true});
  refresh();
  document.addEventListener('ledger:debt-settled',()=>{
    if(reduced.matches)return;
    const card=document.getElementById('debtors-directory-card');
    if(!card)return;
    card.classList.remove('ledger-debt-closed');
    void card.offsetWidth;
    card.classList.add('ledger-debt-closed');
    card.querySelector('.ledger-settlement-seal')?.remove();
    const mark=document.createElement('span');mark.className='ledger-settlement-seal';mark.setAttribute('aria-hidden','true');
    mark.innerHTML='<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg>';
    card.append(mark);
    mark.addEventListener('animationend',()=>mark.remove(),{once:true});
    card.addEventListener('animationend',()=>card.classList.remove('ledger-debt-closed'),{once:true});
  });
})();


/* --- [ledger-v12-motion-fixes-script] --- */
(function(){
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaver = window.matchMedia('(prefers-reduced-data: reduce)');
  const html = document.documentElement;
  function syncAmbientFlag(){
    const on = document.visibilityState === 'visible' && !reduced.matches && !dataSaver.matches;
    html.classList.toggle('ledger-ambient-on', on);
  }
  function normalizePersonalToggle(){
    const btn = document.getElementById('wallet-v6-expand');
    const panel = document.getElementById('personal-category-insights');
    if(!btn || !panel) return;
    const expanded = panel.classList.contains('wallet-v6-expanded');
    btn.textContent = expanded ? 'Ocultar categorías' : 'Ver categorías';
    btn.setAttribute('aria-expanded', String(expanded));
  }
  function ensureHeroTravelerVisible(){
    const traveler = document.querySelector('#hero-capital-card .ledger-capital-traveler');
    if(traveler) traveler.setAttribute('opacity', '1');
  }
  document.addEventListener('visibilitychange', syncAmbientFlag, {passive:true});
  if(reduced.addEventListener) reduced.addEventListener('change', syncAmbientFlag);
  if(dataSaver.addEventListener) dataSaver.addEventListener('change', syncAmbientFlag);
  document.addEventListener('click', (e)=>{
    if(e.target.closest('#wallet-v6-expand')) requestAnimationFrame(normalizePersonalToggle);
    if(e.target.closest('[id^="tab-desktop-"],[id^="tab-mobile-"]')) requestAnimationFrame(syncAmbientFlag);
  }, {passive:true});
  const boot = ()=>{ syncAmbientFlag(); normalizePersonalToggle(); ensureHeroTravelerVisible(); };
  __onLedgerDOMReady(boot);
})();


/* --- [ledger-v13-hero-polish-script] --- */
(function(){
  'use strict';
  function normalizeSparklineEndpoint(){
    const svg = document.getElementById('capital-evolution-svg');
    if(!svg || !svg.viewBox || !svg.viewBox.baseVal) return;
    const vb = svg.viewBox.baseVal;
    if(!vb.width || !vb.height || !svg.clientWidth || !svg.clientHeight) return;
    const scaleX = svg.clientWidth / vb.width;
    const scaleY = svg.clientHeight / vb.height;
    if(!scaleX || !scaleY) return;
    const xFactor = scaleY / scaleX;
    svg.querySelectorAll('circle.sparkline-dot-pulse, circle.sparkline-radar-ring').forEach(circle=>{
      const r = parseFloat(circle.getAttribute('r') || '0');
      if(!r) return;
      const ellipse = document.createElementNS('http://www.w3.org/2000/svg','ellipse');
      for(const attr of circle.getAttributeNames()){
        if(attr === 'r') continue;
        ellipse.setAttribute(attr, circle.getAttribute(attr));
      }
      ellipse.setAttribute('rx', String((r * xFactor).toFixed(3)));
      ellipse.setAttribute('ry', String(r.toFixed(3)));
      circle.replaceWith(ellipse);
    });
  }
  function refreshHeroMotion(){
    const html = document.documentElement;
    const active = html.classList.contains('ledger-ambient-on');
    const hero = document.getElementById('hero-capital-card');
    if(!hero) return;
    hero.classList.toggle('ledger-hero-animated', active);
  }
  // La geometría del endpoint SVG la gestiona ledger-v16-endpoint-geometry (con ResizeObserver + rAF)
  document.addEventListener('visibilitychange', refreshHeroMotion, {passive:true});
  document.addEventListener('click', e=>{ if(e.target.closest('[id^="tab-desktop-"],[id^="tab-mobile-"]')) requestAnimationFrame(refreshHeroMotion); }, {passive:true});
  const boot = ()=>{ refreshHeroMotion(); };
  __onLedgerDOMReady(boot);
})();


/* --- [ledger-v16-endpoint-geometry] --- */
/* Keep the animated endpoint visually circular under non-uniform SVG scaling. */
(function(){
 'use strict';
 const root=document.getElementById('capital-evolution-svg');
 if(!root) return;
 let scheduled=false;
 function repair(){
   scheduled=false;
   const vb=root.viewBox?.baseVal;
   if(!vb || !vb.width || !vb.height || !root.clientWidth || !root.clientHeight) return;
   const ratio=(root.clientHeight/vb.height)/(root.clientWidth/vb.width);
   root.querySelectorAll('.sparkline-dot-pulse,.sparkline-radar-ring').forEach(el=>{
     const r=Number(el.dataset.ledgerBaseRadius || el.getAttribute('r') || el.getAttribute('ry') || 0);
     if(!(r>0)) return;
     if(el.tagName.toLowerCase() === 'circle'){
       const replacement=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
       for(const a of el.attributes) if(a.name!=='r')replacement.setAttribute(a.name,a.value);
       replacement.dataset.ledgerBaseRadius=String(r);
       replacement.setAttribute('rx',String(r*ratio));
       replacement.setAttribute('ry',String(r));
       el.replaceWith(replacement);
     } else {
       if(Math.abs(Number(el.getAttribute('rx'))-r*ratio)>.025)el.setAttribute('rx',String(r*ratio));
       if(Math.abs(Number(el.getAttribute('ry'))-r)>.025)el.setAttribute('ry',String(r));
     }
   });
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(repair);}}
 const observer=new MutationObserver(schedule);
 observer.observe(root,{childList:true});
 if('ResizeObserver' in window){const resizeObserver=new ResizeObserver(schedule);resizeObserver.observe(root);}
 else window.addEventListener('resize',schedule,{passive:true});
 schedule();
})();


/* --- [ledger-v24-5-viewport] --- */
// Presentation-only adaptation to the iOS visual viewport; no data writes.
(function(){
 const root=document.documentElement, vv=window.visualViewport;
 function sync(){root.style.setProperty('--v245-vv-top',(vv?vv.offsetTop:0)+'px');root.style.setProperty('--v245-vv-height',(vv?vv.height:window.innerHeight)+'px');}
 sync(); window.addEventListener('resize',sync,{passive:true});
 if(vv){vv.addEventListener('resize',sync,{passive:true});vv.addEventListener('scroll',sync,{passive:true});}
 document.addEventListener('focusin',function(e){if(!e.target.matches('#modal-edit-madre input:not([type=radio]),#modal-edit-acciones input:not([type=radio])'))return; if(!window.matchMedia('(max-width:679px)').matches)return; const field=e.target; setTimeout(function(){if(document.activeElement!==field)return;sync();const r=field.getBoundingClientRect(),card=field.closest('.apple-card');if(!card)return;const c=card.getBoundingClientRect();if(r.bottom>c.bottom-12)card.scrollTop+=r.bottom-c.bottom+20;else if(r.top<c.top+12)card.scrollTop-=c.top-r.top+20;},300);});
})();


/* --- [v25-smart-movements-logic] --- */
(()=>{
 const grid=document.getElementById('bank-cards-grid'); if(!grid||!window.supabase)return;
 const api=supabaseClient;
 const syncDialogBody=()=>document.body.classList.toggle('dialog-modal-open',Boolean(document.querySelector('dialog[open]')));
 window.__syncLedgerDialogState=syncDialogBody;
 const paintIcons=root=>{if(typeof refreshIcons==='function')refreshIcons(root);else if(window.lucide&&typeof window.lucide.createIcons==='function')window.lucide.createIcons();};

 const panel=document.createElement('dialog');
 panel.id='smart-movements';
 panel.className='v252-dialog';
 panel.setAttribute('aria-label','Movimientos inteligentes');
 document.body.append(panel);

 const trigger=document.createElement('button');
 trigger.type='button';
 trigger.id='v252-smart-trigger';
 trigger.className='apple-card v252-trigger ios-tap';
 trigger.setAttribute('aria-haspopup','dialog');
 grid.parentElement.before(trigger);

 function el(tag,txt,parent,cls){const x=document.createElement(tag);if(txt)x.textContent=txt;if(cls)x.className=cls;if(parent)parent.append(x);return x;}
 function icon(name,parent,cls='w-4 h-4'){const i=document.createElement('i');i.setAttribute('data-lucide',name);i.className=cls;if(parent)parent.append(i);return i;}

 const head=el('div','',panel,'v252-dialog-head');
 const headBrand=el('div','',head,'v252-dialog-brand');
 const headBadge=el('span','',headBrand,'v252-head-icon');
 icon('sparkles',headBadge,'w-4 h-4');
 const headTitles=el('div','',headBrand,'v252-head-titles');
 el('span','AIRTM SMART INBOX',headTitles,'v252-head-kicker');
 const summary=el('h2','Movimientos inteligentes',headTitles);

 const close=el('button','',head,'v252-close ios-tap');
 close.type='button';
 close.setAttribute('aria-label','Cerrar');
 icon('x',close,'w-4 h-4');
 close.onclick=()=>{panel.close();syncDialogBody();};
 panel.addEventListener('close',syncDialogBody);

 const triggerIcon=el('span','',trigger,'v252-symbol');
 icon('arrow-left-right',triggerIcon,'w-4 h-4');
 const triggerCopy=el('span','',trigger,'v252-trigger-copy');
 el('strong','Movimientos inteligentes',triggerCopy);
 const triggerStatus=el('small','Conectar Smart Inbox',triggerCopy);
 const count=el('span','',trigger,'v252-count');
 const chevronWrap=el('span','',trigger,'v252-chevron');
 icon('chevron-right',chevronWrap,'w-4 h-4');

 trigger.onclick=()=>{if(!panel.open){panel.showModal();syncDialogBody();if(typeof window.__syncModalViewport==='function')requestAnimationFrame(window.__syncModalViewport);}};
 panel.addEventListener('click',e=>{if(e.target===panel){panel.close();syncDialogBody();}});

 const msg=el('div','Conecta tu cuenta privada para consultar movimientos pendientes.',panel,'sm-muted v252-lead-msg');
 const controls=el('div','',panel,'sm-row v252-toolbar');
 const body=el('div','',panel,'v252-entries-list');
 paintIcons(trigger);
 paintIcons(head);

 let busy=false,session=null;
 const fmt=(n,c)=>new Intl.NumberFormat('es-ES',{style:'currency',currency:c}).format(n);
 const us=n=>Number(n).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' USDC';
 function error(e){msg.textContent=e?.message||String(e);msg.className='sm-error v252-lead-msg';}
 function button(txt,parent,fn,primary=false,iconName=null){
  const b=el('button','',parent,primary?'sm-primary ios-tap':'ios-tap');
  b.type='button';
  if(iconName)icon(iconName,b,'w-3.5 h-3.5 shrink-0');
  el('span',txt,b);
  b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await fn();}catch(e){error(e);}finally{busy=false;b.disabled=false;}};
  return b;
 }
 async function rpc(id,action,bank=null,expected=null){
  const {data,error}=await api.rpc('ledger_airtm_resolve',{p_id:id,p_action:action,p_bank:bank,p_expected:expected});
  if(error)throw error;
  return data;
 }

 /* Non-destructive Recommendation Engine (mirrors V17 inflow history + live balances) */
 const BIZUM_EUR_POOL=['Santander','BBVA','Imagin','Sabadell','ING','Openbank','N26'];
 const IBAN_ES_POOL=['Santander','BBVA','Imagin','Sabadell','ING','Openbank','N26'];
 function computeInflowIdleMap(){
  let stored={};
  try{const raw=localStorage.getItem('CAPITAL_LEDGER_BANK_LAST_INFLOW_V1');if(raw)stored=JSON.parse(raw)||{};}catch(_){}
  const latest={...stored};
  const reg=(b,d)=>{if(!b||!d)return;const c=String(d).slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(c))return;if(!latest[b]||c>latest[b])latest[b]=c;};
  const hist=Array.isArray(state?.arqueoHistory)?[...state.arqueoHistory].sort((a,b)=>String(a.timestamp||'').localeCompare(String(b.timestamp||''))):[];
  for(let i=0;i<hist.length;i++){
   const curr=hist[i],prev=i>0?hist[i-1]:null,d=String(curr.timestamp||'').slice(0,10),bo=curr.bancos||{};
   Object.keys(bo).forEach(k=>{
    const cv=Number(bo[k]||0),pv=prev&&prev.bancos?Number(prev.bancos[k]||0):null;
    if(pv!==null&&(cv-pv)>=0.01)reg(k,d);
    else if(pv===null&&cv>0&&!latest[k])reg(k,d);
   });
  }
  if(hist.length>0&&state?.bancos){
   const last=hist[hist.length-1];
   const now=new Date();
   const todayIso=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
   Object.keys(state.bancos).forEach(k=>{
    const lv=Number(state.bancos[k]||0),sv=last.bancos?Number(last.bancos[k]||0):0;
    if((lv-sv)>=0.01)reg(k,todayIso);
   });
  }
  const now=new Date(),todayNoon=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12,0,0);
  const idleDays={};
  Object.keys(latest).forEach(k=>{
   const p=String(latest[k]).slice(0,10).split('-').map(Number);
   if(p.length===3){
    const dt=new Date(p[0],p[1]-1,p[2],12,0,0);
    idleDays[k]=Math.max(0,Math.round((todayNoon-dt)/86400000));
   }
  });
  return idleDays;
 }

 function recommendBankForOp(op,banks,idleMap){
  if(!Array.isArray(banks)||!banks.length)return {bank:'',reason:''};
  const m=String(op.method||'').toLowerCase();
  const getBal=b=>Number((typeof state==='object'&&state?.bancos?.[b])||0);
  const getIdle=b=>typeof idleMap[b]==='number'?idleMap[b]:null;
  const effIdle=b=>{const d=getIdle(b);return d===null?9999:d;};
  const rotIdx=b=>{const r=typeof DAILY_FUNDING_ROTATION!=='undefined'&&Array.isArray(DAILY_FUNDING_ROTATION)?DAILY_FUNDING_ROTATION:[];const idx=r.indexOf(b);return idx===-1?99:idx;};

  let pool=[...banks];
  let methodLabel='';

  if(op.currency==='PEN'){
   if(m.includes('yape')||m.includes('bcp')||m.includes('credito')||m.includes('crédito')){
    pool=banks.filter(b=>b==='BCP'); methodLabel='Yape / BCP';
   }else if(m.includes('interbank')||m.includes('plin')){
    pool=banks.filter(b=>b==='Interbank'); methodLabel='Interbank';
   }else{
    methodLabel='Grupo PEN';
   }
  }else{
   const directRules=[
    ['Sabadell',/sabadell/],['Santander',/santander/],['BBVA',/bbva/],
    ['Imagin',/imagin|caixabank|caixa/],['Openbank',/openbank/],['ING',/\bing\b/],
    ['N26',/n26/],['Monzo',/monzo/],['Wise',/wise/],['Bunq',/bunq/],
    ['Vivid',/vivid/],['Trade',/trade/]
   ];
   let matchedDirect=null;
   for(const [bKey,rx] of directRules){if(banks.includes(bKey)&&rx.test(m)){matchedDirect=bKey;break;}}
   if(matchedDirect){
    pool=[matchedDirect]; methodLabel=matchedDirect;
   }else if(m.includes('bizum')){
    pool=BIZUM_EUR_POOL.filter(b=>banks.includes(b)); methodLabel='Bizum';
   }else if(m.includes('banco de espa')||m.includes('españa')||m.includes('espana')||m.includes('iban')||m.includes('sepa')){
    pool=IBAN_ES_POOL.filter(b=>banks.includes(b)); methodLabel='IBAN ES';
   }else{
    methodLabel='Cuenta EUR';
   }
  }
  if(!pool.length)pool=[...banks];

  const delta=Number(op.bank_delta||0);
  const needed=Math.abs(delta);
  let ranked=[...pool];

  if(delta<0){
   const enough=ranked.filter(b=>getBal(b)+0.005>=needed);
   if(enough.length){
    ranked=enough.sort((a,b)=>(effIdle(b)-effIdle(a))||(getBal(b)-getBal(a))||(rotIdx(a)-rotIdx(b)));
   }else{
    ranked.sort((a,b)=>(getBal(b)-getBal(a))||(effIdle(b)-effIdle(a)));
   }
  }else{
   ranked.sort((a,b)=>(effIdle(b)-effIdle(a))||(getBal(a)-getBal(b))||(rotIdx(a)-rotIdx(b)));
  }

  const chosen=ranked[0]||banks[0];
  const d=getIdle(chosen);
  const idleTxt=d===null?'sin ingresos previos':(d===0?'activo hoy':`${d}d inactivo`);
  const balTxt=fmt(getBal(chosen),op.currency);
  const reason=delta<0?`${methodLabel} · ${idleTxt} · disp. ${balTxt}`:`${methodLabel} · ${idleTxt}`;
  return {bank:chosen,reason};
 }

 function normalizeAirtmOp(op){
  const incoming=Number(op.bank_delta)>0;
  return {
   id:String(op.transaction_id||''),
   source:'AirTM',
   account:'AirTM · '+(op.method||'Bóveda'),
   type:incoming?'in':'out',
   amount:Math.abs(Number(op.bank_delta||0)),
   currency:op.currency,
   date:op.received_at,
   description:(op.method||'AirTM')+' · '+(op.usdc_delta>0?'+':'')+us(op.usdc_delta),
   status:'pending',
   _airtm:op
  };
 }

 function normalizeBankOp(raw){
  if(!raw||typeof raw!=='object')return null;
  const id=String(raw.id||'').trim();
  const amount=Math.abs(Number(raw.amount||0));
  const currency=String(raw.currency||'').toUpperCase();
  if(!id||!(amount>0)||!['EUR','PEN'].includes(currency))return null;
  if(raw.status&&raw.status!=='pending')return null;
  const src=String(raw.source||'Banco').trim();
  const acc=String(raw.account||src||'Cuenta').trim();
  const desc=String(raw.description||'Movimiento bancario').trim();
  if(src==='BCP'&&/tarjeta\s+de\s+cr[eé]dito|tarjeta\s+cr[eé]dito|consumo\s+con\s+tarjeta|compra\s+con\s+tarjeta|gasto\s+de\s+tarjeta/i.test(`${acc} ${desc}`))return null;
  return {
   id:id,
   source:src,
   account:acc,
   type:raw.type==='in'?'in':'out',
   amount:Number(amount.toFixed(2)),
   currency:currency,
   date:raw.date||new Date().toISOString(),
   description:desc,
   status:'pending'
  };
 }

 /* --- Cruce banco + AirTM (solo soles): mismo importe, mismo sentido, máx. 30 min y una única pareja posible --- */
 const splitPairs=new Set();
 function pairInboxItems(list){
  const fits=(a,b)=>a.currency==='PEN'&&b.currency==='PEN'&&a.type===b.type&&Math.round(a.amount*100)===Math.round(b.amount*100)&&Math.abs(new Date(a.date)-new Date(b.date))<=30*60000&&!splitPairs.has(a.id+'|'+b.id);
  const airtm=list.filter(x=>x._airtm),banks=list.filter(x=>!x._airtm&&['BCP','Interbank'].includes(x.source));
  const used=new Set();
  for(const a of airtm){
   const c=banks.filter(b=>fits(a,b));
   if(c.length!==1||airtm.filter(x=>fits(x,c[0])).length!==1)continue;
   a._pair=c[0];used.add(c[0]);
  }
  return list.filter(x=>!used.has(x));
 }

 async function fetchBankSmartInbox(){
  const client=api||window.supabaseClient;
  const {data,error:err}=await client.from('app_config').select('value').eq('key','smart_bank_inbox').maybeSingle();
  if(err)throw err;
  const val=(data&&data.value&&typeof data.value==='object')?data.value:{};
  const items=Array.isArray(val.items)?val.items:[];
  const resolvedIds=Array.isArray(val.resolvedIds)?val.resolvedIds:[];
  return {items,resolvedIds};
 }

 async function resolveBankSmartItem(item,action,chosenBank){
  const client=api||window.supabaseClient;
  const {items,resolvedIds}=await fetchBankSmartInbox();
  const stillPending=items.some(x=>String(x?.id)===String(item.id)&&(!x.status||x.status==='pending'));
  if(!stillPending)return;
  if(action==='apply'){
   if(!chosenBank||!state?.bancos||state.bancos[chosenBank]===undefined)throw Error('Cuenta bancaria inválida');
   if(typeof window.__lockTodayOpeningBaseline==='function')window.__lockTodayOpeningBaseline();
   const delta=item.type==='in'?Number(item.amount):-Number(item.amount);
   const currentBal=Number(state.bancos[chosenBank]||0);
   state.bancos[chosenBank]=Number((currentBal+delta).toFixed(2));
   if(delta>0){
    try{
     const now=new Date();
     const todayIso=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
     const raw=localStorage.getItem('CAPITAL_LEDGER_BANK_LAST_INFLOW_V1');
     const map=raw?(JSON.parse(raw)||{}):{};
     if(!map[chosenBank]||todayIso>map[chosenBank])map[chosenBank]=todayIso;
     localStorage.setItem('CAPITAL_LEDGER_BANK_LAST_INFLOW_V1',JSON.stringify(map));
    }catch(_){}
   }
   await window.saveGlobalConfigToCloud();
   if(typeof window.renderAirtmModule==='function')window.renderAirtmModule();
   if(typeof window.renderLiquidityAdvisor==='function')window.renderLiquidityAdvisor();
  }
  const nextItems=items.filter(x=>String(x?.id)!==String(item.id));
  const nextResolved=Array.from(new Set([...resolvedIds.map(String),String(item.id)])).slice(-1000);
  const {error:upErr}=await client.from('app_config').upsert({
   key:'smart_bank_inbox',
   value:{items:nextItems,resolvedIds:nextResolved}
  });
  if(upErr)throw upErr;
 }

 function login(){
  triggerStatus.textContent='Conectar cuenta privada';
  count.textContent='';
  trigger.classList.remove('has-pending');
  controls.replaceChildren();
  body.replaceChildren();
  summary.textContent='Movimientos inteligentes';
  msg.textContent='Inicia sesión con tu cuenta privada de Supabase para sincronizar correos de AirTM, ING, Interbank y BCP.';
  msg.className='sm-muted v252-lead-msg';
  const loginBox=el('div','',body,'v252-login-card');
  const email=el('input','',loginBox);
  email.type='email';email.placeholder='Correo de acceso';email.autocomplete='username';
  const pw=el('input','',loginBox);
  pw.type='password';pw.placeholder='Contraseña';pw.autocomplete='current-password';
  button('Conectar Smart Inbox',loginBox,async()=>{
   const {data,error}=await api.auth.signInWithPassword({email:email.value,password:pw.value});
   pw.value='';if(error)throw error;session=data.session;await refresh();
  },true,'lock');
  paintIcons(panel);
 }

 async function refresh(){
  if(!session){login();return;}
  let [airtmRes,bankInbox]=await Promise.all([
   api.from('ledger_airtm_inbox').select('transaction_id,received_at,method,currency,bank_delta,usdc_delta').eq('status','pending').order('received_at',{ascending:true}).limit(100),
   fetchBankSmartInbox().catch(e=>{console.warn('smart_bank_inbox:',e);return {items:[],resolvedIds:[]};})
  ]);
  if(airtmRes.error)throw airtmRes.error;

  // Auto-account 100% certain matches (EUR Enable Banking or PEN email pairs) BEFORE showing pending cards
  if((airtmRes.data||[]).length>0 && typeof window.reconcileAirtmWithBanks==='function' && !refresh._reconciling){
   refresh._reconciling=true;
   try{
    const recon=await window.reconcileAirtmWithBanks(true);
    if(Array.isArray(recon?.reconciled?.applied) && recon.reconciled.applied.length>0){
     [airtmRes,bankInbox]=await Promise.all([
      api.from('ledger_airtm_inbox').select('transaction_id,received_at,method,currency,bank_delta,usdc_delta').eq('status','pending').order('received_at',{ascending:true}).limit(100),
      fetchBankSmartInbox().catch(e=>{console.warn('smart_bank_inbox:',e);return {items:[],resolvedIds:[]};})
     ]);
     if(airtmRes.error)throw airtmRes.error;
    }
   }finally{
    refresh._reconciling=false;
   }
  }

  const unified=[
   ...(airtmRes.data||[]).map(normalizeAirtmOp),
   ...(bankInbox.items||[]).map(normalizeBankOp).filter(Boolean)
  ].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
  const GRACE_MS=5*60*1000;
  const nowMs=Date.now();
  const entries=pairInboxItems(unified).filter(item=>{
   // Give standalone BCP/Interbank emails at least 5 minutes for the matching AirTM email to arrive & auto-reconcile
   if(!item._airtm && !item._pair && ['BCP','Interbank'].includes(item.source)){
    const t=new Date(item.date).getTime();
    if(Number.isFinite(t) && (nowMs-t)>=0 && (nowMs-t)<GRACE_MS) return false;
   }
   return true;
  });

  const totalPending=entries.length;
  const prev=count.textContent;
  count.textContent=totalPending?String(totalPending)+(totalPending>=100?'+':''):'';
  triggerStatus.textContent=totalPending?`${totalPending} ${totalPending===1?'operación pendiente':'operaciones por revisar'}`:'Sin movimientos pendientes';
  trigger.classList.toggle('has-pending',!!totalPending);
  if(count.textContent&&prev!==count.textContent){trigger.classList.remove('v252-arrival');void trigger.offsetWidth;trigger.classList.add('v252-arrival');}
  summary.textContent=totalPending?`Movimientos · ${totalPending} pendientes`:'Movimientos inteligentes';
  msg.textContent=totalPending?'Revisa y confirma cada operación (AirTM, ING, Interbank o BCP) antes de aplicar el cambio al saldo.':'Bandeja al día. No hay movimientos pendientes.';
  msg.className='sm-muted v252-lead-msg';
  body.replaceChildren();
  controls.replaceChildren();

  button('Actualizar',controls,refresh,false,'refresh-cw');
  const settings=el('details','',controls,'v252-settings');
  const sumEl=el('summary','',settings);
  icon('user-check',sumEl,'w-3.5 h-3.5');
  el('span','Cuenta',sumEl);
  button('Cerrar sesión',settings,async()=>{if(typeof window.clearLocalLedgerCaches==='function')window.clearLocalLedgerCaches();await api.auth.signOut();location.reload();},false,'log-out');

  const idleMap=computeInflowIdleMap();

  for(const item of entries){
   if(item._pair){
    const op=item._airtm,mate=item._pair,bank=mate.source;
    const incoming=Number(op.bank_delta)>0;
    const card=el('div','',body,'sm-entry');
    card.classList.toggle('sm-incoming',incoming);
    const topBar=el('div','',card,'v252-entry-top');
    const badge=el('span','',topBar,'v252-op-pill '+(incoming?'is-in':'is-out'));
    icon('link',badge,'w-3.5 h-3.5');
    el('span',`${bank} + AirTM · Coinciden`,badge);
    el('strong',(incoming?'+':'')+fmt(op.bank_delta,op.currency),card,'v252-op-amount');
    el('div',`${mate.description} · ${new Date(mate.date).toLocaleString('es-ES',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}`,card,'sm-muted v252-op-meta');
    const preview=el('div','Consultando previsualización de saldos…',card,'sm-preview');
    let expected=null;
    const actions=el('div','',card,'v252-entry-actions');
    const apply=button('Confirmar las dos',actions,async()=>{
     if(!expected)return;
     if(!window.confirm('¿Confirmas que los saldos aún no incluyen este movimiento?'))return;
     if(typeof window.__lockTodayOpeningBaseline==='function')window.__lockTodayOpeningBaseline();
     await rpc(op.transaction_id,'apply',bank,expected);
     await resolveBankSmartItem(mate,'ignore',null);
     try{await window.syncAllFromCloud(true);}catch(e){console.warn(e);}
     await refresh();
    },true,'check');
    apply.disabled=true;
    button('No son el mismo',actions,async()=>{splitPairs.add(item.id+'|'+mate.id);await refresh();},false,'x-circle').classList.add('v252-discard');
    rpc(op.transaction_id,'preview',bank).then(p=>{
     expected=p.before;
     preview.textContent=bank+': '+fmt(p.before.bank,op.currency)+' → '+fmt(p.after.bank,op.currency)+'\nAirtm: '+us(p.before.airtm_usdc)+' → '+us(p.after.airtm_usdc);
     apply.disabled=false;
    }).catch(e=>{preview.textContent='No se pudo consultar el saldo. '+(e.message||'');});
    continue;
   }
   if(item._airtm){
    const op=item._airtm;
    const incoming=Number(op.bank_delta)>0;
    const card=el('div','',body,'sm-entry');
    card.classList.toggle('sm-incoming',incoming);

    const topBar=el('div','',card,'v252-entry-top');
    const badge=el('span','',topBar,'v252-op-pill '+(incoming?'is-in':'is-out'));
    icon(incoming?'arrow-down-left':'arrow-up-right',badge,'w-3.5 h-3.5');
    el('span',incoming?'AirTM · Retiro completado':'AirTM · Fondos agregados',badge);
    el('span','ID '+String(op.transaction_id||'').slice(-8),topBar,'v252-tx-id');

    el('strong',(incoming?'+':'')+fmt(op.bank_delta,op.currency),card,'v252-op-amount');
    el('div',op.method+' · '+new Date(op.received_at).toLocaleString('es-ES',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' · '+(op.usdc_delta>0?'+':'')+us(op.usdc_delta),card,'sm-muted v252-op-meta');

    const flow=el('div','',card,'v252-flow');
    el('span','Airtm '+(op.usdc_delta>0?'+':'')+us(op.usdc_delta),flow,'v252-flow-side');
    const arrowWrap=el('span','',flow,'v252-flow-arrow');
    icon(incoming?'arrow-right':'arrow-left',arrowWrap,'w-3.5 h-3.5');
    const flowBankSpan=el('span',(incoming?'+':'')+fmt(op.bank_delta,op.currency)+' · Banco',flow,'v252-flow-side');

    const banks=op.currency==='EUR'?EURO_BANK_KEYS:PEN_BANK_KEYS;
    const rec=recommendBankForOp(op,banks,idleMap);

    const assignHead=el('div','',card,'v252-assign-head');
    el('span','Bóveda bancaria',assignHead,'v252-assign-title');
    const recBadge=el('span','',assignHead,'v252-rec-badge');
    icon('sparkles',recBadge,'w-3 h-3');
    const recText=el('span',rec.bank?`Recomendado · ${rec.reason}`:'Selecciona banco',recBadge);

    const row=el('div','',card,'sm-row v252-select-row');
    const select=el('select','',row);
    select.setAttribute('aria-label','Cuenta bancaria');
    const emptyOpt=el('option','Seleccionar banco…',select);
    emptyOpt.value='';
    for(const bank of banks){
     const opt=el('option',bank===rec.bank?`${bank} · Recomendado`:bank,select);
     opt.value=bank;
    }
    if(rec.bank)select.value=rec.bank;

    const preview=el('div','',card,'sm-preview');
    let expected=null,chosen=null,seq=0;

    const apply=button('Confirmar movimiento',card,async()=>{
     if(!expected||chosen!==select.value)return;
     if(!window.confirm('¿Confirmas que ninguno de los dos saldos incluye ya este movimiento?'))return;
     if(typeof window.__lockTodayOpeningBaseline==='function')window.__lockTodayOpeningBaseline();
     await rpc(op.transaction_id,'apply',chosen,expected);
     try{await window.syncAllFromCloud(true);}catch(e){console.warn(e);}
     await refresh();
    },true,'check');
    apply.disabled=true;

    async function showPreview(){
     const token=++seq;
     expected=null;chosen=null;apply.disabled=true;preview.textContent='';
     const bank=select.value;
     flowBankSpan.textContent=(incoming?'+':'')+fmt(op.bank_delta,op.currency)+' · '+(bank||'Banco');
     if(rec.bank&&bank===rec.bank){
      recBadge.classList.remove('is-manual');
      recText.textContent=`Recomendado · ${rec.reason}`;
     }else if(bank){
      recBadge.classList.add('is-manual');
      recText.textContent=`Selección manual · ${bank}`;
     }else{
      recBadge.classList.add('is-manual');
      recText.textContent='Selecciona una cuenta';
     }
     if(!bank)return;
     preview.textContent='Consultando previsualización de saldos…';
     try{
      const p=await rpc(op.transaction_id,'preview',bank);
      if(select.value!==bank||token!==seq)return;
      expected=p.before;chosen=bank;
      const bankLine=p.bank_synced_by_enable_banking
        ? (bank+': '+fmt(p.before.bank,op.currency)+' (sincronizado vía banco · sin duplicar)')
        : (bank+': '+fmt(p.before.bank,op.currency)+' → '+fmt(p.after.bank,op.currency));
      preview.textContent=bankLine+'\nAirtm: '+us(p.before.airtm_usdc)+' → '+us(p.after.airtm_usdc)+'\nEquivalente: '+fmt(p.before.airtm_eur,'EUR')+' → '+fmt(p.after.airtm_eur,'EUR')+' (tipo guardado)';
      apply.disabled=false;
     }catch(e){
      if(token===seq){preview.textContent='No se pudo consultar el saldo. '+(e.message||'');}
     }
    }

    select.onchange=showPreview;
    const retry=button('Refrescar cálculo',row,showPreview,false,'rotate-cw');
    retry.classList.add('v252-retry');

    const footerActions=el('div','',card,'v252-entry-actions');
    footerActions.append(apply);
    const discard=button('Ya contabilizado / descartar',footerActions,async()=>{
     if(!window.confirm('¿Descartar sin modificar saldos?'))return;
     await rpc(op.transaction_id,'ignore');
     await refresh();
    },false,'x-circle');
    discard.classList.add('v252-discard');

    if(select.value)showPreview();
    continue;
   }

   /* --- Direct Bank Smart Movement Card (ING / Interbank / BCP) --- */
   const incoming=item.type==='in';
   const signedDelta=incoming?Number(item.amount):-Number(item.amount);
   const card=el('div','',body,'sm-entry');
   card.classList.toggle('sm-incoming',incoming);

   const topBar=el('div','',card,'v252-entry-top');
   const badge=el('span','',topBar,'v252-op-pill '+(incoming?'is-in':'is-out'));
   icon(incoming?'arrow-down-left':'arrow-up-right',badge,'w-3.5 h-3.5');
   el('span',`${item.source} · ${incoming?'Ingreso':'Salida'}`,badge);
   el('span','OP '+String(item.id).slice(-10),topBar,'v252-tx-id');

   el('strong',(incoming?'+':'')+fmt(signedDelta,item.currency),card,'v252-op-amount');
   const dtObj=new Date(item.date);
   const dtTxt=isNaN(dtObj.getTime())?String(item.date):dtObj.toLocaleString('es-ES',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
   el('div',`${item.account} · ${dtTxt}`,card,'sm-muted v252-op-meta');

   const flow=el('div','',card,'v252-flow');
   el('span',item.description,flow,'v252-flow-side');

   const banks=item.currency==='EUR'?EURO_BANK_KEYS:PEN_BANK_KEYS;
   const directBank=banks.includes(item.source)?item.source:recommendBankForOp({method:item.source+' '+item.account,currency:item.currency,bank_delta:signedDelta},banks,idleMap).bank;

   const assignHead=el('div','',card,'v252-assign-head');
   el('span','Bóveda bancaria',assignHead,'v252-assign-title');
   const recBadge=el('span','',assignHead,'v252-rec-badge');
   icon('building-2',recBadge,'w-3 h-3');
   const recText=el('span',directBank?`Detectado · ${item.account}`:'Selecciona banco',recBadge);

   const row=el('div','',card,'sm-row v252-select-row');
   const select=el('select','',row);
   select.setAttribute('aria-label','Cuenta bancaria');
   const emptyOpt=el('option','Seleccionar banco…',select);
   emptyOpt.value='';
   for(const bank of banks){
    const opt=el('option',bank===directBank?`${bank} · Detectado`:bank,select);
    opt.value=bank;
   }
   if(directBank)select.value=directBank;

   const preview=el('div','',card,'sm-preview');
   let chosenBank=null;

   const apply=button('Confirmar movimiento',card,async()=>{
    if(!chosenBank||chosenBank!==select.value)return;
    if(!window.confirm(`¿Confirmas aplicar ${(incoming?'+':'')+fmt(signedDelta,item.currency)} al saldo de ${chosenBank}?`))return;
    await resolveBankSmartItem(item,'apply',chosenBank);
    await refresh();
   },true,'check');
   apply.disabled=true;

   function updateBankPreview(){
    chosenBank=null;apply.disabled=true;preview.textContent='';
    const bank=select.value;
    if(directBank&&bank===directBank){
     recBadge.classList.remove('is-manual');
     recText.textContent=`Detectado · ${item.account}`;
    }else if(bank){
     recBadge.classList.add('is-manual');
     recText.textContent=`Selección manual · ${bank}`;
    }else{
     recBadge.classList.add('is-manual');
     recText.textContent='Selecciona una cuenta';
    }
    if(!bank)return;
    const beforeBal=Number(state?.bancos?.[bank]||0);
    const afterBal=Number((beforeBal+signedDelta).toFixed(2));
    chosenBank=bank;
    preview.textContent=`${bank}: ${fmt(beforeBal,item.currency)} → ${fmt(afterBal,item.currency)}`;
    apply.disabled=false;
   }

   select.onchange=updateBankPreview;
   const retry=button('Refrescar cálculo',row,updateBankPreview,false,'rotate-cw');
   retry.classList.add('v252-retry');

   const footerActions=el('div','',card,'v252-entry-actions');
   footerActions.append(apply);
   const discard=button('Ya contabilizado / descartar',footerActions,async()=>{
    if(!window.confirm('¿Descartar sin modificar saldos?'))return;
    await resolveBankSmartItem(item,'ignore',null);
    await refresh();
   },false,'x-circle');
   discard.classList.add('v252-discard');

   if(select.value)updateBankPreview();
  }
  paintIcons(panel);
  paintIcons(trigger);
 }

 const bootSmartInbox = () => {
  if (!window.__ledgerAuthUnlocked) return;
  api.auth.getSession().then(async r=>{session=r.data.session;await refresh();}).catch(error);
 };
 if (window.__ledgerAuthUnlocked) bootSmartInbox();
 else window.addEventListener('ledger-auth-unlocked', bootSmartInbox, { once: true });
 trigger.addEventListener('click',()=>{if(!busy&&session&&window.__ledgerAuthUnlocked)refresh().catch(error);});
 setInterval(()=>{if(window.__ledgerAuthUnlocked&&session&&!busy&&!panel.open&&!document.hidden)refresh().catch(error);},60000);
})();


/* --- [v252-cycle-dialog-setup] --- */
(()=>{const card=document.getElementById('liquidity-compact-card'),host=document.getElementById('liquidity-advisor-content');if(!card||!host)return;const sync=()=>window.__syncLedgerDialogState&&window.__syncLedgerDialogState();const d=document.createElement('dialog');d.id='v252-cycle-dialog';d.className='v252-dialog';d.setAttribute('aria-label','Liquidez y recomendaciones');const h=document.createElement('div');h.className='v252-dialog-head';const title=document.createElement('h2');title.textContent='Liquidez y recomendaciones';const close=document.createElement('button');close.type='button';close.className='v252-close ios-tap';close.innerHTML='<i data-lucide="x" class="w-4 h-4"></i>';close.setAttribute('aria-label','Cerrar');close.onclick=()=>{d.close();sync();};d.addEventListener('close',sync);h.append(title,close);d.append(h,host);document.body.append(d);if(typeof refreshIcons==='function')refreshIcons(h);const b=document.createElement('button');b.type='button';b.id='v252-cycle-summary';b.setAttribute('aria-haspopup','dialog');b.textContent='Ver ciclo bancario';card.append(b);b.onclick=()=>{renderLiquidityAdvisor();d.showModal();sync();if(typeof refreshIcons==='function')refreshIcons(d);if(typeof window.__syncModalViewport==='function')requestAnimationFrame(window.__syncModalViewport);};d.addEventListener('click',e=>{if(e.target===d){d.close();sync();}});renderLiquidityAdvisor();})();


/* --- [enable-banking-integration-v2-inline] --- */
(function initEnableBankingInline() {
  const BANK_API_URL = `${SUPABASE_URL}/functions/v1/bank-api`;
  const EB_BANK_MAP = {
    N26: { label: 'N26', aspsp: 'N26', country: 'ES' },
    Openbank: { label: 'Openbank', aspsp: 'Openbank', country: 'ES' },
    BBVA: { label: 'BBVA', aspsp: 'BBVA', country: 'ES' },
    Imagin: { label: 'imagin', aspsp: 'imagin', country: 'ES' },
    Santander: { label: 'Banco Santander', aspsp: 'Banco Santander', country: 'ES' },
    Bunq: { label: 'bunq', aspsp: 'bunq', country: 'ES' },
    Trade: { label: 'Trade Republic', aspsp: 'Trade Republic', country: 'ES' },
    Wise: { label: 'Wise', aspsp: 'Wise', country: 'ES' },
    ING: { label: 'ING', aspsp: 'ING', country: 'ES' },
    Sabadell: { label: 'Banco de Sabadell', aspsp: 'Banco de Sabadell', country: 'ES' },
    Monzo: { label: 'Monzo', aspsp: 'Monzo', country: 'ES' }
  };

  const ebState = { sessions: [], accounts: [], loaded: false, syncing: false };

  function isSupportedBank(key) {
    return Object.prototype.hasOwnProperty.call(EB_BANK_MAP, key);
  }

  function getBankSession(key) {
    return (ebState.sessions || []).find((s) => s.ledger_bank_key === key && s.status !== 'REPLACED') || null;
  }

  function isBankConnected(key) {
    const sess = getBankSession(key);
    return !!(sess && sess.status === 'AUTHORIZED');
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  }

  async function callBankApi(payload) {
    if (!supabaseClient) throw new Error('Supabase no está disponible.');
    const { data: sessData } = await supabaseClient.auth.getSession();
    const token = sessData?.session?.access_token;
    if (!token) throw new Error('Inicia sesión primero.');

    const res = await fetch(BANK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'apikey': SUPABASE_KEY
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `Error HTTP ${res.status}`);
    return data;
  }

  // Paint green/red ring on supported bank icons in #bank-cards-grid & #bank-editor-logo
  function applyEnableBankingRings() {
    document.querySelectorAll('#bank-cards-grid .vault-bank-card').forEach((card) => {
      const bankKey = card.dataset.bank;
      const logo = card.querySelector('.bank-mini-logo');
      if (!logo) return;
      logo.classList.remove('eb-ring-connected', 'eb-ring-disconnected');
      if (!isSupportedBank(bankKey)) return;
      logo.classList.add(isBankConnected(bankKey) ? 'eb-ring-connected' : 'eb-ring-disconnected');
    });

    const editorModal = document.getElementById('modal-quick-balance');
    if (editorModal && !editorModal.classList.contains('hidden')) {
      const selected = state?.quickBalanceBank;
      const editorLogo = document.querySelector('#bank-editor-logo .bank-mini-logo');
      if (editorLogo) {
        editorLogo.classList.remove('eb-ring-connected', 'eb-ring-disconnected');
        if (isSupportedBank(selected)) {
          editorLogo.classList.add(isBankConnected(selected) ? 'eb-ring-connected' : 'eb-ring-disconnected');
        }
      }
    }
  }

  function renderBankEditorEbBar(bankKey) {
    const bar = document.getElementById('bank-editor-eb-bar');
    if (!bar) return;

    if (!isSupportedBank(bankKey)) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    bar.classList.remove('hidden');
    const sess = getBankSession(bankKey);
    const connected = !!(sess && sess.status === 'AUTHORIZED');
    const expired = !!(sess && sess.status === 'EXPIRED');
    const bankAccounts = sess
      ? (ebState.accounts || []).filter((a) => a.session_id === sess.session_id)
      : [];

    if (!connected) {
      bar.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full bg-apple-red shrink-0"></span>
            <span class="text-[11px] font-medium text-apple-gray-500 dark:text-apple-gray-400 truncate">
              ${expired ? 'Conexión caducada' : 'Sin sincronización automática'}
            </span>
          </div>
          <button type="button" data-eb-auth class="ios-tap shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-apple-gray-700 dark:text-apple-gray-200 bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 transition">
            <i data-lucide="link-2" class="w-3 h-3"></i>
            <span>${expired ? 'Reconectar' : 'Conectar'}</span>
          </button>
        </div>
      `;
      bar.querySelector('[data-eb-auth]')?.addEventListener('click', () => window.startEnableBankingAuth(bankKey));
    } else {
      const subAccountsHtml = bankAccounts.length > 1
        ? `
          <details class="mt-2 pt-2 border-t border-black/5 dark:border-white/10">
            <summary class="text-[10px] font-semibold text-apple-gray-400 cursor-pointer select-none">
              ${bankAccounts.length} sub-cuentas vinculadas
            </summary>
            <div class="mt-1.5 space-y-1.5">
              ${bankAccounts.map((a, idx) => `
                <label class="flex items-center justify-between gap-2 text-[11px] text-apple-gray-600 dark:text-apple-gray-300 cursor-pointer">
                  <span class="flex items-center gap-1.5 min-w-0">
                    <input type="checkbox" data-eb-sub-idx="${idx}" ${a.include_in_balance ? 'checked' : ''} class="rounded border-apple-gray-300 text-apple-blue focus:ring-apple-blue">
                    <span class="truncate">${escapeHTML(a.account_name || a.iban || a.account_uid.slice(0, 8))}</span>
                  </span>
                  <span class="font-mono text-[10px] font-bold shrink-0">${a.last_balance !== null && a.last_balance !== undefined ? formatEUR(a.last_balance) : '—'}</span>
                </label>
              `).join('')}
            </div>
          </details>
        `
        : '';

      bar.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full bg-apple-green shrink-0"></span>
            <span class="text-[11px] font-medium text-apple-gray-600 dark:text-apple-gray-300 truncate">
              Conectado${sess.valid_until ? ' · ' + formatShortDate(sess.valid_until) : ''}
            </span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-eb-sync class="ios-tap inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-apple-green bg-apple-green/12 hover:bg-apple-green/20 transition" title="Actualizar saldo desde el banco">
              <i data-lucide="refresh-cw" id="eb-inline-sync-icon" class="w-3 h-3"></i>
              <span>Sync</span>
            </button>
            <button type="button" data-eb-renew class="ios-tap p-1.5 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition" title="Renovar permiso" aria-label="Renovar permiso">
              <i data-lucide="key-round" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" data-eb-disconnect class="ios-tap p-1.5 rounded-lg text-apple-gray-400 hover:text-apple-red hover:bg-apple-red/10 transition" title="Desconectar" aria-label="Desconectar">
              <i data-lucide="unlink" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
        ${subAccountsHtml}
      `;
      bar.querySelector('[data-eb-sync]')?.addEventListener('click', () => window.syncEnableBankingBalances(bankKey));
      bar.querySelector('[data-eb-renew]')?.addEventListener('click', () => window.startEnableBankingAuth(bankKey));
      bar.querySelector('[data-eb-disconnect]')?.addEventListener('click', () => window.disconnectEnableBankingSession(sess.session_id, bankKey));
      bar.querySelectorAll('[data-eb-sub-idx]').forEach((cb) => {
        const acc = bankAccounts[Number(cb.dataset.ebSubIdx)];
        if (acc) cb.addEventListener('change', () => window.toggleEnableBankingAccount(acc.account_uid, cb.checked));
      });
    }

    refreshIcons(bar);
    applyEnableBankingRings();
  }

  window.refreshEnableBankingStatus = async function refreshEnableBankingStatus() {
    try {
      const data = await callBankApi({ action: 'status' });
      ebState.sessions = data.sessions || [];
      ebState.accounts = data.accounts || [];
      ebState.loaded = true;
      applyEnableBankingRings();
      const editorModal = document.getElementById('modal-quick-balance');
      if (editorModal && !editorModal.classList.contains('hidden') && state?.quickBalanceBank) {
        renderBankEditorEbBar(state.quickBalanceBank);
      }
    } catch (_) {
      applyEnableBankingRings();
    }
  };

  window.startEnableBankingAuth = async function startEnableBankingAuth(ledgerBankKey) {
    const bank = EB_BANK_MAP[ledgerBankKey];
    if (!bank) return;
    try {
      showToast(bank.label, 'Abriendo autorización bancaria...', true);
      const returnUrl = `${window.location.origin}${window.location.pathname}`;
      const data = await callBankApi({
        action: 'start_auth',
        aspsp_name: bank.aspsp,
        aspsp_country: bank.country,
        ledger_bank_key: ledgerBankKey,
        return_url: returnUrl
      });
      if (!data?.url) throw new Error('No se recibió URL de autorización.');
      let authUrl;
      try {
        authUrl = new URL(data.url);
      } catch (_) {
        throw new Error('URL de autorización bancaria inválida.');
      }
      if (authUrl.protocol !== 'https:') {
        throw new Error('La URL de autorización debe usar HTTPS.');
      }
      window.location.href = authUrl.toString();
    } catch (err) {
      showToast('Error al conectar', err.message || 'No se pudo iniciar la autorización.', false);
    }
  };

  window.syncEnableBankingBalances = async function syncEnableBankingBalances(ledgerBankKey = null) {
    if (ebState.syncing) return;
    ebState.syncing = true;
    const icon = document.getElementById('eb-inline-sync-icon');
    const topIcon = document.getElementById('sync-icon');
    if (icon) icon.classList.add('animate-spin');
    if (topIcon) topIcon.classList.add('animate-spin');
    try {
      const data = await callBankApi({
        action: 'sync_balances',
        ledger_bank_key: ledgerBankKey || undefined
      });
      await origSyncAllForEB.call(window, false);
      await window.refreshEnableBankingStatus();

      // If the user has that bank's quick-balance modal open, update its input field immediately
      if (ledgerBankKey && state?.quickBalanceBank === ledgerBankKey) {
        const input = document.getElementById('bank-interactive-input');
        if (input && state.bancos[ledgerBankKey] !== undefined) {
          input.value = Number(state.bancos[ledgerBankKey]).toFixed(2);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }

      const updatedKeys = Object.keys(data.updated_bancos || {});
      const errList = Array.isArray(data.errors) ? data.errors : [];
      const autoApplied = Array.isArray(data.reconciled?.applied) ? data.reconciled.applied : [];
      const importedCards = Array.isArray(data.card_expenses?.imported) ? data.card_expenses.imported : [];
      if (errList.length > 0) {
        const failedNames = Array.from(new Set(errList.map((e) => e.ledger_bank_key || e.aspsp_name).filter(Boolean))).join(', ');
        showToast(
          ledgerBankKey || `${updatedKeys.length} bancos al día`,
          `Con aviso: ${failedNames || errList[0]?.error}`,
          false
        );
      } else if (importedCards.length > 0) {
        showToast(
          'Saldos y tarjetas al día',
          `${importedCards.length} compra(s) con tarjeta añadidas a Personal${autoApplied.length > 0 ? ` · ${autoApplied.length} Airtm` : ''}.`,
          true
        );
      } else if (autoApplied.length > 0) {
        const banksTxt = autoApplied.map((a) => a.bank).join(', ');
        showToast('Bancos + Airtm al día', `Conciliado automáticamente: ${autoApplied.length} op (${banksTxt}).`, true);
      } else if (updatedKeys.length > 0) {
        const msg = ledgerBankKey
          ? `${ledgerBankKey} actualizado.`
          : `${updatedKeys.length} bancos actualizados en vivo.`;
        showToast('Saldos actualizados', msg, true);
      }
    } catch (err) {
      showToast('Error al sincronizar', err.message || 'Error desconocido', false);
    } finally {
      ebState.syncing = false;
      if (icon) icon.classList.remove('animate-spin');
      if (topIcon) topIcon.classList.remove('animate-spin');
    }
  };

  window.syncCardExpensesNow = async function syncCardExpensesNow() {
    if (ebState.syncingCards) return;
    ebState.syncingCards = true;
    const icon = document.getElementById('sync-card-expenses-icon');
    const btn = document.getElementById('btn-sync-card-expenses');
    if (icon) icon.classList.add('animate-spin');
    if (btn) btn.disabled = true;
    try {
      const data = await callBankApi({ action: 'sync_card_expenses', sync_transactions: true, days_back: 14 });
      const imported = Array.isArray(data?.card_expenses?.imported) ? data.card_expenses.imported : [];
      if (imported.length > 0) {
        await (origSyncAllForEB ? origSyncAllForEB.call(window, false) : syncAllFromCloud(false));
        showToast('Compras con tarjeta importadas', `${imported.length} gasto(s) nuevo(s) añadidos a Personal.`, true);
      } else {
        showToast('Tarjetas al día', 'No había compras nuevas con tarjeta por importar.', true);
      }
    } catch (err) {
      showToast('Error importando tarjetas', err.message || 'No se pudo sincronizar.', false);
    } finally {
      ebState.syncingCards = false;
      if (icon) icon.classList.remove('animate-spin');
      if (btn) btn.disabled = false;
    }
  };

  window.reconcileAirtmWithBanks = async function reconcileAirtmWithBanks(silent = true) {
    if (ebState.reconcilingPromise) return ebState.reconcilingPromise;
    ebState.reconcilingPromise = (async () => {
      try {
        const data = await callBankApi({ action: 'reconcile_airtm' });
        const applied = Array.isArray(data?.reconciled?.applied) ? data.reconciled.applied : [];
        if (applied.length > 0) {
          await (origSyncAllForEB ? origSyncAllForEB.call(window, false) : syncAllFromCloud(false));
          const banksTxt = applied.map((a) => a.bank).join(', ');
          showToast('Airtm conciliado', `${applied.length} operación(es) aplicadas automáticamente (${banksTxt}).`, true);
        } else if (!silent) {
          showToast('Airtm', 'No había operaciones pendientes para conciliar automáticamente.', true);
        }
        return data;
      } catch (err) {
        if (!silent) showToast('Error al conciliar', err.message || 'Error desconocido', false);
        return null;
      } finally {
        ebState.reconcilingPromise = null;
      }
    })();
    return ebState.reconcilingPromise;
  };

  window.toggleEnableBankingAccount = async function toggleEnableBankingAccount(accountUid, includeInBalance) {
    try {
      await callBankApi({
        action: 'toggle_account',
        account_uid: accountUid,
        include_in_balance: !!includeInBalance
      });
      await syncAllFromCloud(false);
      await window.refreshEnableBankingStatus();
      if (state?.quickBalanceBank) {
        const input = document.getElementById('bank-interactive-input');
        if (input && state.bancos[state.quickBalanceBank] !== undefined) {
          input.value = Number(state.bancos[state.quickBalanceBank]).toFixed(2);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    } catch (err) {
      showToast('Error', err.message, false);
    }
  };

  window.disconnectEnableBankingSession = async function disconnectEnableBankingSession(sessionId, bankKey) {
    if (!window.confirm(`¿Desconectar ${bankKey}?`)) return;
    try {
      await callBankApi({ action: 'disconnect_session', session_id: sessionId });
      await window.refreshEnableBankingStatus();
      showToast(bankKey, 'Conexión eliminada.', true);
    } catch (err) {
      showToast('Error', err.message, false);
    }
  };

  // Hook openModal so #bank-editor-eb-bar updates whenever a bank card is tapped
  const origOpenModal = window.openModal;
  if (typeof origOpenModal === 'function') {
    window.openModal = function wrappedOpenModalForEB(id) {
      const res = origOpenModal.apply(this, arguments);
      if (id === 'modal-quick-balance') {
        renderBankEditorEbBar(state?.quickBalanceBank);
      }
      return res;
    };
  }

  // Keep Supabase cloud refresh separate from Enable Banking sync (never waste bank API calls on cloud pull-to-refresh)
  const origSyncAllForEB = window.syncAllFromCloud;
  if (typeof origSyncAllForEB === 'function') {
    window.syncAllFromCloud = async function wrappedSyncAllForEB(manualTrigger = false) {
      const res = await origSyncAllForEB.apply(this, arguments);
      applyEnableBankingRings();
      return res;
    };
  }

  /* --- Brand Popover Menu + Minimal iOS Pull-to-Refresh (Supabase only) --- */
  window.closeBrandMenu = function closeBrandMenu() {
    const menu = document.getElementById('brand-dropdown-menu');
    if (menu) menu.classList.add('hidden');
    document.querySelectorAll('#brand-menu-trigger, #brand-menu-trigger-desktop').forEach((b) => {
      b.setAttribute('aria-expanded', 'false');
    });
    document.querySelectorAll('.brand-menu-chevron').forEach((c) => {
      c.style.transform = '';
    });
  };

  window.toggleBrandMenu = function toggleBrandMenu(ev) {
    if (ev) ev.stopPropagation();
    const menu = document.getElementById('brand-dropdown-menu');
    if (!menu) return;
    const isHidden = menu.classList.contains('hidden');
    if (isHidden) {
      menu.classList.remove('hidden');
      document.querySelectorAll('#brand-menu-trigger, #brand-menu-trigger-desktop').forEach((b) => {
        b.setAttribute('aria-expanded', 'true');
      });
      document.querySelectorAll('.brand-menu-chevron').forEach((c) => {
        c.style.transform = 'rotate(180deg)';
      });
      refreshIcons(menu);
    } else {
      window.closeBrandMenu();
    }
  };

  document.addEventListener('click', (e) => {
    const menu = document.getElementById('brand-dropdown-menu');
    if (!menu || menu.classList.contains('hidden')) return;
    const clickedTrigger = e.target && e.target.closest && e.target.closest('#brand-menu-trigger, #brand-menu-trigger-desktop');
    if (!menu.contains(e.target) && !clickedTrigger) {
      window.closeBrandMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') window.closeBrandMenu();
  });

  // Keep brand live dots in sync with cloud status
  const origSetCloudStatus = window.setCloudStatus;
  if (typeof origSetCloudStatus === 'function') {
    window.setCloudStatus = function wrappedSetCloudStatus(isOnline, text) {
      const r = origSetCloudStatus.apply(this, arguments);
      document.querySelectorAll('.brand-live-dot').forEach((dot) => {
        dot.classList.toggle('bg-apple-green', !!isOnline);
        dot.classList.toggle('bg-apple-orange', !isOnline);
      });
      return r;
    };
  }

  // Locked-page iOS Pull-to-Refresh (page stays fixed, only circular SVG spinner drops & animates; Supabase cloud only)
  __onLedgerDOMReady(() => {
    const spinner = document.getElementById('ios-ptr-pill');
    const arc = document.getElementById('ios-ptr-arc');
    const svg = spinner ? spinner.querySelector('.ios-ptr-svg') : null;
    if (!spinner || !arc || !svg) return;

    const CIRC = 53.4;
    const THRESHOLD = 54;
    let startY = 0;
    let startX = 0;
    let pulling = false;
    let lockedDrag = false;
    let pullDist = 0;
    let refreshing = false;

    const canPull = (target) => {
      if (refreshing) return false;
      if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) return false;
      if (document.body.classList.contains('any-modal-open') || document.body.classList.contains('dialog-modal-open')) return false;
      if (document.documentElement.classList.contains('auth-gate-pending')) return false;
      if (target && target.closest && target.closest('.table-scroll, #cycle-carousel-track, #wallet-v6-legend, [role="dialog"], dialog, input, textarea, select')) return false;
      return true;
    };

    const resetVisuals = () => {
      spinner.classList.remove('is-dragging', 'is-ready', 'is-refreshing', 'is-done');
      spinner.style.opacity = '';
      spinner.style.transform = '';
      svg.style.transform = '';
      arc.style.strokeDashoffset = String(CIRC);
    };

    document.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      if (!canPull(e.target)) { pulling = false; lockedDrag = false; return; }
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      pulling = true;
      lockedDrag = false;
      pullDist = 0;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!pulling || refreshing || e.touches.length !== 1) return;
      if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) {
        pulling = false;
        lockedDrag = false;
        resetVisuals();
        return;
      }

      const dy = e.touches[0].clientY - startY;
      const dx = Math.abs(e.touches[0].clientX - startX);

      // On iOS Safari we MUST call preventDefault() on the very first downward touchmove
      // before Safari commits the gesture to native rubber-band overscroll.
      if (!lockedDrag) {
        if (dy <= 0) {
          pulling = false;
          return;
        }
        if (dx > dy + 2) {
          pulling = false;
          return;
        }
        if (dy < 4) return;
        lockedDrag = true;
      }

      if (dy <= 0) {
        pullDist = 0;
        resetVisuals();
        return;
      }

      if (e.cancelable) e.preventDefault();

      // Smooth resistance curve; only show spinner once pulled past 6px
      const effectiveDy = Math.max(0, dy - 4);
      pullDist = Math.min(72, effectiveDy * 0.44);
      const progress = Math.min(1, pullDist / THRESHOLD);
      const isReady = pullDist >= THRESHOLD;
      const dropY = Math.round(-22 + pullDist * 0.56);
      const scale = isReady ? 1.06 : (0.78 + progress * 0.22);

      spinner.classList.add('is-dragging');
      spinner.classList.toggle('is-ready', isReady);
      spinner.style.opacity = String(Math.min(1, progress * 1.25));
      spinner.style.transform = `translate3d(-50%, ${dropY}px, 0) scale(${scale.toFixed(3)})`;
      svg.style.transform = `rotate(${Math.round(-90 + progress * 220)}deg)`;
      arc.style.strokeDashoffset = String((CIRC * (1 - progress * 0.82)).toFixed(2));
    }, { passive: false });

    const endTouch = async () => {
      if (!pulling) return;
      pulling = false;
      lockedDrag = false;
      spinner.classList.remove('is-dragging');

      if (pullDist >= THRESHOLD && !refreshing) {
        refreshing = true;
        pullDist = 0;
        spinner.style.opacity = '';
        spinner.style.transform = '';
        svg.style.transform = '';
        arc.style.strokeDashoffset = '';
        spinner.classList.remove('is-ready');
        spinner.classList.add('is-refreshing');
        try {
          await window.syncAllFromCloud(false);
        } catch (_) {}
        spinner.classList.remove('is-refreshing');
        spinner.classList.add('is-done');
        setTimeout(() => {
          resetVisuals();
          refreshing = false;
        }, 380);
      } else {
        pullDist = 0;
        resetVisuals();
      }
    };

    document.addEventListener('touchend', endTouch, { passive: true });
    document.addEventListener('touchcancel', endTouch, { passive: true });
  });

  __onLedgerDOMReady(() => {
    // Keep rings painted whenever #bank-cards-grid re-renders
    const grid = document.getElementById('bank-cards-grid');
    if (grid) {
      const observer = new MutationObserver(() => applyEnableBankingRings());
      observer.observe(grid, { childList: true });
    }
    applyEnableBankingRings();

    // Load bank connection status only once auth gate is unlocked
    const initEnableBankingStatus = () => {
      if (!window.__ledgerAuthUnlocked || !supabaseClient?.auth) return;
      supabaseClient.auth.getSession().then(async ({ data }) => {
        if (!data?.session) return;
        await window.refreshEnableBankingStatus();
      }).catch(() => {});
    };
    if (window.__ledgerAuthUnlocked) initEnableBankingStatus();
    else window.addEventListener('ledger-auth-unlocked', initEnableBankingStatus, { once: true });

    // Handle Enable Banking callback & widget deep-link query params (?tab=...&quick=...)
    try {
      const params = new URLSearchParams(window.location.search);
      const targetTab = params.get('tab');
      const quickAction = params.get('quick');
      const connected = params.get('bank_connected');
      const bankAccounts = params.get('bank_accounts');
      const bankError = params.get('bank_error');
      const bankErrorDesc = params.get('bank_error_description');
      if (!connected && !bankError && !targetTab && !quickAction) return;

      const cleanUrl = `${window.location.origin}${window.location.pathname}${window.location.hash || ''}`;
      window.history.replaceState({}, document.title, cleanUrl);

      if (targetTab && ['airtm', 'personal', 'prestamos'].includes(targetTab)) {
        setTimeout(() => {
          try { window.switchTab(targetTab); } catch (_) {}
          if (quickAction === 'expense') {
            setTimeout(() => {
              try {
                if (typeof window.openAddExpenseModal === 'function') window.openAddExpenseModal();
                else openModal('modal-add-expense');
              } catch (_) {}
            }, 180);
          }
        }, 250);
      }

      if (connected) {
        setTimeout(() => {
          syncAllFromCloud(false).catch(() => {});
          window.refreshEnableBankingStatus().catch(() => {});
          showToast(
            `${connected} conectado`,
            `Se sincronizaron ${bankAccounts || 1} cuenta(s).`,
            true
          );
        }, 700);
      } else if (bankError) {
        setTimeout(() => {
          showToast('Conexión cancelada', bankErrorDesc || bankError, false);
        }, 700);
      }
    } catch (_) {}
  });
})();


/* --- [cycle-carousel-revolut-ios] --- */
(function () {
  const SLIDE_META = [
    { eyebrow: 'MI CARTERA · PRESUPUESTO', title: 'Distribución del ciclo' },
    { eyebrow: 'MI CARTERA · RITMO', title: 'Ritmo y proyección' },
    { eyebrow: 'MI CARTERA · PULSO', title: 'Comparativa y fijos' }
  ];
  const CAT_COLORS = {
    'Hogar': '#5856D6',
    'Supermercado': '#34C759',
    'Comida y Ocio': '#FF9500',
    'Transporte': '#007AFF',
    'Salud y Deporte': '#FF2D55',
    'Compras y Otros': '#AF52DE',
    'Sin categoría': '#8E8E93'
  };
  let activeIndex = 0;
  let scrollRaf = null;

  const fmt = (v) =>
    typeof formatEUR === 'function'
      ? formatEUR(v)
      : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(v) || 0);

  const esc = (s) =>
    typeof escapeHTML === 'function'
      ? escapeHTML(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function parseExpenseTs(rawD) {
    if (!rawD) return NaN;
    if (typeof parseLedgerTimestamp === 'function') return parseLedgerTimestamp(rawD);
    if (typeof rawD === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawD)) {
      return Date.parse(`${rawD}T12:00:00`);
    }
    return Date.parse(String(rawD).replace(' ', 'T'));
  }

  function getPrevCycleKey(activeKey) {
    const [yr, mo] = String(activeKey || '').split('-').map(Number);
    if (!yr || !mo) return null;
    const pMo = mo === 1 ? 12 : mo - 1;
    const pYr = mo === 1 ? yr - 1 : yr;
    return `${pYr}-${String(pMo).padStart(2, '0')}`;
  }

  function computePrevCycleComparison(cyc, elapsedDays, totalDays) {
    const prevKey = getPrevCycleKey(cyc.activeKey);
    if (!prevKey) return { prevKey: null, prevTotal: 0, prevVariable: 0, prevFixed: 0 };

    const startDay = (typeof state !== 'undefined' && state.cycleStartDay) || 15;
    const [pYr, pMo] = prevKey.split('-').map(Number);
    const prevStart = new Date(pYr, pMo - 1, startDay);
    const nMo = pMo === 12 ? 1 : pMo + 1;
    const nYr = pMo === 12 ? pYr + 1 : pYr;
    const prevEnd = new Date(nYr, nMo - 1, startDay - 1, 23, 59, 59);
    const startMs = prevStart.getTime();
    const fullEndMs = prevEnd.getTime();
    const cutoffMs = cyc.isCurrent
      ? Math.min(fullEndMs, startMs + elapsedDays * 86400000)
      : fullEndMs;

    const cycState = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[prevKey]) || {};
    const fixedExpenseIds = new Set();
    Object.values(cycState).forEach((info) => {
      if (info && info.paid && info.expenseId) fixedExpenseIds.add(String(info.expenseId));
    });

    let prevVariable = 0;
    (state.personalExpenses || []).forEach((exp) => {
      if (fixedExpenseIds.has(String(exp.id))) return;
      const ts = parseExpenseTs(exp.date);
      if (ts >= startMs && ts <= cutoffMs) {
        prevVariable += Math.max(0, Number(exp.amount || 0));
      }
    });

    let prevFixed = 0;
    (state.personalFixedExpenses || []).forEach((f) => {
      const info = cycState[f.id] || cycState[String(f.id)] || null;
      const isPaid = !!(info && info.paid);
      const isDue = typeof isFixedExpenseDueInCycle === 'function' ? isFixedExpenseDueInCycle(f, prevKey) : true;
      if (!isDue && !isPaid) return;
      const amt = isPaid ? Math.max(0, Number(info.paidAmount ?? f.amount) || 0) : Math.max(0, Number(f.amount || 0));
      if (isPaid || !cyc.isCurrent || elapsedDays >= totalDays * 0.5) {
        prevFixed += amt;
      }
    });

    return {
      prevKey,
      prevVariable,
      prevFixed,
      prevTotal: prevVariable + prevFixed
    };
  }

  function buildPaceChartSVG(cyc, totalDays, elapsedDays) {
    const startMs = cyc.cycleStart.getTime();
    const endMs = cyc.cycleEnd.getTime();
    const cycState = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[cyc.activeKey]) || {};
    const fixedIds = new Set();
    Object.values(cycState).forEach((info) => {
      if (info && info.paid && info.expenseId) fixedIds.add(String(info.expenseId));
    });

    // Daily variable spend buckets (0..totalDays)
    const buckets = new Array(totalDays + 1).fill(0);
    (state.personalExpenses || []).forEach((exp) => {
      if (fixedIds.has(String(exp.id))) return;
      const ts = parseExpenseTs(exp.date);
      if (ts >= startMs && ts <= endMs) {
        const dayIdx = Math.min(totalDays, Math.max(0, Math.floor((ts - startMs) / 86400000)));
        buckets[dayIdx] += Math.max(0, Number(exp.amount || 0));
      }
    });

    const baseFixed = Math.max(0, Number(cyc.totalFixed || 0));
    const budget = Math.max(1, Number(cyc.budget || 1));
    const actualPoints = [];
    let running = baseFixed;
    const stopDay = cyc.isCurrent ? Math.min(totalDays, elapsedDays) : totalDays;
    for (let d = 0; d <= stopDay; d++) {
      running += buckets[d] || 0;
      actualPoints.push({ d, v: running });
    }

    const projectedEnd = Math.max(
      running,
      baseFixed + Number(cyc.totalSpent || 0) + (cyc.isCurrent ? Number(cyc.burnRatePerDay || 0) * Number(cyc.daysRemaining || 0) : 0)
    );
    const maxVal = Math.max(budget * 1.08, projectedEnd * 1.06, running * 1.08, 10);

    const W = 320;
    const H = 132;
    const padX = 4;
    const padTop = 14;
    const padBottom = 10;
    const plotW = W - padX * 2;
    const plotH = H - padTop - padBottom;

    const xOf = (d) => padX + (Math.min(totalDays, Math.max(0, d)) / Math.max(1, totalDays)) * plotW;
    const yOf = (v) => padTop + plotH - (Math.min(maxVal, Math.max(0, v)) / maxVal) * plotH;

    // Monotone cubic Hermite / smooth Bezier path so the spend curve is fluid without overshoot
    const pts = actualPoints.map((p) => ({ x: xOf(p.d), y: yOf(p.v) }));
    const buildSmoothPath = (arr) => {
      if (!arr.length) return '';
      if (arr.length === 1) return `M ${arr[0].x.toFixed(1)},${arr[0].y.toFixed(1)}`;
      let d = `M ${arr[0].x.toFixed(1)},${arr[0].y.toFixed(1)}`;
      for (let i = 0; i < arr.length - 1; i++) {
        const p0 = arr[Math.max(0, i - 1)];
        const p1 = arr[i];
        const p2 = arr[i + 1];
        const p3 = arr[Math.min(arr.length - 1, i + 2)];
        const dx1 = (p2.x - p0.x) / 6;
        const dy1 = (p2.y - p0.y) / 6;
        const dx2 = (p3.x - p1.x) / 6;
        const dy2 = (p3.y - p1.y) / 6;
        const cp1x = p1.x + dx1;
        const cp1y = Math.min(padTop + plotH, Math.max(padTop, p1.y + dy1));
        const cp2x = p2.x - dx2;
        const cp2y = Math.min(padTop + plotH, Math.max(padTop, p2.y - dy2));
        d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
      }
      return d;
    };

    const linePath = buildSmoothPath(pts);
    const lastPt = pts[pts.length - 1] || { x: xOf(0), y: yOf(baseFixed) };
    const lastX = lastPt.x;
    const lastY = lastPt.y;

    const areaPath =
      pts.length > 1
        ? `${linePath} L ${lastX.toFixed(1)},${(padTop + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
        : '';

    const idealStartY = yOf(baseFixed);
    const idealEndY = yOf(budget);
    const budgetLineY = yOf(budget);
    const midLineY = padTop + plotH * 0.55;
    const projEndX = xOf(totalDays);
    const projEndY = yOf(projectedEnd);

    const isOver = projectedEnd > budget;
    const strokeColor = isOver ? '#FF453A' : '#0A84FF';
    const gradId = 'rev-pace-grad';
    const dotLeftPct = ((lastX / W) * 100).toFixed(2);
    const dotTopPct = ((lastY / H) * 100).toFixed(2);

    return `
      <div class="rev-chart-canvas">
        <svg class="rev-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Curva de ritmo de gasto del ciclo">
          <defs>
            <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.24"></stop>
              <stop offset="75%" stop-color="${strokeColor}" stop-opacity="0.05"></stop>
              <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0"></stop>
            </linearGradient>
          </defs>
          <line x1="${padX}" y1="${budgetLineY.toFixed(1)}" x2="${W - padX}" y2="${budgetLineY.toFixed(1)}" stroke="rgba(148,163,184,0.22)" stroke-width="1" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"></line>
          <line x1="${padX}" y1="${midLineY.toFixed(1)}" x2="${W - padX}" y2="${midLineY.toFixed(1)}" stroke="rgba(148,163,184,0.09)" stroke-width="1" vector-effect="non-scaling-stroke"></line>
          <line x1="${xOf(0).toFixed(1)}" y1="${idealStartY.toFixed(1)}" x2="${projEndX.toFixed(1)}" y2="${idealEndY.toFixed(1)}" stroke="rgba(148,163,184,0.45)" stroke-width="1.3" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"></line>
          ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})"></path>` : ''}
          ${linePath ? `<path d="${linePath}" fill="none" stroke="${strokeColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>` : ''}
          ${cyc.isCurrent && stopDay < totalDays ? `<line x1="${lastX.toFixed(1)}" y1="${lastY.toFixed(1)}" x2="${projEndX.toFixed(1)}" y2="${projEndY.toFixed(1)}" stroke="${strokeColor}" stroke-width="1.6" stroke-dasharray="3 4" opacity="0.65" vector-effect="non-scaling-stroke"></line>` : ''}
        </svg>
        <span class="rev-chart-dot" style="left:${dotLeftPct}%;top:${dotTopPct}%;--dot-color:${strokeColor}" aria-hidden="true"></span>
      </div>
    `;
  }

  function renderSlidePace(cyc) {
    const host = document.getElementById('cycle-slide-pace');
    if (!host || !cyc) return;

    const totalDays = Math.max(1, Math.round((cyc.cycleEnd - cyc.cycleStart) / 86400000));
    const now = new Date();
    const elapsedDays = cyc.isCurrent
      ? Math.min(totalDays, Math.max(1, Math.floor((now - cyc.cycleStart) / 86400000) + 1))
      : totalDays;
    const progressPct = Math.min(100, Math.round((elapsedDays / totalDays) * 100));

    const diff = cyc.isCurrent
      ? Number(cyc.projectedDifference || 0)
      : Number((Number(cyc.budget || 0) - (Number(cyc.totalFixed || 0) + Number(cyc.totalSpent || 0))).toFixed(2));
    const budget = Math.max(1, Number(cyc.budget || 1));
    const burn = Math.max(0, Number(cyc.burnRatePerDay || 0));
    const daily = Number(cyc.dailyAllowance || 0);

    let pillText = 'En buen ritmo';
    let pillTone = 'tone-good';
    if (!cyc.isCurrent) {
      pillText = diff >= 0 ? 'Ciclo bajo tope' : 'Ciclo excedido';
      pillTone = diff >= 0 ? 'tone-good' : 'tone-bad';
    } else if (diff < 0) {
      pillText = 'Ritmo alto';
      pillTone = 'tone-bad';
    } else if (diff < budget * 0.12) {
      pillText = 'Ritmo ajustado';
      pillTone = 'tone-warn';
    }

    const diffPrefix = diff > 0 ? '+' : '';
    const diffClass = diff >= 0 ? 'is-positive' : 'is-negative';
    const subcopy = cyc.isCurrent
      ? (diff >= 0
          ? `Cerrarías con ${fmt(diff)} libres.`
          : `Superarías el tope en ${fmt(Math.abs(diff))}.`)
      : (diff >= 0
          ? `Cerraste con ${fmt(diff)} bajo presupuesto.`
          : `Superaste el presupuesto en ${fmt(Math.abs(diff))}.`);

    const startLabel = cyc.cycleStart.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const endLabel = cyc.cycleEnd.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const midLabel = cyc.isCurrent ? `Hoy · Día ${elapsedDays}/${totalDays}` : `${totalDays} días`;

    host.innerHTML = `
      <div class="rev-slide-grid">
        <div class="rev-hero-panel">
          <div class="rev-hero-top">
            <div class="min-w-0">
              <div class="rev-eyebrow">${cyc.isCurrent ? 'Proyección de cierre' : 'Balance final del ciclo'}</div>
              <div class="rev-big-value ${diffClass}">${diffPrefix}${fmt(diff)}</div>
              <p class="rev-subcopy">${esc(subcopy)}</p>
            </div>
            <span class="rev-status-pill ${pillTone}"><i></i>${esc(pillText)}</span>
          </div>
          <div class="rev-metrics-strip">
            <div class="rev-metric-pill">
              <small>Ritmo diario</small>
              <strong>${fmt(burn)}</strong>
            </div>
            <div class="rev-metric-pill">
              <small>Límite seguro</small>
              <strong class="${daily <= 0 ? 'tone-bad' : 'tone-good'}">${fmt(daily)}</strong>
            </div>
            <div class="rev-metric-pill">
              <small>Progreso</small>
              <strong>${progressPct}% · D${elapsedDays}</strong>
            </div>
          </div>
        </div>
        <div class="rev-chart-box">
          <div class="rev-chart-head">
            <span>Curva de gasto acumulado</span>
            <div class="rev-chart-legend">
              <span><i style="background:${diff < 0 ? '#FF453A' : '#007AFF'}"></i>Real</span>
              <span><i class="is-dashed"></i>Ideal</span>
            </div>
          </div>
          ${buildPaceChartSVG(cyc, totalDays, elapsedDays)}
          <div class="rev-chart-axis">
            <span>${esc(startLabel)}</span>
            <span>${esc(midLabel)}</span>
            <span>${esc(endLabel)}</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderSlidePulse(cyc) {
    const host = document.getElementById('cycle-slide-pulse');
    if (!host || !cyc) return;

    const totalDays = Math.max(1, Math.round((cyc.cycleEnd - cyc.cycleStart) / 86400000));
    const now = new Date();
    const elapsedDays = cyc.isCurrent
      ? Math.min(totalDays, Math.max(1, Math.floor((now - cyc.cycleStart) / 86400000) + 1))
      : totalDays;

    const currTotal = Math.max(0, Number(cyc.totalFixed || 0) + Number(cyc.totalSpent || 0));
    const prev = computePrevCycleComparison(cyc, elapsedDays, totalDays);
    const prevTotal = prev.prevTotal;

    let deltaLabel = 'Sin ciclo previo';
    let deltaTone = 'tone-neutral';
    if (prevTotal > 0) {
      const pctDiff = ((currTotal - prevTotal) / prevTotal) * 100;
      const sign = pctDiff > 0 ? '+' : '';
      deltaLabel = `${sign}${pctDiff.toFixed(1)}% vs. anterior`;
      deltaTone = pctDiff <= 0 ? 'tone-good' : pctDiff <= 10 ? 'tone-warn' : 'tone-bad';
    }

    const maxBar = Math.max(currTotal, prevTotal, 1);
    const currW = Math.min(100, Math.round((currTotal / maxBar) * 100));
    const prevW = Math.min(100, Math.round((prevTotal / maxBar) * 100));

    // Segmented capsule (Fijos vs Variables vs Disponible)
    const budget = Math.max(1, Number(cyc.budget || 1));
    const fixedAmt = Math.max(0, Number(cyc.totalFixed || 0));
    const varAmt = Math.max(0, Number(cyc.totalSpent || 0));
    const freeAmt = Math.max(0, Number(cyc.availableTotal || 0));
    const capBase = Math.max(budget, fixedAmt + varAmt, 1);
    const fixedPct = Math.max(0, (fixedAmt / capBase) * 100);
    const varPct = Math.max(0, (varAmt / capBase) * 100);
    const freePct = Math.max(0, (freeAmt / capBase) * 100);

    // Quick list: upcoming pending fixed expenses first, else top 3 expenses in cycle
    const cycState = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[cyc.activeKey]) || {};
    const pendingFixed = (state.personalFixedExpenses || [])
      .filter((f) => {
        const info = cycState[f.id] || cycState[String(f.id)] || null;
        const isPaid = !!(info && info.paid);
        const isDue = typeof isFixedExpenseDueInCycle === 'function' ? isFixedExpenseDueInCycle(f, cyc.activeKey) : true;
        return !isPaid && isDue && Number(f.amount || 0) > 0;
      })
      .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
      .slice(0, 3);

    const exps = typeof getPersonalExpensesForCycle === 'function' ? getPersonalExpensesForCycle(cyc) : [];
    const topExpenses = [...exps]
      .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
      .slice(0, 3)
      .map((e) => {
        const cat = (typeof getExpenseCategoryInfo === 'function' ? getExpenseCategoryInfo(e.concept, e) : {}).category || 'Sin categoría';
        const parsed = typeof parseExpenseConcept === 'function' ? parseExpenseConcept(e.concept) : { description: '' };
        const rawTitle = parsed.description || e.merchantName || e.concept || 'Gasto';
        const cleanTitle = String(rawTitle)
          .replace(/^Compra\s+Tarj\.\s*\d+[xX*]+\d+\s*/i, '')
          .replace(/^Pago\s+m[oó]vil\s+en\s+/i, '')
          .replace(/^Compra\s+en\s+/i, '')
          .trim() || rawTitle;
        return {
          title: cleanTitle,
          meta: `${cat}${e.date ? ' · ' + e.date : ''}`,
          amount: Number(e.amount || 0),
          color: CAT_COLORS[cat] || '#007AFF'
        };
      });

    const renderQuickRows = (items) =>
      items
        .map(
          (item) => `
          <div class="rev-quick-row">
            <div class="rev-quick-left">
              <span class="rev-quick-dot" style="background:${item.color}"></span>
              <div class="min-w-0">
                <div class="rev-quick-title">${esc(item.title)}</div>
                <div class="rev-quick-meta">${esc(item.meta)}</div>
              </div>
            </div>
            <span class="rev-quick-amount">${fmt(item.amount)}</span>
          </div>`
        )
        .join('');

    let listTitle = 'Próximos fijos pendientes';
    let listItems = pendingFixed.map((f) => {
      const chargeDay = f.chargeDay ?? f.day;
      return {
        title: f.concept || f.name || 'Gasto fijo',
        meta: chargeDay ? `Cargo estimado día ${chargeDay}` : 'Pendiente este ciclo',
        amount: Number(f.amount || 0),
        color: '#FF9500'
      };
    });

    let secondarySection = '';
    if (!listItems.length) {
      listTitle = 'Mayores gastos del ciclo';
      listItems = topExpenses;
    } else if (listItems.length < 3 && topExpenses.length) {
      const extraSlots = Math.max(2, 3 - listItems.length);
      secondarySection = `
        <div class="rev-quick-divider"></div>
        <div class="rev-eyebrow" style="margin-bottom:2px">Mayores gastos del ciclo</div>
        ${renderQuickRows(topExpenses.slice(0, extraSlots))}
      `;
    }

    const listMarkup = listItems.length
      ? `${renderQuickRows(listItems)}${secondarySection}`
      : `<p class="rev-subcopy" style="margin:6px 0 2px">Todo al día: no hay cargos pendientes ni gastos registrados aún.</p>`;

    host.innerHTML = `
      <div class="rev-slide-grid">
        <div class="rev-hero-panel">
          <div class="rev-compare-bars">
            <div class="rev-hero-top" style="align-items:center">
              <span class="rev-eyebrow">${cyc.isCurrent ? `Comparativa día ${elapsedDays}` : 'Comparativa del ciclo'}</span>
              <span class="rev-status-pill ${deltaTone}"><i></i>${esc(deltaLabel)}</span>
            </div>
            <div class="rev-bar-row">
              <div class="rev-bar-meta"><span>Este ciclo</span><strong>${fmt(currTotal)}</strong></div>
              <div class="rev-bar-track"><div class="rev-bar-fill" style="width:${currW}%;background:#007AFF"></div></div>
            </div>
            <div class="rev-bar-row">
              <div class="rev-bar-meta"><span>Ciclo anterior</span><strong>${fmt(prevTotal)}</strong></div>
              <div class="rev-bar-track"><div class="rev-bar-fill" style="width:${prevW}%;background:rgba(148,163,184,0.65)"></div></div>
            </div>
          </div>
          <div class="rev-capsule-box">
            <div class="rev-eyebrow">Estructura del presupuesto</div>
            <div class="rev-capsule-track" aria-hidden="true">
              ${fixedPct > 0 ? `<div class="rev-capsule-seg" style="width:${fixedPct.toFixed(1)}%;background:#5856D6"></div>` : ''}
              ${varPct > 0 ? `<div class="rev-capsule-seg" style="width:${varPct.toFixed(1)}%;background:#007AFF"></div>` : ''}
              ${freePct > 0 ? `<div class="rev-capsule-seg" style="width:${freePct.toFixed(1)}%;background:#34C759"></div>` : ''}
            </div>
            <div class="rev-capsule-legend">
              <div class="rev-capsule-item"><span><i style="background:#5856D6"></i>Fijos</span><strong>${fmt(fixedAmt)}</strong></div>
              <div class="rev-capsule-item"><span><i style="background:#007AFF"></i>Variables</span><strong>${fmt(varAmt)}</strong></div>
              <div class="rev-capsule-item"><span><i style="background:#34C759"></i>Libre</span><strong>${fmt(freeAmt)}</strong></div>
            </div>
          </div>
        </div>
        <div class="rev-quick-list">
          <div class="rev-eyebrow" style="margin-bottom:2px">${esc(listTitle)}</div>
          ${listMarkup}
        </div>
      </div>
    `;
  }

  function updateHeaderAndDots(index) {
    activeIndex = Math.max(0, Math.min(SLIDE_META.length - 1, index));
    const head = document.getElementById('wallet-v6-title');
    if (head) {
      const isCockpit = window.matchMedia('(min-width: 1180px)').matches;
      const eyebrow = head.querySelector(':scope > div > span');
      const title = head.querySelector(':scope > div > strong');
      if (eyebrow) eyebrow.textContent = isCockpit ? 'RESUMEN PERSONAL' : SLIDE_META[activeIndex].eyebrow;
      if (title) title.textContent = isCockpit ? 'Control del ciclo' : SLIDE_META[activeIndex].title;
      const prevBtn = head.querySelector('.cycle-nav-prev');
      const nextBtn = head.querySelector('.cycle-nav-next');
      if (prevBtn) prevBtn.disabled = activeIndex === 0;
      if (nextBtn) nextBtn.disabled = activeIndex === SLIDE_META.length - 1;
    }
    const dots = document.querySelectorAll('#cycle-carousel-dots .cycle-dot-btn');
    dots.forEach((dot, i) => {
      dot.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
    });
  }

  function goToSlide(index) {
    const track = document.getElementById('cycle-carousel-track');
    if (!track) return;
    const clamped = Math.max(0, Math.min(SLIDE_META.length - 1, index));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: 'smooth' });
    updateHeaderAndDots(clamped);
  }

  function ensureCarousel() {
    const hero = document.getElementById('personal-hero-card');
    if (!hero || document.getElementById('cycle-carousel-track')) return;

    const head = document.getElementById('wallet-v6-title');
    const flexBody = hero.querySelector(':scope > .flex');
    const mapBody = document.getElementById('wallet-v6-map');
    if (!flexBody) return;

    // Upgrade header with desktop chevron pills alongside Edit button
    if (head && !head.querySelector('.cycle-title-actions')) {
      const editBtn = head.querySelector('button');
      const actions = document.createElement('div');
      actions.className = 'cycle-title-actions';

      const navGroup = document.createElement('div');
      navGroup.className = 'cycle-nav-group';
      navGroup.innerHTML = `
        <button type="button" class="cycle-nav-btn cycle-nav-prev" aria-label="Vista anterior" disabled>
          <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>
        <button type="button" class="cycle-nav-btn cycle-nav-next" aria-label="Siguiente vista">
          <svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      `;
      actions.appendChild(navGroup);
      if (editBtn) actions.appendChild(editBtn);
      head.appendChild(actions);

      navGroup.querySelector('.cycle-nav-prev').addEventListener('click', () => goToSlide(activeIndex - 1));
      navGroup.querySelector('.cycle-nav-next').addEventListener('click', () => goToSlide(activeIndex + 1));
    }

    // Build horizontal scroll-snap track
    const track = document.createElement('div');
    track.id = 'cycle-carousel-track';
    track.setAttribute('aria-label', 'Vistas analíticas del ciclo');

    const slide0 = document.createElement('div');
    slide0.id = 'cycle-slide-distribution';
    slide0.className = 'cycle-carousel-slide';
    slide0.appendChild(flexBody);
    if (mapBody) slide0.appendChild(mapBody);

    const slide1 = document.createElement('div');
    slide1.id = 'cycle-slide-pace';
    slide1.className = 'cycle-carousel-slide';

    const slide2 = document.createElement('div');
    slide2.id = 'cycle-slide-pulse';
    slide2.className = 'cycle-carousel-slide';

    track.append(slide0, slide1, slide2);
    if (head) head.insertAdjacentElement('afterend', track);
    else hero.appendChild(track);

    // Build iOS / Revolut page control dots
    const dots = document.createElement('div');
    dots.id = 'cycle-carousel-dots';
    dots.setAttribute('role', 'tablist');
    dots.setAttribute('aria-label', 'Seleccionar vista del ciclo');
    SLIDE_META.forEach((meta, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cycle-dot-btn';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-label', meta.title);
      btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      btn.addEventListener('click', () => goToSlide(idx));
      dots.appendChild(btn);
    });
    track.insertAdjacentElement('afterend', dots);

    track.addEventListener(
      'scroll',
      () => {
        if (scrollRaf) cancelAnimationFrame(scrollRaf);
        scrollRaf = requestAnimationFrame(() => {
          const w = track.clientWidth || 1;
          const idx = Math.max(0, Math.min(SLIDE_META.length - 1, Math.round(track.scrollLeft / w)));
          if (idx !== activeIndex) updateHeaderAndDots(idx);
        });
      },
      { passive: true }
    );
    let resizeRaf = 0;
    window.addEventListener(
      'resize',
      () => {
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = 0;
          updateHeaderAndDots(activeIndex);
        });
      },
      { passive: true }
    );
  }

  function renderAll(cycleHint) {
    ensureCarousel();
    let cyc = cycleHint;
    if (!cyc && typeof calculatePersonalCycle === 'function') {
      try {
        cyc = calculatePersonalCycle();
      } catch (_) {}
    }
    if (!cyc) return;
    renderSlidePace(cyc);
    renderSlidePulse(cyc);
    updateHeaderAndDots(activeIndex);
  }

  const prevRender = window.renderPersonalCategoryInsights;
  if (typeof prevRender === 'function') {
    window.renderPersonalCategoryInsights = function (cycle) {
      prevRender(cycle);
      try {
        renderAll(cycle);
      } catch (err) {
        console.warn('Cycle carousel', err);
      }
    };
  }

  __onLedgerDOMReady(() => {
    try {
      renderAll();
    } catch (err) {
      console.warn('Cycle carousel boot', err);
    }
  });
})();


/* --- Flush DOM-ready initialization queue in deterministic order --- */
(function __flushLedgerDOMReady() {
  const runAll = () => {
    while (__ledgerReadyQueue.length) {
      const fn = __ledgerReadyQueue.shift();
      try {
        fn();
      } catch (err) {
        console.error('[Capital Ledger Boot]', err);
      }
    }
  };
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', runAll, { once: true });
  } else {
    runAll();
  }
})();

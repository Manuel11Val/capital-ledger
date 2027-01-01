/* ============================================================================
 * Capital & Ledger — Core Bootstrap, Theme, Supabase Client, State & Formatters
 * Module: js/01-core.js
 * ============================================================================ */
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

    // Bloqueo nativo de pinch-to-zoom (dos dedos) en iOS Safari / iPadOS / móvil
    try {
      const preventPinch = (e) => { if (e && e.cancelable) e.preventDefault(); };
      document.addEventListener('gesturestart', preventPinch, { passive: false });
      document.addEventListener('gesturechange', preventPinch, { passive: false });
      document.addEventListener('gestureend', preventPinch, { passive: false });
      document.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
      }, { passive: false });
      document.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
      }, { passive: false });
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
      fxRates: { PEN: 3.88, USD: 1.08, ECB_USD: 0, ECB_DATE: '', ECB_LIVE: false, lastUpdated: 'En vivo' },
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
      // Adelantos de alquiler retenidos (legacy fallback): { [cycleKey]: { tatiana: 200, onel: 200, autoTxIds?: {} } }
      rentHoldCycleState: {},
      // Estado editable de participantes por gasto fijo compartido y ciclo: { [cycleKey]: { [fixedId]: { [personKey]: { paid: bool, amount: number, autoTxId?: string } } } }
      sharedFixedCycleState: {},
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
      BCP: 'https://upload.wikimedia.org/wikipedia/commons/0/0d/Logo-bcp-vector.svg'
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
      BCP: 'viabcp.com'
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

    async function fetchEcbEurUsdRate() {
      const endpoints = [
        'https://api.frankfurter.dev/v1/latest?symbols=USD',
        'https://api.frankfurter.app/latest?from=EUR&to=USD'
      ];
      for (const url of endpoints) {
        try {
          const res = await fetch(url, { headers: { Accept: 'application/json' } });
          if (!res.ok) continue;
          const json = await res.json();
          const usd = parseFloat(json?.rates?.USD);
          if (Number.isFinite(usd) && usd > 0.5 && usd < 2.5) {
            return {
              usd: Number(usd.toFixed(4)),
              date: String(json?.date || '')
            };
          }
        } catch (_) {}
      }
      return null;
    }

    async function fetchLiveFxRates(notifyUser = false) {
      const dot = document.getElementById('fx-indicator-dot');
      if (dot) dot.classList.add('animate-spin');

      try {
        const [erResult, ecbResult] = await Promise.allSettled([
          fetch('https://open.er-api.com/v6/latest/EUR').then(r => (r.ok ? r.json() : null)),
          fetchEcbEurUsdRate()
        ]);

        let updated = false;
        if (erResult.status === 'fulfilled' && erResult.value && erResult.value.rates) {
          const pen = parseFloat(erResult.value.rates.PEN);
          const usd = parseFloat(erResult.value.rates.USD);
          if (Number.isFinite(pen) && pen > 0) {
            state.fxRates.PEN = Number(pen.toFixed(4));
            updated = true;
          }
          if (Number.isFinite(usd) && usd > 0) {
            state.fxRates.USD = Number(usd.toFixed(4));
            updated = true;
          }
        }

        if (ecbResult.status === 'fulfilled' && ecbResult.value && ecbResult.value.usd > 0) {
          state.fxRates.ECB_USD = ecbResult.value.usd;
          state.fxRates.ECB_DATE = ecbResult.value.date;
          state.fxRates.ECB_LIVE = true;
          state.fxRates.USD = ecbResult.value.usd;
          updated = true;
        }

        if (updated) {
          state.fxRates.lastUpdated = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          updateFxUI();
          if (typeof window.syncAirtmAutoEcbBalance === 'function') {
            window.syncAirtmAutoEcbBalance({ persist: true, silent: true });
          }
          if (notifyUser) {
            const usdLabel = state.fxRates.ECB_LIVE ? `${state.fxRates.ECB_USD.toFixed(4)} $ (BCE)` : `${state.fxRates.USD.toFixed(2)} $`;
            showToast("Tipo de Cambio Verificado", `1€ = ${state.fxRates.PEN.toFixed(2)} S/. | ${usdLabel}`, true);
          }
          return state.fxRates;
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


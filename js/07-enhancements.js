/* ============================================================================
 * Capital & Ledger — Sparkline, Copilot Personal Studio, Wallet Ring & Ambient Motion
 * Module: js/07-enhancements.js
 * ============================================================================ */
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

  // 1. Panel de USDC encima del hero EUR dentro de #modal-quick-balance (mismo orden que la app Airtm: USDC arriba, EUR abajo)
  function ensureAirtmUsdcPanel() {
    const hero = document.getElementById('bank-editor-hero');
    if (!hero) return;
    let panel = document.getElementById('airtm-usdc-panel');
    if (panel) return;

    panel = document.createElement('div');
    panel.id = 'airtm-usdc-panel';
    panel.className = 'hidden';
    panel.innerHTML = `
      <div class="airtm-usdc-top-row">
        <div class="flex items-center gap-2 min-w-0">
          <span class="px-2.5 py-1 rounded-xl bg-apple-green/20 text-apple-green text-[10.5px] font-black font-mono shrink-0 tracking-tight">USDC</span>
          <span class="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400 truncate">Saldo Airtm</span>
        </div>
        <span id="airtm-usdc-rate-badge" class="text-[11px] font-black font-mono text-apple-green leading-tight whitespace-nowrap shrink-0">1 USDC = — €</span>
      </div>
      <div class="airtm-usdc-input-row">
        <span class="airtm-usdc-prefix" aria-hidden="true">$</span>
        <input id="airtm-usdc-input" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00"
               class="airtm-usdc-field">
      </div>
    `;
    hero.insertAdjacentElement('beforebegin', panel);
  }

  const AIRTM_DEFAULT_ECB_SPREAD = 0.0063; // Calibrado con histórico real Airtm vs BCE (+0,61% a +0,65%)

  function getLiveEcbUsdRate() {
    const rate = Number(state?.fxRates?.ECB_USD || 0);
    return (state?.fxRates?.ECB_LIVE && Number.isFinite(rate) && rate > 0.5 && rate < 2.5) ? rate : 0;
  }

  function getAirtmEcbSpread(meta) {
    const s = Number(meta?.airtmSpread);
    return Number.isFinite(s) && s >= -0.05 && s <= 0.05 ? s : AIRTM_DEFAULT_ECB_SPREAD;
  }

  function computeAirtmEurFromUsdc(usdc, ecbUsdPerEur, spread = AIRTM_DEFAULT_ECB_SPREAD) {
    const u = Number(usdc || 0);
    const r = Number(ecbUsdPerEur || 0);
    const sp = Number.isFinite(Number(spread)) ? Number(spread) : AIRTM_DEFAULT_ECB_SPREAD;
    if (!(u > 0) || !(r > 0)) return null;
    const effectiveUsdPerEur = r * (1 + sp);
    const rateEurPerUsdc = Number((1 / effectiveUsdPerEur).toFixed(6));
    const rateUsdcPerEur = Number(effectiveUsdPerEur.toFixed(6));
    const eur = Number((u * rateEurPerUsdc).toFixed(2));
    return { eur, rateEurPerUsdc, rateUsdcPerEur, spread: Number(sp.toFixed(6)) };
  }

  let __airtmEcbPersisting = false;
  async function syncAirtmAutoEcbBalance({ persist = true, silent = true } = {}) {
    // CRITICAL: Never run or write to Supabase before initial cloud sync completes,
    // otherwise stale localStorage from an inactive device could overwrite newer cloud balances.
    if (!window.__ledgerCloudSyncedOnce) return false;
    const ecbRate = getLiveEcbUsdRate();
    if (!ecbRate) return false;
    const meta = state.airtmUsdcMeta || loadAirtmMeta();
    const usdc = Number(meta?.usdc || 0);
    if (!(usdc > 0)) return false;

    const spread = getAirtmEcbSpread(meta);
    const calc = computeAirtmEurFromUsdc(usdc, ecbRate, spread);
    if (!calc) return false;

    const currentEur = Number(state?.bancos?.Airtm || 0);
    const prevRate = Number(meta?.rateUsdcPerEur || 0);
    const prevSpread = Number(meta?.airtmSpread);
    const fxDate = String(state?.fxRates?.ECB_DATE || '');
    const eurChanged = Math.abs(calc.eur - currentEur) >= 0.01;
    const rateChanged = Math.abs(calc.rateUsdcPerEur - prevRate) >= 0.00005;
    const spreadMissing = !Number.isFinite(prevSpread);
    const sourceChanged = meta?.fxSource !== 'BCE_AIRTM' || spreadMissing || (fxDate && meta?.fxDate !== fxDate);

    if (!eurChanged && !rateChanged && !sourceChanged) {
      refreshAirtmSubtitleDisplay();
      return false;
    }

    const nextMeta = {
      ...meta,
      usdc: Number(usdc.toFixed(2)),
      eurSnapshot: calc.eur,
      rateUsdcPerEur: calc.rateUsdcPerEur,
      rateEurPerUsdc: calc.rateEurPerUsdc,
      ecbBaseUsd: Number(ecbRate.toFixed(4)),
      airtmSpread: calc.spread,
      fxSource: 'BCE_AIRTM',
      fxDate,
      updatedAt: new Date().toISOString()
    };

    state.bancos['Airtm'] = calc.eur;
    saveAirtmMeta(nextMeta);
    try {
      if (typeof saveStateLocal === 'function') saveStateLocal();
    } catch (_) {}
    if (typeof renderAirtmModule === 'function') renderAirtmModule();
    refreshAirtmSubtitleDisplay();

    // Update modal fields if Airtm modal is currently open and user hasn't started editing
    const modal = document.getElementById('modal-quick-balance');
    if (modal && !modal.classList.contains('hidden') && state.quickBalanceBank === 'Airtm') {
      const eurInput = document.getElementById('bank-interactive-input');
      if (eurInput && document.activeElement !== eurInput) {
        eurInput.value = calc.eur.toFixed(2);
      }
      updateAirtmUsdcCalculation();
    }

    // Surgical cloud patch: read latest cloud main_state & airtm_usdc_meta first so we NEVER overwrite other banks
    if (persist && window.__ledgerAuthUnlocked && supabaseClient && !__airtmEcbPersisting) {
      __airtmEcbPersisting = true;
      try {
        const { data: rows, error: readErr } = await supabaseClient
          .from('app_config')
          .select('key, value')
          .in('key', ['main_state', 'airtm_usdc_meta']);
        if (!readErr && Array.isArray(rows)) {
          const cloudMain = rows.find(r => r.key === 'main_state')?.value;
          const cloudMeta = rows.find(r => r.key === 'airtm_usdc_meta')?.value;
          const cloudUsdc = Number(cloudMeta?.usdc || 0);
          if (cloudMain && typeof cloudMain === 'object' && cloudUsdc > 0) {
            const cloudSpread = getAirtmEcbSpread(cloudMeta);
            const cloudCalc = computeAirtmEurFromUsdc(cloudUsdc, ecbRate, cloudSpread);
            if (cloudCalc) {
              const patchedMain = {
                ...cloudMain,
                bancos: { ...(cloudMain.bancos || {}), Airtm: cloudCalc.eur }
              };
              const patchedMeta = {
                ...cloudMeta,
                usdc: Number(cloudUsdc.toFixed(2)),
                eurSnapshot: cloudCalc.eur,
                rateUsdcPerEur: cloudCalc.rateUsdcPerEur,
                rateEurPerUsdc: cloudCalc.rateEurPerUsdc,
                ecbBaseUsd: Number(ecbRate.toFixed(4)),
                airtmSpread: cloudCalc.spread,
                fxSource: 'BCE_AIRTM',
                fxDate,
                updatedAt: new Date().toISOString()
              };
              await Promise.all([
                supabaseClient.from('app_config').upsert({ key: 'main_state', value: patchedMain }),
                supabaseClient.from('app_config').upsert({ key: 'airtm_usdc_meta', value: patchedMeta })
              ]);
              state.bancos['Airtm'] = cloudCalc.eur;
              saveAirtmMeta(patchedMeta);
              if (typeof renderAirtmModule === 'function') renderAirtmModule();
              refreshAirtmSubtitleDisplay();
            }
          }
        }
      } catch (e) {
        console.warn('No se pudo persistir Airtm BCE automático:', e);
      } finally {
        __airtmEcbPersisting = false;
      }
    }

    if (!silent && eurChanged && typeof showToast === 'function') {
      const diff = calc.eur - currentEur;
      const sign = diff >= 0 ? '+' : '';
      showToast('Airtm sincronizado (BCE)', `${formatEUR(calc.eur)} (${sign}${formatEUR(diff)} · 1€ = ${calc.rateUsdcPerEur.toFixed(4)} $)`, true);
    }
    return true;
  }
  window.syncAirtmAutoEcbBalance = syncAirtmAutoEcbBalance;

  function updateAirtmUsdcCalculation(source = 'manual') {
    const eurInput = document.getElementById('bank-interactive-input');
    const usdcInput = document.getElementById('airtm-usdc-input');
    const badge = document.getElementById('airtm-usdc-rate-badge');
    if (!eurInput || !usdcInput) return;

    const meta = state.airtmUsdcMeta || loadAirtmMeta();
    const ecbRate = getLiveEcbUsdRate();
    const spread = getAirtmEcbSpread(meta);
    const usdc = parseLocaleNumber(usdcInput.value);

    // When editing USDC directly, automatically compute EUR using BCE + calibrated Airtm spread
    if (source === 'usdc' && usdc > 0 && ecbRate > 0) {
      const calc = computeAirtmEurFromUsdc(usdc, ecbRate, spread);
      if (calc) {
        eurInput.value = calc.eur.toFixed(2);
        if (typeof eurInput._updateBaseInteractiveState === 'function') {
          eurInput._updateBaseInteractiveState();
        } else if (typeof updateBankEditorDeltaBadge === 'function') {
          updateBankEditorDeltaBadge();
        }
      }
    }

    const eur = parseLocaleNumber(eurInput.value);

    if (eur > 0 && usdc > 0) {
      const eurPerUsdc = eur / usdc;
      const impliedUsdPerEur = usdc / eur;
      const effectiveEcb = ecbRate > 0 ? ecbRate * (1 + spread) : 0;
      const matchesAuto = effectiveEcb > 0 && Math.abs(impliedUsdPerEur - effectiveEcb) < 0.0015;
      if (badge) {
        badge.textContent = matchesAuto
          ? `Airtm · 1€ = ${effectiveEcb.toFixed(4)} $`
          : `1 USDC = ${eurPerUsdc.toFixed(3)} €`;
      }
    } else if (ecbRate > 0) {
      const effectiveEcb = ecbRate * (1 + spread);
      if (badge) badge.textContent = `Airtm · 1€ = ${effectiveEcb.toFixed(4)} $`;
    } else {
      if (badge) badge.textContent = '1 USDC = — €';
    }
  }

  function refreshAirtmSubtitleDisplay() {
    const meta = state.airtmUsdcMeta || loadAirtmMeta();
    const eurRate = meta && meta.rateEurPerUsdc > 0
      ? Number(meta.rateEurPerUsdc)
      : (meta && meta.usdc > 0 && meta.eurSnapshot > 0 ? Number(meta.eurSnapshot) / Number(meta.usdc) : 0);
    const usdPerEur = meta && meta.rateUsdcPerEur > 0
      ? Number(meta.rateUsdcPerEur)
      : (eurRate > 0 ? 1 / eurRate : 0);
    const shareAirtm = document.getElementById('stat-airtm-share');
    if (shareAirtm && meta && meta.usdc > 0 && eurRate > 0) {
      if ((meta.fxSource === 'BCE_AIRTM' || meta.fxSource === 'BCE') && usdPerEur > 0) {
        const spPct = (getAirtmEcbSpread(meta) * 100).toFixed(2).replace('.', ',');
        shareAirtm.textContent = `${Math.round(meta.usdc).toLocaleString('es-ES')} USDC · ${usdPerEur.toFixed(4)} $`;
        shareAirtm.title = `${meta.usdc.toFixed(2)} USDC · 1€ = ${usdPerEur.toFixed(4)} $ (BCE +${spPct}%)`;
      } else {
        shareAirtm.textContent = `${Math.round(meta.usdc).toLocaleString('es-ES')} USDC · ${eurRate.toFixed(3)} €`;
        shareAirtm.title = `${meta.usdc.toFixed(2)} USDC · 1 USDC = ${eurRate.toFixed(3)} €`;
      }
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
          await syncAirtmAutoEcbBalance({ persist: true, silent: true });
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
              usdcInput.oninput = () => updateAirtmUsdcCalculation('usdc');
            }
            if (eurInput) {
              const prevHandler = eurInput.oninput;
              eurInput._updateBaseInteractiveState = typeof prevHandler === 'function' ? prevHandler : null;
              eurInput.oninput = function(ev) {
                if (typeof prevHandler === 'function') prevHandler.call(this, ev);
                updateAirtmUsdcCalculation('eur');
              };
            }
            updateAirtmUsdcCalculation('init');
            // En Airtm, el campo superior es USDC: enfocarlo suavemente
            if (usdcInput) {
              setTimeout(() => {
                try {
                  usdcInput.focus({ preventScroll: true });
                  usdcInput.select();
                } catch (_) {}
              }, 70);
            }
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
        const ecbRate = getLiveEcbUsdRate();
        if (usdc > 0 && eur > 0) {
          const impliedUsdPerEur = usdc / eur;
          const prevMeta = state.airtmUsdcMeta || loadAirtmMeta();
          let calibratedSpread = getAirtmEcbSpread(prevMeta);
          // Self-calibrate Airtm's spread over BCE whenever user enters both real EUR & USDC from Airtm
          if (ecbRate > 0) {
            const observedSpread = (impliedUsdPerEur / ecbRate) - 1;
            if (Number.isFinite(observedSpread) && observedSpread >= -0.025 && observedSpread <= 0.035) {
              calibratedSpread = Number(observedSpread.toFixed(6));
            }
          }
          saveAirtmMeta({
            usdc: Number(usdc.toFixed(2)),
            eurSnapshot: Number(eur.toFixed(2)),
            rateUsdcPerEur: Number(impliedUsdPerEur.toFixed(6)),
            rateEurPerUsdc: Number((eur / usdc).toFixed(6)),
            ecbBaseUsd: ecbRate > 0 ? Number(ecbRate.toFixed(4)) : Number(prevMeta?.ecbBaseUsd || 0),
            airtmSpread: calibratedSpread,
            fxSource: ecbRate > 0 ? 'BCE_AIRTM' : 'manual',
            fxDate: ecbRate > 0 ? String(state?.fxRates?.ECB_DATE || '') : '',
            updatedAt: new Date().toISOString()
          });
        } else if (usdc === 0) {
          saveAirtmMeta({ usdc: 0, rateUsdcPerEur: 0, rateEurPerUsdc: 0, airtmSpread: AIRTM_DEFAULT_ECB_SPREAD, fxSource: 'manual', updatedAt: new Date().toISOString() });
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

      <div class="grid grid-cols-2 gap-3">
        <div class="min-w-0">
          <div class="flex items-center justify-between gap-1.5 mb-1 min-w-0">
            <label class="block text-xs font-semibold text-apple-gray-500 shrink-0">Monto</label>
            <button type="button" id="btn-fill-remaining-debt" onclick="fillRemainingDebtInLoanModal()" class="hidden text-[10px] font-bold text-apple-green hover:underline truncate whitespace-nowrap min-w-0">
              Saldar todo
            </button>
          </div>
          <input type="number" step="0.01" required name="amount" placeholder="0.00" inputmode="decimal"
                 class="w-full min-w-0 h-[46px] px-3 py-2 text-lg font-bold font-mono rounded-xl bg-apple-gray-100 dark:bg-apple-gray-800 border border-apple-gray-300 dark:border-apple-gray-700 focus:outline-none focus:border-apple-blue">
        </div>
        <div class="min-w-0">
          <label class="block text-xs font-semibold text-apple-gray-500 mb-1">Fecha</label>
          <input type="date" required name="date" id="input-loan-date"
                 class="w-full min-w-0 max-w-full h-[46px] px-3 py-2 text-sm font-semibold rounded-xl bg-apple-gray-100 dark:bg-apple-gray-800 border border-apple-gray-300 dark:border-apple-gray-700 focus:outline-none focus:border-apple-blue">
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
    const ts = typeof parseLedgerTimestamp === 'function' ? parseLedgerTimestamp(raw) : Date.parse(raw.replace(' ', 'T'));
    return Number.isNaN(ts) ? null : new Date(ts);
  }

  const originalRenderInsights = window.renderPersonalCategoryInsights;
  if (typeof originalRenderInsights === 'function') {
    window.renderPersonalCategoryInsights = function(cycle){
      ensureHeaderRemoved();
      originalRenderInsights(cycle);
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
  document.addEventListener('visibilitychange', syncAmbientFlag, {passive:true});
  if(reduced.addEventListener) reduced.addEventListener('change', syncAmbientFlag);
  if(dataSaver.addEventListener) dataSaver.addEventListener('change', syncAmbientFlag);
  document.addEventListener('click', (e)=>{
    if(e.target.closest('#wallet-v6-expand')) requestAnimationFrame(normalizePersonalToggle);
    if(e.target.closest('[id^="tab-desktop-"],[id^="tab-mobile-"]')) requestAnimationFrame(syncAmbientFlag);
  }, {passive:true});
  const boot = ()=>{ syncAmbientFlag(); normalizePersonalToggle(); };
  __onLedgerDOMReady(boot);
})();


/* --- [ledger-v13-hero-polish-script] --- */
(function(){
  'use strict';
  function refreshHeroMotion(){
    const html = document.documentElement;
    const active = html.classList.contains('ledger-ambient-on');
    const hero = document.getElementById('hero-capital-card');
    if(!hero) return;
    hero.classList.toggle('ledger-hero-animated', active);
  }
  document.addEventListener('visibilitychange', refreshHeroMotion, {passive:true});
  document.addEventListener('click', e=>{ if(e.target.closest('[id^="tab-desktop-"],[id^="tab-mobile-"]')) requestAnimationFrame(refreshHeroMotion); }, {passive:true});
  __onLedgerDOMReady(refreshHeroMotion);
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


/* --- [fx-radar-7d-30d-advisor] --- */
(function() {
  'use strict';
  const FX_RADAR_CACHE_KEY = 'CAPITAL_LEDGER_FX_RADAR_CACHE_V4';
  let fxRadarWindow = '7d';
  let fxActivePair = 'EURUSD';
  let fxSimFrom = 'USD';
  let fxSimTo = 'EUR';
  let fxRadarData = null;

  function isoDaysAgo(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  async function fetchCurrencyApiDate(dateStr) {
    const urls = [
      `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dateStr}/v1/currencies/eur.json`,
      `https://${dateStr}.currency-api.pages.dev/v1/currencies/eur.json`
    ];
    for (const url of urls) {
      try {
        const res = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!res.ok) continue;
        const json = await res.json();
        const pen = Number(json?.eur?.pen);
        const usd = Number(json?.eur?.usd);
        if (Number.isFinite(pen) && pen > 0 && Number.isFinite(usd) && usd > 0) {
          return { eurPen: pen, eurUsd: usd, usdPen: pen / usd, date: String(json?.date || dateStr) };
        }
      } catch (_) {}
    }
    return null;
  }

  function pickClosestRate(ratesMap, targetIso) {
    if (!ratesMap || typeof ratesMap !== 'object') return null;
    const dates = Object.keys(ratesMap).sort();
    if (!dates.length) return null;
    let chosen = dates[0];
    for (const d of dates) {
      if (d <= targetIso) chosen = d;
    }
    const usd = Number(ratesMap[chosen]?.USD);
    return Number.isFinite(usd) && usd > 0 ? { eurUsd: usd, date: chosen } : null;
  }

  function minMaxOf(values) {
    const valid = values.filter(v => Number.isFinite(v) && v > 0);
    if (!valid.length) return null;
    return { min: Math.min(...valid), max: Math.max(...valid) };
  }

  async function loadFxRadarHistory(force = false) {
    const todayStr = isoDaysAgo(0);
    const d2 = isoDaysAgo(2);
    const d4 = isoDaysAgo(4);
    const d7 = isoDaysAgo(7);
    const d14 = isoDaysAgo(14);
    const d21 = isoDaysAgo(21);
    const d30 = isoDaysAgo(30);
    const d35 = isoDaysAgo(35);

    if (!force) {
      try {
        const raw = localStorage.getItem(FX_RADAR_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.cachedDate === todayStr && parsed.d7 && parsed.d30) {
            fxRadarData = parsed;
            return parsed;
          }
        }
      } catch (_) {}
    }

    const [ecbSeries, api2, api4, api7, api14, api21, api30] = await Promise.all([
      fetch(`https://api.frankfurter.dev/v1/${d35}..${todayStr}?symbols=USD`, { headers: { Accept: 'application/json' } })
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null),
      fetchCurrencyApiDate(d2),
      fetchCurrencyApiDate(d4),
      fetchCurrencyApiDate(d7),
      fetchCurrencyApiDate(d14),
      fetchCurrencyApiDate(d21),
      fetchCurrencyApiDate(d30)
    ]);

    const ecbRates = ecbSeries?.rates || {};
    const ecbDates = Object.keys(ecbRates).sort();
    const ecb7 = pickClosestRate(ecbRates, d7);
    const ecb30 = pickClosestRate(ecbRates, d30);
    const ecb7Vals = ecbDates.filter(d => d >= d7).map(d => Number(ecbRates[d]?.USD));
    const ecb30Vals = ecbDates.filter(d => d >= d30).map(d => Number(ecbRates[d]?.USD));

    const samples7 = [api7, api4, api2].filter(Boolean);
    const samples30 = [api30, api21, api14, api7, api4, api2].filter(Boolean);

    const buildRef = (apiRef, ecbRef, ecbVals, penSamples) => {
      const eurUsd = ecbRef?.eurUsd || apiRef?.eurUsd || 0;
      const eurPen = apiRef?.eurPen || 0;
      const usdPen = (eurPen > 0 && eurUsd > 0) ? (eurPen / eurUsd) : (apiRef?.usdPen || 0);
      if (!(eurUsd > 0 || eurPen > 0)) return null;
      return {
        eurUsd,
        eurPen,
        usdPen,
        date: ecbRef?.date || apiRef?.date || '',
        series: {
          EURUSD: ecbVals.filter(v => Number.isFinite(v) && v > 0),
          USDPEN: penSamples.map(s => s.usdPen).filter(v => Number.isFinite(v) && v > 0),
          EURPEN: penSamples.map(s => s.eurPen).filter(v => Number.isFinite(v) && v > 0)
        },
        range: {
          eurUsd: minMaxOf([...ecbVals, eurUsd]),
          eurPen: minMaxOf([...penSamples.map(s => s.eurPen), eurPen]),
          usdPen: minMaxOf([...penSamples.map(s => s.usdPen), usdPen])
        }
      };
    };

    const payload = {
      cachedDate: todayStr,
      d7: buildRef(api7, ecb7, ecb7Vals, samples7),
      d30: buildRef(api30, ecb30, ecb30Vals, samples30)
    };

    if (payload.d7 || payload.d30) {
      fxRadarData = payload;
      try { localStorage.setItem(FX_RADAR_CACHE_KEY, JSON.stringify(payload)); } catch (_) {}
    }
    return fxRadarData;
  }

  function getCurrentFxSnapshot() {
    const eurUsd = (state?.fxRates?.ECB_LIVE && Number(state?.fxRates?.ECB_USD) > 0)
      ? Number(state.fxRates.ECB_USD)
      : Number(state?.fxRates?.USD || 1.08);
    const eurPen = Number(state?.fxRates?.PEN || 3.88);
    const usdPen = eurUsd > 0 ? eurPen / eurUsd : 0;
    return { eurUsd, eurPen, usdPen };
  }

  // Returns how many `to` units 1 `from` unit buys under snapshot `snap`
  function getDirectionalRate(from, to, snap) {
    if (!snap || from === to) return 1;
    const { eurUsd, eurPen, usdPen } = snap;
    if (from === 'EUR' && to === 'USD') return eurUsd;
    if (from === 'USD' && to === 'EUR') return eurUsd > 0 ? 1 / eurUsd : 0;
    if (from === 'EUR' && to === 'PEN') return eurPen;
    if (from === 'PEN' && to === 'EUR') return eurPen > 0 ? 1 / eurPen : 0;
    if (from === 'USD' && to === 'PEN') return usdPen;
    if (from === 'PEN' && to === 'USD') return usdPen > 0 ? 1 / usdPen : 0;
    return 0;
  }

  function formatCurVal(code, val) {
    if (code === 'EUR') return formatEUR(val);
    if (code === 'PEN') return formatPEN(val);
    return `${Number(val || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC`;
  }

  function formatPctDelta(nowVal, prevVal) {
    if (!(nowVal > 0) || !(prevVal > 0)) return { pct: 0, valid: false, text: 'Sin ref.' };
    const pct = ((nowVal - prevVal) / prevVal) * 100;
    const sign = pct > 0.005 ? '+' : '';
    return { pct, valid: true, text: `${sign}${pct.toFixed(2)}%` };
  }

  const fxAnimMap = new WeakMap();
  function animateFxNumber(el, targetVal, formatter, duration = 340) {
    if (!el) return;
    const target = Number(targetVal);
    if (!Number.isFinite(target)) { el.textContent = '—'; return; }
    const prevAnim = fxAnimMap.get(el);
    if (prevAnim && prevAnim.raf) cancelAnimationFrame(prevAnim.raf);
    const startVal = (prevAnim && Number.isFinite(prevAnim.current)) ? prevAnim.current : target;
    if (Math.abs(target - startVal) < 0.00001) {
      el.textContent = formatter(target);
      fxAnimMap.set(el, { current: target, raf: 0 });
      return;
    }
    el.classList.remove('fx-num-pop');
    void el.offsetWidth;
    el.classList.add('fx-num-pop');
    const t0 = performance.now();
    const stateObj = { current: startVal, raf: 0 };
    fxAnimMap.set(el, stateObj);
    const step = (nowTs) => {
      const p = Math.min(1, (nowTs - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = startVal + (target - startVal) * eased;
      stateObj.current = cur;
      el.textContent = formatter(cur);
      if (p < 1) {
        stateObj.raf = requestAnimationFrame(step);
      } else {
        stateObj.current = target;
        stateObj.raf = 0;
        el.textContent = formatter(target);
      }
    };
    stateObj.raf = requestAnimationFrame(step);
  }

  function renderFxSparkline(points, isUp) {
    const svg = document.getElementById('fx-radar-sparkline-svg');
    if (!svg) return;
    if (!Array.isArray(points) || points.length < 2) {
      svg.innerHTML = '';
      return;
    }
    const w = 420, h = 120, padX = 12, padTop = 18, padBot = 16;
    const min = Math.min(...points), max = Math.max(...points);
    const span = Math.max(max - min, max * 0.002, 0.0001);
    const pts = points.map((v, i) => ({
      x: padX + (i / (points.length - 1)) * (w - padX * 2),
      y: padTop + (h - padTop - padBot) - ((v - min) / span) * (h - padTop - padBot)
    }));
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1], cur = pts[i];
      const mx = ((prev.x + cur.x) / 2).toFixed(1);
      d += ` C ${mx} ${prev.y.toFixed(1)}, ${mx} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    const area = `${d} L ${last.x.toFixed(1)} ${h} L ${pts[0].x.toFixed(1)} ${h} Z`;
    const color = isUp ? '#30D158' : '#FF9500';
    svg.innerHTML = `
      <defs>
        <linearGradient id="fxSparkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.28" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      <path d="${area}" fill="url(#fxSparkGrad)" class="fx-spark-area-anim" />
      <path d="${d}" fill="none" stroke="${color}" stroke-opacity="0.22" stroke-width="7" stroke-linecap="round" pathLength="1" class="fx-spark-line-anim" />
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" pathLength="1" class="fx-spark-line-anim" />
      <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4.2" fill="${color}" stroke="#FFFFFF" stroke-width="1.6" class="fx-spark-dot-anim" />
    `;
  }

  function renderFxSimVerdict() {
    const fromLbl = document.getElementById('fx-sim-from-label');
    const toLbl = document.getElementById('fx-sim-to-label');
    const amtEl = document.getElementById('fx-sim-amount');
    const outEl = document.getElementById('fx-sim-output');
    const pillEl = document.getElementById('fx-sim-pill');
    const textEl = document.getElementById('fx-sim-text');
    if (!pillEl || !textEl) return;

    const lbl = (c) => (c === 'USD' ? 'USDC' : c);
    if (fromLbl) fromLbl.textContent = lbl(fxSimFrom);
    if (toLbl) toLbl.textContent = lbl(fxSimTo);

    const amount = Math.max(0, Number(amtEl?.value || 0));
    const now = getCurrentFxSnapshot();
    const ref = fxRadarWindow === '30d' ? fxRadarData?.d30 : fxRadarData?.d7;
    const winLabel = fxRadarWindow === '30d' ? '30D' : '7D';

    const rateNow = getDirectionalRate(fxSimFrom, fxSimTo, now);
    const ratePrev = ref ? getDirectionalRate(fxSimFrom, fxSimTo, ref) : 0;
    const outNow = amount * rateNow;
    const outPrev = ratePrev > 0 ? amount * ratePrev : 0;
    const diffOut = ratePrev > 0 ? (outNow - outPrev) : 0;
    const delta = formatPctDelta(rateNow, ratePrev);

    if (outEl) animateFxNumber(outEl, outNow, (v) => formatCurVal(fxSimTo, v), 280);

    if (!delta.valid) {
      pillEl.className = 'fx-radar-badge is-neutral shrink-0';
      pillEl.textContent = 'En vivo';
      textEl.textContent = `1 ${lbl(fxSimFrom)} = ${rateNow.toFixed(4)} ${lbl(fxSimTo)}`;
      return;
    }

    if (delta.pct >= 0.25) {
      pillEl.className = 'fx-radar-badge is-up shrink-0';
      pillEl.textContent = `Favorable ${delta.text}`;
      textEl.textContent = `+${formatCurVal(fxSimTo, Math.abs(diffOut))} vs ${winLabel} · Buen punto para reponer ${lbl(fxSimTo)}`;
    } else if (delta.pct <= -0.25) {
      pillEl.className = 'fx-radar-badge is-down shrink-0';
      pillEl.textContent = `Pide +margen ${delta.text}`;
      textEl.textContent = `${formatCurVal(fxSimTo, diffOut)} vs ${winLabel} · Sube un poco tu spread`;
    } else {
      pillEl.className = 'fx-radar-badge is-neutral shrink-0';
      pillEl.textContent = `Neutro ${delta.text}`;
      textEl.textContent = `1 ${lbl(fxSimFrom)} = ${rateNow.toFixed(4)} ${lbl(fxSimTo)} · Opera normal`;
    }
  }

  window.renderFxSimVerdict = renderFxSimVerdict;

  window.cycleFxSimCurrency = function(side) {
    const order = ['USD', 'PEN', 'EUR'];
    if (side === 'from') {
      let next = order[(order.indexOf(fxSimFrom) + 1) % order.length];
      if (next === fxSimTo) next = order[(order.indexOf(next) + 1) % order.length];
      fxSimFrom = next;
    } else {
      let next = order[(order.indexOf(fxSimTo) + 1) % order.length];
      if (next === fxSimFrom) next = order[(order.indexOf(next) + 1) % order.length];
      fxSimTo = next;
    }
    renderFxSimVerdict();
  };

  window.swapFxSimCurrencies = function() {
    const tmp = fxSimFrom;
    fxSimFrom = fxSimTo;
    fxSimTo = tmp;
    renderFxSimVerdict();
  };

  window.selectFxSimPair = function(from, to) {
    fxSimFrom = from;
    fxSimTo = to;
    renderFxSimVerdict();
  };

  window.setFxActivePair = function(pair) {
    fxActivePair = ['EURUSD', 'USDPEN', 'EURPEN'].includes(pair) ? pair : 'EURUSD';
    document.getElementById('fx-pair-tab-eurusd')?.classList.toggle('is-active', fxActivePair === 'EURUSD');
    document.getElementById('fx-pair-tab-usdpen')?.classList.toggle('is-active', fxActivePair === 'USDPEN');
    document.getElementById('fx-pair-tab-eurpen')?.classList.toggle('is-active', fxActivePair === 'EURPEN');
    renderFxRadarWidget();
  };

  function renderFxRadarWidget() {
    const kickerEl = document.getElementById('fx-hero-kicker');
    const rateEl = document.getElementById('fx-hero-rate');
    const unitEl = document.getElementById('fx-hero-unit');
    const deltaEl = document.getElementById('fx-hero-delta-pill');
    const boundsEl = document.getElementById('fx-hero-bounds');
    const goodList = document.getElementById('fx-radar-good-list');
    const avoidList = document.getElementById('fx-radar-avoid-list');
    if (!rateEl) return;

    const now = getCurrentFxSnapshot();
    const ref = fxRadarWindow === '30d' ? fxRadarData?.d30 : fxRadarData?.d7;
    const winLabel = fxRadarWindow === '30d' ? '30 DÍAS' : '7 DÍAS';
    const winShort = fxRadarWindow === '30d' ? '30D' : '7D';

    const pairMeta = {
      EURUSD: { kicker: `1 EURO EN DÓLARES · ${winLabel}`, now: now.eurUsd, prev: ref?.eurUsd, range: ref?.range?.eurUsd, series: ref?.series?.EURUSD, dec: 4, unit: '$', up: 'Euro fuerte', down: 'Euro débil' },
      USDPEN: { kicker: `1 DÓLAR EN SOLES · ${winLabel}`, now: now.usdPen, prev: ref?.usdPen, range: ref?.range?.usdPen, series: ref?.series?.USDPEN, dec: 3, unit: 'S/.', up: 'Dólar fuerte', down: 'Sol fuerte' },
      EURPEN: { kicker: `1 EURO EN SOLES · ${winLabel}`, now: now.eurPen, prev: ref?.eurPen, range: ref?.range?.eurPen, series: ref?.series?.EURPEN, dec: 3, unit: 'S/.', up: 'Euro caro', down: 'Euro barato' }
    }[fxActivePair];

    const delta = formatPctDelta(pairMeta.now, pairMeta.prev);
    if (kickerEl) kickerEl.textContent = pairMeta.kicker;
    animateFxNumber(rateEl, pairMeta.now, (v) => v.toFixed(pairMeta.dec).replace('.', ','), 360);
    if (unitEl) unitEl.textContent = pairMeta.unit;

    if (deltaEl) {
      if (!delta.valid) {
        deltaEl.className = 'fx-radar-badge is-neutral';
        deltaEl.textContent = 'En vivo';
      } else if (delta.pct >= 0.25) {
        deltaEl.className = 'fx-radar-badge is-up';
        deltaEl.textContent = `▲ ${delta.text} · ${pairMeta.up}`;
      } else if (delta.pct <= -0.25) {
        deltaEl.className = 'fx-radar-badge is-down';
        deltaEl.textContent = `▼ ${delta.text} · ${pairMeta.down}`;
      } else {
        deltaEl.className = 'fx-radar-badge is-neutral';
        deltaEl.textContent = `${delta.text} · Estable`;
      }
    }

    const lo = pairMeta.range ? Math.min(pairMeta.range.min, pairMeta.now) : 0;
    const hi = pairMeta.range ? Math.max(pairMeta.range.max, pairMeta.now) : 0;
    if (boundsEl) {
      boundsEl.textContent = (lo > 0 && hi > 0)
        ? `Mín ${lo.toFixed(pairMeta.dec)} · Máx ${hi.toFixed(pairMeta.dec)}`
        : `Ref. ${winShort}: ${pairMeta.prev ? pairMeta.prev.toFixed(pairMeta.dec) : '—'}`;
    }

    const curvePts = Array.isArray(pairMeta.series) && pairMeta.series.length >= 2
      ? [...pairMeta.series, pairMeta.now]
      : (pairMeta.prev > 0 ? [pairMeta.prev, pairMeta.now] : []);
    renderFxSparkline(curvePts, delta.pct >= 0);

    // Editorial 2-column decision list (top 2 favorable vs top 2 avoid)
    if (goodList && avoidList) {
      if (!ref) {
        goodList.innerHTML = '<span class="text-[10px] text-apple-gray-400">Cargando…</span>';
        avoidList.innerHTML = '<span class="text-[10px] text-apple-gray-400">Cargando…</span>';
      } else {
        const dirs = [
          ['PEN', 'EUR'], ['PEN', 'USD'], ['USD', 'EUR'],
          ['EUR', 'PEN'], ['USD', 'PEN'], ['EUR', 'USD']
        ].map(([from, to]) => {
          const d = formatPctDelta(getDirectionalRate(from, to, now), getDirectionalRate(from, to, ref));
          return { from, to, pct: d.pct, text: d.text, valid: d.valid };
        }).filter(x => x.valid);

        const lbl = (c) => (c === 'USD' ? 'USDC' : c);
        const goodDirs = dirs.filter(d => d.pct >= 0.15).sort((a, b) => b.pct - a.pct).slice(0, 3);
        const avoidDirs = dirs.filter(d => d.pct <= -0.15).sort((a, b) => a.pct - b.pct).slice(0, 3);

        goodList.innerHTML = goodDirs.length
          ? goodDirs.map(d => `<button type="button" onclick="selectFxSimPair('${d.from}','${d.to}')" class="fx-editorial-row"><span class="text-apple-gray-900 dark:text-white">${lbl(d.from)} → ${lbl(d.to)}</span><span class="text-apple-green">${d.text}</span></button>`).join('')
          : '<span class="text-[10px] text-apple-gray-400">Mercado estable</span>';

        avoidList.innerHTML = avoidDirs.length
          ? avoidDirs.map(d => `<button type="button" onclick="selectFxSimPair('${d.from}','${d.to}')" class="fx-editorial-row"><span class="text-apple-gray-900 dark:text-white">${lbl(d.from)} → ${lbl(d.to)}</span><span class="text-apple-red">${d.text}</span></button>`).join('')
          : '<span class="text-[10px] text-apple-gray-400">Sin alertas</span>';
      }
    }

    renderFxSimVerdict();
  }

  window.setFxRadarWindow = function(win) {
    fxRadarWindow = win === '30d' ? '30d' : '7d';
    document.getElementById('fx-radar-btn-7d')?.classList.toggle('is-active', fxRadarWindow === '7d');
    document.getElementById('fx-radar-btn-30d')?.classList.toggle('is-active', fxRadarWindow === '30d');
    renderFxRadarWidget();
  };

  window.refreshFxRadar = async function(force = false) {
    const icon = document.getElementById('fx-radar-refresh-icon');
    if (icon) icon.classList.add('animate-spin');
    try {
      if (force && typeof fetchLiveFxRates === 'function') {
        await fetchLiveFxRates(false);
      }
      await loadFxRadarHistory(force);
      renderFxRadarWidget();
    } finally {
      if (icon) icon.classList.remove('animate-spin');
    }
  };

  const origUpdateFxUI = window.updateFxUI;
  if (typeof origUpdateFxUI === 'function') {
    window.updateFxUI = function() {
      origUpdateFxUI.apply(this, arguments);
      renderFxRadarWidget();
    };
  }

  const origRenderAirtmForFx = window.renderAirtmModule;
  if (typeof origRenderAirtmForFx === 'function') {
    window.renderAirtmModule = function() {
      const res = origRenderAirtmForFx.apply(this, arguments);
      renderFxRadarWidget();
      return res;
    };
  }

  function syncCapitalHeroHeight(idx) {
    const track = document.getElementById('capital-hero-carousel-track');
    const heroCard = document.getElementById('hero-capital-card');
    const fxCard = document.getElementById('fx-radar-widget');
    if (!track) return;
    // Slide 2 (Radar FX) siempre se adecua a la altura mínima del Slide 1 original, sin alterar Slide 1
    if (heroCard && fxCard) {
      const heroH = heroCard.offsetHeight;
      if (heroH > 80) fxCard.style.minHeight = `${heroH}px`;
    }
    const slides = track.querySelectorAll('.capital-hero-slide');
    const activeSlide = slides[idx] || slides[0];
    if (!activeSlide) return;
    const h = activeSlide.offsetHeight;
    if (h > 40) track.style.height = `${h}px`;
  }

  window.goToCapitalHeroSlide = function(idx) {
    const track = document.getElementById('capital-hero-carousel-track');
    if (!track) return;
    const clamped = Math.max(0, Math.min(1, Number(idx) || 0));
    syncCapitalHeroHeight(clamped);
    track.scrollTo({ left: clamped * track.clientWidth, behavior: 'smooth' });
  };

  function syncCapitalHeroDots() {
    const track = document.getElementById('capital-hero-carousel-track');
    if (!track || !track.clientWidth) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    document.querySelectorAll('#capital-hero-dots .capital-dot-btn').forEach((btn, i) => {
      btn.setAttribute('aria-selected', i === idx ? 'true' : 'false');
    });
    syncCapitalHeroHeight(idx);
  }

  __onLedgerDOMReady(() => {
    const track = document.getElementById('capital-hero-carousel-track');
    if (track) {
      let scrollRaf = 0;
      track.addEventListener('scroll', () => {
        if (!scrollRaf) {
          scrollRaf = requestAnimationFrame(() => {
            scrollRaf = 0;
            syncCapitalHeroDots();
          });
        }
      }, { passive: true });
      if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => {
          const idx = track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0;
          syncCapitalHeroHeight(idx);
        });
        track.querySelectorAll('.capital-hero-slide').forEach(s => ro.observe(s));
      }
      requestAnimationFrame(() => syncCapitalHeroHeight(0));
    }
    renderFxRadarWidget();
    loadFxRadarHistory(false).then(() => {
      renderFxRadarWidget();
      const idx = track && track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0;
      syncCapitalHeroHeight(idx);
    });
  });
})();



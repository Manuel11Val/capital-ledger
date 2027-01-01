/* ============================================================================
 * Capital & Ledger — Navigation, Modals, Budget/Expense/Madre/Acciones & Excel Boot
 * Module: js/06-modals-ui.js
 * ============================================================================ */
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
            fx,
            inTransitEur: Number(state.inTransitEur || 0),
            sharedFixedNetEur: typeof calculateSharedFixedNetEUR === 'function' ? calculateSharedFixedNetEUR() : 0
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
      if (typeof window.renderPersonalCategoryDetail === 'function') {
        window.renderPersonalCategoryDetail(name, calculatePersonalCycle());
      }
      const overview = document.getElementById('personal-category-overview');
      const detail = document.getElementById('personal-category-detail');
      if (overview) overview.classList.add('hidden');
      if (detail) detail.classList.remove('hidden');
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

    function parseSplitPeopleList(raw) {
      return String(raw || '')
        .split(/[,;]+/)
        .map(s => s.trim())
        .filter(Boolean);
    }

    function computePerPersonShares(otherShare, peopleList) {
      const totalCents = Math.max(0, Math.round((Number(otherShare) || 0) * 100));
      const count = Math.max(1, peopleList.length);
      const baseCents = Math.floor(totalCents / count);
      let remainder = totalCents - baseCents * count;
      return peopleList.map((name) => {
        const cents = baseCents + (remainder > 0 ? 1 : 0);
        if (remainder > 0) remainder--;
        return { name, amount: Number((cents / 100).toFixed(2)) };
      });
    }

    function goToFixedExpenseSlide(index = 0, instant = false) {
      const track = document.getElementById('fixed-expense-carousel');
      const idx = Math.max(0, Math.min(2, Number(index) || 0));
      if (track) {
        const targetLeft = idx * (track.clientWidth + 12);
        track.scrollTo({ left: targetLeft, behavior: instant ? 'auto' : 'smooth' });
      }
      updateFixedExpenseCarouselIndicators(idx);
    }

    function updateFixedExpenseCarouselIndicators(activeIdx = 0) {
      document.querySelectorAll('[data-fixed-tab]').forEach(btn => {
        const isActive = Number(btn.getAttribute('data-fixed-tab')) === activeIdx;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      document.querySelectorAll('[data-fixed-dot]').forEach(dot => {
        dot.classList.toggle('is-active', Number(dot.getAttribute('data-fixed-dot')) === activeIdx);
      });
    }

    (() => {
      const bindFixedCarousel = () => {
        const track = document.getElementById('fixed-expense-carousel');
        if (!track || track.dataset.boundSwipe === '1') return;
        track.dataset.boundSwipe = '1';
        let rafId = 0;
        track.addEventListener('scroll', () => {
          if (rafId) return;
          rafId = requestAnimationFrame(() => {
            rafId = 0;
            const w = track.clientWidth || 1;
            const idx = Math.max(0, Math.min(2, Math.round(track.scrollLeft / (w + 12))));
            updateFixedExpenseCarouselIndicators(idx);
          });
        }, { passive: true });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindFixedCarousel);
      else bindFixedCarousel();
    })();

    function setFixedSplitEqualMode(isEqual) {
      const equalCb = document.getElementById('fixed-expense-split-equal');
      if (equalCb) equalCb.checked = !!isEqual;
      const segEq = document.getElementById('fixed-split-seg-equal');
      const segCu = document.getElementById('fixed-split-seg-custom');
      if (segEq) segEq.classList.toggle('is-active', !!isEqual);
      if (segCu) segCu.classList.toggle('is-active', !isEqual);
      updateFixedSplitPreview('equal');
    }

    function addFixedSplitParticipantRow(name = '', amount = '', skipUpdate = false) {
      const list = document.getElementById('fixed-expense-participants-list');
      if (!list) return;
      const initial = escapeHTML((String(name || '').trim()[0] || '?').toUpperCase());
      const row = document.createElement('div');
      row.className = 'rev-participant-row';
      row.dataset.splitParticipantRow = '1';
      row.innerHTML = `
        <span data-sp-avatar class="rev-participant-avatar">${initial}</span>
        <input type="text" data-sp-name list="split-person-datalist" value="${escapeHTML(name)}" placeholder="Nombre (ej. Tatiana)" autocomplete="off" class="flex-1 min-w-0 bg-transparent text-xs font-semibold text-apple-gray-900 dark:text-white focus:outline-none">
        <div class="flex items-center gap-0.5 shrink-0">
          <input type="number" data-sp-amount step="0.01" min="0.01" value="${amount !== '' && Number.isFinite(Number(amount)) ? Number(amount).toFixed(2) : ''}" placeholder="0.00" inputmode="decimal" class="w-16 bg-transparent text-xs font-extrabold font-mono text-right text-apple-gray-900 dark:text-white focus:outline-none">
          <span class="text-[11px] font-bold text-apple-gray-400">€</span>
        </div>
        <button type="button" data-sp-remove class="ios-tap w-6 h-6 rounded-full flex items-center justify-center text-apple-gray-400 hover:text-apple-red hover:bg-apple-red/10 transition shrink-0" title="Quitar persona" aria-label="Quitar persona">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      `;
      const avatarEl = row.querySelector('[data-sp-avatar]');
      row.querySelector('[data-sp-name]')?.addEventListener('input', (ev) => {
        if (avatarEl) avatarEl.textContent = (String(ev.target.value || '').trim()[0] || '?').toUpperCase();
        updateFixedSplitPreview('people');
      });
      row.querySelector('[data-sp-amount]')?.addEventListener('input', () => updateFixedSplitPreview('custom'));
      row.querySelector('[data-sp-remove]')?.addEventListener('click', () => {
        row.remove();
        updateFixedSplitPreview('remove');
      });
      list.appendChild(row);
      if (typeof refreshIcons === 'function') refreshIcons(row);
      if (!skipUpdate) {
        updateFixedSplitPreview('add');
        if (!name) row.querySelector('[data-sp-name]')?.focus();
      }
    }

    function readFixedSplitParticipantsFromUI() {
      const list = document.getElementById('fixed-expense-participants-list');
      if (!list) return [];
      return Array.from(list.querySelectorAll('[data-split-participant-row]')).map(row => ({
        row,
        nameInput: row.querySelector('[data-sp-name]'),
        amountInput: row.querySelector('[data-sp-amount]'),
        name: String(row.querySelector('[data-sp-name]')?.value || '').trim(),
        amount: Math.max(0, Number(row.querySelector('[data-sp-amount]')?.value || 0))
      }));
    }

    function toggleFixedSplitPanel() {
      const enabled = !!document.getElementById('fixed-expense-split-enabled')?.checked;
      const panel = document.getElementById('fixed-expense-split-panel');
      if (panel) panel.classList.toggle('hidden', !enabled);
      const splitDot = document.getElementById('fixed-tab-split-dot');
      if (splitDot) splitDot.classList.toggle('hidden', !enabled);
      if (enabled) {
        const dl = document.getElementById('split-person-datalist');
        if (dl) {
          const people = Array.from(new Set((state.loans || []).map(l => String(l.person || '').trim()).filter(Boolean))).sort();
          dl.innerHTML = people.map(p => `<option value="${escapeHTML(p)}"></option>`).join('');
        }
        const list = document.getElementById('fixed-expense-participants-list');
        if (list && list.childElementCount === 0) {
          addFixedSplitParticipantRow('', '', true);
        }
        updateFixedSplitPreview('toggle');
      }
    }

    function updateFixedSplitPreview(source = 'total') {
      const enabled = !!document.getElementById('fixed-expense-split-enabled')?.checked;
      const summary = document.getElementById('fixed-expense-split-summary');
      const myShareDisp = document.getElementById('fixed-expense-my-share-display');
      if (!enabled) {
        if (summary) summary.textContent = '';
        return;
      }
      const total = Math.max(0, Number(document.getElementById('fixed-expense-amount')?.value || 0));
      const isEqual = !!document.getElementById('fixed-expense-split-equal')?.checked;
      const rows = readFixedSplitParticipantsFromUI();
      const totalParts = 1 + rows.length;

      let otherShare = 0;
      if (isEqual && rows.length > 0 && total > 0) {
        const totalCents = Math.round(total * 100);
        const baseCents = Math.floor(totalCents / totalParts);
        let rem = totalCents - baseCents * totalParts;
        // La primera parte base es para ti; el resto de centavos se reparte a los participantes
        rows.forEach((r) => {
          const cents = baseCents + (rem > 0 ? 1 : 0);
          if (rem > 0) rem--;
          const amt = Number((cents / 100).toFixed(2));
          r.amount = amt;
          if (r.amountInput) {
            r.amountInput.value = amt.toFixed(2);
            r.amountInput.readOnly = true;
            r.amountInput.classList.add('opacity-70');
          }
          otherShare += amt;
        });
      } else {
        rows.forEach((r) => {
          if (r.amountInput) {
            r.amountInput.readOnly = false;
            r.amountInput.classList.remove('opacity-70');
          }
          otherShare += Math.max(0, Number(r.amount || 0));
        });
      }

      otherShare = Math.round(otherShare * 100) / 100;
      const myShare = Math.max(0, Math.round((total - otherShare) * 100) / 100);
      if (myShareDisp) myShareDisp.textContent = formatEUR(myShare);

      if (summary) {
        if (!(total > 0)) {
          summary.textContent = 'Introduce el monto total para calcular las cuotas.';
        } else if (rows.length === 0) {
          summary.textContent = 'Añade al menos una persona con "+ Añadir persona".';
        } else if (otherShare > total + 0.005) {
          summary.textContent = `⚠️ La suma de las personas (${formatEUR(otherShare)}) supera el total (${formatEUR(total)}).`;
        } else {
          const named = rows.filter(r => r.name);
          const breakdown = named.map(r => `${r.name}: ${formatEUR(r.amount)}`).join(' · ');
          summary.textContent = `Tu parte: ${formatEUR(myShare)}${breakdown ? ` · ${breakdown}` : ''}`;
        }
      }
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
      const hasSplit = !!(f.split && f.split.enabled && Number(f.split.totalAmount || 0) > Number(f.amount || 0));
      form.elements.namedItem('amount').value = Number(hasSplit ? f.split.totalAmount : (f.amount || 0)).toFixed(2);
      form.elements.namedItem('chargeDay').value = String(f.chargeDay || 1);
      form.elements.namedItem('bank').value = f.bank || 'N26';
      const splitToggle = document.getElementById('fixed-expense-split-enabled');
      const splitEqualEl = document.getElementById('fixed-expense-split-equal');
      const participantsListEl = document.getElementById('fixed-expense-participants-list');
      if (participantsListEl) participantsListEl.innerHTML = '';
      if (splitToggle) splitToggle.checked = hasSplit;
      if (hasSplit) {
        const existingParticipants = typeof getSharedFixedParticipants === 'function' ? getSharedFixedParticipants(f) : [];
        const isEqual = f.split.equal !== undefined
          ? !!f.split.equal
          : (existingParticipants.length > 0 && Math.abs(Number(f.split.myShare ?? f.amount ?? 0) - Number(existingParticipants[0].amount || 0)) <= 0.05);
        if (splitEqualEl) splitEqualEl.checked = isEqual;
        if (existingParticipants.length > 0) {
          existingParticipants.forEach(p => addFixedSplitParticipantRow(p.name, p.amount, true));
        } else {
          addFixedSplitParticipantRow('', '', true);
        }
        setFixedSplitEqualMode(isEqual);
      } else {
        setFixedSplitEqualMode(true);
      }
      toggleFixedSplitPanel();
      if (hasSplit) updateFixedSplitPreview('edit');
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
      const delBtn = document.getElementById('btn-delete-fixed-in-modal');
      if (delBtn) delBtn.classList.remove('hidden');
      openModal('modal-add-fixed-expense');
      requestAnimationFrame(() => goToFixedExpenseSlide(0, true));
      setTimeout(() => form.elements.namedItem('concept')?.focus({preventScroll:true}), 120);
    }

    function deleteCurrentEditingFixedExpense() {
      const form = document.getElementById('form-fixed-expense');
      const editId = String(form?.elements?.namedItem('editId')?.value || '').trim();
      if (!editId) return;
      closeModal('modal-add-fixed-expense');
      if (typeof deleteFixedExpense === 'function') deleteFixedExpense(Number(editId) || editId);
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
      const splitToggle = document.getElementById('fixed-expense-split-enabled');
      if (splitToggle) splitToggle.checked = false;
      const splitPanel = document.getElementById('fixed-expense-split-panel');
      if (splitPanel) splitPanel.classList.add('hidden');
      const splitSummary = document.getElementById('fixed-expense-split-summary');
      if (splitSummary) splitSummary.textContent = '';
      setFixedSplitEqualMode(true);
      const participantsListEl = document.getElementById('fixed-expense-participants-list');
      if (participantsListEl) participantsListEl.innerHTML = '';
      const splitDot = document.getElementById('fixed-tab-split-dot');
      if (splitDot) splitDot.classList.add('hidden');
      const delBtn = document.getElementById('btn-delete-fixed-in-modal');
      if (delBtn) delBtn.classList.add('hidden');
      requestAnimationFrame(() => goToFixedExpenseSlide(0, true));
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
      const totalAmount = Number(form.elements.namedItem('amount')?.value);
      const chargeDay = Number(form.elements.namedItem('chargeDay')?.value);
      const concept = String(form.elements.namedItem('concept')?.value || '').trim();
      if (!concept || !Number.isFinite(totalAmount) || totalAmount <= 0 || totalAmount > 1000000 || !Number.isFinite(chargeDay) || chargeDay < 1 || chargeDay > 31) {
        goToFixedExpenseSlide(0);
        showToast('Revisa los datos', 'Añade un concepto, un importe mayor que cero y un día entre 1 y 31.', false);
        return;
      }
      const splitEnabled = !!document.getElementById('fixed-expense-split-enabled')?.checked;
      let effectiveAmount = Math.round(totalAmount * 100) / 100;
      let splitConfig = null;
      if (splitEnabled) {
        updateFixedSplitPreview('save');
        const isEqual = !!document.getElementById('fixed-expense-split-equal')?.checked;
        const rows = readFixedSplitParticipantsFromUI();
        const participants = rows
          .filter(r => r.name && r.amount >= 0.01)
          .map(r => ({ name: r.name, amount: Math.round(r.amount * 100) / 100 }));
        const otherShare = Math.round(participants.reduce((s, p) => s + p.amount, 0) * 100) / 100;
        if (participants.length === 0) {
          goToFixedExpenseSlide(2);
          showToast('Añade al menos una persona', 'Escribe el nombre y monto de quienes comparten este gasto.', false);
          return;
        }
        if (otherShare >= totalAmount) {
          goToFixedExpenseSlide(2);
          showToast('Revisa los montos', 'La suma de las demás personas debe ser menor al monto total.', false);
          return;
        }
        const myShare = Math.round((totalAmount - otherShare) * 100) / 100;
        if (otherShare >= 0.01) {
          effectiveAmount = myShare;
          splitConfig = {
            enabled: true,
            equal: isEqual,
            totalAmount: Math.round(totalAmount * 100) / 100,
            parts: 1 + participants.length,
            myShare,
            otherShare,
            people: participants.map(p => p.name).join(', '),
            participants
          };
        }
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
        amount: effectiveAmount,
        chargeDay: Math.trunc(chargeDay),
        bank: form.elements.namedItem('bank')?.value || 'N26',
        category: form.elements.namedItem('category')?.value || '',
        subcategory: form.elements.namedItem('subcategory')?.value || '',
        frequency,
        anchorCycle: frequency === 'bimonthly'
          ? (/^\d{4}-\d{2}$/.test(anchorCycleRaw) ? anchorCycleRaw : (calculatePersonalCycle().activeKey || getLocalMonthKey()))
          : '',
        split: splitConfig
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
        if (typeof renderAirtmModule === 'function') renderAirtmModule();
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



/* ============================================================================
 * Capital & Ledger — Debtors Directory, Loan Episodes, Dossier & Ledger Table
 * Module: js/05-loans.js
 * ============================================================================ */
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


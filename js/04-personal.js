/* ============================================================================
 * Capital & Ledger — Personal Cycle, Fixed/Variable Expenses, Splits & Liquidity
 * Module: js/04-personal.js
 * ============================================================================ */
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
      const fPart = fixed.map(f => `${f?.id}:${f?.amount}:${f?.concept}:${f?.bank}:${f?.chargeDay}:${f?.category || ''}:${f?.subcategory || ''}:${f?.split?.totalAmount || ''}:${f?.split?.parts || ''}:${f?.split?.people || ''}:${Array.isArray(f?.split?.participants) ? f.split.participants.map(p => `${p.name}=${p.amount}`).join(',') : ''}`).join(';');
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
      let rPart = '';
      const rh = state.rentHoldCycleState;
      if (rh && typeof rh === 'object') {
        const rKeys = Object.keys(rh).sort();
        for (let i = 0; i < rKeys.length; i++) {
          const rk = rKeys[i];
          const rv = rh[rk] || {};
          rPart += `${rk}:${Number(rv.tatiana || 0)}:${Number(rv.onel || 0)}|`;
        }
      }
      let shPart = '';
      const sh = state.sharedFixedCycleState;
      if (sh && typeof sh === 'object') {
        for (const ck of Object.keys(sh).sort()) {
          const byFixed = sh[ck] || {};
          for (const fid of Object.keys(byFixed).sort()) {
            const byPerson = byFixed[fid] || {};
            for (const pk of Object.keys(byPerson).sort()) {
              const pv = byPerson[pk] || {};
              shPart += `${ck}.${fid}.${pk}:${pv.paid ? 1 : 0}:${Number(pv.amount || 0)}|`;
            }
          }
        }
      }
      return `${fixed.length}#${fPart}#${sPart}#${rPart}#${shPart}`;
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
      const buildRowEl = (f) => {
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
        card.className = `fx-fixed-row ${isPaid ? 'is-paid' : (isOffCycle ? 'is-offcycle' : '')}`;

        const checkHtml = isPaid
          ? `<button type="button" data-fixed-unpay-id="${escapeHTML(f.id)}" class="ios-tap fx-fixed-check is-paid" title="Gasto pagado. Pulsa para desmarcar." aria-label="Desmarcar pago de ${escapeHTML(displayConcept)}">
               <i data-lucide="check" class="w-3.5 h-3.5 stroke-[3]"></i>
             </button>`
          : (isOffCycle
              ? `<span class="fx-fixed-check is-unpaid text-[9px] font-bold text-apple-gray-400" title="Bimestral: no toca en este ciclo">2M</span>`
              : `<button type="button" data-fixed-pay-id="${escapeHTML(f.id)}" class="ios-tap fx-fixed-check is-unpaid" title="Toca para confirmar pago" aria-label="Pagar ${escapeHTML(displayConcept)}">
                 </button>`);

        const freqTag = isBimonthly ? ' · 2M' : '';
        const catShort = displaySubcategory || displayCategory || '';
        const metaParts = isPaid
          ? [`Pagado`, escapeHTML(paymentInfo.bank || f.bank), catShort ? escapeHTML(catShort) : ''].filter(Boolean)
          : (isOffCycle
              ? [`Próximo ciclo`, `Día ${escapeHTML(f.chargeDay)}`, escapeHTML(f.bank)]
              : [`Día ${escapeHTML(f.chargeDay)}${freqTag}`, escapeHTML(f.bank), catShort ? escapeHTML(catShort) : ''].filter(Boolean));
        const subtitleLine = metaParts.join(' · ');

        const participants = typeof getSharedFixedParticipants === 'function' ? getSharedFixedParticipants(f) : [];
        const hasSplitTotal = !!(f.split && f.split.enabled && Number(f.split.totalAmount || 0) > cycleAmount + 0.01);
        const fShared = (state.sharedFixedCycleState?.[activeKey]?.[f.id] || state.sharedFixedCycleState?.[activeKey]?.[String(f.id)]) || {};
        let rentHoldChipsHtml = '';

        if (!isOffCycle && f.split && f.split.enabled && participants.length > 0) {
          const chipButtons = participants.map(p => {
            const entry = fShared[p.key];
            const isSettled = !!(entry && entry.paid);
            const stateCls = !isPaid
              ? (isSettled ? 'is-advance' : 'is-idle')
              : (isSettled ? 'is-settled' : 'is-owed');
            const initial = escapeHTML((String(p.name || '?').trim()[0] || '?').toUpperCase());
            const avatarContent = isSettled ? '✓' : initial;
            const titleText = !isPaid
              ? (isSettled
                  ? `${p.name} ya te adelantó ${formatEUR(p.amount)} (descontado del Capital Total hasta pagar ${f.concept}).`
                  : `Pulsa si ${p.name} ya te adelantó ${formatEUR(p.amount)} antes de pagar ${f.concept}.`)
              : (isSettled
                  ? `${p.name} ya pagó su parte (${formatEUR(p.amount)}). Pulsa para revertir.`
                  : `${p.name} aún debe ${formatEUR(p.amount)} (sumado al Capital Total). Pulsa cuando te pague.`);
            return `<button type="button" data-shared-fixed-id="${escapeHTML(f.id)}" data-shared-person-key="${escapeHTML(p.key)}" data-shared-person-name="${escapeHTML(p.name)}" data-shared-amount="${p.amount}" data-shared-is-paid="${isPaid ? '1' : '0'}" data-shared-cycle="${escapeHTML(activeKey)}" class="ios-tap fx-shared-chip ${stateCls}" title="${escapeHTML(titleText)}"><span class="fx-shared-avatar">${avatarContent}</span><span>${escapeHTML(p.name)}</span><span class="opacity-75">${formatEUR(p.amount)}</span></button>`;
          }).join('');
          rentHoldChipsHtml = `<div class="fx-shared-strip" role="group" aria-label="Participantes de ${escapeHTML(f.concept)}">${chipButtons}</div>`;
        } else {
          const isRentItem = /alquiler|piso/i.test(String(f.concept || ''));
          const cycleHolds = (state.rentHoldCycleState && state.rentHoldCycleState[activeKey]) || {};
          const tatianaHeld = Number(cycleHolds.tatiana || 0) > 0;
          const onelHeld = Number(cycleHolds.onel || 0) > 0;
          if (!isPaid && !isOffCycle && isRentItem) {
            rentHoldChipsHtml = `<div class="fx-shared-strip" role="group" aria-label="Adelantos recibidos para el piso">
               <button type="button" data-rent-hold-person="tatiana" data-rent-hold-cycle="${escapeHTML(activeKey)}" class="ios-tap fx-shared-chip ${tatianaHeld ? 'is-advance' : 'is-idle'}" title="Descontar 200 € de Tatiana del Capital Total hasta pagar el piso">
                 <span class="fx-shared-avatar">${tatianaHeld ? '✓' : 'T'}</span><span>Tatiana</span><span class="opacity-75">200,00 €</span>
               </button>
               <button type="button" data-rent-hold-person="onel" data-rent-hold-cycle="${escapeHTML(activeKey)}" class="ios-tap fx-shared-chip ${onelHeld ? 'is-advance' : 'is-idle'}" title="Descontar 200 € de Onel del Capital Total hasta pagar el piso">
                 <span class="fx-shared-avatar">${onelHeld ? '✓' : 'O'}</span><span>Onel</span><span class="opacity-75">200,00 €</span>
               </button>
             </div>`;
          }
        }

        card.innerHTML = `
          <div class="fx-fixed-main">
            <div class="fx-fixed-left">
              ${checkHtml}
              <div class="min-w-0 flex-1">
                <span class="text-[13px] font-bold tracking-tight text-apple-gray-900 dark:text-white block truncate ${isPaid ? 'opacity-65' : ''}">${escapeHTML(displayConcept)}</span>
                <span class="text-[10.5px] text-apple-gray-400 block truncate mt-0.5">${subtitleLine}</span>
              </div>
            </div>

            <div class="fx-fixed-right">
              <div class="fx-fixed-amount-col" style="margin-right:0">
                <div class="fx-fixed-amount font-mono ${isPaid ? 'text-apple-green' : (isOffCycle ? 'text-apple-gray-400' : 'text-apple-gray-900 dark:text-white')}">${formatEUR(cycleAmount)}</div>
                ${hasSplitTotal ? `<div class="fx-fixed-total-sub font-mono">de ${formatEUR(f.split.totalAmount)}</div>` : ''}
              </div>
            </div>
          </div>
          ${rentHoldChipsHtml}
        `;
        card.addEventListener('click', () => editFixedExpense(f.id));
        card.querySelector('[data-fixed-unpay-id]')?.addEventListener('click', (e) => { e.stopPropagation(); openUnpayFixedModal(f.id); });
        card.querySelector('[data-fixed-pay-id]')?.addEventListener('click', (e) => { e.stopPropagation(); openPayFixedModal(f.id); });
        card.querySelectorAll('[data-rent-hold-person]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const personKey = btn.getAttribute('data-rent-hold-person');
            const cycKey = btn.getAttribute('data-rent-hold-cycle') || activeKey;
            toggleRentHoldAdvance(cycKey, personKey, 200);
          });
        });
        card.querySelectorAll('[data-shared-fixed-id]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const fid = btn.getAttribute('data-shared-fixed-id');
            const pKey = btn.getAttribute('data-shared-person-key');
            const pName = btn.getAttribute('data-shared-person-name') || pKey;
            const amt = Number(btn.getAttribute('data-shared-amount') || 0);
            const parentPaid = btn.getAttribute('data-shared-is-paid') === '1';
            const cycKey = btn.getAttribute('data-shared-cycle') || activeKey;
            toggleSharedFixedParticipant(cycKey, fid, pKey, amt, parentPaid ? 'after_pay' : 'before_pay', pName);
          });
        });
        return card;
      };

      const isSharedItem = (f) => !!(
        (f?.split?.enabled && typeof getSharedFixedParticipants === 'function' && getSharedFixedParticipants(f).length > 0) ||
        /alquiler|piso/i.test(String(f?.concept || ''))
      );
      const sharedItems = sortedItems.filter(isSharedItem);
      const soloItems = sortedItems.filter(f => !isSharedItem(f));

      const appendGroupSection = (title, groupItems) => {
        if (!groupItems.length) return;
        const section = document.createElement('div');
        section.className = 'fx-fixed-section';
        if (sharedItems.length > 0 && soloItems.length > 0) {
          const head = document.createElement('div');
          head.className = 'fx-fixed-section-head';
          head.innerHTML = `<span class="fx-fixed-section-title">${escapeHTML(title)}</span><span class="fx-fixed-section-count">${groupItems.length}</span>`;
          section.appendChild(head);
        }
        const group = document.createElement('div');
        group.className = 'fx-fixed-group';
        groupItems.forEach(item => group.appendChild(buildRowEl(item)));
        section.appendChild(group);
        frag.appendChild(section);
      };

      appendGroupSection('Compartidos', sharedItems);
      appendGroupSection('Individuales', soloItems);
      list.replaceChildren(frag);
      refreshIcons(list);
    }

    async function toggleSharedFixedParticipant(cycleKey, fixedId, personKey, amount, flow, displayName = '') {
      if (!cycleKey || !fixedId || !personKey) return;
      if (!state.sharedFixedCycleState || typeof state.sharedFixedCycleState !== 'object') {
        state.sharedFixedCycleState = {};
      }
      if (!state.sharedFixedCycleState[cycleKey] || typeof state.sharedFixedCycleState[cycleKey] !== 'object') {
        state.sharedFixedCycleState[cycleKey] = {};
      }
      const fKey = String(fixedId);
      const prevMap = state.sharedFixedCycleState[cycleKey][fKey] || {};
      const prevEntry = prevMap[personKey] || {};
      const nextPaid = !prevEntry.paid;
      const safeAmt = Math.max(0, Number(amount || prevEntry.amount || 0));

      state.sharedFixedCycleState[cycleKey][fKey] = {
        ...prevMap,
        [personKey]: {
          ...prevEntry,
          paid: nextPaid,
          amount: safeAmt
        }
      };

      // En modalidad "before_pay" (adelanto retenido), ajustamos el baseline diario para que no simule pérdida/ganancia hoy.
      if (flow === 'before_pay' && safeAmt > 0 && typeof __readDailyOpeningBaseline === 'function' && typeof __writeDailyOpeningBaseline === 'function' && typeof __getLocalDayAndYesterdayISO === 'function') {
        const capitalDelta = nextPaid ? -safeAmt : safeAmt;
        const curBase = __readDailyOpeningBaseline();
        const { todayStr } = __getLocalDayAndYesterdayISO(new Date());
        if (curBase && curBase.date === todayStr && Number.isFinite(Number(curBase.capital))) {
          __writeDailyOpeningBaseline({
            ...curBase,
            capital: Number((Number(curBase.capital) + capitalDelta).toFixed(2)),
            updatedAt: new Date().toISOString()
          });
        }
      }

      if (typeof renderFixedExpensesList === 'function') renderFixedExpensesList();
      if (typeof renderAirtmModule === 'function') renderAirtmModule();
      if (typeof renderCapitalEvolutionSparkline === 'function') renderCapitalEvolutionSparkline(calculateLiveCapitalTotal());
      try {
        await saveGlobalConfigToCloud();
        const label = displayName || personKey;
        if (flow === 'before_pay') {
          showToast(
            nextPaid ? `Adelanto de ${label} retenido` : `Retención de ${label} quitada`,
            nextPaid ? `Se descuentan ${formatEUR(safeAmt)} del Capital Total hasta pagar el gasto fijo.` : 'Se liberó del Capital Total.',
            false
          );
        } else {
          showToast(
            nextPaid ? `${label} marcado como pagado` : `${label} marcado como pendiente`,
            nextPaid ? `Ya no suma ${formatEUR(safeAmt)} como pendiente de cobro.` : `Se suman ${formatEUR(safeAmt)} al Capital Total mientras te paga.`,
            false
          );
        }
      } catch (e) {
        showToast('Error al guardar', e.message || String(e), true);
      }
    }

    async function toggleRentHoldAdvance(cycleKey, personKey, amount = 200) {
      if (!cycleKey || !['tatiana', 'onel'].includes(personKey)) return;
      if (!state.rentHoldCycleState || typeof state.rentHoldCycleState !== 'object') {
        state.rentHoldCycleState = {};
      }
      const prev = state.rentHoldCycleState[cycleKey] || {};
      const prevVal = Math.max(0, Number(prev[personKey] || 0));
      const nextVal = prevVal > 0 ? 0 : Number(amount || 200);
      const capitalDelta = prevVal - nextVal; // -200 al retener, +200 al liberar
      state.rentHoldCycleState[cycleKey] = {
        ...prev,
        [personKey]: nextVal,
      };
      // Ajustar el baseline diario de hoy para que retener/liberar dinero de terceros no simule una pérdida o ganancia del día.
      if (capitalDelta !== 0 && typeof __readDailyOpeningBaseline === 'function' && typeof __writeDailyOpeningBaseline === 'function' && typeof __getLocalDayAndYesterdayISO === 'function') {
        const curBase = __readDailyOpeningBaseline();
        const { todayStr } = __getLocalDayAndYesterdayISO(new Date());
        if (curBase && curBase.date === todayStr && Number.isFinite(Number(curBase.capital))) {
          __writeDailyOpeningBaseline({
            ...curBase,
            capital: Number((Number(curBase.capital) + capitalDelta).toFixed(2)),
            updatedAt: new Date().toISOString()
          });
        }
      }
      if (typeof renderFixedExpensesList === 'function') renderFixedExpensesList();
      if (typeof renderAirtmModule === 'function') renderAirtmModule();
      if (typeof renderCapitalEvolutionSparkline === 'function') renderCapitalEvolutionSparkline(calculateLiveCapitalTotal());
      try {
        await saveGlobalConfigToCloud();
        const label = personKey === 'tatiana' ? 'Tatiana' : 'Onel';
        showToast(
          nextVal > 0 ? `Adelanto de ${label} retenido` : `Retención de ${label} quitada`,
          nextVal > 0
            ? `Se descuentan ${formatEUR(nextVal)} del Capital Total hasta pagar el piso.`
            : 'Se liberó del Capital Total.',
          false
        );
      } catch (e) {
        showToast('Error al guardar', e.message || String(e), true);
      }
    }

    function togglePayFixedSplitPanel() {
      const enabled = !!document.getElementById('pay-fixed-split-toggle')?.checked;
      const panel = document.getElementById('pay-fixed-split-panel');
      if (panel) panel.classList.toggle('hidden', !enabled);
      const helper = document.getElementById('pay-fixed-amount-helper');
      if (helper) {
        helper.textContent = enabled
          ? 'Importe total cobrado en factura (se dividirá abajo)'
          : 'Puedes ajustar el importe exacto de la factura de este ciclo';
      }
      if (enabled) updatePayFixedSplitPreview('total');
    }

    function setPayFixedSplitParts(parts) {
      const total = Math.max(0, Number(document.getElementById('pay-fixed-amount-input')?.value || 0));
      const p = Math.max(2, Number(parts) || 2);
      const myShare = Math.round((total / p) * 100) / 100;
      const otherShare = Math.max(0, Math.round((total - myShare) * 100) / 100);
      const myIn = document.getElementById('pay-fixed-my-share');
      const otherIn = document.getElementById('pay-fixed-other-share');
      if (myIn) myIn.value = myShare.toFixed(2);
      if (otherIn) otherIn.value = otherShare.toFixed(2);
      updatePayFixedSplitPreview('my');
    }

    function updatePayFixedSplitPreview(source = 'total') {
      const enabled = !!document.getElementById('pay-fixed-split-toggle')?.checked;
      const hintEl = document.getElementById('pay-fixed-split-hint');
      if (!enabled) {
        if (hintEl) hintEl.textContent = '';
        return;
      }
      const total = Math.max(0, Number(document.getElementById('pay-fixed-amount-input')?.value || 0));
      const myIn = document.getElementById('pay-fixed-my-share');
      const otherIn = document.getElementById('pay-fixed-other-share');
      let myShare = Number(myIn?.value || 0);
      let otherShare = Number(otherIn?.value || 0);

      if (source === 'total') {
        if (!(myShare > 0) || myShare >= total) {
          myShare = Math.round((total / 2) * 100) / 100;
        }
        otherShare = Math.max(0, Math.round((total - myShare) * 100) / 100);
        if (myIn && total > 0) myIn.value = myShare.toFixed(2);
        if (otherIn && total > 0) otherIn.value = otherShare.toFixed(2);
      } else if (source === 'my') {
        myShare = Math.min(total, Math.max(0.01, Math.round(myShare * 100) / 100));
        otherShare = Math.max(0, Math.round((total - myShare) * 100) / 100);
        if (otherIn) otherIn.value = otherShare.toFixed(2);
      } else if (source === 'other') {
        otherShare = Math.min(Math.max(0, total - 0.01), Math.max(0, Math.round(otherShare * 100) / 100));
        myShare = Math.max(0.01, Math.round((total - otherShare) * 100) / 100);
        if (myIn) myIn.value = myShare.toFixed(2);
      }

      if (hintEl) {
        const paidByOther = !!document.getElementById('pay-fixed-split-paid')?.checked;
        const peopleList = typeof parseSplitPeopleList === 'function'
          ? parseSplitPeopleList(document.getElementById('pay-fixed-split-people')?.value || '')
          : [];
        if (otherShare < 0.01) {
          hintEl.textContent = `100% tu gasto (${formatEUR(total)}).`;
        } else if (paidByOther) {
          hintEl.textContent = `Tu gasto: ${formatEUR(myShare)} · Ya pagado por otros (${formatEUR(otherShare)}).`;
        } else if (peopleList.length > 0 && typeof computePerPersonShares === 'function') {
          const shares = computePerPersonShares(otherShare, peopleList);
          const breakdown = shares.map(s => `${s.name} (${formatEUR(s.amount)})`).join(', ');
          hintEl.textContent = `Tu gasto: ${formatEUR(myShare)} · Se añade a Deudores: ${breakdown}`;
        } else {
          hintEl.textContent = `Tu gasto: ${formatEUR(myShare)} · Escribe los nombres para añadir ${formatEUR(otherShare)} a Deudores.`;
        }
      }
    }

    function openPayFixedModal(fixedId) {
      const f = (state.personalFixedExpenses || []).find(x => String(x.id) === String(fixedId));
      if (!f) return;

      const idEl = document.getElementById('pay-fixed-id');
      const conceptEl = document.getElementById('pay-fixed-concept');
      const amtLabelEl = document.getElementById('pay-fixed-amount');
      const amtInput = document.getElementById('pay-fixed-amount-input');
      const dateInput = document.getElementById('pay-fixed-date');
      const hasSharedChips = !!(f.split && f.split.enabled && typeof getSharedFixedParticipants === 'function' && getSharedFixedParticipants(f).length > 0);
      const hasSplit = !hasSharedChips && !!(f.split && f.split.enabled && Number(f.split.totalAmount || 0) > Number(f.amount || 0));
      const initialTotal = hasSplit ? Number(f.split.totalAmount) : Number(f.amount || 0);
      if (idEl) idEl.value = f.id;
      if (conceptEl) conceptEl.innerText = f.concept;
      if (amtLabelEl) amtLabelEl.innerText = formatEUR(initialTotal);
      if (amtInput) amtInput.value = initialTotal.toFixed(2);
      if (dateInput) {
        const cyc = calculatePersonalCycle();
        const now = new Date();
        let defaultDate = now;
        if (!cyc.isCurrent && cyc.cycleStart && cyc.cycleEnd) {
          defaultDate = now < cyc.cycleStart ? cyc.cycleStart : (now > cyc.cycleEnd ? cyc.cycleEnd : now);
        }
        dateInput.value = getLocalDateISO(defaultDate);
      }

      const dl = document.getElementById('split-person-datalist');
      if (dl) {
        const people = Array.from(new Set((state.loans || []).map(l => String(l.person || '').trim()).filter(Boolean))).sort();
        dl.innerHTML = people.map(p => `<option value="${escapeHTML(p)}"></option>`).join('');
      }

      const splitToggle = document.getElementById('pay-fixed-split-toggle');
      const splitBox = splitToggle ? splitToggle.closest('.rounded-2xl') : null;
      if (splitBox) splitBox.classList.toggle('hidden', hasSharedChips);
      const helperEl = document.getElementById('pay-fixed-amount-helper');
      if (helperEl) {
        helperEl.textContent = hasSharedChips && Number(f.split?.totalAmount || 0) > 0
          ? `Tu parte · Total factura ${formatEUR(f.split.totalAmount)} (los chips llevan el control de cada persona)`
          : 'Tu parte en este ciclo · editable si varió la factura';
      }
      const myShareIn = document.getElementById('pay-fixed-my-share');
      const otherShareIn = document.getElementById('pay-fixed-other-share');
      const peopleIn = document.getElementById('pay-fixed-split-people');
      const paidIn = document.getElementById('pay-fixed-split-paid');
      if (splitToggle) splitToggle.checked = hasSplit;
      if (paidIn) paidIn.checked = false;
      if (hasSplit) {
        const myS = Number(f.split.myShare ?? f.amount ?? 0);
        const othS = Math.max(0, Math.round((initialTotal - myS) * 100) / 100);
        if (myShareIn) myShareIn.value = myS.toFixed(2);
        if (otherShareIn) otherShareIn.value = othS.toFixed(2);
        if (peopleIn) peopleIn.value = String(f.split.people || '');
      } else {
        if (myShareIn) myShareIn.value = '';
        if (otherShareIn) otherShareIn.value = '';
        if (peopleIn) peopleIn.value = '';
      }
      togglePayFixedSplitPanel();
      if (hasSplit) updatePayFixedSplitPreview('my');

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
      const totalCharge = (Number.isFinite(amtInputVal) && amtInputVal > 0) ? Math.round(amtInputVal * 100) / 100 : Number(f.amount || 0);
      const fixedExpenseId = `g_fixed_${activeKey}_${fixedId}`;

      const splitActive = !!document.getElementById('pay-fixed-split-toggle')?.checked;
      let personalAmount = totalCharge;
      let otherShare = 0;
      let peopleList = [];
      let paidByOther = false;
      if (splitActive) {
        const rawMy = Number(document.getElementById('pay-fixed-my-share')?.value || 0);
        personalAmount = (Number.isFinite(rawMy) && rawMy > 0 && rawMy < totalCharge)
          ? Math.round(rawMy * 100) / 100
          : totalCharge;
        otherShare = Math.max(0, Math.round((totalCharge - personalAmount) * 100) / 100);
        paidByOther = !!document.getElementById('pay-fixed-split-paid')?.checked;
        peopleList = typeof parseSplitPeopleList === 'function'
          ? parseSplitPeopleList(document.getElementById('pay-fixed-split-people')?.value || '')
          : [];
        if (otherShare >= 0.01 && !paidByOther && peopleList.length === 0) {
          showToast('¿Quién te debe su parte?', 'Escribe el nombre de las personas (separadas por coma) o marca "Ya me pagaron".', false);
          document.getElementById('pay-fixed-split-people')?.focus();
          return;
        }
      }

      if (!state.fixedExpensesCycleState) state.fixedExpensesCycleState = {};
      if (!state.fixedExpensesCycleState[activeKey]) state.fixedExpensesCycleState[activeKey] = {};

      const previousPayment = state.fixedExpensesCycleState[activeKey][fixedId];
      if (previousPayment?.paid) {
        closeModal('modal-pay-fixed');
        showToast('Ya estaba pagado', `"${f.concept}" ya está registrado en este ciclo.`, false);
        return;
      }

      const debitTarget = (otherShare >= 0.01 && !paidByOther) ? totalCharge : personalAmount;
      const curBal = Number(state.bancos?.[bank] || 0);
      const nextBal = autodebit ? Number(Math.max(0, curBal - debitTarget).toFixed(2)) : curBal;
      const actualDebited = autodebit ? Number(Math.max(0, curBal - nextBal).toFixed(2)) : 0;

      try {
        const createdLoanIds = [];
        const usesChipFlow = !!(f?.split?.enabled && typeof getSharedFixedParticipants === 'function' && getSharedFixedParticipants(f).length > 0);
        if (otherShare >= 0.01 && !paidByOther && !usesChipFlow && peopleList.length > 0 && typeof computePerPersonShares === 'function') {
          const shares = computePerPersonShares(otherShare, peopleList);
          const baseTs = Date.now();
          for (let idx = 0; idx < shares.length; idx++) {
            const sh = shares[idx];
            if (!(sh.amount >= 0.01)) continue;
            const loanId = `p_fixed_${activeKey}_${fixedId}_${baseTs}_${idx}`;
            const loanRow = {
              id: loanId,
              fecha: String(date).slice(0, 10),
              persona: sh.name,
              asunto: `Suscripción compartida: ${f.concept}`,
              categoria: 'Le presté',
              moneda: 'EUR',
              monto: sh.amount
            };
            if (supabaseClient) {
              const { error: loanErr } = await supabaseClient.from('prestamos').insert(loanRow);
              if (loanErr) throw loanErr;
            }
            if (!Array.isArray(state.loans)) state.loans = [];
            state.loans = [{
              id: loanId, date: loanRow.fecha, person: loanRow.persona,
              notes: loanRow.asunto, type: 'YO_PRESTE', currency: 'EUR', amount: sh.amount, lockedRate: 1
            }, ...state.loans];
            createdLoanIds.push(loanId);
          }
        }

        const splitMeta = otherShare >= 0.01
          ? {
              mode: 'amount',
              person: peopleList.join(', '),
              people: peopleList,
              myShare: personalAmount,
              otherShare,
              myPercent: Math.round((personalAmount / Math.max(0.01, totalCharge)) * 100),
              paidByOther,
              loanId: createdLoanIds[0] || null,
              loanIds: createdLoanIds
            }
          : null;

        const expenseObj = {
          id: fixedExpenseId,
          fecha: date,
          monto: personalAmount,
          original_amount: otherShare >= 0.01 ? totalCharge : null,
          split_meta: splitMeta,
          concepto: f.concept,
          banco: bank,
          descontar_cuenta: actualDebited > 0,
          monto_debitado: actualDebited
        };

        if (supabaseClient) {
          let { error } = await supabaseClient.from('gastos').insert(expenseObj);
          if (error && /descontar_cuenta|monto_debitado|original_amount|split_meta/i.test(String(error.message || ''))) {
            const { descontar_cuenta, monto_debitado, original_amount, split_meta, ...basicExpenseObj } = expenseObj;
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
            originalAmount: expenseObj.original_amount,
            splitMeta: expenseObj.split_meta,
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
          paidAmount: personalAmount,
          paidOriginalAmount: otherShare >= 0.01 ? totalCharge : personalAmount,
          paidConcept: f.concept,
          paidCategory: paidCategoryInfo.category || '',
          paidSubcategory: paidCategoryInfo.subcategory || '',
          paidRecurringAmount: Number(f.amount || 0),
          paidRecurringConcept: f.concept,
          paidRecurringCategory: f.category || '',
          paidRecurringSubcategory: f.subcategory || '',
          paidChargeDay: Number(f.chargeDay || 1),
          paidRecurringBank: f.bank || '',
          amountDebited: actualDebited,
          expenseId: fixedExpenseId,
          loanIds: createdLoanIds
        };

        if (autodebit && actualDebited > 0) {
          state.bancos[bank] = nextBal;
        }

        await saveGlobalConfigToCloud();
        renderPersonalModule();
        renderAirtmModule();
        if (createdLoanIds.length > 0 && typeof renderLoansModule === 'function') renderLoansModule();
        closeModal('modal-pay-fixed');
        const splitToastExtra = createdLoanIds.length > 0
          ? ` · ${createdLoanIds.length} deudor(es) añadidos (${formatEUR(otherShare)})`
          : (otherShare >= 0.01 ? ` · Tu parte: ${formatEUR(personalAmount)}` : '');
        showToast('Gasto Fijo Pagado', `"${f.concept}" registrado${actualDebited > 0 ? ` y debitado (${formatEUR(actualDebited)}) de ${bank}` : ''}${splitToastExtra}.`, true);
      } catch (error) {
        console.error('Error registrando gasto fijo:', error);
        showToast('No se registró el gasto fijo', error?.message || 'La operación no pudo completarse.', false);
      }
    }

    function openSharedHoldBreakdownModal(mode = 'all') {
      const breakdown = typeof getSharedFixedBreakdown === 'function'
        ? getSharedFixedBreakdown()
        : { heldItems: [], owedItems: [], heldTotal: 0, owedTotal: 0, net: 0 };
      const cyc = typeof calculatePersonalCycle === 'function' ? calculatePersonalCycle() : null;
      const pendingFijos = (cyc && typeof calculatePendingFixedExpensesSum === 'function')
        ? calculatePendingFixedExpensesSum(cyc.activeKey)
        : 0;
      const titleEl = document.getElementById('shared-breakdown-title');
      const subEl = document.getElementById('shared-breakdown-subtitle');
      const listEl = document.getElementById('shared-breakdown-list');

      if (titleEl) titleEl.textContent = 'Desglose retenido y fijos';
      if (subEl) {
        const netSign = breakdown.net > 0 ? '+' : '';
        subEl.textContent = Math.abs(breakdown.net) >= 0.01
          ? `Ajuste neto en Capital: ${netSign}${formatEUR(breakdown.net)}`
          : 'Sin ajustes activos en Capital';
      }

      if (listEl) {
        const sections = [];
        if (breakdown.heldItems.length > 0) {
          sections.push(`
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400 px-1 mb-1">Retenido de terceros (-${formatEUR(breakdown.heldTotal)})</p>
              <div class="rev-sheet-group">${breakdown.heldItems.map(it => `
                <div class="rev-sheet-row">
                  <div class="min-w-0">
                    <span class="text-xs font-bold text-apple-gray-900 dark:text-white block truncate">${escapeHTML(it.person)}</span>
                    <span class="text-[10px] text-apple-gray-400 block truncate">${escapeHTML(it.concept)} · Ciclo ${escapeHTML(it.cycleKey)}</span>
                  </div>
                  <span class="text-xs font-extrabold font-mono text-apple-orange shrink-0">-${formatEUR(it.amount)}</span>
                </div>
              `).join('')}</div>
            </div>
          `);
        }
        if (breakdown.owedItems.length > 0) {
          sections.push(`
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400 px-1 mb-1">Por cobrar de compartidos (+${formatEUR(breakdown.owedTotal)})</p>
              <div class="rev-sheet-group">${breakdown.owedItems.map(it => `
                <div class="rev-sheet-row">
                  <div class="min-w-0">
                    <span class="text-xs font-bold text-apple-gray-900 dark:text-white block truncate">${escapeHTML(it.person)}</span>
                    <span class="text-[10px] text-apple-gray-400 block truncate">${escapeHTML(it.concept)} · Ciclo ${escapeHTML(it.cycleKey)}</span>
                  </div>
                  <span class="text-xs font-extrabold font-mono text-apple-blue shrink-0">+${formatEUR(it.amount)}</span>
                </div>
              `).join('')}</div>
            </div>
          `);
        }
        if (pendingFijos > 0) {
          sections.push(`
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400 px-1 mb-1">Gastos fijos del ciclo</p>
              <div class="rev-sheet-group">
                <div class="rev-sheet-row">
                  <span class="text-xs font-bold text-apple-gray-900 dark:text-white">Pendientes por pagar</span>
                  <span class="text-xs font-extrabold font-mono text-apple-gray-700 dark:text-gray-200">${formatEUR(pendingFijos)}</span>
                </div>
              </div>
            </div>
          `);
        }
        listEl.innerHTML = sections.length
          ? sections.join('')
          : `<p class="text-xs text-apple-gray-400 text-center py-4">Todo al día: sin dinero retenido ni fijos pendientes.</p>`;
      }
      openModal('modal-shared-hold-breakdown');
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

        const linkedLoanIds = Array.isArray(paymentInfo?.loanIds) ? paymentInfo.loanIds.filter(Boolean) : [];
        if (linkedLoanIds.length > 0) {
          if (supabaseClient) {
            await supabaseClient.from('prestamos').delete().in('id', linkedLoanIds);
          }
          const idSet = new Set(linkedLoanIds.map(String));
          state.loans = (state.loans || []).filter(l => !idSet.has(String(l.id)));
        }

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
        if (linkedLoanIds.length > 0 && typeof renderLoansModule === 'function') renderLoansModule();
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
        const oldLoanIds = Array.from(new Set([
          ...(Array.isArray(exp.splitMeta?.loanIds) ? exp.splitMeta.loanIds : []),
          ...(exp.splitMeta?.loanId ? [exp.splitMeta.loanId] : [])
        ].map(String).filter(Boolean)));
        let nextLoanIds = [];
        const parsed = parseExpenseConcept(exp.concept);
        const label = parsed.description || exp.merchantName || exp.concept || 'Gasto compartido';
        const peopleList = typeof parseSplitPeopleList === 'function' ? parseSplitPeopleList(person) : (person ? [person] : []);

        // Remove previous auto-created loans first when replacing/restoring
        if (oldLoanIds.length > 0) {
          if (supabaseClient) {
            const { error: delLoanErr } = await supabaseClient.from('prestamos').delete().in('id', oldLoanIds);
            if (delLoanErr) throw delLoanErr;
          }
          const oldSet = new Set(oldLoanIds);
          state.loans = (state.loans || []).filter(l => !oldSet.has(String(l.id)));
        }

        // Sync debtor record(s) in public.prestamos (supports 1 or multiple comma-separated people)
        if (otherShare >= 0.01 && !paidByOther && peopleList.length > 0) {
          const shares = typeof computePerPersonShares === 'function'
            ? computePerPersonShares(otherShare, peopleList)
            : [{ name: person, amount: otherShare }];
          const baseTs = Date.now();
          for (let idx = 0; idx < shares.length; idx++) {
            const sh = shares[idx];
            if (!(sh.amount >= 0.01)) continue;
            const loanId = shares.length === 1 ? `p_split_${baseTs}` : `p_split_${baseTs}_${idx}`;
            const loanRow = {
              id: loanId,
              fecha: String(exp.date || exp.fecha || getLocalDateISO(new Date())).slice(0, 10),
              persona: sh.name,
              asunto: `Gasto compartido: ${label}`,
              categoria: 'Le presté',
              moneda: 'EUR',
              monto: sh.amount
            };
            if (supabaseClient) {
              const { error: loanErr } = await supabaseClient.from('prestamos').insert(loanRow);
              if (loanErr) throw loanErr;
            }
            if (!Array.isArray(state.loans)) state.loans = [];
            state.loans = [{
              id: loanId, date: loanRow.fecha, person: loanRow.persona,
              notes: loanRow.asunto, type: 'YO_PRESTE', currency: 'EUR', amount: sh.amount, lockedRate: 1
            }, ...state.loans];
            nextLoanIds.push(loanId);
          }
        }

        const nextSplitMeta = otherShare >= 0.01
          ? {
              mode: __splitModalState.mode,
              person: peopleList.join(', '),
              people: peopleList,
              myShare,
              otherShare,
              myPercent: Math.round((myShare / total) * 100),
              paidByOther,
              loanId: nextLoanIds[0] || null,
              loanIds: nextLoanIds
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
        .replace(/^Compra\s+Tarj\.?\s*[0-9xX*]+\s*/i, '')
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


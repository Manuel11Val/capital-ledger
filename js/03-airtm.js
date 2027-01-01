/* ============================================================================
 * Capital & Ledger — Airtm Module, Bank Cards & Arqueos History / Snapshots
 * Module: js/03-airtm.js
 * ============================================================================ */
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
      if (typeof window.__refreshSmartHeldSummary === 'function') window.__refreshSmartHeldSummary();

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

      const heldPill = document.getElementById('airtm-held-pill');
      const heldPillText = document.getElementById('airtm-held-pill-text');
      const owedPill = document.getElementById('airtm-owed-pill');
      const owedPillText = document.getElementById('airtm-owed-pill-text');
      const breakdown = typeof getSharedFixedBreakdown === 'function' ? getSharedFixedBreakdown() : { heldTotal: 0, owedTotal: 0 };
      if (heldPill && heldPillText) {
        if (breakdown.heldTotal >= 0.01) {
          heldPill.classList.remove('hidden');
          heldPillText.innerText = `Retenido · -${formatEUR(breakdown.heldTotal)}`;
        } else {
          heldPill.classList.add('hidden');
        }
      }
      if (owedPill && owedPillText) {
        if (breakdown.owedTotal >= 0.01) {
          owedPill.classList.remove('hidden');
          owedPillText.innerText = `Por cobrar · +${formatEUR(breakdown.owedTotal)}`;
        } else {
          owedPill.classList.add('hidden');
        }
      }

      const dailyRef = __computeTodayDailyReference(capitalTotal);
      const profitHoy = dailyRef.profitHoy;

      const profitElem = document.getElementById('stat-profit-hoy');
      const profitTile = document.getElementById('hero-profit-tile');
      if (profitTile) {
        profitTile.dataset.negative = profitHoy < -0.004 ? '1' : '0';
      }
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

      const halo = document.getElementById('airtm-halo');
      const madreDiffEl = document.getElementById('stat-madre-diff');
      const madreLabelEl = document.getElementById('hero-madre-label');

      if (madreDiffEl && madreLabelEl) {
        if (difMadre > 0) {
          madreLabelEl.innerText = 'Soles Comp.';
          madreDiffEl.innerText = `-${formatPEN(difMadre)} pendiente`;
          madreDiffEl.className = 'hero-metric-sub text-[9px] font-semibold text-apple-red block mt-0.5 truncate';
          if (halo) halo.className = 'absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 bg-apple-red/15';
        } else if (difMadre < 0) {
          const excedente = Math.abs(difMadre);
          madreLabelEl.innerText = 'Soles Libres';
          madreDiffEl.innerText = `+${formatPEN(excedente)} libre`;
          madreDiffEl.className = 'hero-metric-sub text-[9px] font-semibold text-apple-green block mt-0.5 truncate';
          if (halo) halo.className = 'absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 bg-apple-green/15';
        } else {
          madreLabelEl.innerText = 'Cap. Madre';
          madreDiffEl.innerText = 'Exacto en custodia';
          madreDiffEl.className = 'hero-metric-sub text-[9px] font-semibold text-apple-gray-400 block mt-0.5 truncate';
          if (halo) halo.className = 'absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 bg-apple-blue/10';
        }
      }

      const badgeMadre = document.getElementById('airtm-mother-badge');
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
          card.className = `vault-bank-card vault-capsule-card ios-tap apple-card cursor-pointer${isZeroBalance ? ' is-empty-vault' : ''}`;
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

      if (typeof window.renderCapitalEvolutionSparkline === 'function') {
        window.renderCapitalEvolutionSparkline(capitalTotal);
      }
      renderArqueoHistoryTable();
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


/* ============================================================================
 * Capital & Ledger — Cloud Sync, Auth/FaceID Gate, Realtime & Live Capital Math
 * Module: js/02-sync-auth.js
 * ============================================================================ */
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
          { data: arqueosRows, error: arqueosError },
          transitRes
        ] = await Promise.all([
          supabaseClient.from('app_config').select('*'),
          supabaseClient.from('gastos').select('*').order('fecha', { ascending: false }),
          supabaseClient.from('prestamos').select('*').order('fecha', { ascending: false }),
          supabaseClient.from('arqueos').select('*').order('fecha', { ascending: false }),
          supabaseClient.from('ledger_airtm_inbox').select('bank_delta, audit').eq('status', 'pending').eq('currency', 'EUR')
        ]);
        if (configError) throw configError;
        if (!transitRes?.error && Array.isArray(transitRes?.data)) {
          state.inTransitEur = Number(
            transitRes.data
              .filter(r => r && r.audit && (r.audit.in_transit === true || r.audit.parked_in_vivid === true))
              .reduce((sum, r) => sum + Number(r.audit.transit_delta ?? r.audit.parked_delta ?? r.bank_delta ?? 0), 0)
              .toFixed(2)
          );
        } else if (state.inTransitEur === undefined) {
          state.inTransitEur = 0;
        }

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
            state.rentHoldCycleState = mainState.value.rentHoldCycleState || state.rentHoldCycleState || {};
            state.sharedFixedCycleState = mainState.value.sharedFixedCycleState || state.sharedFixedCycleState || {};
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
                  rentHoldCycleState: state.rentHoldCycleState || {},
                  sharedFixedCycleState: state.sharedFixedCycleState || {},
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
        window.__ledgerCloudSyncedOnce = true;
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
        rentHoldCycleState: state.rentHoldCycleState || {},
        sharedFixedCycleState: state.sharedFixedCycleState || {},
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
    function calculateCapitalFromComponents({ bancos, acciones = 0, loansEur = 0, capitalMadre = 1365, fx = 3.88, inTransitEur = 0, rentHoldEur = 0, sharedFixedNetEur = 0 }) {
      const bancosEur = calculateTotalBancosEuro(bancos);
      const airtm = calculateAirtmBalance(bancos);
      const bancosSoles = calculateTotalBancosSoles(bancos);
      const solesAdjustment = calculateSolesAdjustmentEUR(bancosSoles, capitalMadre, fx);
      return bancosEur + airtm + Number(acciones || 0) + Number(loansEur || 0) + solesAdjustment + Number(inTransitEur || 0) - Number(rentHoldEur || 0) + Number(sharedFixedNetEur || 0);
    }

    function normalizeSharedPersonKey(name) {
      return String(name || '')
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ');
    }

    function getSharedFixedParticipants(f) {
      if (!f || !f.split || !f.split.enabled) return [];
      if (Array.isArray(f.split.participants) && f.split.participants.length > 0) {
        return f.split.participants
          .map(p => {
            const name = String(p?.name || '').trim();
            const amount = Math.max(0, Number(p?.amount || 0));
            return { name, key: normalizeSharedPersonKey(name), amount: Number(amount.toFixed(2)) };
          })
          .filter(p => p.name && p.key && p.amount >= 0.01);
      }
      const otherShare = Math.max(0, Number(f.split.otherShare || (Number(f.split.totalAmount || 0) - Number(f.split.myShare ?? f.amount ?? 0))) || 0);
      if (otherShare < 0.01) return [];
      const rawPeople = String(f.split.people || '').split(/[,;]+/).map(s => s.trim()).filter(Boolean);
      if (!rawPeople.length) return [];
      const totalCents = Math.round(otherShare * 100);
      const baseCents = Math.floor(totalCents / rawPeople.length);
      let rem = totalCents - baseCents * rawPeople.length;
      return rawPeople.map(name => {
        const cents = baseCents + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        return {
          name,
          key: normalizeSharedPersonKey(name),
          amount: Number((cents / 100).toFixed(2))
        };
      });
    }

    function getSharedFixedBreakdown() {
      const heldItems = [];
      const owedItems = [];
      let heldTotal = 0;
      let owedTotal = 0;
      const fixedList = Array.isArray(state.personalFixedExpenses) ? state.personalFixedExpenses : [];
      const fixedState = state.fixedExpensesCycleState || {};
      const sharedState = state.sharedFixedCycleState || {};
      const allCycleKeys = new Set([
        ...Object.keys(fixedState),
        ...Object.keys(sharedState),
        ...(typeof getCycleKeyForDate === 'function' ? [getCycleKeyForDate(new Date(), Number(state.cycleStartDay || 15))] : [])
      ]);

      let hasConfiguredRentSplit = false;
      for (const f of fixedList) {
        if (!f?.split?.enabled) continue;
        if (/alquiler|piso/i.test(String(f.concept || ''))) hasConfiguredRentSplit = true;
        const participants = getSharedFixedParticipants(f);
        if (!participants.length) continue;

        for (const ck of allCycleKeys) {
          const payInfo = fixedState[ck]?.[f.id] || fixedState[ck]?.[String(f.id)];
          const isPaid = !!(payInfo && payInfo.paid);
          const fShared = sharedState[ck]?.[f.id] || sharedState[ck]?.[String(f.id)] || {};

          if (!isPaid) {
            for (const p of participants) {
              const entry = fShared[p.key];
              if (entry && entry.paid) {
                const amt = Math.max(0, Number(entry.amount ?? p.amount) || 0);
                if (amt >= 0.01) {
                  heldTotal += amt;
                  heldItems.push({ concept: f.concept, person: p.name, amount: amt, cycleKey: ck });
                }
              }
            }
          } else {
            const linkedExp = payInfo?.expenseId && Array.isArray(state.personalExpenses)
              ? state.personalExpenses.find(e => String(e.id) === String(payInfo.expenseId))
              : null;
            const hasLinkedLoans = !!(linkedExp?.splitMeta?.loanId || (Array.isArray(linkedExp?.splitMeta?.loanIds) && linkedExp.splitMeta.loanIds.length > 0));
            if (hasLinkedLoans) continue;
            const paidAtStr = String(payInfo?.paidAt || '');
            if (paidAtStr && paidAtStr < '2027-01-01' && Object.keys(fShared).length === 0) continue;
            for (const p of participants) {
              const entry = fShared[p.key];
              if (!entry || !entry.paid) {
                const amt = Math.max(0, Number(p.amount) || 0);
                if (amt >= 0.01) {
                  owedTotal += amt;
                  owedItems.push({ concept: f.concept, person: p.name, amount: amt, cycleKey: ck });
                }
              }
            }
          }
        }
      }

      if (!hasConfiguredRentSplit && state.rentHoldCycleState && typeof state.rentHoldCycleState === 'object') {
        const rentFixed = fixedList.find(f => /alquiler|piso/i.test(String(f?.concept || '')));
        for (const ck of Object.keys(state.rentHoldCycleState)) {
          if (rentFixed) {
            const payInfo = fixedState[ck]?.[rentFixed.id] || fixedState[ck]?.[String(rentFixed.id)];
            if (payInfo && payInfo.paid) continue;
          }
          const holds = state.rentHoldCycleState[ck] || {};
          if (Number(holds.tatiana || 0) >= 0.01) {
            const amt = Number(holds.tatiana);
            heldTotal += amt;
            heldItems.push({ concept: rentFixed?.concept || 'Alquiler', person: 'Tatiana', amount: amt, cycleKey: ck });
          }
          if (Number(holds.onel || 0) >= 0.01) {
            const amt = Number(holds.onel);
            heldTotal += amt;
            heldItems.push({ concept: rentFixed?.concept || 'Alquiler', person: 'Onel', amount: amt, cycleKey: ck });
          }
        }
      }

      return {
        heldItems,
        owedItems,
        heldTotal: Number(heldTotal.toFixed(2)),
        owedTotal: Number(owedTotal.toFixed(2)),
        net: Number((owedTotal - heldTotal).toFixed(2))
      };
    }

    function calculateSharedFixedNetEUR() {
      return getSharedFixedBreakdown().net;
    }

    // Alias de compatibilidad (mantiene cualquier referencia previa).
    function calculatePendingRentHoldEUR() {
      const net = calculateSharedFixedNetEUR();
      return net < 0 ? Number(Math.abs(net).toFixed(2)) : 0;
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
        fx,
        inTransitEur: Number(state.inTransitEur || 0),
        sharedFixedNetEur: calculateSharedFixedNetEUR()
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


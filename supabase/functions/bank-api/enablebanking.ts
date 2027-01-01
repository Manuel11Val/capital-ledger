const ENABLE_BANKING_API = "https://api.enablebanking.com";
export const ALLOWED_ORIGIN = "https://manuel11val.github.io";
export const DEFAULT_RETURN_URL = "https://manuel11val.github.io/capital-ledger/";

export function sanitizeReturnUrl(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_RETURN_URL;
  try {
    const parsed = new URL(raw);
    if (
      parsed.origin === ALLOWED_ORIGIN &&
      (parsed.pathname === "/capital-ledger" || parsed.pathname.startsWith("/capital-ledger/"))
    ) {
      return `${parsed.origin}${parsed.pathname}`;
    }
  } catch {
    // ignore invalid URL
  }
  return DEFAULT_RETURN_URL;
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem.replace(/\\n/g, "\n").trim();
  const base64 = normalized
    .replace(/-----BEGIN [A-Z0-9 ]+-----/g, "")
    .replace(/-----END [A-Z0-9 ]+-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function createEnableBankingJwt(): Promise<string> {
  const appId = Deno.env.get("ENABLE_BANKING_APP_ID")?.trim();
  const privateKeyPem = Deno.env.get("ENABLE_BANKING_PRIVATE_KEY")?.trim();
  if (!appId || !privateKeyPem) {
    throw new Error("Missing ENABLE_BANKING_APP_ID or ENABLE_BANKING_PRIVATE_KEY secret");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = { typ: "JWT", alg: "RS256", kid: appId };
  const payload = {
    iss: "enablebanking.com",
    aud: "api.enablebanking.com",
    iat: now,
    exp: now + 3600,
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const keyData = pemToArrayBuffer(privateKeyPem);
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    keyData,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(signingInput),
  );

  return `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;
}

export async function ebFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const jwt = await createEnableBankingJwt();
  const headers = new Headers(init.headers || {});
  headers.set("Authorization", `Bearer ${jwt}`);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(`${ENABLE_BANKING_API}${path}`, {
    ...init,
    headers,
  });
}

export interface PickedBalance {
  amount: number;
  currency: string;
  balance_type: string;
  reference_date: string | null;
}

const BALANCE_PRIORITY = ["ITAV", "CLAV", "XPCD", "ITBD", "CLBD", "OPAV", "OPBD"];

export function pickPreferredBalance(balances: any[]): PickedBalance | null {
  if (!Array.isArray(balances) || balances.length === 0) return null;
  let chosen = balances[0];
  for (const type of BALANCE_PRIORITY) {
    const found = balances.find((b) => String(b?.balance_type || "").toUpperCase() === type);
    if (found && found.balance_amount?.amount !== undefined) {
      chosen = found;
      break;
    }
  }
  const rawAmount = chosen?.balance_amount?.amount;
  const amount = Number.parseFloat(String(rawAmount ?? ""));
  if (!Number.isFinite(amount)) return null;
  return {
    amount: Math.round(amount * 100) / 100,
    currency: String(chosen?.balance_amount?.currency || "EUR").toUpperCase(),
    balance_type: String(chosen?.balance_type || chosen?.name || "UNKNOWN"),
    reference_date: chosen?.reference_date || null,
  };
}

export async function recalculateLedgerBancos(adminClient: any): Promise<Record<string, number>> {
  const { data: activeSessions, error: sessErr } = await adminClient
    .from("bank_sessions")
    .select("session_id")
    .eq("status", "AUTHORIZED");
  if (sessErr) throw sessErr;

  const activeSessionIds = (activeSessions || []).map((s: any) => s.session_id);
  if (activeSessionIds.length === 0) return {};

  const { data: accounts, error: accErr } = await adminClient
    .from("bank_accounts")
    .select("ledger_bank_key, include_in_balance, last_balance, currency, session_id")
    .in("session_id", activeSessionIds)
    .eq("include_in_balance", true)
    .not("ledger_bank_key", "is", null)
    .not("last_balance", "is", null);
  if (accErr) throw accErr;

  const totals: Record<string, number> = {};
  for (const acc of accounts || []) {
    const key = String(acc.ledger_bank_key || "").trim();
    const val = Number(acc.last_balance);
    if (!key || !Number.isFinite(val)) continue;
    totals[key] = Math.round(((totals[key] || 0) + val) * 100) / 100;
  }

  if (Object.keys(totals).length === 0) return {};

  const { data: cfgRow, error: cfgErr } = await adminClient
    .from("app_config")
    .select("key, value")
    .eq("key", "main_state")
    .maybeSingle();
  if (cfgErr) throw cfgErr;

  if (cfgRow && cfgRow.value && typeof cfgRow.value === "object") {
    const nextValue = {
      ...cfgRow.value,
      bancos: {
        ...(cfgRow.value.bancos || {}),
        ...totals,
      },
    };
    const { error: upsertErr } = await adminClient
      .from("app_config")
      .upsert({ key: "main_state", value: nextValue });
    if (upsertErr) throw upsertErr;
  }

  return totals;
}

export async function syncAccountsBalancesParallel(
  adminClient: any,
  accounts: any[],
): Promise<{ syncedCount: number; errors: any[] }> {
  const nowIso = new Date().toISOString();
  const errors: any[] = [];
  let syncedCount = 0;

  await Promise.allSettled(
    (accounts || []).map(async (acc) => {
      try {
        const balRes = await ebFetch(`/accounts/${encodeURIComponent(acc.account_uid)}/balances`, {
          method: "GET",
        });
        const balText = await balRes.text();
        let balJson: any = null;
        try {
          balJson = JSON.parse(balText);
        } catch {
          balJson = { raw: balText };
        }

        if (!balRes.ok) {
          const errMsg = String(balJson?.message || balJson?.error || `HTTP ${balRes.status}`);
          errors.push({
            account_uid: acc.account_uid,
            aspsp_name: acc.aspsp_name,
            ledger_bank_key: acc.ledger_bank_key,
            status: balRes.status,
            error: errMsg,
          });
          const nextStatus = [401, 403, 410].includes(balRes.status) ? "EXPIRED" : "AUTHORIZED";
          await adminClient
            .from("bank_sessions")
            .update({ status: nextStatus, last_error: errMsg, updated_at: nowIso })
            .eq("session_id", acc.session_id);
          return;
        }

        const picked = pickPreferredBalance(balJson?.balances || []);
        if (picked) {
          await adminClient
            .from("bank_accounts")
            .update({
              last_balance: picked.amount,
              last_balance_type: picked.balance_type,
              currency: picked.currency,
              last_balance_at: nowIso,
              updated_at: nowIso,
            })
            .eq("account_uid", acc.account_uid);

          await adminClient
            .from("bank_sessions")
            .update({ last_synced_at: nowIso, last_error: null, updated_at: nowIso })
            .eq("session_id", acc.session_id);

          syncedCount++;
        }
      } catch (err: any) {
        errors.push({
          account_uid: acc.account_uid,
          aspsp_name: acc.aspsp_name,
          ledger_bank_key: acc.ledger_bank_key,
          error: String(err?.message || err),
        });
      }
    }),
  );

  return { syncedCount, errors };
}

function getMadridTodayDateStr(): string {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export async function syncRecentTransactions(
  adminClient: any,
  ownerId: string,
  accounts: any[],
  daysBack = 7,
): Promise<{
  upserted: number;
  errors: Array<{
    account_uid: string;
    aspsp_name: string | null;
    ledger_bank_key: string | null;
    status?: number;
    error: string;
  }>;
}> {
  const dateFrom = new Date(Date.now() - daysBack * 86400_000).toISOString().slice(0, 10);
  const madridToday = getMadridTodayDateStr();
  let totalUpserted = 0;
  const errors: Array<{
    account_uid: string;
    aspsp_name: string | null;
    ledger_bank_key: string | null;
    status?: number;
    error: string;
  }> = [];

  await Promise.allSettled(
    (accounts || []).map(async (acc) => {
      try {
        const txs: any[] = [];
        let continuationKey: string | null = null;
        const seenKeys = new Set<string>();
        const maxPages = 3;

        for (let page = 0; page < maxPages; page++) {
          const qs = new URLSearchParams({ date_from: dateFrom });
          if (continuationKey) qs.set("continuation_key", continuationKey);
          const res = await ebFetch(
            `/accounts/${encodeURIComponent(acc.account_uid)}/transactions?${qs.toString()}`,
            { method: "GET" },
          );
          if (!res.ok) {
            const errText = await res.text().catch(() => "");
            let errMsg = `HTTP ${res.status}`;
            try {
              const parsed = JSON.parse(errText);
              errMsg = String(parsed?.message || parsed?.error || errMsg);
            } catch {
              if (errText) errMsg = `${errMsg}: ${errText.slice(0, 160)}`;
            }
            console.warn(
              "syncRecentTransactions HTTP error:",
              acc.ledger_bank_key || acc.aspsp_name,
              acc.account_uid,
              res.status,
              errMsg,
            );
            errors.push({
              account_uid: acc.account_uid,
              aspsp_name: acc.aspsp_name || null,
              ledger_bank_key: acc.ledger_bank_key || null,
              status: res.status,
              error: errMsg,
            });
            break;
          }
          const json = await res.json();
          const pageTxs = Array.isArray(json?.transactions) ? json.transactions : [];
          txs.push(...pageTxs);

          const nextKey = typeof json?.continuation_key === "string" && json.continuation_key.trim()
            ? json.continuation_key.trim()
            : null;
          if (!nextKey || seenKeys.has(nextKey)) break;
          seenKeys.add(nextKey);
          continuationKey = nextKey;
        }

        const rowMap = new Map<string, any>();

        for (const tx of txs) {
          const rawAmt = Number.parseFloat(String(tx?.transaction_amount?.amount ?? ""));
          if (!Number.isFinite(rawAmt)) continue;
          const absAmt = Math.round(Math.abs(rawAmt) * 100) / 100;
          const currency = String(tx?.transaction_amount?.currency || acc.currency || "EUR").toUpperCase();
          let cdi = String(tx?.credit_debit_indicator || "").toUpperCase();
          if (cdi !== "CRDT" && cdi !== "DBIT") {
            cdi = rawAmt >= 0 ? "CRDT" : "DBIT";
          }
          const txStatus = tx?.status ? String(tx.status).toUpperCase() : null;
          const rawBookingDate = tx?.booking_date || tx?.value_date || tx?.transaction_date || null;
          const bookingDate = rawBookingDate || (txStatus === "PDNG" ? madridToday : null);
          const valueDate = tx?.value_date || bookingDate;
          const entryRef = tx?.entry_reference || tx?.transaction_id || null;
          const counterparty = cdi === "CRDT"
            ? (tx?.debtor?.name || tx?.creditor?.name || null)
            : (tx?.creditor?.name || tx?.debtor?.name || null);
          const remArr = Array.isArray(tx?.remittance_information)
            ? tx.remittance_information
            : (tx?.remittance_information ? [String(tx.remittance_information)] : []);
          const remittance = remArr.filter(Boolean).join(" · ").slice(0, 400) || null;

          const stableKey = entryRef
            ? `${acc.account_uid}:${entryRef}`
            : `${acc.account_uid}:${bookingDate || "nd"}:${cdi}:${absAmt}:${(counterparty || remittance || "").slice(0, 40)}`;

          rowMap.set(stableKey, {
            id: stableKey,
            account_uid: acc.account_uid,
            owner_id: ownerId,
            ledger_bank_key: acc.ledger_bank_key || null,
            entry_reference: entryRef ? String(entryRef) : null,
            booking_date: bookingDate ? String(bookingDate).slice(0, 10) : null,
            value_date: valueDate ? String(valueDate).slice(0, 10) : null,
            amount: absAmt,
            currency,
            credit_debit_indicator: cdi,
            status: txStatus,
            counterparty_name: counterparty ? String(counterparty).slice(0, 200) : null,
            remittance_info: remittance,
            raw_transaction: tx,
          });
        }

        const rows = Array.from(rowMap.values());
        if (rows.length > 0) {
          const { error: upErr } = await adminClient
            .from("bank_transactions")
            .upsert(rows, { onConflict: "id" });
          if (upErr) {
            console.warn("syncRecentTransactions upsert error:", acc.ledger_bank_key, upErr);
            errors.push({
              account_uid: acc.account_uid,
              aspsp_name: acc.aspsp_name || null,
              ledger_bank_key: acc.ledger_bank_key || null,
              error: String(upErr.message || upErr),
            });
          } else {
            totalUpserted += rows.length;
          }
        }
      } catch (e: any) {
        console.warn("syncRecentTransactions failed for", acc.account_uid, e);
        errors.push({
          account_uid: acc.account_uid,
          aspsp_name: acc.aspsp_name || null,
          ledger_bank_key: acc.ledger_bank_key || null,
          error: String(e?.message || e),
        });
      }
    }),
  );

  return { upserted: totalUpserted, errors };
}

const DIRECT_EUR_METHOD_RULES: Array<[string, RegExp]> = [
  ["Sabadell", /sabadell/i],
  ["Santander", /santander/i],
  ["BBVA", /bbva/i],
  ["Imagin", /imagin|caixabank|caixa/i],
  ["Openbank", /openbank/i],
  ["ING", /\bing\b/i],
  ["N26", /n26/i],
  ["Monzo", /monzo/i],
  ["Wise", /wise/i],
  ["Bunq", /bunq/i],
  ["Trade", /trade/i],
];

const CREDIT_CARD_EXPENSE_RX =
  /tarjeta\s+de\s+cr[eé]dito|tarjeta\s+cr[eé]dito|consumo\s+con\s+tarjeta|compra\s+con\s+tarjeta|gasto\s+de\s+tarjeta/i;

export async function reconcilePendingAirtm(
  adminClient: any,
  ownerId: string,
  balanceDeltas: Record<string, number> = {},
): Promise<{ applied: any[]; skipped: number; reason?: string }> {
  const { data: pendingOps, error: pendErr } = await adminClient
    .from("ledger_airtm_inbox")
    .select("*")
    .eq("owner_id", ownerId)
    .eq("status", "pending")
    .order("received_at", { ascending: true });
  if (pendErr) throw pendErr;
  if (!pendingOps || pendingOps.length === 0) {
    return { applied: [], skipped: 0 };
  }

  const [{ data: activeSessions }, { data: recentTxs }, { data: appliedRows }, { data: bankAccountsRows }] = await Promise.all([
    adminClient
      .from("bank_sessions")
      .select("session_id, ledger_bank_key")
      .eq("owner_id", ownerId)
      .eq("status", "AUTHORIZED"),
    adminClient
      .from("bank_transactions")
      .select("id, ledger_bank_key, booking_date, value_date, amount, currency, credit_debit_indicator, counterparty_name, remittance_info")
      .eq("owner_id", ownerId)
      .gte("booking_date", new Date(Date.now() - 10 * 86400_000).toISOString().slice(0, 10)),
    adminClient
      .from("ledger_airtm_inbox")
      .select("audit")
      .eq("owner_id", ownerId)
      .eq("status", "applied")
      .gte("resolved_at", new Date(Date.now() - 14 * 86400_000).toISOString()),
    adminClient
      .from("bank_accounts")
      .select("ledger_bank_key, last_balance_at")
      .eq("owner_id", ownerId)
      .eq("include_in_balance", true),
  ]);

  const connectedBanks = new Set(
    (activeSessions || []).map((s: any) => String(s.ledger_bank_key || "")).filter(Boolean),
  );
  const bankLastBalanceAt = new Map<string, number>();
  for (const acc of bankAccountsRows || []) {
    const k = String(acc?.ledger_bank_key || "");
    const ts = acc?.last_balance_at ? new Date(acc.last_balance_at).getTime() : 0;
    if (k && Number.isFinite(ts) && ts > (bankLastBalanceAt.get(k) || 0)) {
      bankLastBalanceAt.set(k, ts);
    }
  }
  const usedTxIds = new Set<string>();
  for (const r of appliedRows || []) {
    const txId = r?.audit?.matched_tx_id;
    if (txId) usedTxIds.add(String(txId));
  }

  const applied: any[] = [];
  const nowIso = new Date().toISOString();

  for (const op of pendingOps) {
    const bankDelta = Number(op.bank_delta || 0);
    const usdcDelta = Number(op.usdc_delta || 0);
    const absAmt = Math.round(Math.abs(bankDelta) * 100) / 100;
    const opTimeMs = new Date(op.received_at).getTime();

    if (op.currency === "EUR") {
      const wantCdi = bankDelta >= 0 ? "CRDT" : "DBIT";
      const txCandidates = (recentTxs || []).filter((tx: any) => {
        if (!tx.ledger_bank_key || !connectedBanks.has(tx.ledger_bank_key)) return false;
        if (usedTxIds.has(tx.id)) return false;
        if (String(tx.currency || "EUR").toUpperCase() !== "EUR") return false;
        if (String(tx.credit_debit_indicator || "").toUpperCase() !== wantCdi) return false;
        if (Math.abs(Number(tx.amount) - absAmt) > 0.02) return false;
        const txDateStr = tx.booking_date || tx.value_date;
        if (!txDateStr) return false;
        const txMs = new Date(`${txDateStr}T12:00:00Z`).getTime();
        return Math.abs(txMs - opTimeMs) <= 3 * 86400_000;
      });

      const distinctTxBanks = Array.from(new Set(txCandidates.map((t: any) => String(t.ledger_bank_key))));
      let matchedBank: string | null = null;
      let matchSource = "";
      let matchedTxId: string | null = null;

      if (distinctTxBanks.length === 1) {
        matchedBank = distinctTxBanks[0];
        matchedTxId = txCandidates[0].id;
        matchSource = "enable_banking_tx";
      } else {
        const deltaBanks = Object.entries(balanceDeltas)
          .filter(([k, d]) => connectedBanks.has(k) && Math.abs(d - bankDelta) <= 0.02)
          .map(([k]) => k);
        if (deltaBanks.length === 1) {
          matchedBank = deltaBanks[0];
          matchSource = "enable_banking_balance_delta";
        } else {
          const methodStr = String(op.method || "");
          for (const [bKey, rx] of DIRECT_EUR_METHOD_RULES) {
            if (connectedBanks.has(bKey) && rx.test(methodStr)) {
              matchedBank = bKey;
              matchSource = "enable_banking_method";
              break;
            }
          }
        }
      }

      const isInTransit = !!(op.audit && (op.audit.in_transit === true || op.audit.parked_in_vivid === true));
      const isLegacyParkedInVivid = !!(op.audit && op.audit.parked_in_vivid === true);
      const bankLastBalMs = matchedBank ? (bankLastBalanceAt.get(matchedBank) || 0) : 0;
      const hasMatchingBalanceDelta = !!(
        matchedBank &&
        Number.isFinite(balanceDeltas[matchedBank]) &&
        Math.abs(balanceDeltas[matchedBank] - bankDelta) <= 0.02
      );
      // If the exact posted transaction is already in bank_transactions (enable_banking_tx),
      // the bank sync already reflects it even if the AirTM email arrived a few minutes later.
      const balanceSyncedAfterOp = !!(
        matchedBank &&
        matchSource !== "enable_banking_method" &&
        (
          matchSource === "enable_banking_tx" ||
          matchSource === "enable_banking_balance_delta" ||
          hasMatchingBalanceDelta ||
          bankLastBalMs > opTimeMs
        )
      );

      if (!balanceSyncedAfterOp && !isInTransit) {
        const [{ data: mainRow }, { data: metaRow }] = await Promise.all([
          adminClient.from("app_config").select("value").eq("key", "main_state").maybeSingle(),
          adminClient.from("app_config").select("value").eq("key", "airtm_usdc_meta").maybeSingle(),
        ]);
        const mainVal = mainRow?.value ? structuredClone(mainRow.value) : null;
        const metaVal = metaRow?.value ? structuredClone(metaRow.value) : null;
        const currentAirtmEur = Number(mainVal?.bancos?.Airtm);
        const currentUsdc = Number(metaVal?.usdc);
        const rate = Number(metaVal?.rateEurPerUsdc);
        if (!mainVal || !metaVal || !Number.isFinite(currentUsdc) || !Number.isFinite(rate) || rate <= 0) {
          continue;
        }
        const nextUsdc = Math.round((currentUsdc + usdcDelta) * 100) / 100;
        const nextAirtmEur = Math.round(nextUsdc * rate * 100) / 100;
        if (nextUsdc < 0 || nextAirtmEur < 0) continue;

        const transitAudit = {
          in_transit: true,
          transit_delta: bankDelta,
          usdc_delta: usdcDelta,
          airtm_applied: true,
          in_transit_at: nowIso,
          before: { airtm_eur: currentAirtmEur, airtm_usdc: currentUsdc, rate },
          after: { airtm_eur: nextAirtmEur, airtm_usdc: nextUsdc, rate },
        };

        mainVal.bancos = { ...(mainVal.bancos || {}), Airtm: nextAirtmEur };
        const nextMeta = { ...metaVal, usdc: nextUsdc, eurSnapshot: nextAirtmEur, updatedAt: nowIso };

        await Promise.all([
          adminClient.from("app_config").upsert({ key: "main_state", value: mainVal }),
          adminClient.from("app_config").upsert({ key: "airtm_usdc_meta", value: nextMeta }),
          adminClient
            .from("ledger_airtm_inbox")
            .update({ audit: transitAudit })
            .eq("owner_id", ownerId)
            .eq("transaction_id", op.transaction_id)
            .eq("status", "pending"),
        ]);

        applied.push({ transaction_id: op.transaction_id, bank: "En tránsito", currency: "EUR", source: "in_transit" });
        continue;
      }

      if (!balanceSyncedAfterOp) continue;

      const { data: claimed, error: claimErr } = await adminClient
        .from("ledger_airtm_inbox")
        .update({ status: "applied", bank: matchedBank, resolved_at: nowIso })
        .eq("owner_id", ownerId)
        .eq("transaction_id", op.transaction_id)
        .eq("status", "pending")
        .select("transaction_id")
        .maybeSingle();

      if (claimErr || !claimed) continue;

      const [{ data: mainRow }, { data: metaRow }] = await Promise.all([
        adminClient.from("app_config").select("value").eq("key", "main_state").maybeSingle(),
        adminClient.from("app_config").select("value").eq("key", "airtm_usdc_meta").maybeSingle(),
      ]);
      const mainVal = mainRow?.value ? structuredClone(mainRow.value) : null;
      const metaVal = metaRow?.value ? structuredClone(metaRow.value) : null;
      const currentAirtmEur = Number(mainVal?.bancos?.Airtm);
      const currentUsdc = Number(metaVal?.usdc);
      const rate = Number(metaVal?.rateEurPerUsdc);

      if (!mainVal || !metaVal || !Number.isFinite(currentUsdc) || !Number.isFinite(rate) || rate <= 0) {
        await adminClient
          .from("ledger_airtm_inbox")
          .update({ status: "pending", bank: null, resolved_at: null })
          .eq("owner_id", ownerId)
          .eq("transaction_id", op.transaction_id);
        continue;
      }

      const bankBal = Number(mainVal?.bancos?.[matchedBank] ?? 0);

      if (isLegacyParkedInVivid) {
        const parkedDelta = Number(op.audit?.parked_delta ?? bankDelta);
        const prevVivid = Number(mainVal?.bancos?.Vivid ?? 0);
        const nextVivid = Math.round((prevVivid - parkedDelta) * 100) / 100;
        const audit = {
          ...(op.audit || {}),
          auto: true,
          source: matchSource,
          matched_tx_id: matchedTxId,
          bank_synced_by_enable_banking: true,
          unparked_vivid: true,
          vivid_before: prevVivid,
          vivid_after: nextVivid,
          resolved_bank: matchedBank,
        };
        mainVal.bancos = { ...(mainVal.bancos || {}), Vivid: nextVivid };
        await Promise.all([
          adminClient.from("app_config").upsert({ key: "main_state", value: mainVal }),
          adminClient
            .from("ledger_airtm_inbox")
            .update({ audit })
            .eq("owner_id", ownerId)
            .eq("transaction_id", op.transaction_id),
        ]);
      } else if (isInTransit) {
        const audit = {
          ...(op.audit || {}),
          auto: true,
          in_transit: false,
          source: matchSource,
          matched_tx_id: matchedTxId,
          bank_synced_by_enable_banking: true,
          cleared_in_transit_at: nowIso,
          resolved_bank: matchedBank,
        };
        await adminClient
          .from("ledger_airtm_inbox")
          .update({ audit })
          .eq("owner_id", ownerId)
          .eq("transaction_id", op.transaction_id);
      } else {
        const nextUsdc = Math.round((currentUsdc + usdcDelta) * 100) / 100;
        const nextAirtmEur = Math.round(nextUsdc * rate * 100) / 100;
        if (nextUsdc < 0 || nextAirtmEur < 0) {
          await adminClient
            .from("ledger_airtm_inbox")
            .update({ status: "pending", bank: null, resolved_at: null })
            .eq("owner_id", ownerId)
            .eq("transaction_id", op.transaction_id);
          continue;
        }

        const audit = {
          auto: true,
          source: matchSource,
          matched_tx_id: matchedTxId,
          bank_synced_by_enable_banking: true,
          before: { bank: bankBal, airtm_eur: currentAirtmEur, airtm_usdc: currentUsdc, rate },
          after: { bank: bankBal, airtm_eur: nextAirtmEur, airtm_usdc: nextUsdc, rate },
        };

        mainVal.bancos = { ...(mainVal.bancos || {}), Airtm: nextAirtmEur };
        const nextMeta = { ...metaVal, usdc: nextUsdc, eurSnapshot: nextAirtmEur, updatedAt: nowIso };

        await Promise.all([
          adminClient.from("app_config").upsert({ key: "main_state", value: mainVal }),
          adminClient.from("app_config").upsert({ key: "airtm_usdc_meta", value: nextMeta }),
          adminClient
            .from("ledger_airtm_inbox")
            .update({ audit })
            .eq("owner_id", ownerId)
            .eq("transaction_id", op.transaction_id),
        ]);
      }

      if (matchedTxId) usedTxIds.add(matchedTxId);
      applied.push({ transaction_id: op.transaction_id, bank: matchedBank, currency: "EUR", source: matchSource });
    } else if (op.currency === "PEN") {
      const { data: smartRow } = await adminClient
        .from("app_config")
        .select("value")
        .eq("key", "smart_bank_inbox")
        .maybeSingle();
      const smartVal = smartRow?.value ? structuredClone(smartRow.value) : { items: [], resolvedIds: [] };
      const items = Array.isArray(smartVal.items) ? smartVal.items : [];
      const wantType = bankDelta >= 0 ? "in" : "out";
      const candidates = items.filter((it: any) => {
        if (!it || (it.status && it.status !== "pending")) return false;
        if (!["BCP", "Interbank"].includes(String(it.source || ""))) return false;
        const metaText = `${it.account || ""} ${it.description || ""}`;
        if (String(it.source || "") === "BCP" && CREDIT_CARD_EXPENSE_RX.test(metaText)) return false;
        if (String(it.currency || "").toUpperCase() !== "PEN") return false;
        if (it.type !== wantType) return false;
        if (Math.abs(Math.abs(Number(it.amount || 0)) - absAmt) > 0.02) return false;
        const itMs = new Date(it.date).getTime();
        return Number.isFinite(itMs) && Math.abs(itMs - opTimeMs) <= 30 * 60_000;
      });

      if (candidates.length !== 1) continue;
      const paired = candidates[0];
      const pairedBank = String(paired.source);

      const { data: claimed, error: claimErr } = await adminClient
        .from("ledger_airtm_inbox")
        .update({ status: "applied", bank: pairedBank, resolved_at: nowIso })
        .eq("owner_id", ownerId)
        .eq("transaction_id", op.transaction_id)
        .eq("status", "pending")
        .select("transaction_id")
        .maybeSingle();

      if (claimErr || !claimed) continue;

      const [{ data: mainRow }, { data: metaRow }] = await Promise.all([
        adminClient.from("app_config").select("value").eq("key", "main_state").maybeSingle(),
        adminClient.from("app_config").select("value").eq("key", "airtm_usdc_meta").maybeSingle(),
      ]);
      const mainVal = mainRow?.value ? structuredClone(mainRow.value) : null;
      const metaVal = metaRow?.value ? structuredClone(metaRow.value) : null;
      const currentAirtmEur = Number(mainVal?.bancos?.Airtm);
      const currentUsdc = Number(metaVal?.usdc);
      const rate = Number(metaVal?.rateEurPerUsdc);
      const prevBankBal = Number(mainVal?.bancos?.[pairedBank] ?? 0);
      const nextBankBal = Math.round((prevBankBal + bankDelta) * 100) / 100;
      const nextUsdc = Math.round((currentUsdc + usdcDelta) * 100) / 100;
      const nextAirtmEur = Math.round(nextUsdc * rate * 100) / 100;

      if (!mainVal || !metaVal || !Number.isFinite(rate) || rate <= 0 || nextBankBal < 0 || nextUsdc < 0 || nextAirtmEur < 0) {
        await adminClient
          .from("ledger_airtm_inbox")
          .update({ status: "pending", bank: null, resolved_at: null })
          .eq("owner_id", ownerId)
          .eq("transaction_id", op.transaction_id);
        continue;
      }

      const audit = {
        auto: true,
        source: "peru_email_pair",
        paired_mail_id: String(paired.id),
        bank_synced_by_enable_banking: false,
        before: { bank: prevBankBal, airtm_eur: currentAirtmEur, airtm_usdc: currentUsdc, rate },
        after: { bank: nextBankBal, airtm_eur: nextAirtmEur, airtm_usdc: nextUsdc, rate },
      };

      mainVal.bancos = { ...(mainVal.bancos || {}), [pairedBank]: nextBankBal, Airtm: nextAirtmEur };
      const nextMeta = { ...metaVal, usdc: nextUsdc, eurSnapshot: nextAirtmEur, updatedAt: nowIso };
      const nextSmart = {
        items: items.filter((x: any) => String(x?.id) !== String(paired.id)),
        resolvedIds: Array.from(
          new Set([...(Array.isArray(smartVal.resolvedIds) ? smartVal.resolvedIds.map(String) : []), String(paired.id)]),
        ).slice(-1000),
      };

      await Promise.all([
        adminClient.from("app_config").upsert({ key: "main_state", value: mainVal }),
        adminClient.from("app_config").upsert({ key: "airtm_usdc_meta", value: nextMeta }),
        adminClient.from("app_config").upsert({ key: "smart_bank_inbox", value: nextSmart }),
        adminClient
          .from("ledger_airtm_inbox")
          .update({ audit })
          .eq("owner_id", ownerId)
          .eq("transaction_id", op.transaction_id),
      ]);

      applied.push({ transaction_id: op.transaction_id, bank: pairedBank, currency: "PEN", source: "peru_email_pair" });
    }
  }

  return { applied, skipped: pendingOps.length - applied.length };
}

/* ============================================================================
 * Auto-import Card Expenses & Utility Transfers (Luz / Agua) -> public.gastos
 * ============================================================================ */

const EXPLICIT_CARD_RX =
  /apple\s*pay|google\s*pay|compra\s+en\s+|pago\s+m[oó]vil\s+en\s+|con\s+la\s+tarjeta|tarj\.\s*:|compra\s+con\s+tarjeta|pago\s+con\s+tarjeta/i;

const NON_CARD_TRANSFER_RX =
  /\bbizum\b|\btransferencia\b|env[ií]o\s+de\s+dinero|traspaso\s+interno|\btraspaso\b|enviada\s+desde\s+n26|pago\s+de\s+recibos|recibo\s+domiciliado|adeudo\s+directo|direct\s+debit|\bsepa\b|^ahorros\b|pot\s+transfer|\bairtm\b/i;

function normalizeTextForMatch(str: string): string {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchUtilityTransfer(tx: any): "Luz" | "Agua" | null {
  if (!tx) return null;
  if (String(tx.credit_debit_indicator || "").toUpperCase() !== "DBIT") return null;
  if (String(tx.currency || "EUR").toUpperCase() !== "EUR") return null;
  const rem = normalizeTextForMatch(String(tx.remittance_info || ""));
  if (!rem) return null;
  if (/\bluz\b/.test(rem)) return "Luz";
  if (/\bagua\b/.test(rem)) return "Agua";
  return null;
}

function getCycleKeyForDateStr(dateStr: string, cycleStartDay = 1): string {
  const parts = String(dateStr || "").slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date().toISOString().slice(0, 7);
  let [y, m, d] = parts;
  if (d < cycleStartDay) {
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
  }
  return `${y}-${String(m).padStart(2, "0")}`;
}

function titleCaseMerchant(raw: string): string {
  const cleaned = String(raw || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Compra con tarjeta";
  if (/^amazon/i.test(cleaned)) return "Amazon.es";
  if (/^dia\b/i.test(cleaned)) {
    return "DIA" + cleaned.slice(3).replace(/\b([a-zA-ZñÑáéíóúÁÉÍÓÚ])([a-zA-ZñÑáéíóúÁÉÍÓÚ]*)/g, (_, a, b) => a.toUpperCase() + b.toLowerCase());
  }
  return cleaned
    .split(" ")
    .map((w) => {
      if (!w) return "";
      if (/^[A-Z]{2,4}$/.test(w) && !["DEL", "CON", "LAS", "LOS", "POR", "UNA"].includes(w)) return w;
      if (/^\d+$/.test(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ");
}

function extractMerchantName(tx: any): string {
  const cp = String(tx?.counterparty_name || "").trim();
  const rem = String(tx?.remittance_info || "").trim();

  const sabadellMatch = rem.match(/^compra\s+tarj\.?\s*[0-9x*]+\s+(.+)$/i);
  if (sabadellMatch && sabadellMatch[1]) {
    const strippedCity = sabadellMatch[1]
      .trim()
      .replace(/-[A-ZÁÉÍÓÚÑ]{3,}(?:\s+[A-ZÁÉÍÓÚÑ]+)*$/i, (m, offset) => (offset >= 3 ? "" : m))
      .trim();
    return titleCaseMerchant(strippedCity.slice(0, 60));
  }

  const openbankMatch = rem.match(/compra\s+en\s+([^,]+?)(?:,\s*con\s+la\s+tarjeta|\s+el\s+\d{4}|$)/i);
  if (openbankMatch && openbankMatch[1]) {
    return titleCaseMerchant(openbankMatch[1]);
  }

  const santanderMatch = rem.match(/pago\s+m[oó]vil\s+en\s+([^,]+?)(?:,|\s+tarj\.|$)/i);
  if (santanderMatch && santanderMatch[1]) {
    return titleCaseMerchant(santanderMatch[1]);
  }

  const genericCompra = rem.match(/(?:compra|pago)\s+en\s+([^,·]+)/i);
  if (genericCompra && genericCompra[1]) {
    return titleCaseMerchant(genericCompra[1]);
  }

  let candidate = cp || rem || "Compra con tarjeta";
  candidate = candidate
    .replace(/^MP\*\*\s*/i, "")
    .replace(/^NYX\*\s*/i, "")
    .replace(/^PAYPAL\s*\*\s*/i, "")
    .replace(/^SUMUP\s*\*\s*/i, "")
    .replace(/^SQ\s*\*\s*/i, "")
    .replace(/^WWW\.AMAZON\*\s*.*$/i, "Amazon.es")
    .replace(/^AMAZON\.ES.*$/i, "Amazon.es")
    .trim();

  return titleCaseMerchant(candidate.slice(0, 60));
}

function isCardPurchaseTransaction(tx: any, airtmTxIds: Set<string>): boolean {
  if (!tx) return false;
  if (String(tx.credit_debit_indicator || "").toUpperCase() !== "DBIT") return false;
  if (String(tx.currency || "EUR").toUpperCase() !== "EUR") return false;
  const amount = Number(tx.amount || 0);
  if (!Number.isFinite(amount) || amount <= 0) return false;
  if (airtmTxIds.has(String(tx.id))) return false;

  const cp = String(tx.counterparty_name || "").trim();
  const rem = String(tx.remittance_info || "").trim();
  const combined = `${cp} ${rem}`.trim();
  const raw = tx.raw_transaction || {};

  const hasExplicitCard = EXPLICIT_CARD_RX.test(combined);
  if (hasExplicitCard) return true;

  if (NON_CARD_TRANSFER_RX.test(combined)) return false;

  const hasCreditorAccount = Boolean(
    raw?.creditor_account?.iban ||
    raw?.creditor_account?.bban ||
    raw?.creditor_account?.other,
  );
  if (hasCreditorAccount) return false;

  if (
    String(tx.ledger_bank_key || "") === "N26" &&
    rem.length > 0 &&
    !EXPLICIT_CARD_RX.test(rem)
  ) {
    return false;
  }

  return Boolean(cp || rem);
}

function classifyCardExpense(
  merchant: string,
  rawCombined: string,
  mccRaw: string | null | undefined,
  learnedRules: Record<string, { category?: string; subcategory?: string }> = {},
): { category: string; subcategory: string } {
  const normKey = normalizeTextForMatch(merchant);
  if (normKey && learnedRules && learnedRules[normKey]?.category) {
    return {
      category: String(learnedRules[normKey].category),
      subcategory: String(learnedRules[normKey].subcategory || ""),
    };
  }

  const hay = normalizeTextForMatch(`${merchant} ${rawCombined}`);
  const mcc = String(mccRaw || "").trim();

  if (/fruteria|verduler/.test(hay)) {
    return { category: "Supermercado", subcategory: "Fruta y verdura" };
  }
  if (/carnicer|pescader|charcuter/.test(hay)) {
    return { category: "Supermercado", subcategory: "Carnes y pescado" };
  }
  if (
    /\bdia\b|mercadona|carrefour|lidl|aldi|alcampo|eroski|consum|ahorramas|coviran|spar|hipercor|supercor|supermercado|alimentacion|bonpreu|condis|gadis|froiz|masymas|primaprix/.test(hay) ||
    mcc === "5411"
  ) {
    return { category: "Supermercado", subcategory: "Despensa" };
  }

  if (/cine|cines|axion|yelmo|kinepolis|teatro|concierto|ticketmaster|entradas/.test(hay) || mcc === "7832") {
    return { category: "Comida y Ocio", subcategory: "Cine y eventos" };
  }
  if (/glovo|uber eats|just eat|deliveroo/.test(hay)) {
    return { category: "Comida y Ocio", subcategory: "Delivery" };
  }
  if (/cafe|cafeter|starbucks|panader|pastel|helader|souppick|vending|nyx/.test(hay)) {
    return { category: "Comida y Ocio", subcategory: "Cafés y snacks" };
  }
  if (
    /kebab|burger|mcdonald|kfc|telepizza|domino|pizzer|restauran|\bbar\b|tapas|tacos|sushi|plk|popeyes|vips|foster|goiko|tgb|100 montaditos|comida|helado|churrer/.test(hay) ||
    ["5812", "5813", "5814"].includes(mcc)
  ) {
    return { category: "Comida y Ocio", subcategory: "Restaurantes" };
  }

  if (/repsol|cepsa|\bbp\b|galp|shell|plenoil|ballenoil|gasolin|combustible/.test(hay) || ["5541", "5542"].includes(mcc)) {
    return { category: "Transporte", subcategory: "Combustible" };
  }
  if (/\buber\b|cabify|bolt|taxi|freenow/.test(hay) || mcc === "4121") {
    return { category: "Transporte", subcategory: "Taxi / VTC" };
  }
  if (/renfe|alsa|avanza|metro|emt|tussam|aucorsa|\bbus\b|autobus|blablacar|iryo|ouigo/.test(hay) || ["4111", "4112", "4131"].includes(mcc)) {
    return { category: "Transporte", subcategory: "Transporte público" };
  }
  if (/parking|aparcamiento|telpark|elparking/.test(hay) || mcc === "7523") {
    return { category: "Transporte", subcategory: "Parking" };
  }

  if (/farmacia|parafarmacia/.test(hay) || mcc === "5912") {
    return { category: "Salud y Deporte", subcategory: "Farmacia" };
  }
  if (/gym|gimnasio|basic fit|vivagym|altafit|mcfit|synergym|deporte|decathlon/.test(hay) || mcc === "7997") {
    return { category: "Salud y Deporte", subcategory: "Gimnasio" };
  }
  if (/clinica|dentista|medico|hospital|optica|sanitas/.test(hay)) {
    return { category: "Salud y Deporte", subcategory: "Médico y dentista" };
  }
  if (/peluquer|barber|primor|druni|sephora/.test(hay)) {
    return { category: "Salud y Deporte", subcategory: "Cuidado personal" };
  }

  if (/ikea|leroy|bricomart|obramat|ferreter|bazar|tedi|action|ale hop|pepco/.test(hay)) {
    return { category: "Hogar", subcategory: "Otros" };
  }
  if (/endesa|iberdrola|naturgy|digi|\bo2\b|movistar|vodafone|orange|pepephone|lowi|masmovil/.test(hay)) {
    return { category: "Hogar", subcategory: "Suministros" };
  }

  if (/zara|pull bear|bershka|stradivarius|primark|mango|nike|adidas|lefties|springfield|kiabi|jd sports|cortefiel|el corte ingles/.test(hay)) {
    return { category: "Compras y Otros", subcategory: "Ropa y calzado" };
  }
  if (/netflix|spotify|disney|hbo|prime|icloud|google one|chatgpt|openai|youtube|apple music|gemini/.test(hay)) {
    return { category: "Compras y Otros", subcategory: "Suscripciones" };
  }
  if (/ryanair|vueling|iberia|airbnb|booking|hotel|hostel/.test(hay)) {
    return { category: "Compras y Otros", subcategory: "Viajes" };
  }
  if (/amazon|amzn|aliexpress|shein|temu|miravia|pccomponentes|mediamarkt|apple com|fnac/.test(hay)) {
    return { category: "Compras y Otros", subcategory: "Otros" };
  }

  return { category: "Compras y Otros", subcategory: "Otros" };
}

export async function autoImportCardExpenses(
  adminClient: any,
  ownerId: string,
  daysBack = 14,
): Promise<{ imported: any[]; skipped: number }> {
  const cutoffMs = Date.now() - daysBack * 86400_000;
  const cutoffDate = new Date(cutoffMs).toISOString().slice(0, 10);
  const cutoffIso = new Date(cutoffMs).toISOString();

  const [
    { data: pendingTxs, error: txErr },
    { data: recentGastos },
    { data: processedTxs },
    { data: airtmRows },
    { data: rulesRow },
    { data: mainRow },
  ] = await Promise.all([
    adminClient
      .from("bank_transactions")
      .select("id, ledger_bank_key, booking_date, value_date, amount, currency, credit_debit_indicator, counterparty_name, remittance_info, raw_transaction, created_at")
      .eq("owner_id", ownerId)
      .eq("credit_debit_indicator", "DBIT")
      .is("expense_status", null)
      .or(`booking_date.gte.${cutoffDate},and(booking_date.is.null,created_at.gte.${cutoffIso})`)
      .order("booking_date", { ascending: true, nullsFirst: false }),
    adminClient
      .from("gastos")
      .select("id, fecha, monto, original_amount, merchant_name, banco, bank_tx_id, bank_tx_fingerprint")
      .gte("fecha", new Date(Date.now() - (daysBack + 5) * 86400_000).toISOString().slice(0, 10)),
    adminClient
      .from("bank_transactions")
      .select("expense_fingerprint, expense_status")
      .eq("owner_id", ownerId)
      .not("expense_fingerprint", "is", null)
      .or(`booking_date.gte.${cutoffDate},and(booking_date.is.null,created_at.gte.${cutoffIso})`),
    adminClient
      .from("ledger_airtm_inbox")
      .select("audit")
      .eq("owner_id", ownerId)
      .eq("status", "applied")
      .gte("resolved_at", new Date(Date.now() - (daysBack + 5) * 86400_000).toISOString()),
    adminClient
      .from("app_config")
      .select("value")
      .eq("key", "merchant_category_rules")
      .maybeSingle(),
    adminClient
      .from("app_config")
      .select("value")
      .eq("key", "main_state")
      .maybeSingle(),
  ]);

  if (txErr) throw txErr;

  const mainVal = mainRow?.value && typeof mainRow.value === "object" ? structuredClone(mainRow.value) : null;
  let mainChanged = await autoDetectRentAdvancesInMemory(adminClient, ownerId, mainVal, daysBack);

  if (!pendingTxs || pendingTxs.length === 0) {
    if (mainChanged && mainVal) {
      await adminClient.from("app_config").upsert({ key: "main_state", value: mainVal });
    }
    return { imported: [], skipped: 0 };
  }

  const learnedRules: Record<string, { category?: string; subcategory?: string }> =
    rulesRow?.value && typeof rulesRow.value === "object" ? rulesRow.value : {};

  const airtmTxIds = new Set<string>();
  for (const r of airtmRows || []) {
    const mid = r?.audit?.matched_tx_id;
    if (mid) airtmTxIds.add(String(mid));
  }

  const knownFingerprints = new Set<string>();
  const knownBankTxIds = new Set<string>();
  for (const g of recentGastos || []) {
    if (g.bank_tx_id) knownBankTxIds.add(String(g.bank_tx_id));
    if (g.bank_tx_fingerprint) knownFingerprints.add(String(g.bank_tx_fingerprint));
  }
  for (const pt of processedTxs || []) {
    if (pt.expense_fingerprint && (pt.expense_status === "imported" || pt.expense_status === "dismissed")) {
      knownFingerprints.add(String(pt.expense_fingerprint));
    }
  }

  const existingGastos = Array.isArray(recentGastos) ? [...recentGastos] : [];
  const imported: any[] = [];
  let skipped = 0;

  for (const tx of pendingTxs) {
    const bankKey = String(tx.ledger_bank_key || "Otro").trim() || "Otro";
    const txDate = String(tx.booking_date || tx.value_date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const amount = Math.round(Math.abs(Number(tx.amount || 0)) * 100) / 100;

    const utilityMatch = !airtmTxIds.has(String(tx.id)) ? matchUtilityTransfer(tx) : null;
    const isCard = !utilityMatch && isCardPurchaseTransaction(tx, airtmTxIds);

    if (!utilityMatch && !isCard) {
      await adminClient
        .from("bank_transactions")
        .update({ expense_status: "skipped_non_card" })
        .eq("id", tx.id);
      skipped++;
      continue;
    }

    const merchant = utilityMatch ? utilityMatch : extractMerchantName(tx);
    const normMerchant = normalizeTextForMatch(merchant).slice(0, 40);
    const fingerprint = `${bankKey}|${txDate}|${amount.toFixed(2)}|${normMerchant}`;

    if (knownBankTxIds.has(String(tx.id)) || knownFingerprints.has(fingerprint)) {
      await adminClient
        .from("bank_transactions")
        .update({ expense_status: "duplicate", expense_fingerprint: fingerprint })
        .eq("id", tx.id);
      skipped++;
      continue;
    }

    const txMs = new Date(`${txDate}T12:00:00Z`).getTime();
    const matchesExistingManual = existingGastos.some((g: any) => {
      if (String(g.banco || "") !== bankKey) return false;
      const gAmt = Number(g.original_amount ?? g.monto ?? 0);
      if (Math.abs(gAmt - amount) > 0.02 && Math.abs(Number(g.monto || 0) - amount) > 0.02) return false;
      const gDateStr = String(g.fecha || "").slice(0, 10);
      if (!gDateStr) return false;
      const gMs = new Date(`${gDateStr}T12:00:00Z`).getTime();
      if (!Number.isFinite(gMs)) return false;
      const diffMs = Math.abs(gMs - txMs);
      if (diffMs <= 2 * 86400_000) return true;
      if (diffMs <= 4 * 86400_000 && normMerchant.length >= 3) {
        const gMerchantNorm = normalizeTextForMatch(String(g.merchant_name || "")).slice(0, 40);
        if (
          gMerchantNorm &&
          (gMerchantNorm === normMerchant || gMerchantNorm.includes(normMerchant) || normMerchant.includes(gMerchantNorm))
        ) {
          return true;
        }
      }
      return false;
    });

    if (matchesExistingManual) {
      await adminClient
        .from("bank_transactions")
        .update({ expense_status: "duplicate", expense_fingerprint: fingerprint })
        .eq("id", tx.id);
      knownFingerprints.add(fingerprint);
      skipped++;
      continue;
    }

    let category = "Compras y Otros";
    let subcategory = "Otros";
    if (utilityMatch) {
      category = "Hogar";
      subcategory = "Suministros";
    } else {
      const combinedRaw = `${tx.counterparty_name || ""} ${tx.remittance_info || ""}`;
      const mcc = tx.raw_transaction?.merchant_category_code || null;
      const cls = classifyCardExpense(merchant, combinedRaw, mcc, learnedRules);
      category = cls.category;
      subcategory = cls.subcategory;
    }

    const concept = subcategory ? `${category} › ${subcategory} · ${merchant}` : `${category} · ${merchant}`;
    const gastoId = `${utilityMatch ? "g_util_" : "g_card_"}${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;

    const { error: insErr } = await adminClient.from("gastos").insert({
      id: gastoId,
      fecha: txDate,
      monto: amount,
      original_amount: amount,
      merchant_name: merchant,
      concepto: concept,
      banco: bankKey,
      descontar_cuenta: false,
      monto_debitado: 0,
      source: utilityMatch ? "bank_utility" : "bank_card",
      bank_tx_id: String(tx.id),
      bank_tx_fingerprint: fingerprint,
    });

    if (insErr) {
      if (String(insErr.code || "") === "23505") {
        await adminClient
          .from("bank_transactions")
          .update({ expense_status: "duplicate", expense_fingerprint: fingerprint })
          .eq("id", tx.id);
        knownFingerprints.add(fingerprint);
        skipped++;
        continue;
      }
      console.warn("autoImportCardExpenses insert failed for", tx.id, insErr);
      skipped++;
      continue;
    }

    await adminClient
      .from("bank_transactions")
      .update({
        expense_status: "imported",
        expense_id: gastoId,
        expense_fingerprint: fingerprint,
      })
      .eq("id", tx.id);

    if (utilityMatch && mainVal && Array.isArray(mainVal.personalFixedExpenses)) {
      const targetNorm = utilityMatch.toLowerCase();
      const fixedMatch = mainVal.personalFixedExpenses.find((f: any) =>
        normalizeTextForMatch(String(f?.concept || "")).includes(targetNorm),
      );
      if (fixedMatch) {
        const startDay = Number(mainVal.cycleStartDay || 1);
        const cycleKey = getCycleKeyForDateStr(txDate, startDay);
        if (!mainVal.fixedExpensesCycleState || typeof mainVal.fixedExpensesCycleState !== "object") {
          mainVal.fixedExpensesCycleState = {};
        }
        if (!mainVal.fixedExpensesCycleState[cycleKey] || typeof mainVal.fixedExpensesCycleState[cycleKey] !== "object") {
          mainVal.fixedExpensesCycleState[cycleKey] = {};
        }
        const fKey = String(fixedMatch.id);
        if (!mainVal.fixedExpensesCycleState[cycleKey][fKey]?.paid) {
          mainVal.fixedExpensesCycleState[cycleKey][fKey] = {
            paid: true,
            paidAt: txDate,
            bank: bankKey,
            paidAmount: amount,
            paidConcept: fixedMatch.concept,
            paidCategory: fixedMatch.category || "Hogar",
            paidSubcategory: fixedMatch.subcategory || "Suministros",
            paidRecurringAmount: Number(fixedMatch.amount || amount),
            paidRecurringConcept: fixedMatch.concept,
            paidRecurringCategory: fixedMatch.category || "Hogar",
            paidRecurringSubcategory: fixedMatch.subcategory || "Suministros",
            paidChargeDay: Number(fixedMatch.chargeDay || 1),
            paidRecurringBank: fixedMatch.bank || bankKey,
            amountDebited: 0,
            expenseId: gastoId,
            autoUtility: true,
          };
          mainChanged = true;
        }
      }
    }

    knownBankTxIds.add(String(tx.id));
    knownFingerprints.add(fingerprint);
    existingGastos.push({
      id: gastoId,
      fecha: txDate,
      monto: amount,
      original_amount: amount,
      merchant_name: merchant,
      banco: bankKey,
      bank_tx_id: String(tx.id),
      bank_tx_fingerprint: fingerprint,
    });
    imported.push({ id: gastoId, bank: bankKey, merchant, amount, concept, date: txDate });
  }

  if (mainChanged && mainVal) {
    await adminClient.from("app_config").upsert({ key: "main_state", value: mainVal });
  }

  return { imported, skipped };
}

async function autoDetectRentAdvancesInMemory(
  adminClient: any,
  ownerId: string,
  mainVal: any,
  daysBack = 14,
): Promise<boolean> {
  if (!mainVal || typeof mainVal !== "object") return false;
  const fixedList = Array.isArray(mainVal.personalFixedExpenses) ? mainVal.personalFixedExpenses : [];
  if (fixedList.length === 0) return false;

  const cutoffMs = Date.now() - daysBack * 86400_000;
  const cutoffDate = new Date(cutoffMs).toISOString().slice(0, 10);
  const { data: creditTxs, error } = await adminClient
    .from("bank_transactions")
    .select("id, ledger_bank_key, booking_date, value_date, amount, currency, counterparty_name, remittance_info")
    .eq("owner_id", ownerId)
    .eq("credit_debit_indicator", "CRDT")
    .eq("currency", "EUR")
    .gte("amount", 1)
    .gte("booking_date", cutoffDate)
    .order("booking_date", { ascending: true });

  if (error || !Array.isArray(creditTxs) || creditTxs.length === 0) return false;

  const startDay = Number(mainVal.cycleStartDay || 15);
  let changed = false;

  const normPerson = (s: string) =>
    String(s || "")
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ");

  const configuredShared = fixedList.filter((f: any) => f?.split?.enabled);
  const hasConfiguredRent = configuredShared.some((f: any) => /alquiler|piso/i.test(String(f?.concept || "")));

  for (const tx of creditTxs) {
    const cpNorm = normalizeTextForMatch(String(tx.counterparty_name || ""));
    const remNorm = normalizeTextForMatch(String(tx.remittance_info || ""));
    // Ignorar transferencias internas propias (ej. N26 -> Bunq).
    if (cpNorm.includes("manuel") && cpNorm.includes("valdivia")) continue;

    const combined = `${cpNorm} ${remNorm}`.trim();
    const txAmt = Math.abs(Number(tx.amount || 0));
    const txDate = String(tx.booking_date || tx.value_date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const cycleKey = getCycleKeyForDateStr(txDate, startDay);

    // 1) Gastos fijos compartidos configurables (regla unificada 2x2)
    for (const f of configuredShared) {
      let shares: Array<{ name: string; key: string; amount: number }> = [];
      if (Array.isArray(f.split.participants) && f.split.participants.length > 0) {
        shares = f.split.participants
          .map((p: any) => {
            const name = String(p?.name || "").trim();
            const amount = Math.max(0, Number(p?.amount || 0));
            return { name, key: normPerson(name), amount: Number(amount.toFixed(2)) };
          })
          .filter((p: any) => p.name && p.key && p.amount >= 0.01);
      } else {
        const otherShare = Math.max(0, Number(f.split.otherShare || (Number(f.split.totalAmount || 0) - Number(f.split.myShare ?? f.amount ?? 0))) || 0);
        const rawPeople = String(f.split.people || "").split(/[,;]+/).map((s: string) => s.trim()).filter(Boolean);
        if (otherShare >= 0.01 && rawPeople.length > 0) {
          const totalCents = Math.round(otherShare * 100);
          const baseCents = Math.floor(totalCents / rawPeople.length);
          let rem = totalCents - baseCents * rawPeople.length;
          shares = rawPeople.map((name: string) => {
            const cents = baseCents + (rem > 0 ? 1 : 0);
            if (rem > 0) rem--;
            return { name, key: normPerson(name), amount: Number((cents / 100).toFixed(2)) };
          });
        }
      }
      if (shares.length === 0) continue;

      for (const p of shares) {
        if (!p.key || p.key.length < 3 || !combined.includes(p.key)) continue;
        const minAmt = Math.max(0.5, p.amount - (p.amount >= 50 ? 5 : 0.5));
        const maxAmt = p.amount < 50 ? p.amount + 15 : Infinity;
        if (txAmt < minAmt || txAmt > maxAmt) continue;

        if (!mainVal.sharedFixedCycleState || typeof mainVal.sharedFixedCycleState !== "object") {
          mainVal.sharedFixedCycleState = {};
        }
        if (!mainVal.sharedFixedCycleState[cycleKey] || typeof mainVal.sharedFixedCycleState[cycleKey] !== "object") {
          mainVal.sharedFixedCycleState[cycleKey] = {};
        }
        const fKey = String(f.id);
        if (!mainVal.sharedFixedCycleState[cycleKey][fKey] || typeof mainVal.sharedFixedCycleState[cycleKey][fKey] !== "object") {
          mainVal.sharedFixedCycleState[cycleKey][fKey] = {};
        }
        const prev = mainVal.sharedFixedCycleState[cycleKey][fKey][p.key];
        if (prev?.autoTxId === String(tx.id)) continue;

        mainVal.sharedFixedCycleState[cycleKey][fKey][p.key] = {
          paid: true,
          amount: p.amount,
          autoTxId: String(tx.id),
        };
        changed = true;
      }
    }

    // 2) Fallback legacy para Alquiler si todavía no tiene split editable activado
    if (!hasConfiguredRent && txAmt >= 195) {
      const rentFixed = fixedList.find((f: any) => /alquiler|piso/i.test(String(f?.concept || "")));
      if (rentFixed) {
        let personKey: "tatiana" | "onel" | null = null;
        if (combined.includes("tatiana")) personKey = "tatiana";
        else if (combined.includes("onel")) personKey = "onel";
        if (personKey && !mainVal.fixedExpensesCycleState?.[cycleKey]?.[String(rentFixed.id)]?.paid) {
          if (!mainVal.rentHoldCycleState || typeof mainVal.rentHoldCycleState !== "object") {
            mainVal.rentHoldCycleState = {};
          }
          if (!mainVal.rentHoldCycleState[cycleKey] || typeof mainVal.rentHoldCycleState[cycleKey] !== "object") {
            mainVal.rentHoldCycleState[cycleKey] = {};
          }
          const holdEntry = mainVal.rentHoldCycleState[cycleKey];
          if (!holdEntry.autoTxIds || typeof holdEntry.autoTxIds !== "object") {
            holdEntry.autoTxIds = {};
          }
          if (holdEntry.autoTxIds[personKey] !== String(tx.id)) {
            holdEntry[personKey] = 200;
            holdEntry.autoTxIds[personKey] = String(tx.id);
            changed = true;
          }
        }
      }
    }
  }

  return changed;
}
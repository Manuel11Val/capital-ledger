import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  DEFAULT_RETURN_URL,
  ebFetch,
  pickPreferredBalance,
  recalculateLedgerBancos,
  sanitizeReturnUrl,
} from "./enablebanking.ts";

function buildRedirect(baseUrl: string, params: Record<string, string>): Response {
  const url = new URL(sanitizeReturnUrl(baseUrl));
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, v);
  }
  return new Response(null, {
    status: 302,
    headers: {
      Location: url.toString(),
      "Cache-Control": "no-store",
    },
  });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");
  const errorDesc = url.searchParams.get("error_description");

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (!state) {
    return buildRedirect(DEFAULT_RETURN_URL, {
      bank_error: errorParam || "missing_state",
      bank_error_description: errorDesc || "No se recibió el parámetro state en el callback.",
    });
  }

  const nowIso = new Date().toISOString();

  // Atomically consume unused, non-expired state token (prevents replay / race conditions)
  const { data: authState, error: stateErr } = await adminClient
    .from("bank_auth_states")
    .update({ used_at: nowIso })
    .eq("state", state)
    .is("used_at", null)
    .gt("expires_at", nowIso)
    .select("*")
    .maybeSingle();

  if (stateErr || !authState) {
    return buildRedirect(DEFAULT_RETURN_URL, {
      bank_error: "invalid_or_expired_state",
      bank_error_description: "El enlace de autorización no es válido, ya fue usado o expiró.",
    });
  }

  const returnUrl = sanitizeReturnUrl(authState.return_url);

  if (errorParam) {
    return buildRedirect(returnUrl, {
      bank_error: errorParam,
      bank_error_description: errorDesc || "Autorización cancelada o rechazada por el banco.",
    });
  }

  if (!code) {
    return buildRedirect(returnUrl, {
      bank_error: "missing_code",
      bank_error_description: "Enable Banking no devolvió código de autorización.",
    });
  }

  try {
    const sessRes = await ebFetch("/sessions", {
      method: "POST",
      body: JSON.stringify({ code }),
    });

    const sessText = await sessRes.text();
    let sessData: any = null;
    try {
      sessData = JSON.parse(sessText);
    } catch {
      sessData = { raw: sessText };
    }

    if (!sessRes.ok || !sessData?.session_id) {
      return buildRedirect(returnUrl, {
        bank_error: "session_exchange_failed",
        bank_error_description: String(sessData?.message || sessData?.error || `HTTP ${sessRes.status}`).slice(0, 200),
      });
    }

    const sessionId = String(sessData.session_id);
    const aspspName = String(sessData.aspsp?.name || authState.aspsp_name);
    const aspspCountry = String(sessData.aspsp?.country || authState.aspsp_country || "ES");
    const validUntil = sessData.access?.valid_until || null;

    if (authState.ledger_bank_key) {
      await adminClient
        .from("bank_sessions")
        .update({ status: "REPLACED", updated_at: nowIso })
        .eq("owner_id", authState.owner_id)
        .eq("ledger_bank_key", authState.ledger_bank_key)
        .eq("status", "AUTHORIZED")
        .neq("session_id", sessionId);
    }

    const { error: upsertSessErr } = await adminClient.from("bank_sessions").upsert({
      session_id: sessionId,
      owner_id: authState.owner_id,
      aspsp_name: aspspName,
      aspsp_country: aspspCountry,
      ledger_bank_key: authState.ledger_bank_key || null,
      status: "AUTHORIZED",
      valid_until: validUntil,
      last_synced_at: nowIso,
      last_error: null,
      raw_session: sessData,
      updated_at: nowIso,
    });
    if (upsertSessErr) throw upsertSessErr;

    const accounts = Array.isArray(sessData.accounts) ? sessData.accounts : [];
    const syncedAccounts: any[] = [];

    for (const acc of accounts) {
      const accountUid = String(acc?.uid || "");
      if (!accountUid) continue;
      const iban = acc?.account_id?.iban || acc?.account_id?.other?.identification || null;
      const accountName = acc?.name || acc?.details || acc?.product || iban || aspspName;
      const currency = String(acc?.currency || "EUR").toUpperCase();

      let picked: any = null;
      try {
        const balRes = await ebFetch(`/accounts/${encodeURIComponent(accountUid)}/balances`, {
          method: "GET",
        });
        if (balRes.ok) {
          const balJson = await balRes.json();
          picked = pickPreferredBalance(balJson?.balances || []);
        }
      } catch (e) {
        console.warn("Initial balance fetch failed for", accountUid, e);
      }

      const row = {
        account_uid: accountUid,
        session_id: sessionId,
        owner_id: authState.owner_id,
        aspsp_name: aspspName,
        aspsp_country: aspspCountry,
        ledger_bank_key: authState.ledger_bank_key || null,
        include_in_balance: true,
        iban,
        identification_hash: acc?.identification_hash || null,
        account_name: String(accountName),
        product: acc?.product || acc?.cash_account_type || null,
        currency: picked?.currency || currency,
        last_balance: picked ? picked.amount : null,
        last_balance_type: picked ? picked.balance_type : null,
        last_balance_at: picked ? nowIso : null,
        raw_account: acc,
        updated_at: nowIso,
      };
      const { error: accUpsertErr } = await adminClient.from("bank_accounts").upsert(row);
      if (accUpsertErr) throw accUpsertErr;
      syncedAccounts.push(row);
    }

    await recalculateLedgerBancos(adminClient);

    return buildRedirect(returnUrl, {
      bank_connected: authState.ledger_bank_key || aspspName,
      bank_accounts: String(syncedAccounts.length),
    });
  } catch (err: any) {
    console.error("bank-auth-callback error:", err);
    return buildRedirect(returnUrl, {
      bank_error: "callback_exception",
      bank_error_description: String(err?.message || err).slice(0, 200),
    });
  }
});

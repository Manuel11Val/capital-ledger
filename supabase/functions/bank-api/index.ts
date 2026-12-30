import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  ALLOWED_ORIGIN,
  autoImportCardExpenses,
  ebFetch,
  recalculateLedgerBancos,
  reconcilePendingAirtm,
  sanitizeReturnUrl,
  syncAccountsBalancesParallel,
  syncRecentTransactions,
} from "./enablebanking.ts";

const CALLBACK_URL = "https://twslpgpawqrxpadrrshb.supabase.co/functions/v1/bank-auth-callback";

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") || "";
  const allowed = origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(req) });
  }
  if (req.method !== "POST") {
    return jsonResponse(req, { error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return jsonResponse(req, { error: "Missing Authorization Bearer token" }, 401);
  }

  const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
  if (userErr || !userData?.user) {
    return jsonResponse(req, { error: "Invalid or expired Supabase session" }, 401);
  }

  const ownerId = userData.user.id;
  const { data: ownerRow } = await adminClient
    .from("ledger_airtm_owner")
    .select("id")
    .eq("id", ownerId)
    .maybeSingle();

  if (!ownerRow) {
    return jsonResponse(req, { error: "Forbidden: user is not the ledger owner" }, 403);
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return jsonResponse(req, { error: "Invalid JSON body" }, 400);
  }

  const action = String(body?.action || "");

  try {
    if (action === "status") {
      const [{ data: sessions }, { data: accounts }] = await Promise.all([
        adminClient
          .from("bank_sessions")
          .select("session_id, aspsp_name, aspsp_country, ledger_bank_key, status, valid_until, last_synced_at, last_error, created_at")
          .eq("owner_id", ownerId)
          .neq("status", "REPLACED")
          .order("created_at", { ascending: false }),
        adminClient
          .from("bank_accounts")
          .select("account_uid, session_id, aspsp_name, aspsp_country, ledger_bank_key, include_in_balance, iban, account_name, product, currency, last_balance, last_balance_type, last_balance_at")
          .eq("owner_id", ownerId)
          .order("aspsp_name", { ascending: true }),
      ]);

      let apiStatus: any = null;
      if (body?.check_api) {
        const res = await ebFetch("/application", { method: "GET" });
        const text = await res.text();
        try {
          apiStatus = { ok: res.ok, status: res.status, data: JSON.parse(text) };
        } catch {
          apiStatus = { ok: res.ok, status: res.status, raw: text };
        }
      }

      return jsonResponse(req, {
        ok: true,
        sessions: sessions || [],
        accounts: accounts || [],
        api_status: apiStatus,
      });
    }

    if (action === "list_aspsps") {
      const country = String(body?.country || "ES").toUpperCase();
      const res = await ebFetch(`/aspsps?country=${encodeURIComponent(country)}`, { method: "GET" });
      const data = await res.json();
      if (!res.ok) {
        return jsonResponse(req, { error: "Enable Banking /aspsps failed", details: data }, res.status);
      }
      const aspsps = (data?.aspsps || []).map((a: any) => ({
        name: a.name,
        country: a.country,
        logo: a.logo || null,
        maximum_consent_validity: a.maximum_consent_validity || null,
        psu_types: a.psu_types || [],
      }));
      return jsonResponse(req, { ok: true, country, aspsps });
    }

    if (action === "start_auth") {
      const aspspName = String(body?.aspsp_name || "").trim();
      const aspspCountry = String(body?.aspsp_country || "ES").trim().toUpperCase();
      const ledgerBankKey = body?.ledger_bank_key ? String(body.ledger_bank_key).trim() : null;
      const returnUrl = sanitizeReturnUrl(body?.return_url);

      if (!aspspName) {
        return jsonResponse(req, { error: "aspsp_name is required" }, 400);
      }

      let maxSeconds = 89 * 24 * 3600;
      try {
        const aspspRes = await ebFetch(`/aspsps?country=${encodeURIComponent(aspspCountry)}`, { method: "GET" });
        if (aspspRes.ok) {
          const aspspJson = await aspspRes.json();
          const match = (aspspJson?.aspsps || []).find(
            (a: any) => String(a.name || "").toLowerCase() === aspspName.toLowerCase(),
          );
          if (match?.maximum_consent_validity && Number(match.maximum_consent_validity) > 7200) {
            maxSeconds = Math.min(maxSeconds, Number(match.maximum_consent_validity) - 3600);
          }
        }
      } catch (e) {
        console.warn("Could not inspect ASPSP max validity:", e);
      }

      const validUntil = new Date(Date.now() + maxSeconds * 1000).toISOString();
      const state = crypto.randomUUID();

      const { error: insertStateErr } = await adminClient.from("bank_auth_states").insert({
        state,
        owner_id: ownerId,
        aspsp_name: aspspName,
        aspsp_country: aspspCountry,
        ledger_bank_key: ledgerBankKey,
        return_url: returnUrl,
      });
      if (insertStateErr) throw insertStateErr;

      const authRes = await ebFetch("/auth", {
        method: "POST",
        body: JSON.stringify({
          access: { valid_until: validUntil },
          aspsp: { name: aspspName, country: aspspCountry },
          state,
          redirect_url: CALLBACK_URL,
          psu_type: "personal",
        }),
      });

      const authData = await authRes.json();
      if (!authRes.ok || !authData?.url) {
        return jsonResponse(
          req,
          {
            error: authData?.message || authData?.error || "Enable Banking /auth failed",
            status: authRes.status,
            details: authData,
          },
          400,
        );
      }

      return jsonResponse(req, {
        ok: true,
        url: authData.url,
        state,
        authorization_id: authData.authorization_id || null,
        valid_until: validUntil,
      });
    }

    if (action === "sync_balances") {
      const targetBankKey = body?.ledger_bank_key ? String(body.ledger_bank_key).trim() : null;

      const { data: prevMain } = await adminClient
        .from("app_config")
        .select("value")
        .eq("key", "main_state")
        .maybeSingle();
      const prevBancos: Record<string, number> = prevMain?.value?.bancos || {};

      let sessQuery = adminClient
        .from("bank_sessions")
        .select("*")
        .eq("owner_id", ownerId)
        .eq("status", "AUTHORIZED");
      if (targetBankKey) {
        sessQuery = sessQuery.eq("ledger_bank_key", targetBankKey);
      }
      const { data: sessions, error: sessErr } = await sessQuery;
      if (sessErr) throw sessErr;

      const sessionIds = (sessions || []).map((s: any) => s.session_id);
      if (sessionIds.length === 0) {
        const recon = await reconcilePendingAirtm(adminClient, ownerId, {});
        const cardExpenses = await autoImportCardExpenses(adminClient, ownerId);
        return jsonResponse(req, {
          ok: true,
          updated_bancos: {},
          synced_count: 0,
          reconciled: recon,
          card_expenses: cardExpenses,
          errors: [],
          message: "No hay bancos conectados todavía.",
        });
      }

      const { data: accounts, error: accErr } = await adminClient
        .from("bank_accounts")
        .select("*")
        .in("session_id", sessionIds);
      if (accErr) throw accErr;

      const { syncedCount, errors } = await syncAccountsBalancesParallel(adminClient, accounts || []);
      const updatedBancos = await recalculateLedgerBancos(adminClient);

      const balanceDeltas: Record<string, number> = {};
      for (const [k, newVal] of Object.entries(updatedBancos)) {
        const oldVal = Number(prevBancos[k] ?? newVal);
        const diff = Math.round((Number(newVal) - oldVal) * 100) / 100;
        if (Math.abs(diff) >= 0.01) balanceDeltas[k] = diff;
      }

      const txRes = await syncRecentTransactions(adminClient, ownerId, accounts || [], 7);
      const reconciled = await reconcilePendingAirtm(adminClient, ownerId, balanceDeltas);
      const cardExpenses = await autoImportCardExpenses(adminClient, ownerId);

      return jsonResponse(req, {
        ok: true,
        synced_count: syncedCount,
        tx_synced: txRes.upserted,
        tx_errors: txRes.errors,
        updated_bancos: updatedBancos,
        reconciled,
        card_expenses: cardExpenses,
        errors,
      });
    }

    if (action === "sync_card_expenses") {
      const daysBack = Math.min(30, Math.max(1, Number(body?.days_back || 14)));
      const syncFirst = body?.sync_transactions === true;
      let txSynced = 0;
      let txErrors: any[] = [];
      if (syncFirst) {
        const { data: activeSessions } = await adminClient
          .from("bank_sessions")
          .select("session_id")
          .eq("owner_id", ownerId)
          .eq("status", "AUTHORIZED");
        const sessionIds = (activeSessions || []).map((s: any) => s.session_id);
        if (sessionIds.length > 0) {
          const { data: accounts } = await adminClient
            .from("bank_accounts")
            .select("*")
            .in("session_id", sessionIds);
          const txRes = await syncRecentTransactions(adminClient, ownerId, accounts || [], daysBack);
          txSynced = txRes.upserted;
          txErrors = txRes.errors;
        }
      }
      const cardExpenses = await autoImportCardExpenses(adminClient, ownerId, daysBack);
      return jsonResponse(req, { ok: true, tx_synced: txSynced, tx_errors: txErrors, card_expenses: cardExpenses });
    }

    if (action === "reconcile_airtm") {
      const { data: activeSessions } = await adminClient
        .from("bank_sessions")
        .select("session_id")
        .eq("owner_id", ownerId)
        .eq("status", "AUTHORIZED");
      const sessionIds = (activeSessions || []).map((s: any) => s.session_id);
      let txSynced = 0;
      let txErrors: any[] = [];
      if (sessionIds.length > 0 && body?.sync_transactions !== false) {
        const { data: accounts } = await adminClient
          .from("bank_accounts")
          .select("*")
          .in("session_id", sessionIds);
        const txRes = await syncRecentTransactions(adminClient, ownerId, accounts || [], 7);
        txSynced = txRes.upserted;
        txErrors = txRes.errors;
      }
      const reconciled = await reconcilePendingAirtm(adminClient, ownerId, {});
      const cardExpenses = await autoImportCardExpenses(adminClient, ownerId);
      return jsonResponse(req, { ok: true, tx_synced: txSynced, tx_errors: txErrors, reconciled, card_expenses: cardExpenses });
    }

    if (action === "toggle_account") {
      const accountUid = String(body?.account_uid || "").trim();
      if (!accountUid) return jsonResponse(req, { error: "account_uid is required" }, 400);

      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body?.include_in_balance === "boolean") {
        patch.include_in_balance = body.include_in_balance;
      }
      if (typeof body?.ledger_bank_key === "string") {
        patch.ledger_bank_key = body.ledger_bank_key.trim() || null;
      }

      const { error: updErr } = await adminClient
        .from("bank_accounts")
        .update(patch)
        .eq("account_uid", accountUid)
        .eq("owner_id", ownerId);
      if (updErr) throw updErr;

      const updatedBancos = await recalculateLedgerBancos(adminClient);
      return jsonResponse(req, { ok: true, updated_bancos: updatedBancos });
    }

    if (action === "disconnect_session") {
      const sessionId = String(body?.session_id || "").trim();
      if (!sessionId) return jsonResponse(req, { error: "session_id is required" }, 400);

      try {
        await ebFetch(`/sessions/${encodeURIComponent(sessionId)}`, { method: "DELETE" });
      } catch (e) {
        console.warn("Enable Banking DELETE /sessions failed (continuing local delete):", e);
      }

      await adminClient
        .from("bank_sessions")
        .delete()
        .eq("session_id", sessionId)
        .eq("owner_id", ownerId);

      const updatedBancos = await recalculateLedgerBancos(adminClient);
      return jsonResponse(req, { ok: true, updated_bancos: updatedBancos });
    }

    return jsonResponse(req, { error: `Unknown action: ${action}` }, 400);
  } catch (err: any) {
    console.error("bank-api error:", err);
    return jsonResponse(req, { error: String(err?.message || err) }, 500);
  }
});
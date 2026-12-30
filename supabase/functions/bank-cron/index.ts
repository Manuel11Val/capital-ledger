import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  autoImportCardExpenses,
  recalculateLedgerBancos,
  reconcilePendingAirtm,
  syncAccountsBalancesParallel,
  syncRecentTransactions,
} from "./enablebanking.ts";

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function fetchEcbEurUsd(): Promise<{ usd: number; date: string } | null> {
  const endpoints = [
    "https://api.frankfurter.dev/v1/latest?symbols=USD",
    "https://api.frankfurter.app/latest?from=EUR&to=USD",
  ];
  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const json = await res.json();
      const usd = Number.parseFloat(String(json?.rates?.USD ?? ""));
      if (Number.isFinite(usd) && usd > 0.5 && usd < 2.5) {
        return { usd: Number(usd.toFixed(4)), date: String(json?.date || "") };
      }
    } catch (_) {
      // Try next endpoint
    }
  }
  return null;
}

async function syncAirtmToEcbRate(adminClient: any): Promise<any> {
  const ecb = await fetchEcbEurUsd();
  if (!ecb || !(ecb.usd > 0)) {
    return { status: "skipped_no_ecb" };
  }

  const { data: rows } = await adminClient
    .from("app_config")
    .select("key, value")
    .in("key", ["main_state", "airtm_usdc_meta"]);

  const mainVal = (rows || []).find((r: any) => r.key === "main_state")?.value;
  const metaVal = (rows || []).find((r: any) => r.key === "airtm_usdc_meta")?.value;
  const usdc = Number(metaVal?.usdc || 0);
  if (!mainVal || !metaVal || !(usdc > 0)) {
    return { status: "skipped_no_usdc" };
  }

  const rawSpread = Number(metaVal?.airtmSpread);
  const airtmSpread = Number.isFinite(rawSpread) && rawSpread >= -0.05 && rawSpread <= 0.05 ? rawSpread : 0.0063;
  const effectiveUsdPerEur = ecb.usd * (1 + airtmSpread);
  const rateEurPerUsdc = Number((1 / effectiveUsdPerEur).toFixed(6));
  const rateUsdcPerEur = Number(effectiveUsdPerEur.toFixed(6));
  const nextEur = Number((usdc * rateEurPerUsdc).toFixed(2));
  const prevEur = Number(mainVal?.bancos?.Airtm ?? 0);
  const prevRate = Number(metaVal?.rateUsdcPerEur ?? 0);

  if (
    Math.abs(nextEur - prevEur) < 0.01 &&
    Math.abs(rateUsdcPerEur - prevRate) < 0.00005 &&
    metaVal?.fxSource === "BCE_AIRTM" &&
    Number.isFinite(rawSpread) &&
    (!ecb.date || metaVal?.fxDate === ecb.date)
  ) {
    return { status: "unchanged", eur: nextEur, usdc, ecb_usd: ecb.usd, airtm_spread: airtmSpread, date: ecb.date };
  }

  const nowIso = new Date().toISOString();
  const nextMain = {
    ...mainVal,
    bancos: { ...(mainVal.bancos || {}), Airtm: nextEur },
  };
  const nextMeta = {
    ...metaVal,
    usdc: Number(usdc.toFixed(2)),
    eurSnapshot: nextEur,
    rateUsdcPerEur,
    rateEurPerUsdc,
    ecbBaseUsd: Number(ecb.usd.toFixed(4)),
    airtmSpread: Number(airtmSpread.toFixed(6)),
    fxSource: "BCE_AIRTM",
    fxDate: ecb.date,
    updatedAt: nowIso,
  };

  await Promise.all([
    adminClient.from("app_config").upsert({ key: "main_state", value: nextMain }),
    adminClient.from("app_config").upsert({ key: "airtm_usdc_meta", value: nextMeta }),
  ]);

  return {
    status: "updated",
    prev_eur: prevEur,
    eur: nextEur,
    diff_eur: Number((nextEur - prevEur).toFixed(2)),
    usdc,
    ecb_usd: ecb.usd,
    date: ecb.date,
  };
}

async function fetchLiveFxAtSnapshot(): Promise<{ PEN: number; USD: number; live: boolean }> {
  const [erResult, ecbResult] = await Promise.allSettled([
    fetch("https://open.er-api.com/v6/latest/EUR", { headers: { Accept: "application/json" } }).then((r) =>
      r.ok ? r.json() : null
    ),
    fetchEcbEurUsd(),
  ]);

  let pen = 3.88;
  let usd = 1.08;
  let live = false;
  if (erResult.status === "fulfilled" && erResult.value?.rates) {
    const p = Number.parseFloat(String(erResult.value.rates.PEN ?? ""));
    const u = Number.parseFloat(String(erResult.value.rates.USD ?? ""));
    if (Number.isFinite(p) && p > 0) {
      pen = Number(p.toFixed(4));
      live = true;
    }
    if (Number.isFinite(u) && u > 0) {
      usd = Number(u.toFixed(4));
      live = true;
    }
  }
  if (ecbResult.status === "fulfilled" && ecbResult.value && ecbResult.value.usd > 0) {
    usd = ecbResult.value.usd;
    live = true;
  }
  return { PEN: pen, USD: usd, live };
}

function formatMadridDateTime(date: Date): { dateStr: string; fechaStr: string } {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "00";
  const dateStr = `${get("year")}-${get("month")}-${get("day")}`;
  const fechaStr = `${dateStr} ${get("hour")}:${get("minute")}:${get("second")}`;
  return { dateStr, fechaStr };
}

async function takeMidnightSnapshotWithLiveFx(adminClient: any): Promise<any> {
  const { dateStr, fechaStr } = formatMadridDateTime(new Date());
  const snapId = `arq_auto_${dateStr}`;

  const { data: existing } = await adminClient
    .from("arqueos")
    .select("id")
    .eq("id", snapId)
    .maybeSingle();
  if (existing) {
    return { status: "already_exists", id: snapId };
  }

  const fx = await fetchLiveFxAtSnapshot();

  const [{ data: mainRow }, { data: loansRows }, { data: prevSnap }, { data: transitRows }] = await Promise.all([
    adminClient.from("app_config").select("value").eq("key", "main_state").maybeSingle(),
    adminClient.from("prestamos").select("categoria, moneda, monto"),
    adminClient.from("arqueos").select("suma").order("fecha", { ascending: false }).limit(1).maybeSingle(),
    adminClient
      .from("ledger_airtm_inbox")
      .select("bank_delta, audit")
      .eq("status", "pending")
      .eq("currency", "EUR"),
  ]);

  const inTransitEur = Number(
    (transitRows || [])
      .filter((r: any) => r?.audit?.in_transit === true)
      .reduce((acc: number, r: any) => acc + Number(r?.audit?.transit_delta ?? r?.bank_delta ?? 0), 0)
      .toFixed(2),
  );

  const main = mainRow?.value;
  if (!main || typeof main !== "object") {
    return { status: "skipped_no_main_state" };
  }

  const b = main.bancos || {};
  const n = (k: string) => Number(b[k] || 0);

  const airtm = n("Airtm");
  const n26 = n("N26");
  const openbank = n("Openbank");
  const bbva = n("BBVA");
  const imagin = n("Imagin");
  const santander = n("Santander");
  const bunq = n("Bunq");
  const trade = n("Trade");
  const wise = n("Wise");
  const ing = n("ING");
  const vivid = n("Vivid");
  const sabadell = n("Sabadell");
  const monzo = n("Monzo");
  const bcp = n("BCP");
  const interbank = n("Interbank");

  const acciones = Number(main.acciones || 0);
  const capitalSoles = Number(main.capitalSolesMadre || 1365);

  const NEG_CATS = new Set(["Me pagaron", "Me devolvió", "Me prestaron", "Me prestó"]);
  let netEur = 0;
  let netPen = 0;
  let netUsd = 0;
  for (const p of loansRows || []) {
    const factor = NEG_CATS.has(String(p.categoria || "")) ? -1 : 1;
    const amt = Number(p.monto || 0) * factor;
    if (p.moneda === "PEN") netPen += amt;
    else if (p.moneda === "USD") netUsd += amt;
    else netEur += amt;
  }

  const porCobrar = netEur + netPen / fx.PEN + netUsd / fx.USD;
  const bancosEur = n26 + openbank + bbva + imagin + santander + bunq + trade + wise + ing + vivid + sabadell + monzo;
  const bancosSoles = bcp + interbank;
  const solesAdj = (bancosSoles - capitalSoles) / fx.PEN;
  const suma = Number((bancosEur + airtm + acciones + porCobrar + solesAdj + inTransitEur).toFixed(2));
  const prevSuma = prevSnap?.suma !== undefined && prevSnap?.suma !== null ? Number(prevSnap.suma) : null;
  const dif = prevSuma !== null ? Number((suma - prevSuma).toFixed(2)) : 0;

  const { error: insErr } = await adminClient.from("arqueos").insert({
    id: snapId,
    fecha: fechaStr,
    airtm,
    n26,
    openbank,
    bbva,
    imagin,
    santander,
    bunq,
    trade,
    wise,
    ing,
    vivid,
    sabadell,
    monzo,
    bcp,
    interbank,
    por_cobrar: porCobrar,
    deudas: 0,
    suma,
    profit: 0,
    acciones: Number(acciones.toFixed(2)),
    capital_soles: Number(capitalSoles.toFixed(2)),
    gasto_personal_dia: 0,
    dif,
  });
  if (insErr) throw insErr;

  return { status: "inserted", id: snapId, suma, dif, fx };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const providedSecret = req.headers.get("x-cron-secret") || "";
  const { data: secretRow } = await adminClient
    .from("bank_cron_secrets")
    .select("secret")
    .eq("id", "bank_cron")
    .maybeSingle();

  if (!providedSecret || !secretRow?.secret || !constantTimeEqual(providedSecret, String(secretRow.secret))) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  try {
    const { data: ownerRow } = await adminClient.from("ledger_airtm_owner").select("id").limit(1).maybeSingle();
    if (!ownerRow?.id) {
      return new Response(JSON.stringify({ error: "No ledger owner configured" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
    const ownerId = String(ownerRow.id);

    const { data: prevMain } = await adminClient
      .from("app_config")
      .select("value")
      .eq("key", "main_state")
      .maybeSingle();
    const prevBancos: Record<string, number> = prevMain?.value?.bancos || {};

    const { data: sessions } = await adminClient
      .from("bank_sessions")
      .select("session_id")
      .eq("owner_id", ownerId)
      .eq("status", "AUTHORIZED");
    const sessionIds = (sessions || []).map((s: any) => s.session_id);

    let syncedCount = 0;
    let txSynced = 0;
    let errors: any[] = [];
    let txErrors: any[] = [];
    let updatedBancos: Record<string, number> = {};

    if (sessionIds.length > 0) {
      const { data: accounts } = await adminClient
        .from("bank_accounts")
        .select("*")
        .in("session_id", sessionIds);

      const res = await syncAccountsBalancesParallel(adminClient, accounts || []);
      syncedCount = res.syncedCount;
      errors = res.errors;
      updatedBancos = await recalculateLedgerBancos(adminClient);
      const txRes = await syncRecentTransactions(adminClient, ownerId, accounts || [], 7);
      txSynced = txRes.upserted;
      txErrors = txRes.errors;
    }

    const balanceDeltas: Record<string, number> = {};
    for (const [k, newVal] of Object.entries(updatedBancos)) {
      const oldVal = Number(prevBancos[k] ?? newVal);
      const diff = Math.round((Number(newVal) - oldVal) * 100) / 100;
      if (Math.abs(diff) >= 0.01) balanceDeltas[k] = diff;
    }

    const airtmEcbSync = await syncAirtmToEcbRate(adminClient);
    const reconciled = await reconcilePendingAirtm(adminClient, ownerId, balanceDeltas);
    const cardExpenses = await autoImportCardExpenses(adminClient, ownerId);

    let snapshotResult: any = null;
    if (body?.take_snapshot === true) {
      snapshotResult = await takeMidnightSnapshotWithLiveFx(adminClient);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        synced_count: syncedCount,
        tx_synced: txSynced,
        errors_count: errors.length,
        tx_errors_count: txErrors.length,
        tx_errors: txErrors,
        airtm_ecb_sync: airtmEcbSync,
        reconciled,
        card_expenses: cardExpenses,
        snapshot: snapshotResult,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      },
    );
  } catch (err: any) {
    console.error("bank-cron error:", err);
    return new Response(JSON.stringify({ error: String(err?.message || err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
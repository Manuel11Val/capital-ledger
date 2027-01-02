import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

const SECURITY_HEADERS: Record<string, string> = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

function jsonResp(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), { status, headers: SECURITY_HEADERS });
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

async function fetchLiveFx(): Promise<{ PEN: number; USD: number; ECB_USD: number | null; ECB_DATE: string }> {
  const [erResult, ecbResult] = await Promise.allSettled([
    (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const res = await fetch("https://open.er-api.com/v6/latest/EUR", {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      return await res.json();
    })(),
    fetchEcbEurUsd(),
  ]);

  let pen = 3.88;
  let usd = 1.08;
  if (erResult.status === "fulfilled" && erResult.value?.rates) {
    const p = Number.parseFloat(String(erResult.value.rates.PEN ?? ""));
    const u = Number.parseFloat(String(erResult.value.rates.USD ?? ""));
    if (Number.isFinite(p) && p > 0) pen = Number(p.toFixed(4));
    if (Number.isFinite(u) && u > 0) usd = Number(u.toFixed(4));
  }

  let ecbUsd: number | null = null;
  let ecbDate = "";
  if (ecbResult.status === "fulfilled" && ecbResult.value && ecbResult.value.usd > 0) {
    ecbUsd = ecbResult.value.usd;
    ecbDate = ecbResult.value.date;
    usd = ecbUsd;
  }

  return { PEN: pen, USD: usd, ECB_USD: ecbUsd, ECB_DATE: ecbDate };
}

function getMadridParts(date: Date): { year: string; month: string; day: string; hour: string; minute: string } {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "00";
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
  };
}

function getMadridDateStr(date: Date): string {
  const p = getMadridParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

function getMadridDateTimeClean(date: Date): string {
  const p = getMadridParts(date);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

function getCycleKeyForDate(dateStr: string, startDay: number): string {
  const [y0, m0, d] = dateStr.split("-").map(Number);
  let y = y0;
  let m = m0;
  if (d < startDay) {
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
  }
  return `${y}-${String(m).padStart(2, "0")}`;
}

function isFixedDueInCycle(f: any, cycleKey: string): boolean {
  if (!f || f.frequency !== "bimonthly") return true;
  const anchor = /^\d{4}-\d{2}$/.test(String(f.anchorCycle || "")) ? String(f.anchorCycle) : "2026-12";
  const [ay, am] = anchor.split("-").map(Number);
  const [ty, tm] = cycleKey.split("-").map(Number);
  const diff = (ty - ay) * 12 + (tm - am);
  return Math.abs(diff) % 2 === 0;
}

function finiteOr(val: unknown, fallback: number): number {
  if (val === null || val === undefined || val === "") return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

const ALLOWED_ORIGIN = "https://manuel11val.github.io";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Headers": "x-widget-token, x-widget-write-token, content-type",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Vary": "Origin",
      },
    });
  }
  if (req.method !== "GET" && req.method !== "POST") {
    return jsonResp({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const url = new URL(req.url);
  const { data: secretRows } = await adminClient
    .from("bank_cron_secrets")
    .select("id, secret")
    .in("id", ["capital_widget", "capital_widget_write"]);

  const secretMap = new Map<string, string>();
  for (const row of secretRows || []) {
    if (row?.id && row?.secret) secretMap.set(String(row.id), String(row.secret));
  }

  const readSecret = secretMap.get("capital_widget") || "";
  const writeSecret = secretMap.get("capital_widget_write") || "";

  if (req.method === "POST") {
    // Prefer dedicated write token (capital_widget_write) when configured;
    // gracefully fall back to capital_widget only if no dedicated write token exists yet.
    const expectedWriteSecret = writeSecret || readSecret;
    const providedWriteToken = (
      req.headers.get("x-widget-write-token") ||
      req.headers.get("x-widget-token") ||
      url.searchParams.get("token") ||
      ""
    ).trim();

    if (!providedWriteToken || !expectedWriteSecret || !constantTimeEqual(providedWriteToken, expectedWriteSecret)) {
      return jsonResp({ error: "Unauthorized" }, 401);
    }

    try {
      const body = await req.json();
      const rawAmt = String(body?.amount ?? "").replace(",", ".").trim();
      const amount = Math.round(Number.parseFloat(rawAmt) * 100) / 100;
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
        return jsonResp({ error: "Monto inválido" }, 400);
      }
      const merchant = String(body?.merchant || body?.concept || "Gasto rápido").trim().slice(0, 80) || "Gasto rápido";
      const category = String(body?.category || "Compras y Otros").trim().slice(0, 48) || "Compras y Otros";
      const bank = String(body?.bank || "Efectivo").trim().slice(0, 40) || "Efectivo";
      const todayStr = getMadridDateStr(new Date());
      const gastoId = `g_sc_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
      const concepto = `${category} · ${merchant}`;

      const { error: insErr } = await adminClient.from("gastos").insert({
        id: gastoId,
        fecha: todayStr,
        monto: amount,
        original_amount: amount,
        merchant_name: merchant,
        concepto,
        banco: bank,
        descontar_cuenta: false,
        monto_debitado: 0,
        source: "shortcut",
      });
      if (insErr) throw insErr;

      return jsonResp({ ok: true, id: gastoId, fecha: todayStr, monto: amount, concepto, banco: bank }, 200);
    } catch (err: any) {
      return jsonResp({ error: String(err?.message || err) }, 500);
    }
  }

  // GET (Read-only widget payload)
  const providedReadToken = (req.headers.get("x-widget-token") || url.searchParams.get("token") || "").trim();
  if (!providedReadToken || !readSecret || !constantTimeEqual(providedReadToken, readSecret)) {
    return jsonResp({ error: "Unauthorized" }, 401);
  }

  try {
    const now = new Date();
    const todayStr = getMadridDateStr(now);
    const yesterdayStr = shiftDateStr(todayStr, -1);
    const gastosSince = shiftDateStr(todayStr, -45);

    const [{ data: configRows }, { data: loansRows }, { data: arqueosRows }, { data: gastosRows }, { data: transitRows }, liveFx] = await Promise.all([
      adminClient.from("app_config").select("key, value").in("key", ["main_state", "airtm_usdc_meta"]),
      adminClient.from("prestamos").select("categoria, moneda, monto"),
      adminClient.from("arqueos").select("id, fecha, suma").order("fecha", { ascending: false }).limit(60),
      adminClient.from("gastos").select("id, fecha, monto, split_meta").gte("fecha", gastosSince),
      adminClient.from("ledger_airtm_inbox").select("bank_delta, audit").eq("status", "pending").eq("currency", "EUR"),
      fetchLiveFx(),
    ]);

    const gastosById = new Map<string, any>();
    for (const g of gastosRows || []) {
      gastosById.set(String(g.id), g);
    }

    const inTransitEur = Number(
      (transitRows || [])
        .filter((r: any) => r?.audit && (r.audit.in_transit === true || r.audit.parked_in_vivid === true))
        .reduce((acc: number, r: any) => acc + Number(r?.audit?.transit_delta ?? r?.audit?.parked_delta ?? r?.bank_delta ?? 0), 0)
        .toFixed(2),
    );

    const mainRow = (configRows || []).find((r: any) => r.key === "main_state");
    const airtmMetaRow = (configRows || []).find((r: any) => r.key === "airtm_usdc_meta");
    const main = mainRow?.value || {};
    const airtmMeta = airtmMetaRow?.value || {};
    const b = main.bancos || {};
    const n = (k: string) => Number(b[k] || 0);

    const fxPen = liveFx.PEN;
    const fxUsd = liveFx.USD;
    const fxEcbUsd = liveFx.ECB_USD;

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
    const porCobrar = Number((netEur + netPen / fxPen + netUsd / fxUsd).toFixed(2));

    const eurBankKeys = ["N26", "Openbank", "BBVA", "Imagin", "Santander", "Bunq", "Trade", "Wise", "ING", "Vivid", "Sabadell", "Monzo"];
    const bancosEur = eurBankKeys.reduce((acc, k) => acc + n(k), 0);
    const airtmUsdc = finiteOr(airtmMeta.usdc, 0);
    const rawSpread = Number(airtmMeta.airtmSpread);
    const airtmSpread = Number.isFinite(rawSpread) && rawSpread >= -0.05 && rawSpread <= 0.05 ? rawSpread : 0.0063;
    const airtmEffectiveRate = fxEcbUsd && fxEcbUsd > 0 ? fxEcbUsd * (1 + airtmSpread) : 0;
    const airtm = airtmUsdc > 0 && airtmEffectiveRate > 0
      ? Number((airtmUsdc * Number((1 / airtmEffectiveRate).toFixed(6))).toFixed(2))
      : n("Airtm");
    const acciones = finiteOr(main.acciones, 0);
    const capitalSoles = finiteOr(main.capitalSolesMadre, 1365);
    const bancosSoles = n("BCP") + n("Interbank");
    const solesAdj = (bancosSoles - capitalSoles) / fxPen;

    const startDay = Math.min(28, Math.max(1, Math.trunc(finiteOr(main.cycleStartDay, 15))));
    const cycleKey = getCycleKeyForDate(todayStr, startDay);
    const fixedList = Array.isArray(main.personalFixedExpenses) ? main.personalFixedExpenses : [];
    const fixedStateAll = main.fixedExpensesCycleState && typeof main.fixedExpensesCycleState === "object" ? main.fixedExpensesCycleState : {};
    const sharedStateAll = main.sharedFixedCycleState && typeof main.sharedFixedCycleState === "object" ? main.sharedFixedCycleState : {};
    const normPerson = (s: string) =>
      String(s || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ");
    const gastosById = new Map<string, any>();
    for (const g of gastosRows || []) {
      gastosById.set(String(g.id), g);
    }

    const allCycleKeys = new Set<string>([...Object.keys(fixedStateAll), ...Object.keys(sharedStateAll), cycleKey]);
    let heldTotalEur = 0;
    let owedTotalEur = 0;
    let hasConfiguredRentSplit = false;
    for (const f of fixedList) {
      if (!f?.split?.enabled) continue;
      if (/alquiler|piso/i.test(String(f.concept || ""))) hasConfiguredRentSplit = true;
      let shares: Array<{ key: string; amount: number }> = [];
      if (Array.isArray(f.split.participants) && f.split.participants.length > 0) {
        shares = f.split.participants
          .map((p: any) => ({ key: normPerson(String(p?.name || "")), amount: Number(Math.max(0, Number(p?.amount || 0)).toFixed(2)) }))
          .filter((p: any) => p.key && p.amount >= 0.01);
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
            return { key: normPerson(name), amount: Number((cents / 100).toFixed(2)) };
          });
        }
      }
      if (shares.length === 0) continue;
      for (const ck of allCycleKeys) {
        const payInfo = fixedStateAll[ck]?.[f.id] || fixedStateAll[ck]?.[String(f.id)];
        const isPaid = !!(payInfo && payInfo.paid);
        const fShared = sharedStateAll[ck]?.[f.id] || sharedStateAll[ck]?.[String(f.id)] || {};
        if (!isPaid) {
          for (const p of shares) {
            if (fShared[p.key]?.paid) heldTotalEur += Math.max(0, Number(fShared[p.key].amount ?? p.amount) || 0);
          }
        } else {
          const linkedExp = payInfo?.expenseId ? gastosById.get(String(payInfo.expenseId)) : null;
          const hasLinkedLoans = !!(
            (Array.isArray(payInfo?.loanIds) && payInfo.loanIds.length > 0) ||
            linkedExp?.split_meta?.loanId ||
            (Array.isArray(linkedExp?.split_meta?.loanIds) && linkedExp.split_meta.loanIds.length > 0)
          );
          if (hasLinkedLoans) continue;
          const paidAtStr = String(payInfo?.paidAt || "");
          if (paidAtStr && paidAtStr < "2027-01-01" && Object.keys(fShared).length === 0) continue;
          for (const p of shares) {
            if (!fShared[p.key]?.paid) owedTotalEur += Math.max(0, Number(p.amount) || 0);
          }
        }
      }
    }
    if (!hasConfiguredRentSplit) {
      const rentFixed = fixedList.find((f: any) => /alquiler|piso/i.test(String(f?.concept || "")));
      const rhAll = main.rentHoldCycleState && typeof main.rentHoldCycleState === "object" ? main.rentHoldCycleState : {};
      for (const ck of Object.keys(rhAll)) {
        const paid = !!(rentFixed && fixedStateAll[ck]?.[String(rentFixed.id)]?.paid);
        if (paid) continue;
        const holds = rhAll[ck] || {};
        heldTotalEur += (Math.max(0, Number(holds.tatiana || 0)) + Math.max(0, Number(holds.onel || 0)));
      }
    }
    heldTotalEur = Number(heldTotalEur.toFixed(2));
    owedTotalEur = Number(owedTotalEur.toFixed(2));
    const sharedFixedNetEur = Number((owedTotalEur - heldTotalEur).toFixed(2));

    const capitalTotal = Number((bancosEur + airtm + acciones + porCobrar + solesAdj + inTransitEur + sharedFixedNetEur).toFixed(2));
    const liquidezEur = Number((bancosEur + airtm + inTransitEur - heldTotalEur).toFixed(2));
    const liquidezPen = Number(bancosSoles.toFixed(2));

    const accountList: Array<{ name: string; amount: number; currency: string; group: string; eur: number }> = [];
    for (const k of eurBankKeys) {
      const val = n(k);
      if (Math.abs(val) > 0.01) {
        accountList.push({
          name: k === "Trade" ? "Trade Rep." : k,
          amount: Number(val.toFixed(2)),
          currency: "EUR",
          group: "es",
          eur: Number(val.toFixed(2)),
        });
      }
    }
    if (Math.abs(airtm) > 0.01) {
      accountList.push({
        name: "Airtm",
        amount: Number(airtm.toFixed(2)),
        currency: "EUR",
        group: "airtm",
        eur: Number(airtm.toFixed(2)),
      });
    }
    for (const k of ["BCP", "Interbank"]) {
      const val = n(k);
      accountList.push({
        name: k,
        amount: Number(val.toFixed(2)),
        currency: "PEN",
        group: "pe",
        eur: Number((val / fxPen).toFixed(2)),
      });
    }
    accountList.sort((a, b) => b.eur - a.eur);
    const topAccounts = accountList.filter((a) => Math.abs(a.amount) > 0.01).slice(0, 5);

    const sortedArq = [...(arqueosRows || [])].sort((a, b) => String(a.fecha || "").localeCompare(String(b.fecha || "")));
    const todaySnaps = sortedArq.filter((a) => String(a.fecha || "").slice(0, 10) === todayStr);
    const yestSnaps = sortedArq.filter((a) => String(a.fecha || "").slice(0, 10) === yesterdayStr);
    const firstTodaySnap = todaySnaps.length > 0 ? todaySnaps[0] : null;
    const lastYestSnap = yestSnaps.length > 0 ? yestSnaps[yestSnaps.length - 1] : null;
    const openingBaseline = (main.dailyOpeningBaseline && typeof main.dailyOpeningBaseline === "object")
      ? main.dailyOpeningBaseline
      : null;

    let refCapital = capitalTotal;
    let refTimestamp = "";
    let refSource = "opening";

    if (firstTodaySnap) {
      const firstClean = String(firstTodaySnap.fecha || "").replace("T", " ").slice(0, 16);
      const lockedClean = openingBaseline?.lockedAt ? getMadridDateTimeClean(new Date(openingBaseline.lockedAt)) : "";
      if (
        openingBaseline &&
        openingBaseline.date === todayStr &&
        openingBaseline.locked &&
        lockedClean &&
        firstClean &&
        lockedClean < firstClean &&
        Number.isFinite(Number(openingBaseline.capital))
      ) {
        refCapital = Number(openingBaseline.capital);
        refSource = "today_locked_opening";
      } else {
        refCapital = finiteOr(firstTodaySnap.suma, capitalTotal);
        refTimestamp = String(firstTodaySnap.fecha || "");
        refSource = "today_first_arqueo";
      }
    } else if (lastYestSnap) {
      refCapital = finiteOr(lastYestSnap.suma, capitalTotal);
      refTimestamp = String(lastYestSnap.fecha || "");
      refSource = "yesterday_close";
    } else if (openingBaseline && openingBaseline.date === todayStr && Number.isFinite(Number(openingBaseline.capital))) {
      refCapital = Number(openingBaseline.capital);
      refSource = "today_opening";
    }

    let gastosHoy = 0;
    const refTimeClean = refSource === "today_first_arqueo" ? refTimestamp.replace("T", " ").slice(0, 16) : "";
    const refHour = refTimeClean.slice(11, 13);
    const refIsEarlyMorning = refHour >= "00" && refHour <= "05";
    for (const g of gastosRows || []) {
      const rawDate = String(g.fecha || "");
      if (rawDate.slice(0, 10) !== todayStr) continue;
      if (refTimeClean && !refIsEarlyMorning && rawDate.length >= 16) {
        const expClean = rawDate.replace("T", " ").slice(0, 16);
        if (expClean <= refTimeClean) continue;
      }
      gastosHoy += Number(g.monto || 0);
    }
    const rawProfit = Number((capitalTotal - refCapital + gastosHoy).toFixed(2));
    const profitHoy = Math.abs(rawProfit) < 0.005 ? 0 : rawProfit;

    const [cYr, cMo] = cycleKey.split("-").map(Number);
    const cycleStart = new Date(Date.UTC(cYr, cMo - 1, startDay, 0, 0, 0));
    const nextMo = cMo === 12 ? 1 : cMo + 1;
    const nextYr = cMo === 12 ? cYr + 1 : cYr;
    const cycleEnd = new Date(Date.UTC(nextYr, nextMo - 1, startDay - 1, 23, 59, 59));

    const budget = finiteOr(main.cycleBudgets?.[cycleKey], finiteOr(main.personalBudget, 600));
    const cycState = main.fixedExpensesCycleState?.[cycleKey] || {};
    const fixedExpenseIds = new Set<string>();
    for (const info of Object.values(cycState) as any[]) {
      if (info?.paid && info?.expenseId) fixedExpenseIds.add(String(info.expenseId));
    }

    let totalFixed = 0;
    for (const f of main.personalFixedExpenses || []) {
      const info = cycState[f.id] || cycState[String(f.id)] || null;
      const isPaid = !!(info && info.paid);
      if (!isFixedDueInCycle(f, cycleKey) && !isPaid) continue;
      const linked = info?.expenseId ? gastosById.get(String(info.expenseId)) : null;
      totalFixed += isPaid
        ? Math.max(0, Number(info.paidAmount ?? linked?.monto ?? f.amount) || 0)
        : Math.max(0, Number(f.amount || 0));
    }

    let totalSpent = 0;
    const startMs = cycleStart.getTime();
    const endMs = cycleEnd.getTime();
    for (const g of gastosRows || []) {
      if (fixedExpenseIds.has(String(g.id))) continue;
      const dStr = String(g.fecha || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) continue;
      const ts = Date.parse(`${dStr}T12:00:00Z`);
      if (ts >= startMs && ts <= endMs) totalSpent += Number(g.monto || 0);
    }

    const variableBudget = Math.max(0, budget - totalFixed);
    const disponiblePersonal = Number(Math.max(0, variableBudget - totalSpent).toFixed(2));

    const [tY, tM, tD] = todayStr.split("-").map(Number);
    const todayNoonUtc = Date.UTC(tY, tM - 1, tD, 12, 0, 0);
    const endNoonUtc = Date.UTC(cycleEnd.getUTCFullYear(), cycleEnd.getUTCMonth(), cycleEnd.getUTCDate(), 12, 0, 0);
    const daysRemaining = Math.max(1, Math.round((endNoonUtc - todayNoonUtc) / 86400_000) + 1);
    const limiteDiario = Number((disponiblePersonal / daysRemaining).toFixed(2));

    const byDay = new Map<string, number>();
    for (const a of sortedArq) {
      const d = String(a.fecha || "").slice(0, 10);
      if (d) byDay.set(d, Number(a.suma || 0));
    }
    byDay.set(todayStr, capitalTotal);
    const sparkline = Array.from(byDay.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-24)
      .map(([, v]) => Number(v.toFixed(2)));

    return jsonResp(
      {
        ok: true,
        capital_total: capitalTotal,
        liquidez_eur: liquidezEur,
        bancos_eur: Number(bancosEur.toFixed(2)),
        airtm_eur: Number(airtm.toFixed(2)),
        airtm_usdc: Number(airtmUsdc.toFixed(2)),
        acciones_eur: Number(acciones.toFixed(2)),
        liquidez_pen: liquidezPen,
        capital_madre_pen: Number(capitalSoles.toFixed(2)),
        soles_neto_pen: Number((bancosSoles - capitalSoles).toFixed(2)),
        soles_neto_eur: Number(solesAdj.toFixed(2)),
        por_cobrar_pen: Number(netPen.toFixed(2)),
        profit_hoy: profitHoy,
        disponible_personal: disponiblePersonal,
        limite_diario: limiteDiario,
        por_cobrar: porCobrar,
        top_accounts: topAccounts,
        accounts: accountList,
        fx: liveFx,
        cycle_key: cycleKey,
        sparkline,
        updated_at: now.toISOString(),
      },
      200,
    );
  } catch (err: any) {
    console.error("capital-widget error:", err);
    return jsonResp({ error: String(err?.message || err) }, 500);
  }
});

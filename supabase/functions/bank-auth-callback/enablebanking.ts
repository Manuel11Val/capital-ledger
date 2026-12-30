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

// Stateless admin session built on Web Crypto, so it runs both in Proxy and
// in Server Components / Server Actions without extra dependencies.
//
// Token format: `<expiresAtMs>.<base64url HMAC-SHA256 signature>`
// The signing key is derived from AUTH_SECRET + ADMIN_USERNAME + ADMIN_PASSWORD,
// so changing any of them invalidates every existing session.

export const SESSION_COOKIE = "admin_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, in seconds

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function getAdminConfig() {
  const secret = process.env.AUTH_SECRET;
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!secret || !username || !password) return null;
  return { secret, username, password };
}

export function isAuthConfigured(): boolean {
  return getAdminConfig() !== null;
}

async function getKey(): Promise<CryptoKey | null> {
  const config = getAdminConfig();
  if (!config) return null;
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(`${config.secret}\0${config.username}\0${config.password}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/** Constant-time check of the submitted credentials against the env values. */
export async function verifyCredentials(username: string, password: string): Promise<boolean> {
  const config = getAdminConfig();
  const key = await getKey();
  if (!config || !key) return false;

  const expected = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${config.username}\0${config.password}`)
  );
  return crypto.subtle.verify("HMAC", key, expected, encoder.encode(`${username}\0${password}`));
}

export async function createSessionToken(): Promise<string | null> {
  const key = await getKey();
  if (!key) return null;

  const payload = String(Date.now() + SESSION_MAX_AGE * 1000);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${toBase64Url(signature)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;

  const separator = token.indexOf(".");
  if (separator <= 0) return false;
  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);

  const expiresAt = Number(payload);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;

  const key = await getKey();
  if (!key) return false;

  try {
    return await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      encoder.encode(payload)
    );
  } catch {
    return false;
  }
}

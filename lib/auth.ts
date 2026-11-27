// Works in both the Edge middleware and Node route handlers (Web Crypto).
export const ADMIN_COOKIE = "lb_admin";
const MAX_AGE_S = 60 * 60 * 24 * 14;

export const adminPassword = () => process.env.ADMIN_PASSWORD || "admin";
const secret = () => process.env.SESSION_SECRET || "lb:" + adminPassword();

async function hmac(data: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function createToken() {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE_S);
  return { token: `${exp}.${await hmac(exp)}`, maxAge: MAX_AGE_S };
}

export async function verifyToken(token: string | undefined | null) {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const expected = await hmac(exp);
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

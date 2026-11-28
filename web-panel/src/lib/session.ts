import { createHmac, timingSafeEqual } from "node:crypto";

const SESSION_TTL_SECONDS = 2 * 60 * 60;
const SESSION_CONTEXT = "ad-blocker-admin-session-v1:";

function signature(expiresAt: string, signingKey: string): Buffer {
  return createHmac("sha256", signingKey)
    .update(`${SESSION_CONTEXT}${expiresAt}`)
    .digest();
}

export function createAdminSession(signingKey: string, now = Date.now()): string {
  const expiresAt = String(Math.floor(now / 1000) + SESSION_TTL_SECONDS);
  return `${expiresAt}.${signature(expiresAt, signingKey).toString("base64url")}`;
}

export function verifyAdminSession(
  token: string | undefined,
  signingKey: string | undefined,
  now = Date.now()
): boolean {
  if (!token || !signingKey) return false;
  const separator = token.indexOf(".");
  if (separator < 1) return false;

  const expiresAt = token.slice(0, separator);
  const suppliedText = token.slice(separator + 1);
  if (!/^\d+$/.test(expiresAt) || !/^[-_A-Za-z0-9]+$/.test(suppliedText)) return false;
  const expiry = Number(expiresAt);
  if (!Number.isSafeInteger(expiry) || expiry <= Math.floor(now / 1000)) return false;

  const expected = signature(expiresAt, signingKey);
  const supplied = Buffer.from(suppliedText, "base64url");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

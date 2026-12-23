// Server-only: signs and checks password reset links.
//
// Links are signed rather than stored. The signature covers the account's current
// password hash, so a link stops working as soon as the password changes.
import { createHmac, timingSafeEqual } from "crypto";

export const RESET_LINK_MINUTES = 60;

function sign(payload, currentPasswordHash) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return createHmac("sha256", secret)
    .update(`password-reset:${payload}:${currentPasswordHash || ""}`)
    .digest();
}

export function createResetToken(userId, currentPasswordHash) {
  const expiresAt = Date.now() + RESET_LINK_MINUTES * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ userId, expiresAt })).toString("base64url");
  return `${payload}.${sign(payload, currentPasswordHash).toString("base64url")}`;
}

/** Returns the unverified user ID, or null if the token is malformed or expired. */
export function readResetToken(token) {
  try {
    const { userId, expiresAt } = JSON.parse(
      Buffer.from(token.split(".")[0], "base64url").toString("utf8")
    );
    if (typeof userId !== "string" || !userId || userId.includes("/")) return null;
    if (typeof expiresAt !== "number" || expiresAt < Date.now()) return null;
    return userId;
  } catch {
    return null;
  }
}

export function isResetTokenValid(token, currentPasswordHash) {
  if (!readResetToken(token)) return false;
  const [payload, signature = ""] = token.split(".");
  const actual = Buffer.from(signature, "base64url");
  const expected = sign(payload, currentPasswordHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

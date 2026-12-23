// Server-only: uses the Firebase Admin SDK.
import { adminDb } from "./firebase-admin";

export const usersCollection = () => adminDb.collection("users");

export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function isValidEmail(email) {
  return /^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/.test(email);
}

/**
 * Finds the accounts for an email regardless of capitalization, best match first.
 *
 * New accounts use the lowercase email as their document ID, but some older ones
 * were saved exactly as typed. Those are found by an exact match, or through the
 * `emailLower` field that scripts/backfill-email-lower.mjs adds.
 */
export async function findUsersByEmail(email) {
  const typed = typeof email === "string" ? email.trim() : "";
  const lower = normalizeEmail(email);
  // A slash would turn the document ID into a path to some other document.
  if (!lower || lower.includes("/")) return [];

  const users = usersCollection();
  const [exact, lowercase, legacy] = await Promise.all([
    users.doc(typed).get(),
    users.doc(lower).get(),
    users.where("emailLower", "==", lower).get(),
  ]);

  const found = new Map();
  for (const snapshot of [exact, lowercase, ...legacy.docs]) {
    if (snapshot.exists) found.set(snapshot.id, snapshot);
  }
  return [...found.values()];
}

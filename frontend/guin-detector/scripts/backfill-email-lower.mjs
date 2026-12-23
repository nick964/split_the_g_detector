// Adds `emailLower` to accounts whose document ID has capital letters, so sign-in
// and password reset can find them however the email is typed.
//
//   node scripts/backfill-email-lower.mjs           # dry run
//   node scripts/backfill-email-lower.mjs --write   # save changes
import nextEnv from "@next/env";
import admin from "firebase-admin";

nextEnv.loadEnvConfig(process.cwd(), true);
admin.initializeApp({
  credential: admin.credential.cert({
    clientEmail: process.env.NEXT_PUBLIC_FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.NEXT_PUBLIC_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  }),
});

const write = process.argv.includes("--write");
const db = admin.firestore();
const snapshot = await db.collection("users").select("emailLower").get();
const pending = snapshot.docs.filter((user) => {
  const lower = user.id.trim().toLowerCase();
  return lower !== user.id && user.get("emailLower") !== lower;
});

console.log(`${pending.length} of ${snapshot.size} accounts need emailLower`);
if (write) {
  const writer = db.bulkWriter();
  for (const user of pending) {
    writer.update(user.ref, { emailLower: user.id.trim().toLowerCase() });
  }
  await writer.close();
  console.log(`Updated ${pending.length} accounts`);
} else {
  console.log("Dry run. Pass --write to save.");
}

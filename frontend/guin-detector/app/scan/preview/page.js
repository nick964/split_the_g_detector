import { notFound } from "next/navigation";
import { adminDb } from "@/lib/firebase-admin";
import Preview from "./Preview";

// Run locally with SCAN_PREVIEW=1. Never cache a preview as a public page.
export const dynamic = "force-dynamic";

export default async function ScanPreview() {
  if (process.env.SCAN_PREVIEW !== "1") notFound();

  const wall = adminDb.collection("bars").doc("ChIJp08IV4pUv4kRK1oFkOIcawc");
  const snapshot = await wall.collection("guinnesses").orderBy("score", "desc")
    .select("imageUrl", "score", "letterGrade", "time").limit(1).get();
  const pour = snapshot.docs[0]?.data();
  return <Preview result={{
    processedUrl: pour?.imageUrl || "/cheers.webp",
    score: pour?.score ?? 0.869,
    letterGrade: pour?.letterGrade || "A",
  }} time={((pour?.time || 1680) / 1000).toFixed(2) + "s"} />;
}

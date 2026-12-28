import { adminDb } from "@/lib/firebase-admin";

// Fetch only the public fields the gallery displays. A missing profile shouldn't
// hide that person's split or stop other photos loading.
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const start = Date.parse(params.get("start"));
  const end = Date.parse(params.get("end"));
  const hour = 3600000;
  if (!(end - start >= 23 * hour && end - start <= 25 * hour && start <= Date.now() && end >= Date.now() - hour)) {
    return Response.json({ error: "Invalid day" }, { status: 400 });
  }
  try {
    const snapshot = await adminDb.collectionGroup("guinness")
      .where("timestamp", ">=", new Date(start))
      .where("timestamp", "<", new Date(end))
      .select("url", "processedUrl", "imageUrl", "score", "letterGrade", "sipLength", "time", "timestamp", "barName")
      .get();
    const docs = snapshot.docs.filter(doc => doc.ref.parent.parent?.parent.path === "users");
    const profiles = new Map(docs.map(doc => [doc.ref.parent.parent.path, doc.ref.parent.parent]));
    const names = new Map();
    const refs = Array.from(profiles.values());
    for (let i = 0; i < refs.length; i += 200) {
      const users = await adminDb.getAll(...refs.slice(i, i + 200), { fieldMask: ["name"] });
      for (const user of users) {
        const name = user.get("name");
        if (typeof name === "string" && name.trim() && !name.includes("@")) names.set(user.ref.path, name);
      }
    }
    const pours = docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      timestamp: doc.get("timestamp").toDate().toISOString(),
      userName: names.get(doc.ref.parent.parent.path) || "Anonymous",
    })).sort((a, b) => b.score - a.score);
    return Response.json({ pours }, { headers: { "Cache-Control": "public, s-maxage=30" } });
  } catch {
    return Response.json({ error: "Couldn't load today's splits." }, { status: 500 });
  }
}

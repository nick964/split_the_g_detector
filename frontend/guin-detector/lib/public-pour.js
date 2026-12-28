// The public wall needs a display name, never the account email stored in userId.
export function publicPour(doc) {
  const data = doc.data();
  return {
    id: doc.id,
    userName: typeof data.userName === "string" && !data.userName.includes("@")
      ? data.userName : "Anonymous",
    imageUrl: data.imageUrl || data.url || data.processedUrl || null,
    letterGrade: data.letterGrade,
    score: data.score,
    time: data.time,
    timestamp: data.timestamp?.toDate?.().toISOString() ?? null,
  };
}

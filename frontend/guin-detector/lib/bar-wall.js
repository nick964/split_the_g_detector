// Only the venue's coordinates belong on the wall, never the user's position.
export async function addToBarWall(place, pour) {
  const response = await fetch(pour ? "/api/add-to-bar" : "/api/add-to-bar-noguin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...pour,
      barId: place.id,
      barName: place.displayName,
      photoName: place.photoName,
      latitude: place.latitude,
      longitude: place.longitude,
      formattedAddress: place.formattedAddress,
    }),
  });
  if (!response.ok) {
    throw new Error("Couldn't save to the Bar Wall. Please try again.");
  }
}

// Prefer walls with photos and several splits for the first visit. A pub hop
// gives smaller pubs a turn too, without landing back on the current wall.
export function pickPub(bars, currentId) {
  const other = bars.filter(bar => bar.id !== currentId);
  const active = other.filter(bar => bar.hasPhoto && bar.pourCount > 0);
  const featured = currentId ? [] : active.filter(bar => bar.pourCount >= 3);
  const pool = featured.length ? featured : active.length ? active : other;
  return pool[Math.floor(Math.random() * pool.length)] ?? bars[0];
}

export function wallStats(pours) {
  // The API orders scores from highest to lowest.
  const record = pours[0];
  return {
    record,
    tied: record ? pours.filter(pour => pour.score === record.score).length : 0,
    grades: pours.filter(pour => pour.letterGrade === "A").length,
  };
}

// Showing the score should never trigger a browser permission prompt.
export async function locationPermission(browser) {
  if (!browser.geolocation) return "unavailable";
  try {
    const permission = await browser.permissions.query({ name: "geolocation" });
    return permission.state;
  } catch {
    // Browsers without the Permissions API can still locate on a tap.
    return "prompt";
  }
}

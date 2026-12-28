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

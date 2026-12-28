const venueTypes = ["bar", "restaurant", "pub", "bar_and_grill"];
const fields = "places.id,places.displayName,places.formattedAddress,places.location,places.photos";

export function readCenter(params) {
  const lat = params.get("lat")?.trim();
  const lon = params.get("lon")?.trim();
  if (!lat || !lon) return null;
  const latitude = Number(lat);
  const longitude = Number(lon);
  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) return null;
  return { latitude, longitude };
}

function distanceMeters(from, to) {
  const radians = Math.PI / 180;
  const dLat = (to.latitude - from.latitude) * radians;
  const dLon = (to.longitude - from.longitude) * radians;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(from.latitude * radians) * Math.cos(to.latitude * radians) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export async function searchPlaces({ center, query }) {
  const area = center && { circle: { center, radius: 5000 } };
  // Text Search accepts only one includedType. Bias by location instead so a
  // restaurant can match by name and a user can still specify another town.
  const payload = query
    ? { textQuery: query, pageSize: 20, ...(area && { locationBias: area }) }
    : { includedTypes: venueTypes, rankPreference: "DISTANCE", maxResultCount: 20, locationRestriction: area };

  const method = query ? "searchText" : "searchNearby";
  const response = await fetch(`https://places.googleapis.com/v1/places:${method}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY,
      "X-Goog-FieldMask": fields,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Places returned ${response.status}`);

  const { places = [] } = await response.json();
  const results = places
    .filter(place => place.id && place.displayName?.text &&
      Number.isFinite(place.location?.latitude) && Number.isFinite(place.location?.longitude))
    .map(place => ({
      id: place.id,
      displayName: place.displayName.text,
      formattedAddress: place.formattedAddress || "",
      latitude: place.location.latitude,
      longitude: place.location.longitude,
      photoName: place.photos?.[0]?.name ?? null,
      distanceMeters: center ? distanceMeters(center, place.location) : null,
    }));

  // Keep Google's relevance order for typed names, including out-of-town searches.
  return query ? results : results.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

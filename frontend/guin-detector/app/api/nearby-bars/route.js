import { readCenter, searchPlaces } from "../../../lib/places.js";

export async function GET(request) {
  const center = readCenter(new URL(request.url).searchParams);
  if (!center) {
    return Response.json({ error: "Valid latitude and longitude are required." }, { status: 400 });
  }

  try {
    const places = await searchPlaces({ center });
    return Response.json(places, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Nearby search failed", error.message);
    return Response.json({ error: "Couldn't load nearby places." }, { status: 502 });
  }
}

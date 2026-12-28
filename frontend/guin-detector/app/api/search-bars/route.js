import { readCenter, searchPlaces } from "../../../lib/places.js";

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("keyWord")?.trim();
  if (!query) {
    return Response.json({ error: "Enter a place name." }, { status: 400 });
  }

  try {
    const places = await searchPlaces({ query, center: readCenter(params) });
    return Response.json(places, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Place search failed", error.message);
    return Response.json({ error: "Couldn't search places." }, { status: 502 });
  }
}

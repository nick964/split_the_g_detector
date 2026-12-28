import { test } from "node:test";
import assert from "node:assert/strict";
import { GET as nearby } from "../app/api/nearby-bars/route.js";
import { GET as search } from "../app/api/search-bars/route.js";
import { publicPour } from "../lib/public-pour.js";
import { addToBarWall, locationPermission, pickPub, wallStats } from "../lib/bar-wall.js";

const center = { latitude: 38.931478, longitude: -74.921076 };
const coordinates = new URLSearchParams({ lat: center.latitude, lon: center.longitude });
const restaurant = {
  id: "restaurant",
  displayName: { text: "Delaney's" },
  formattedAddress: "Cape May, NJ",
  location: { ...center, latitude: center.latitude + 0.0001 },
  photos: [{ name: "places/restaurant/photos/1" }],
};
const bar = {
  ...restaurant, id: "bar", displayName: { text: "Pub" },
  location: { ...center, latitude: center.latitude - 0.0004 },
};
const request = params => new Request(`https://example.test/?${params}`);

test("nearby keeps GPS precision and orders mixed venues by distance", async t => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.match(url, /places:searchNearby$/);
    const payload = JSON.parse(options.body);
    assert.ok(payload.includedTypes.includes("restaurant"));
    assert.ok(payload.includedTypes.includes("bar"));
    assert.equal(payload.rankPreference, "DISTANCE");
    assert.deepEqual(payload.locationRestriction.circle.center, center);
    return Response.json({ places: [bar, { id: "invalid" }, restaurant] });
  });
  const response = await nearby(request(coordinates));
  assert.equal(response.status, 200);
  const results = await response.json();
  assert.deepEqual(results.map(place => place.id), ["restaurant", "bar"]);
  assert.equal(Math.round(results[0].distanceMeters), 11);
  assert.equal(results[0].photoName, restaurant.photos[0].name);
});

test("manual search biases by location when provided and also works without it", async t => {
  for (const local of [true, false]) {
    const params = new URLSearchParams(local ? coordinates : "");
    params.set("keyWord", "Delaney's");
    const mock = t.mock.method(globalThis, "fetch", async (url, options) => {
      assert.match(url, /places:searchText$/);
      const payload = JSON.parse(options.body);
      assert.equal(payload.includedType, undefined);
      assert.equal(payload.textQuery, "Delaney's");
      assert.deepEqual(payload.locationBias?.circle.center, local ? center : undefined);
      return Response.json({ places: [restaurant] });
    });
    const response = await search(request(params));
    assert.equal(response.status, 200);
    const [result] = await response.json();
    assert.equal(result.displayName, "Delaney's");
    assert.equal(result.distanceMeters !== null, local);
    mock.mock.restore();
  }
});

test("invalid coordinates skip Google and an empty search is distinct from failure", async t => {
  const google = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  for (const params of ["lat=90.1&lon=0", "lat=0&lon=", "lat=oops&lon=0", "lat=4&lon=200"]) {
    assert.equal((await nearby(request(params))).status, 400);
  }
  assert.equal(google.mock.callCount(), 0);
  assert.deepEqual(await (await nearby(request("lat=0&lon=0"))).json(), []);
  google.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  t.mock.method(console, "error", () => {});
  assert.equal((await nearby(request(coordinates))).status, 502);
});

test("confirmation sends venue coordinates and pour details, never search distance", async t => {
  const post = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  const place = { id: "restaurant", displayName: "Delaney's", ...restaurant.location, distanceMeters: 11 };
  await addToBarWall(place, { guinnessId: "pour", score: 0 });
  const [url, options] = post.mock.calls[0].arguments;
  assert.equal(url, "/api/add-to-bar");
  assert.deepEqual(JSON.parse(options.body), {
    guinnessId: "pour", score: 0, barId: place.id, barName: place.displayName, ...restaurant.location,
  });
  await addToBarWall(place);
  assert.equal(post.mock.calls[1].arguments[0], "/api/add-to-bar-noguin");
});

test("public wall responses exclude account identifiers and private pour fields", () => {
  const data = {
    userId: "person@example.org", userName: "Pat", privateNote: "private",
    score: 0, time: 1000, letterGrade: "F", processedUrl: "https://example.org/photo",
    timestamp: { toDate: () => new Date(0) },
  };
  const doc = { id: "pour", data: () => data };
  assert.deepEqual(publicPour(doc), {
    id: "pour", userName: "Pat", score: 0, time: 1000, letterGrade: "F",
    imageUrl: data.processedUrl, timestamp: "1970-01-01T00:00:00.000Z",
  });
  data.userName = data.userId;
  assert.equal(publicPour(doc).userName, "Anonymous");
});

test("opening a wall favors a pub with photos and several splits", () => {
  const pubs = [
    { id: "empty", hasPhoto: true, pourCount: 0 },
    { id: "no-photo", hasPhoto: false, pourCount: 12 },
    { id: "first", hasPhoto: true, pourCount: 4 },
    { id: "small", hasPhoto: true, pourCount: 1 },
  ];
  assert.equal(pickPub(pubs).id, "first");
  assert.equal(pickPub(pubs, "first").id, "small");
  assert.equal(pickPub(pubs.slice(0, 2), "empty").id, "no-photo");
  assert.equal(pickPub([]), undefined);
});

test("house stats include every tied split and handle a new wall", () => {
  const record = { score: 1, letterGrade: "A" };
  const pours = [record, { ...record }, { score: 0.86, letterGrade: "A" }, { score: 0.72, letterGrade: "B" }];
  assert.deepEqual(wallStats(pours), { record, tied: 2, grades: 3 });
  assert.deepEqual(wallStats([]), { record: undefined, tied: 0, grades: 0 });
  assert.equal(wallStats([{score: 0, letterGrade: "F"}]).record.score, 0);
});

test("the score screen checks existing permission without requesting a position", async t => {
  const geolocation = { getCurrentPosition: t.mock.fn() };
  for (const state of ["granted", "prompt", "denied"]) {
    const permissions = { query: async ({ name }) => {
      assert.equal(name, "geolocation");
      return { state };
    } };
    assert.equal(await locationPermission({ geolocation, permissions }), state);
  }
  assert.equal(await locationPermission({ geolocation }), "prompt");
  assert.equal(await locationPermission({ geolocation, permissions: { query() { throw new Error(); } } }), "prompt");
  assert.equal(await locationPermission({}), "unavailable");
  assert.equal(geolocation.getCurrentPosition.mock.callCount(), 0);
});

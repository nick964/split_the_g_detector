import { adminDb } from "./firebase-admin";

// Curated public Bar Wall posts. Resolve at revalidation so removed posts drop
// out and image URLs, grades and counts stay in sync with the wall.
const featured = [
  ["Dublin", "The Temple Bar Pub", "ChIJR9mP8ScMZ0gRWDrL2dfqLBA", "gkup4IXZCUrbkhEMPpOI"],
  ["London", "Masons Arms", "ChIJpRb48ioFdkgRIzEZ-3Yq5nI", "L985HuYWqZzoaPcanIa4"],
  ["New York", "Peter Dillon's Pub", "ChIJP_ND4gNZwokRZiGVVvBeg8o", "RHHQhgy2SWIgE5AEJzjL"],
  ["Singapore", "11PenangLane Bistro", "ChIJheaP13QZ2jER_YDvDPZ41Gs", "R4xLz8fEnSKG5UwOHksR"],
  ["Edinburgh", "Makars Mash Bar", "ChIJyZFan5rHh0gRVPM73m7iswA", "gCgfUmEksu6ejdpwva7J"],
  ["Boston", "Corner Tavern", "ChIJW3tv8QR644kR1gWmzhUiRnM", "S0Q0hTcXpNSZ3oeJXjKK"],
  ["Paris", "The Blue Moon", "ChIJM-ADfvht5kcRAJ2_lD4T3b8", "7IwI7ofECljKeGgHa4dE"],
  ["Cape May", "Delaney's Irish Pub And Grill", "ChIJp08IV4pUv4kRK1oFkOIcawc", "hODYUc6iqTEgR6MDYJN9"],
  ["Belfast", "The Dirty Onion and Yardbird", "ChIJi12r6FMIYUgRGW0bMvkTLxs", "ZbhUrGF4XBjYbJEfGxIp"],
  ["Toronto", "Town Crier", "ChIJ19HF1vpSV0ARhuyTtUxBggk", "VukurYwJBTMii5qmrUg2"],
  ["Amsterdam", "Irish Pub Slainte", "ChIJyXqvX7gJxkcR_mbT67cO9_k", "uIUiVwOZta5qVAm1CgMG"],
  ["Barcelona", "Bar Celona", "ChIJZVUs8M-8pBIRdMWCADlGuRs", "s2fjiSaSQAIWnCikwOyd"],
  ["Auckland", "Florrie McGreals", "ChIJsz31Btg5DW0RXdjCetWX4Tc", "EoUtL6ap5SpVvFi5qe2s"],
  ["Vancouver", "Junior’s Pub & Grill", "ChIJe5ey5-NxhlQRMHbwpYs-31E", "jVfjRFDCrqVDIWD1zNlz"],
  ["Sydney", "Opera Bar", "ChIJB5NuYGauEmsROhQEpJXe5qo", "LG9flKtTCmLXcrax2eki"],
  ["Melbourne", "Garden State Hotel", "ChIJ17FTBFxD1moRafdxQd8z_wQ", "DWYiOQabZNiXgah55ecO"],
  ["Christchurch", "Paddy McNaughton's Irish Pub", "ChIJj5Ziaf2LMW0RcT6ZQiV9QF8", "BtKXGiYFrwSNLxSDu5C1"],
  ["Chicago", "The Atlantic Bar & Grill", "ChIJc4pNzQPSD4gRsDsY-sB3KuU", "bKdOW9v7E8gXmSZZELBk"],
  ["San Francisco", "Pitt's Pub", "ChIJa0bYw5aHhYARmBvbTSeZzt0", "79pCzH2qyQvEqQMaPKkP"],
  ["Galway", "The Galmont Hotel & Spa", "ChIJkdPDOuaWW0gR6I4bGG8zAHw", "n0gYx6LsO9ymnI60AOiC"],
];

export async function getFeaturedPours() {
  const bars = adminDb.collection("bars");
  const refs = featured.map(([, , barId, id]) => bars.doc(barId).collection("guinnesses").doc(id));
  const [posts, count] = await Promise.all([
    adminDb.getAll(...refs, { fieldMask: ["score", "letterGrade", "imageUrl"] }),
    bars.count().get(),
  ]);
  const pours = posts.flatMap((post, i) => {
    const [city, name, barId] = featured[i];
    const data = post.data();
    if (!data?.imageUrl?.startsWith("https://storage.googleapis.com/guin-line-detector.firebasestorage.app/processed_guiness/")) return [];
    return [{ city, name, barId, ...data }];
  });
  return { pours, venues: count.data().count };
}

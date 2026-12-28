import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

// Lightweight bar list for the map and search. Served from the CDN cache so
// mobile clients download one small JSON instead of the full Firestore
// collection (~1 MB) through the client SDK.
export async function GET() {
  try {
    const snapshot = await adminDb
      .collection('bars')
      .select('name', 'formattedAddress', 'address', 'latitude', 'longitude', 'photoUrl', 'pourCount')
      .get();

    const bars = snapshot.docs
      .map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || 'Unknown Bar',
          formattedAddress: data.formattedAddress || data.address || '',
          latitude: typeof data.latitude === 'number' ? data.latitude : null,
          longitude: typeof data.longitude === 'number' ? data.longitude : null,
          hasPhoto: Boolean(data.photoUrl),
          pourCount: data.pourCount ?? 0,
        };
      })
      .filter((bar) => bar.latitude !== null && bar.longitude !== null)
      .sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json(
      { bars },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } }
    );
  } catch (error) {
    console.error('Error fetching bars:', error);
    return NextResponse.json({ error: 'Failed to load bars' }, { status: 500 });
  }
}

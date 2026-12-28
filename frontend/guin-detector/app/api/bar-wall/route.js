import { NextResponse } from 'next/server';
import admin from 'firebase-admin';
import { adminDb } from '@/lib/firebase-admin';

const BAR_FIELDS = ['name', 'formattedAddress', 'address', 'latitude', 'longitude', 'photoUrl', 'phone', 'website', 'pourCount'];

function randomFirestoreId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let id = '';
  for (let i = 0; i < 20; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

function serializeBar(doc) {
  const data = doc.data();
  const bar = { id: doc.id };
  BAR_FIELDS.forEach((field) => {
    if (data[field] !== undefined) bar[field] = data[field];
  });
  return bar;
}

// Returns a bar and its pours in one request. Without ?barId, picks a random bar.
export async function GET(request) {
  try {
    const barId = new URL(request.url).searchParams.get('barId');
    const barsCollection = adminDb.collection('bars');
    let barDoc;

    if (barId) {
      barDoc = await barsCollection.doc(barId).get();
      if (!barDoc.exists) {
        return NextResponse.json({ error: 'Bar not found' }, { status: 404 });
      }
    } else {
      // Auto-generated Firestore IDs are uniformly distributed, so starting at
      // a random possible ID gives a uniformly random document.
      let snapshot = await barsCollection
        .orderBy(admin.firestore.FieldPath.documentId())
        .startAt(randomFirestoreId())
        .limit(1)
        .get();

      if (snapshot.empty) {
        snapshot = await barsCollection
          .orderBy(admin.firestore.FieldPath.documentId())
          .limit(1)
          .get();
      }

      if (snapshot.empty) {
        return NextResponse.json({ error: 'No bars available' }, { status: 404 });
      }
      barDoc = snapshot.docs[0];
    }

    const poursSnapshot = await barDoc.ref
      .collection('guinnesses')
      .orderBy('score', 'desc')
      .limit(100)
      .get();

    const pours = poursSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        timestamp: data.timestamp?.toDate?.().toISOString() ?? null,
      };
    });

    return NextResponse.json(
      { bar: serializeBar(barDoc), pours },
      {
        headers: {
          // Random picks must not be cached; specific bars can be briefly cached
          'Cache-Control': barId
            ? 'public, s-maxage=60, stale-while-revalidate=600'
            : 'no-store',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching bar wall:', error);
    return NextResponse.json({ error: 'Failed to load bar' }, { status: 500 });
  }
}

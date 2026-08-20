# Split The G - Project Overview

A social Guinness split tracking app hosted at https://www.splittheg.app/. Users time their sip, photograph the glass, and an AI scores how well they split the G (the Guinness harp logo).

## Project Structure

```
/
├── frontend/guin-detector/   # Next.js 15 frontend
└── backend/                  # Firebase Cloud Functions
```

## Frontend Stack

- **Framework**: Next.js 15.1.11 with App Router, React 19, Turbopack for dev
- **Auth**: NextAuth.js v4 — Google OAuth + Email/Password (bcryptjs)
- **Database**: Firebase Firestore
- **Storage**: Firebase Storage
- **Styling**: Tailwind CSS + shadcn/ui (new-york style) + Radix UI
- **Maps**: @react-google-maps/api + Mapbox GL + Google Places API
- **Analytics**: @vercel/analytics
- **Image Processing**: sharp (server-side compression before upload)

## Key File Paths

| Path | Purpose |
|------|---------|
| `frontend/guin-detector/lib/firebase.js` | Firebase client SDK init (auth, db, storage) |
| `frontend/guin-detector/lib/firebase-admin.js` | Firebase Admin SDK init |
| `frontend/guin-detector/app/api/auth/[...nextauth]/route.js` | NextAuth config |
| `frontend/guin-detector/app/api/process/route.js` | Image upload + AI analysis |
| `frontend/guin-detector/app/api/add-to-bar/route.js` | Add pour to bar collection |
| `frontend/guin-detector/app/api/nearby-bars/route.js` | Google Places nearby search |
| `frontend/guin-detector/app/api/search-bars/route.js` | Google Places text search |
| `frontend/guin-detector/app/layout.js` | Root layout with SessionWrapper + FirebaseAuthProvider |
| `frontend/guin-detector/components/FirebaseAuthProvider.jsx` | Syncs NextAuth session ↔ Firebase auth |

## App Routes

| Route | Description |
|-------|-------------|
| `/` | Home/landing page |
| `/scan` | Core feature: timer + image capture + AI scoring |
| `/bar-wall` | Bar leaderboard with map and pour grid |
| `/profile` | User stats and pour history |
| `/crawl/rankings` | Daily champions |
| `/crawl/location` | Location-specific data |
| `/auth/signin` | Custom sign-in page |

## Authentication Flow

1. NextAuth handles login (Google OAuth or email/password)
2. On session creation, `adminAuth.createCustomToken()` generates a Firebase custom token
3. `FirebaseAuthProvider.jsx` uses that token to sign into Firebase client-side
4. This enables authenticated Firestore reads/writes from the browser

## Firestore Data Model

```
users/{email}
  - name, email, image, createdAt, lastSignIn, password (hashed)
  guinness/{docId}
    - userId, url, timestamp, score, sipLength, processedUrl, letterGrade, barId, barName

bars/{barId}
  - id, name, createdAt, lastActivity, pourCount, photoName, latitude, longitude, formattedAddress, photoUrl
  guinnesses/{docId}
    - id, userId, userName, score, letterGrade, time, imageUrl, timestamp
```

## External AI API

Guinness analysis is done by an external Cloud Run function:
`https://analyze-image-nwfcxhboma-uc.a.run.app/guin-line-detector/us-central1/analyze_image`

Returns: `score` (0-1), `letterGrade` (A+, A, B, ...), `processedUrl`

## Environment Variables

**Required in `.env.local`:**
```
# Firebase client
NEXT_PUBLIC_FIREBASE_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_PROJECT_ID
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
NEXT_PUBLIC_FIREBASE_APP_ID

# Firebase Admin (server-side)
NEXT_PUBLIC_FIREBASE_CLIENT_EMAIL
NEXT_PUBLIC_PRIVATE_KEY
FIREBASE_DATABASE_URL

# Auth
NEXTAUTH_SECRET
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET

# Google Places
NEXT_PUBLIC_GOOGLE_PLACES_API_KEY

# External AI
NEXT_PUBLIC_GUINESS_API_KEY

# Backend
BACKEND_URL
NEXT_PUBLIC_BACKEND_URL

# Other
UNSPLASH_ACCESS_KEY
```

> Note: env files must have a leading dot (`.env.local` not `env.local`) for Next.js to load them.

## Dev Setup

```bash
cd frontend/guin-detector
npm install   # or yarn
npm run dev   # starts with Turbopack
```

## Styling Conventions

- Utility-first Tailwind with custom HSL CSS variables
- Dark mode via `.dark` class strategy
- Gold accent `#FFC107` for Guinness branding
- Brown/rustic tones for bar wall theme (`#8B4513`, `#2e1a0e`, `#764C25`)
- Custom CSS animations in `globals.css`: `animate-progress`, `animate-grade-pop`, `grade-glow`, `score-stroke`
- No global state management — React hooks + NextAuth session + Firestore on demand

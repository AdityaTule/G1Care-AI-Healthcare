# G1Care – AI-Powered Emergency Healthcare Assistant
**Your Health. Your Safety. One Tap Away.** · iQOO Builders Cup 2026 (HealthTech)

## Problem
In rural India, delays in reaching help, language barriers and lack of basic first-aid knowledge cost lives.

## Solution
A phone-first companion: SOS with countdown + location SMS, nearby care from OpenStreetMap, multilingual AI guidance, offline first-aid, and a digital Medical ID.

## Status (honest MVP)
| Feature | State |
|---|---|
| SOS (countdown, GPS, SMS composer, dialer) | Working. Opens SMS/dialer; user confirms. Never claims services were contacted |
| Nearby hospitals/pharmacies/clinics/blood banks | Working (Overpass/OSM list + navigate/call). No in-app map yet |
| AI assistant EN/HI/MR + text-to-speech | Working via backend + Gemini key |
| On-device intent detection (offline) | Working, keyword-based (not an ML model) |
| Offline first-aid, helplines, Medical ID | Working (AsyncStorage) |
| Dark mode | Follows system |
| **Not built yet** | Firebase Auth/Firestore client wiring (rules in `firestore.rules`), blood donor network, report scanner (backend `/api/explain-report` exists; camera/OCR UI missing), voice input, QR code, interactive map |

Untested on a physical device in this build environment. Expect to fix small issues on first run.

## Architecture
`mobile/` Expo app → `backend/` Express (holds the Gemini key) → Gemini. Location/OSM/SMS/calls run on-device. Cloud AI is labelled separately from on-device AI in chat.

## Setup (Windows)
1. Install Node 18+ and the *Expo Go* app on Android.
2. Backend: `cd backend && npm i && copy .env.example .env` → set `GEMINI_API_KEY` → `npm start`
3. Mobile: `cd mobile && npm i && copy .env.example .env` → set `EXPO_PUBLIC_API_URL=http://<PC-LAN-IP>:4000` → `npx expo start` → scan QR (same Wi‑Fi).
4. APK: `npm i -g eas-cli && eas login && eas build -p android --profile preview`

## API
- `GET /api/health` → `{ok, ai}`
- `POST /api/chat` `{message, lang: en|hi|mr}` → `{reply}`
- `POST /api/explain-report` `{text, lang}` → `{explanation}`

## Firestore schema
`users/{uid}` profile + medical ID · `donors/{uid}` {bloodGroup, geohash, consent, available} · `bloodRequests/{id}` {uid, bloodGroup, location, status}

## Roadmap
Firebase auth, donor network, report OCR, voice commands, QR Medical ID, offline maps, 108 integration pilots.

## Disclaimer
Information only; not medical advice. Call 112 in emergencies. License: MIT.

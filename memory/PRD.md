# SproutScan — PRD

## Vision
Mobile app for parents of children 0–10: scan a product label, get a deterministic safety score grounded in EU/FDA/REACH regulations in 3 seconds.

## Stack
- Backend: FastAPI + MongoDB + Gemini 2.5 Flash (vision OCR via Emergent LLM key)
- Frontend: Expo (React Native) + expo-router file-based routing
- Auth: JWT email/password (bcrypt)
- Hazard DB: ~30 hardcoded entries (EU 1223/2009, REACH, FDA, EFSA)
- Scoring: Pure deterministic — start 100, deduct for banned (-25)/restricted (-15)/warning (-10)/allergen (-20)

## Implemented Screens
- `auth/login`, `auth/signup` — JWT email/password
- `onboarding/welcome`, `onboarding/add-child`, `onboarding/permissions`
- `tabs/scan` (camera + gallery → analyze), `tabs/nursery` (saved), `tabs/profile` (children), `tabs/more`
- `scan-result/[scanId]` — score circle, flagged ingredients with regulation citation, swap suggestions
- `edit-child`, `subscription`, `admin` (stats + grant/revoke premium)
- `info/how-it-works`, `info/how-we-score`, `info/faq`

## API Endpoints
Auth: POST /api/signup, POST /api/auth/login, GET /api/auth/me, POST /api/auth/onboarded
Children: POST/GET/PUT/DELETE /api/children[/id]
Scans: POST /api/scans/analyze, POST /api/scans/barcode, POST /api/scans/save, GET /api/scans, GET /api/scans/usage, GET /api/scans/export/{child_id}, GET/DELETE /api/scans/{id}
Subscriptions: GET /api/subscriptions/plans, GET /api/subscriptions/me
Admin: GET /api/admin/stats, GET /api/admin/users, POST /api/admin/users/{id}/grant-premium, POST /api/admin/users/{id}/revoke-premium
Other: POST/GET /api/corrections, GET /api/recalls

## Free vs Premium
Free: 15 scans/month. Premium monthly €7.99, yearly €49.99. Payment flow MOCKED — admin manually grants/revokes premium until App/Play Store enrollment.

## Mocked / Deferred
- Payment processor — paywall UI present, no Stripe/RevenueCat wiring yet
- Google SSO — not built (JWT only per scope decision)
- i18n (5 languages) — English only for MVP
- Push notifications — deferred
- Live recall checking against scans — endpoint exists, UI integration deferred

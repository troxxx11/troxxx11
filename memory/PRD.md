# SproutScan — PRD

## Vision
Mobile app for parents of children 0–10: scan a product label, get a deterministic safety score grounded in EU/FDA/REACH regulations in 3 seconds.

## Stack
- Backend: FastAPI + MongoDB + Gemini 2.5 Flash (vision OCR via Emergent LLM key)
- Frontend: Expo (React Native) + expo-router file-based routing
- Auth: JWT email/password (bcrypt)
- Hazard DB: ~30 hardcoded entries (EU 1223/2009, REACH, FDA, EFSA)
- Scoring: Pure deterministic — start 100, deduct for banned (-25)/restricted (-15)/warning (-10)/allergen (-20)

## Open-source data sources
- **OpenFoodFacts** (barcode → food)
- **OpenBeautyFacts** (barcode → cosmetics)
- **OpenProductsFacts** (barcode → general consumer goods)
- **USDA FoodData Central** (US food gap-fill, `USDA_API_KEY` env, defaults to `DEMO_KEY`)
- **OpenFDA Enforcement** (live food recalls, no key required) — refreshed on backend startup and on each Nursery focus
- **Gemini 2.5 Flash deep-lookup** — last-resort barcode identification when all open APIs fail (consumes 1 scan quota credit)

## Barcode scanning UX
`tabs/scan` has three CTAs:
1. **Take Photo of Label** → photo → Gemini OCR → score (consumes 1 credit)
2. **Scan Barcode** → opens `/barcode-scan` live `expo-camera` scanner (EAN-13/8, UPC-A/E, Code-128/39, QR) → instant lookup via waterfall → result screen (free for first 4 layers, 1 credit only if Gemini fallback needed)
3. **Choose from Library** → photo OCR

## Implemented Screens
- `auth/login`, `auth/signup` — JWT email/password **+ Emergent Google Auth one-tap button**
- `onboarding/welcome`, `onboarding/add-child`, `onboarding/permissions`
- `tabs/scan` (camera + gallery → analyze), `tabs/nursery` (saved + **live recall banner**), `tabs/profile`, `tabs/more`
- `scan-result/[scanId]`, `edit-child`, `subscription` (**now wired to Stripe Checkout**), `admin`
- `checkout/success`, `checkout/cancel` — Stripe post-payment confirmation
- `info/how-it-works`, `info/how-we-score`, `info/faq`

## Hazard DB
**154 entries** spanning EU Cosmetics Reg., REACH, FDA, EFSA, Stockholm Convention, IARC.

## Auth Methods
1. JWT email/password (bcrypt)
2. Emergent-managed Google OAuth — `/api/auth/google/session` exchanges Emergent `session_id` for our JWT, upserts user by email

## Payments
Stripe Checkout (test mode) via `/api/checkout/subscription` + `/api/checkout/status`. When the env Stripe key is a placeholder (`sk_test_emergent`), the backend gracefully falls back to a mock-checkout flow that auto-activates the subscription — so the UX is fully end-to-end testable without a real Stripe account. Drop a real `sk_test_…` into `STRIPE_API_KEY` and the same code path uses real Stripe Checkout.

## Recall Banner
Nursery tab fetches `/api/recalls` + cross-references saved scans by `productName` keyword. Banner appears at top of saved-scan list showing recall severity, source, and matched scan count.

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

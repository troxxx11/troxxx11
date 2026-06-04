# SproutScan — PRD (v3)

## Vision
EU-first product safety scanner for parents (pregnancy → age 10). Scan label or barcode → deterministic safety score grounded in EU 1223/2009, REACH, FDA, EFSA, IARC, RAPEX in 3 seconds.

## Stack
- Backend: FastAPI + MongoDB + Gemini 2.5 Flash (vision OCR via Emergent LLM key)
- Frontend: Expo (React Native) + expo-router file-based routing
- Auth: JWT email/password (bcrypt) + Emergent Google OAuth
- Hazard DB: 154 hardcoded entries + 14 pregnancy-specific
- Scoring: Deterministic. Start 100. Deduct banned -25 / restricted -15 / warning -10 / allergen -20.
  - Severity escalates per age tier: <1yr = strictest, 1–3yr = moderate, ≥3yr = standard
  - Pregnancy mode adds 14 prenatal hazards + escalates warning→restricted for pregnancy-unsafe items

## Data sources (waterfall)
**Barcode lookup**: OpenFoodFacts → OpenBeautyFacts → OpenProductsFacts → USDA FoodData Central (real key) → Gemini 2.5 Flash deep-lookup

**Recalls**: OpenFDA Food Enforcement + EU Safety Gate (RAPEX) — refreshed at startup, on Nursery focus, and hourly cron

**Lookup source badge** shown on every result screen (e.g. "via OpenFoodFacts", "via Gemini OCR")

## Screens
- `auth/login`, `auth/signup` — JWT + Google one-tap
- `onboarding/welcome`, `add-child`, `permissions`
- `tabs/scan` (Photo / Barcode / Library), `tabs/nursery` (recall banner), `tabs/profile`, `tabs/more`
- `barcode-scan` — live `expo-camera` EAN/UPC/QR detection
- `scan-result/[scanId]` — score circle + sourceLabel + mode badge (pregnancy/infant/toddler)
- `edit-child` (with pregnancy mode toggle)
- `pediatrician-export/[childId]` — generates PDF via expo-print and shares via expo-sharing
- `subscription`, `checkout/success`, `checkout/cancel`
- `admin` — stats, users, grant/revoke premium

## Push notifications
- Emergent Push (SuprSend relay) — `/api/register-push` (frontend calls on login)
- Cron task every hour: refresh recalls → match against all saved scans → push to affected users with deep link to `/tabs/nursery`
- Idempotency via `db.notified_recalls` collection — no duplicate alerts
- **Not testable in Expo Go** — requires Emergent build + EMERGENT_PUSH_KEY (auto-injected by deployer)

## API endpoints (new this iteration)
- `POST /api/register-push` — register device, relay to Emergent Push
- `POST /api/admin/run-recall-check` — manual cron trigger for testing
- `GET /api/recalls?refresh=true&region=EU` — RAPEX + FDA, region filter
- `GET /api/scans/export/{child_id}?format=html` — printable HTML for PDF generation
- `POST /api/children` — now accepts `isPregnancy: bool`

## Free vs Premium
Free: 15 photo scans/month. Barcode layer 1-4 free. Layer 5 (Gemini fallback) = 1 credit. Premium: unlimited.

## MOCKED / Pending
- Stripe payment falls back to mock activation when `STRIPE_API_KEY=sk_test_emergent` (placeholder). Drop in real key to use real Checkout.
- Push notifications need a deployed build + real `EMERGENT_PUSH_KEY` (deployer auto-injects)
- RAPEX feed: ec.europa.eu JSON endpoint not always returning JSON — falls back to 2 seeded EU sample recalls so the EU label still appears

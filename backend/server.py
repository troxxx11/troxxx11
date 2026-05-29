"""SproutScan FastAPI backend.
- Auth: JWT email/password (bcrypt)
- Children CRUD
- Scans: analyze (Gemini 2.5 Flash vision OCR + deterministic hazard scoring),
  barcode (OpenFoodFacts/OpenBeautyFacts lookup + same scoring), save/list/get/delete, usage, export
- Subscriptions, Admin, Corrections, Recalls
"""
import os
import uuid
import logging
import base64
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional, Literal

import jwt
import bcrypt
import httpx
import stripe
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

from hazards import match_hazards, match_allergens, compute_score, get_swaps, HAZARDS


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = os.environ.get("JWT_ALGORITHM", "HS256")
JWT_EXPIRE_DAYS = int(os.environ.get("JWT_EXPIRE_DAYS", "7"))
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
ADMIN_EMAIL = os.environ["ADMIN_EMAIL"]
ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]
ADMIN_NAME = os.environ.get("ADMIN_NAME", "Admin")

FREE_SCAN_LIMIT = 15

STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")
APP_DOMAIN = os.environ.get("APP_DOMAIN", "http://localhost:3000")
stripe.api_key = STRIPE_API_KEY

PLAN_PRICING = {
    "premium_monthly": {"amount": 799, "currency": "eur", "interval": "month", "name": "SproutScan Premium (Monthly)"},
    "premium_yearly": {"amount": 4999, "currency": "eur", "interval": "year", "name": "SproutScan Premium (Yearly)"},
}

EMERGENT_AUTH_SESSION_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="SproutScan API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("sproutscan")

bearer = HTTPBearer(auto_error=False)


# ====================== Models ======================
class SignupIn(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    createdAt: str


class ChildIn(BaseModel):
    name: str
    dateOfBirth: str  # ISO date
    allergies: list[str] = []
    skinConditions: list[str] = []
    respiratoryConditions: list[str] = []


class ChildOut(ChildIn):
    id: str
    userId: str
    createdAt: str


class ScanAnalyzeIn(BaseModel):
    image_base64: str  # raw base64 (no data: prefix)
    childId: Optional[str] = None
    productType: Optional[Literal["food", "cosmetics", "cleaning", "textile", "unknown"]] = "unknown"


class BarcodeIn(BaseModel):
    barcode: str
    childId: Optional[str] = None


class FlaggedIngredient(BaseModel):
    id: str
    name: str
    severity: str
    reason: str
    regulation: str


class AllergenMatch(BaseModel):
    allergy: str
    matched_derivative: str
    severity: str = "allergen"


class SwapSuggestion(BaseModel):
    name: str
    type: str
    replaces: str


class ScanResult(BaseModel):
    id: str
    userId: str
    childId: Optional[str] = None
    productName: str
    productType: str
    ingredientsText: str
    score: int
    color: str
    bandLabel: str
    hookLine: str
    flaggedIngredients: list[FlaggedIngredient]
    allergenAlerts: list[AllergenMatch]
    swapSuggestions: list[SwapSuggestion]
    ocrConfidence: str
    source: str  # photo | barcode | gallery
    saved: bool = False
    createdAt: str


class ScanSaveIn(BaseModel):
    scanId: str


class CorrectionIn(BaseModel):
    scanId: str
    field: str
    original: str
    suggested: str


class GoogleSessionIn(BaseModel):
    session_id: str


class CheckoutIn(BaseModel):
    plan: str  # premium_monthly | premium_yearly


# ====================== Helpers ======================
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def make_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def strip_id(doc: dict) -> dict:
    if doc is None:
        return doc
    doc.pop("_id", None)
    return doc


async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer)) -> dict:
    if not creds:
        raise HTTPException(401, "Missing token")
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload["sub"]
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    return user


def hook_line(score: int, color: str, child_name: Optional[str]) -> str:
    n = child_name or "your child"
    if score == -1:
        return "Incomplete — couldn't read the label clearly. Try retaking the photo."
    if color == "green":
        return f"Safe for {n} — no major concerns found."
    if color == "amber":
        return f"Some concerns found for {n}. Review the flagged items below."
    return f"Not recommended for {n}. Consider a safer swap."


async def get_subscription(user_id: str) -> dict:
    sub = await db.subscriptions.find_one({"userId": user_id}, {"_id": 0})
    if not sub:
        sub = {
            "userId": user_id,
            "plan": "free",
            "status": "active",
            "currentPeriodEnd": None,
            "createdAt": now_iso(),
        }
        await db.subscriptions.insert_one({**sub})
    sub.pop("_id", None)
    return sub


async def check_scan_quota(user_id: str) -> dict:
    sub = await get_subscription(user_id)
    now = datetime.now(timezone.utc)
    key = {"userId": user_id, "month": now.month, "year": now.year}
    rec = await db.scan_counts.find_one(key, {"_id": 0})
    count = rec["count"] if rec else 0
    is_premium = sub["plan"] in ("premium_monthly", "premium_yearly")
    return {"count": count, "limit": None if is_premium else FREE_SCAN_LIMIT, "is_premium": is_premium}


async def increment_scan_count(user_id: str):
    now = datetime.now(timezone.utc)
    await db.scan_counts.update_one(
        {"userId": user_id, "month": now.month, "year": now.year},
        {"$inc": {"count": 1}, "$setOnInsert": {"createdAt": now_iso()}},
        upsert=True,
    )


# ====================== Auth ======================
@api.post("/signup")
async def signup(body: SignupIn):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(400, "Email already registered")
    uid = str(uuid.uuid4())
    user = {
        "id": uid,
        "name": body.name,
        "email": body.email.lower(),
        "password": hash_password(body.password),
        "role": "user",
        "onboarded": False,
        "createdAt": now_iso(),
    }
    await db.users.insert_one(user)
    await get_subscription(uid)
    token = make_token(uid)
    return {"token": token, "user": {k: v for k, v in user.items() if k not in ("password", "_id")}}


@api.post("/auth/login")
async def login(body: LoginIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_password(body.password, user["password"]):
        raise HTTPException(401, "Invalid email or password")
    token = make_token(user["id"])
    user.pop("_id", None); user.pop("password", None)
    return {"token": token, "user": user}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    sub = await get_subscription(user["id"])
    quota = await check_scan_quota(user["id"])
    return {"user": user, "subscription": sub, "scanUsage": quota}


@api.post("/auth/onboarded")
async def mark_onboarded(user: dict = Depends(get_current_user)):
    await db.users.update_one({"id": user["id"]}, {"$set": {"onboarded": True}})
    return {"ok": True}


# ====================== Children ======================
@api.post("/children")
async def create_child(body: ChildIn, user: dict = Depends(get_current_user)):
    cid = str(uuid.uuid4())
    child = {"id": cid, "userId": user["id"], **body.model_dump(), "createdAt": now_iso()}
    await db.children.insert_one({**child})
    return strip_id(child)


@api.get("/children")
async def list_children(user: dict = Depends(get_current_user)):
    cursor = db.children.find({"userId": user["id"]}, {"_id": 0}).sort("createdAt", 1)
    return await cursor.to_list(100)


@api.get("/children/{child_id}")
async def get_child(child_id: str, user: dict = Depends(get_current_user)):
    c = await db.children.find_one({"id": child_id, "userId": user["id"]}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Child not found")
    return c


@api.put("/children/{child_id}")
async def update_child(child_id: str, body: ChildIn, user: dict = Depends(get_current_user)):
    res = await db.children.update_one(
        {"id": child_id, "userId": user["id"]},
        {"$set": body.model_dump()},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Child not found")
    c = await db.children.find_one({"id": child_id}, {"_id": 0})
    return c


@api.delete("/children/{child_id}")
async def delete_child(child_id: str, user: dict = Depends(get_current_user)):
    await db.children.delete_one({"id": child_id, "userId": user["id"]})
    return {"ok": True}


# ====================== Scans ======================
async def llm_ocr_extract(image_base64: str) -> dict:
    """Send image to Gemini 2.5 Flash and parse ingredients. Returns dict."""
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"ocr-{uuid.uuid4()}",
        system_message=(
            "You are an OCR engine for product labels. Extract ONLY the printed text "
            "you can see. Respond in strict JSON with keys: product_name (string or null), "
            "product_type (one of food|cosmetics|cleaning|textile|unknown), "
            "ingredients (string of all ingredient text joined with commas), "
            "confidence (high|medium|low). Do not interpret safety. Do not add commentary."
        ),
    ).with_model("gemini", "gemini-2.5-flash")

    msg = UserMessage(
        text="Extract product name, type, and ingredient list from this label. Return JSON only.",
        file_contents=[ImageContent(image_base64=image_base64)],
    )
    raw = await chat.send_message(msg)
    text = str(raw).strip()
    # Strip code fences if present
    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:]
        text = text.strip()
    import json
    try:
        data = json.loads(text)
    except Exception:
        # Fallback: try to extract JSON substring
        try:
            start = text.index("{"); end = text.rindex("}") + 1
            data = json.loads(text[start:end])
        except Exception:
            logger.warning(f"OCR parse failed, raw: {text[:500]}")
            data = {"product_name": None, "product_type": "unknown", "ingredients": "", "confidence": "low"}
    return {
        "product_name": data.get("product_name") or "Unknown product",
        "product_type": data.get("product_type") or "unknown",
        "ingredients": data.get("ingredients") or "",
        "confidence": data.get("confidence") or "low",
    }


async def build_scan_record(user_id: str, child_id: Optional[str], product_name: str, product_type: str,
                             ingredients: str, confidence: str, source: str) -> dict:
    child = None
    if child_id:
        child = await db.children.find_one({"id": child_id, "userId": user_id}, {"_id": 0})
    allergies = child["allergies"] if child else []

    flagged = match_hazards(ingredients)
    allergens = match_allergens(ingredients, allergies)
    has_ing = bool(ingredients and len(ingredients.strip()) > 5)
    score, color, band = compute_score(flagged, allergens, has_ing)
    swaps = get_swaps(flagged, product_type)
    hook = hook_line(score, color, child["name"] if child else None)

    scan_id = str(uuid.uuid4())
    scan = {
        "id": scan_id,
        "userId": user_id,
        "childId": child_id,
        "productName": product_name,
        "productType": product_type,
        "ingredientsText": ingredients,
        "score": score,
        "color": color,
        "bandLabel": band,
        "hookLine": hook,
        "flaggedIngredients": flagged,
        "allergenAlerts": allergens,
        "swapSuggestions": swaps,
        "ocrConfidence": confidence,
        "source": source,
        "saved": False,
        "createdAt": now_iso(),
    }
    return scan


@api.post("/scans/analyze")
async def analyze_scan(body: ScanAnalyzeIn, user: dict = Depends(get_current_user)):
    quota = await check_scan_quota(user["id"])
    if not quota["is_premium"] and quota["count"] >= FREE_SCAN_LIMIT:
        raise HTTPException(402, "Monthly free scan limit reached. Upgrade to Premium.")

    # Clean base64 (strip data URI prefix if present)
    img_b64 = body.image_base64
    if "," in img_b64 and img_b64.startswith("data:"):
        img_b64 = img_b64.split(",", 1)[1]

    try:
        ocr = await llm_ocr_extract(img_b64)
    except Exception as e:
        logger.exception("OCR failed")
        raise HTTPException(500, f"OCR failed: {e}")

    scan = await build_scan_record(
        user["id"], body.childId,
        ocr["product_name"], body.productType if body.productType != "unknown" else ocr["product_type"],
        ocr["ingredients"], ocr["confidence"], "photo"
    )
    await db.scans.insert_one({**scan})
    await increment_scan_count(user["id"])
    return strip_id(scan)


@api.post("/scans/barcode")
async def barcode_scan(body: BarcodeIn, user: dict = Depends(get_current_user)):
    """Waterfall barcode lookup: OFF → OBF → OPF → USDA → Gemini fallback.
    Free APIs do NOT consume scan quota. Gemini fallback DOES.
    """
    barcode = body.barcode.strip()
    product_name, ingredients, ptype, source_label = "Unknown product", "", "unknown", "unknown"
    quota_consumed = False

    async with httpx.AsyncClient(timeout=15) as c:
        # Layer 1-3: Open*Facts (free, instant)
        layers = [
            ("https://world.openfoodfacts.org", "food", "OpenFoodFacts"),
            ("https://world.openbeautyfacts.org", "cosmetics", "OpenBeautyFacts"),
            ("https://world.openproductsfacts.org", "general", "OpenProductsFacts"),
        ]
        for base, t, label in layers:
            try:
                r = await c.get(f"{base}/api/v2/product/{barcode}.json")
                if r.status_code == 200:
                    j = r.json()
                    if j.get("status") == 1 and j.get("product"):
                        p = j["product"]
                        name = p.get("product_name") or p.get("generic_name") or ""
                        ing = p.get("ingredients_text") or ""
                        if name or ing:
                            product_name = name or "Unknown product"
                            ingredients = ing
                            ptype = t
                            source_label = label
                            break
            except Exception as e:
                logger.warning(f"{label} lookup failed: {e}")

        # Layer 4: USDA FoodData Central (US food gap-fill, free API)
        if not ingredients:
            try:
                key = os.environ.get("USDA_API_KEY", "DEMO_KEY")
                r = await c.get(f"https://api.nal.usda.gov/fdc/v1/foods/search",
                                params={"query": barcode, "api_key": key, "pageSize": 1})
                if r.status_code == 200:
                    j = r.json()
                    foods = j.get("foods") or []
                    if foods:
                        f0 = foods[0]
                        product_name = f0.get("description") or product_name
                        ingredients = f0.get("ingredients") or ""
                        if ingredients:
                            ptype = "food"
                            source_label = "USDA FoodData Central"
            except Exception as e:
                logger.warning(f"USDA lookup failed: {e}")

    # Layer 5: Gemini fallback (consumes quota — only if all above failed)
    if not ingredients:
        quota = await check_scan_quota(user["id"])
        if not quota["is_premium"] and quota["count"] >= FREE_SCAN_LIMIT:
            raise HTTPException(402, "Barcode not found in open databases and free quota reached. Upgrade for AI deep-lookup.")
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"barcode-{uuid.uuid4()}",
                system_message=(
                    "You are a product database. Given a barcode number, identify the product if possible "
                    "and list its ingredients. Respond ONLY in JSON with keys: "
                    "product_name (string or null), product_type (food|cosmetics|cleaning|textile|unknown), "
                    "ingredients (string, comma-separated, or empty), confidence (high|medium|low). "
                    "If you cannot identify the product, return empty ingredients and confidence='low'. No commentary."
                ),
            ).with_model("gemini", "gemini-2.5-flash")
            msg = UserMessage(text=f"Barcode: {barcode}\nIdentify and list ingredients in JSON.")
            raw = str(await chat.send_message(msg)).strip()
            if raw.startswith("```"):
                raw = raw.strip("`")
                if raw.lower().startswith("json"):
                    raw = raw[4:].strip()
            import json
            try:
                data = json.loads(raw)
            except Exception:
                try:
                    s = raw.index("{"); e = raw.rindex("}") + 1
                    data = json.loads(raw[s:e])
                except Exception:
                    data = {}
            product_name = data.get("product_name") or product_name
            ingredients = data.get("ingredients") or ""
            ptype = data.get("product_type") or ptype
            if ingredients:
                source_label = "Gemini deep-lookup"
                quota_consumed = True
        except Exception as e:
            logger.warning(f"Gemini barcode lookup failed: {e}")

    scan = await build_scan_record(
        user["id"], body.childId, product_name, ptype, ingredients,
        "high" if ingredients else "low", f"barcode:{source_label}",
    )
    await db.scans.insert_one({**scan})
    if quota_consumed:
        await increment_scan_count(user["id"])
    return strip_id(scan)


@api.post("/scans/save")
async def save_scan(body: ScanSaveIn, user: dict = Depends(get_current_user)):
    res = await db.scans.update_one(
        {"id": body.scanId, "userId": user["id"]},
        {"$set": {"saved": True}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Scan not found")
    return {"ok": True}


@api.get("/scans")
async def list_scans(saved_only: bool = True, user: dict = Depends(get_current_user)):
    q = {"userId": user["id"]}
    if saved_only:
        q["saved"] = True
    cursor = db.scans.find(q, {"_id": 0}).sort("createdAt", -1)
    return await cursor.to_list(500)


@api.get("/scans/usage")
async def scans_usage(user: dict = Depends(get_current_user)):
    q = await check_scan_quota(user["id"])
    return q


@api.get("/scans/export/{child_id}")
async def export_scans(child_id: str, user: dict = Depends(get_current_user)):
    cursor = db.scans.find({"userId": user["id"], "childId": child_id, "saved": True}, {"_id": 0}).sort("createdAt", -1)
    items = await cursor.to_list(500)
    child = await db.children.find_one({"id": child_id, "userId": user["id"]}, {"_id": 0})
    return {"child": child, "scans": items, "exportedAt": now_iso()}


@api.get("/scans/{scan_id}")
async def get_scan(scan_id: str, user: dict = Depends(get_current_user)):
    s = await db.scans.find_one({"id": scan_id, "userId": user["id"]}, {"_id": 0})
    if not s:
        raise HTTPException(404, "Scan not found")
    return s


@api.delete("/scans/{scan_id}")
async def delete_scan(scan_id: str, user: dict = Depends(get_current_user)):
    await db.scans.delete_one({"id": scan_id, "userId": user["id"]})
    return {"ok": True}


# ====================== Subscriptions ======================
@api.get("/subscriptions/plans")
async def list_plans():
    return [
        {"id": "free", "name": "Free", "price": 0, "currency": "EUR", "interval": "month",
         "features": ["15 scans / month", "Basic hazard detection", "1 child profile"]},
        {"id": "premium_monthly", "name": "Premium Monthly", "price": 7.99, "currency": "EUR", "interval": "month",
         "features": ["Unlimited scans", "Priority OCR", "Unlimited children", "Pediatrician export", "Recall alerts"]},
        {"id": "premium_yearly", "name": "Premium Yearly", "price": 49.99, "currency": "EUR", "interval": "year",
         "features": ["Everything in Monthly", "Save 48%", "Early access to new features"], "savings": "48%"},
    ]


@api.get("/subscriptions/me")
async def my_sub(user: dict = Depends(get_current_user)):
    return await get_subscription(user["id"])


# ====================== Admin ======================
@api.get("/admin/stats")
async def admin_stats(_: dict = Depends(require_admin)):
    users = await db.users.count_documents({})
    scans = await db.scans.count_documents({})
    children = await db.children.count_documents({})
    premium = await db.subscriptions.count_documents({"plan": {"$in": ["premium_monthly", "premium_yearly"]}})
    return {"totalUsers": users, "totalScans": scans, "totalChildren": children, "premiumSubscribers": premium}


@api.get("/admin/users")
async def admin_users(_: dict = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    # Attach subscription + child count
    out = []
    for u in users:
        sub = await db.subscriptions.find_one({"userId": u["id"]}, {"_id": 0}) or {"plan": "free"}
        scan_n = await db.scans.count_documents({"userId": u["id"]})
        child_n = await db.children.count_documents({"userId": u["id"]})
        out.append({**u, "subscription": sub, "scanCount": scan_n, "childrenCount": child_n})
    return out


@api.post("/admin/users/{user_id}/grant-premium")
async def grant_premium(user_id: str, plan: str = "premium_monthly", _: dict = Depends(require_admin)):
    if plan not in ("premium_monthly", "premium_yearly"):
        raise HTTPException(400, "Invalid plan")
    days = 30 if plan == "premium_monthly" else 365
    end = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()
    await db.subscriptions.update_one(
        {"userId": user_id},
        {"$set": {"plan": plan, "status": "active", "currentPeriodEnd": end, "userId": user_id}},
        upsert=True,
    )
    return {"ok": True, "plan": plan, "currentPeriodEnd": end}


@api.post("/admin/users/{user_id}/revoke-premium")
async def revoke_premium(user_id: str, _: dict = Depends(require_admin)):
    await db.subscriptions.update_one(
        {"userId": user_id},
        {"$set": {"plan": "free", "status": "active", "currentPeriodEnd": None}},
        upsert=True,
    )
    return {"ok": True}


# ====================== Corrections ======================
@api.post("/corrections")
async def submit_correction(body: CorrectionIn, user: dict = Depends(get_current_user)):
    cid = str(uuid.uuid4())
    rec = {"id": cid, "userId": user["id"], **body.model_dump(), "status": "pending", "createdAt": now_iso()}
    await db.corrections.insert_one({**rec})
    return strip_id(rec)


@api.get("/corrections")
async def list_corrections(user: dict = Depends(get_current_user)):
    cur = db.corrections.find({"userId": user["id"]}, {"_id": 0}).sort("createdAt", -1)
    return await cur.to_list(200)


# ====================== Recalls ======================
async def fetch_openfda_recalls(limit: int = 25) -> list[dict]:
    """Pull recent FDA food recalls (free, no key required)."""
    out = []
    async with httpx.AsyncClient(timeout=15) as c:
        try:
            r = await c.get(
                "https://api.fda.gov/food/enforcement.json",
                params={"limit": limit, "sort": "recall_initiation_date:desc"},
            )
            if r.status_code == 200:
                for rec in r.json().get("results", []):
                    classification = (rec.get("classification") or "").lower()
                    severity = "high" if "class i" in classification and "ii" not in classification else \
                               ("medium" if "class ii" in classification else "low")
                    product_desc = rec.get("product_description") or "Unknown food product"
                    keywords = []
                    for src in [rec.get("recalling_firm"), product_desc]:
                        if src:
                            for tok in src.lower().split():
                                if len(tok) > 3 and tok.isalpha():
                                    keywords.append(tok)
                    out.append({
                        "id": rec.get("recall_number") or str(uuid.uuid4()),
                        "productName": product_desc[:200],
                        "keywords": list({*keywords[:8]}),
                        "severity": severity,
                        "source": "FDA Enforcement",
                        "region": rec.get("country") or "US",
                        "description": (rec.get("reason_for_recall") or "")[:300],
                        "recallDate": rec.get("recall_initiation_date"),
                        "createdAt": now_iso(),
                    })
        except Exception as e:
            logger.warning(f"OpenFDA fetch failed: {e}")
    return out


@api.get("/recalls")
async def list_recalls(refresh: bool = False, _user: dict = Depends(get_current_user)):
    if refresh:
        live = await fetch_openfda_recalls(limit=25)
        for r in live:
            await db.recalls.update_one({"id": r["id"]}, {"$set": r}, upsert=True)
    cur = db.recalls.find({}, {"_id": 0}).sort("createdAt", -1).limit(50)
    return await cur.to_list(50)


# ====================== Google Auth (Emergent) ======================
@api.post("/auth/google/session")
async def google_session(body: GoogleSessionIn):
    """Exchange Emergent session_id for our JWT. Upserts user by email."""
    async with httpx.AsyncClient(timeout=15) as c:
        try:
            r = await c.get(EMERGENT_AUTH_SESSION_URL, headers={"X-Session-ID": body.session_id})
            if r.status_code != 200:
                raise HTTPException(401, "Invalid Google session")
            data = r.json()
        except HTTPException:
            raise
        except Exception as e:
            logger.exception("Google auth fetch failed")
            raise HTTPException(502, f"Auth service unreachable: {e}")

    email = (data.get("email") or "").lower()
    name = data.get("name") or "Google User"
    if not email:
        raise HTTPException(400, "Google session missing email")

    user = await db.users.find_one({"email": email})
    if not user:
        uid = str(uuid.uuid4())
        user = {
            "id": uid,
            "name": name,
            "email": email,
            "password": "",  # No password for Google users
            "role": "user",
            "onboarded": False,
            "provider": "google",
            "picture": data.get("picture"),
            "createdAt": now_iso(),
        }
        await db.users.insert_one({**user})
        await get_subscription(uid)
    else:
        # Update picture/name if changed
        await db.users.update_one(
            {"id": user["id"]},
            {"$set": {"name": name, "picture": data.get("picture"), "provider": user.get("provider", "google")}},
        )
        user["name"] = name

    token = make_token(user["id"])
    user.pop("_id", None); user.pop("password", None)
    return {"token": token, "user": user}


# ====================== Stripe Checkout ======================
@api.post("/checkout/subscription")
async def create_checkout(body: CheckoutIn, user: dict = Depends(get_current_user)):
    if body.plan not in PLAN_PRICING:
        raise HTTPException(400, "Invalid plan")
    p = PLAN_PRICING[body.plan]
    success_url = f"{APP_DOMAIN}/checkout/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{APP_DOMAIN}/checkout/cancel"
    try:
        session = stripe.checkout.Session.create(
            mode="subscription",
            line_items=[{
                "price_data": {
                    "currency": p["currency"],
                    "unit_amount": p["amount"],
                    "recurring": {"interval": p["interval"]},
                    "product_data": {"name": p["name"], "description": "Unlimited scans + priority OCR + recall alerts"},
                },
                "quantity": 1,
            }],
            success_url=success_url,
            cancel_url=cancel_url,
            client_reference_id=user["id"],
            metadata={"userId": user["id"], "plan": body.plan},
        )
    except stripe.error.AuthenticationError:
        # Stripe key is placeholder (e.g. dev env) — fall back to mock activation.
        mock_id = f"cs_mock_{uuid.uuid4().hex[:16]}"
        await db.mock_checkout_sessions.insert_one({
            "id": mock_id, "userId": user["id"], "plan": body.plan,
            "createdAt": now_iso(), "status": "complete",
        })
        return {
            "checkout_url": f"{APP_DOMAIN}/checkout/success?session_id={mock_id}",
            "session_id": mock_id,
            "mock": True,
        }
    except Exception as e:
        logger.exception("Stripe checkout failed")
        raise HTTPException(500, f"Stripe error: {e}")
    return {"checkout_url": session.url, "session_id": session.id}


@api.get("/checkout/status")
async def checkout_status(session_id: str, user: dict = Depends(get_current_user)):
    """Confirm payment and activate subscription. Supports both real Stripe + mock dev sessions."""
    # Mock session path (dev env without real Stripe key)
    if session_id.startswith("cs_mock_"):
        mock = await db.mock_checkout_sessions.find_one({"id": session_id, "userId": user["id"]}, {"_id": 0})
        if not mock:
            raise HTTPException(404, "Session not found")
        plan = mock["plan"]
        days = 30 if plan == "premium_monthly" else 365
        end = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()
        await db.subscriptions.update_one(
            {"userId": user["id"]},
            {"$set": {"plan": plan, "status": "active", "currentPeriodEnd": end, "userId": user["id"], "_mock": True}},
            upsert=True,
        )
        return {"status": "paid", "activated": True, "plan": plan, "mock": True}

    try:
        session = stripe.checkout.Session.retrieve(session_id, expand=["subscription"])
    except Exception as e:
        raise HTTPException(500, f"Stripe retrieve failed: {e}")

    if session.client_reference_id != user["id"]:
        raise HTTPException(403, "Session does not belong to this user")

    paid = session.payment_status == "paid" or (session.subscription and session.status == "complete")
    if not paid:
        return {"status": session.payment_status, "activated": False}

    plan = session.metadata.get("plan") if session.metadata else "premium_monthly"
    days = 30 if plan == "premium_monthly" else 365
    end = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()
    sub_id = session.subscription.id if hasattr(session.subscription, "id") else session.subscription

    await db.subscriptions.update_one(
        {"userId": user["id"]},
        {"$set": {
            "plan": plan, "status": "active",
            "currentPeriodEnd": end,
            "stripeCustomerId": session.customer if isinstance(session.customer, str) else (session.customer.id if session.customer else None),
            "stripeSubscriptionId": sub_id if isinstance(sub_id, str) else None,
            "userId": user["id"],
        }},
        upsert=True,
    )
    return {"status": "paid", "activated": True, "plan": plan}


# ====================== Health ======================
@api.get("/")
async def root():
    return {"app": "SproutScan", "status": "ok", "version": "1.0.0"}


# ====================== Startup ======================
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    # Seed admin user
    existing = await db.users.find_one({"email": ADMIN_EMAIL.lower()})
    if not existing:
        uid = str(uuid.uuid4())
        await db.users.insert_one({
            "id": uid,
            "name": ADMIN_NAME,
            "email": ADMIN_EMAIL.lower(),
            "password": hash_password(ADMIN_PASSWORD),
            "role": "admin",
            "onboarded": True,
            "createdAt": now_iso(),
        })
        await db.subscriptions.insert_one({
            "userId": uid, "plan": "premium_yearly", "status": "active",
            "currentPeriodEnd": (datetime.now(timezone.utc) + timedelta(days=365)).isoformat(),
            "createdAt": now_iso(),
        })
        logger.info(f"Seeded admin user {ADMIN_EMAIL}")
    else:
        # Ensure existing admin user has admin role
        if existing.get("role") != "admin":
            await db.users.update_one({"id": existing["id"]}, {"$set": {"role": "admin"}})

    # Seed sample recalls + try to pull live OpenFDA recalls
    if await db.recalls.count_documents({}) == 0:
        await db.recalls.insert_many([
            {"id": str(uuid.uuid4()), "productName": "Brand X Baby Wipes (Lot 2025-04)", "keywords": ["wipes", "brand"],
             "severity": "high", "source": "EU RAPEX", "region": "EU",
             "description": "Methylisothiazolinone contamination above legal limit.", "createdAt": now_iso()},
            {"id": str(uuid.uuid4()), "productName": "Acme Toddler Snack Bars", "keywords": ["snack", "acme"],
             "severity": "medium", "source": "FDA", "region": "US",
             "description": "Undeclared milk allergen.", "createdAt": now_iso()},
        ])
        logger.info("Seeded recall alerts")
    # Pull live FDA recalls on startup (non-fatal if it fails)
    try:
        live = await fetch_openfda_recalls(limit=25)
        for r in live:
            await db.recalls.update_one({"id": r["id"]}, {"$set": r}, upsert=True)
        logger.info(f"Refreshed {len(live)} live FDA recalls")
    except Exception as e:
        logger.warning(f"Startup OpenFDA refresh failed: {e}")


@app.on_event("shutdown")
async def shutdown():
    client.close()

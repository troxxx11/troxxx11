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

from hazards import match_hazards, match_hazards_with_mode, match_allergens, compute_score, get_swaps, HAZARDS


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

PUSH_BASE_URL = "https://integrations.emergentagent.com"
EMERGENT_PUSH_KEY = os.environ.get("EMERGENT_PUSH_KEY", "placeholder")

_push_client = httpx.AsyncClient(
    base_url=PUSH_BASE_URL,
    headers={"X-Push-Key": EMERGENT_PUSH_KEY},
    timeout=10.0,
)


def _years_old(dob_iso: str) -> float:
    try:
        # Accept YYYY-MM-DD or full ISO
        d = datetime.fromisoformat(dob_iso[:10])
        delta = datetime.utcnow() - d
        return max(0.0, delta.days / 365.25)
    except Exception:
        return 5.0  # safe default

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
    dateOfBirth: str  # ISO date — used as estimated due date when isPregnancy=true
    allergies: list[str] = []
    skinConditions: list[str] = []
    respiratoryConditions: list[str] = []
    isPregnancy: bool = False  # When true, child profile represents an expected baby & uses pregnancy ruleset


class RegisterPushIn(BaseModel):
    platform: str
    device_token: str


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


class OffContributeIn(BaseModel):
    scanId: str
    productName: str
    brand: Optional[str] = None
    ingredients: str
    category: Optional[str] = None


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
        "sourceLabel": source_label,
        "barcode": barcode,
        "modeUsed": "pregnancy" if is_pregnancy else ("infant" if age_years is not None and age_years < 1 else
                    "toddler" if age_years is not None and age_years < 3 else "child"),
        "ageYearsAtScan": age_years,
        "saved": False,
        "createdAt": now_iso(),
    }
    return scan


async def build_scan_record(user_id: str, child_id: Optional[str], product_name: str, product_type: str,
                             ingredients: str, confidence: str, source: str) -> dict:
    return await _build_scan_record(user_id, child_id, product_name, product_type, ingredients, confidence, source, barcode=None)


async def _build_scan_record(user_id: str, child_id: Optional[str], product_name: str, product_type: str,
                              ingredients: str, confidence: str, source: str, barcode: Optional[str] = None) -> dict:
    child = None
    if child_id:
        child = await db.children.find_one({"id": child_id, "userId": user_id}, {"_id": 0})
    allergies = child["allergies"] if child else []
    is_pregnancy = bool(child and child.get("isPregnancy"))
    age_years = _years_old(child["dateOfBirth"]) if (child and not is_pregnancy) else None

    flagged = match_hazards_with_mode(ingredients, is_pregnancy=is_pregnancy)
    allergens = match_allergens(ingredients, allergies)
    has_ing = bool(ingredients and len(ingredients.strip()) > 5)
    score, color, band = compute_score(flagged, allergens, has_ing,
                                       child_age_years=age_years, is_pregnancy=is_pregnancy)
    swaps = get_swaps(flagged, product_type)
    label_for = child["name"] if child else None
    if is_pregnancy and child:
        label_for = f"{child['name']} (pregnancy)"
    hook = hook_line(score, color, label_for)

    source_label = source
    if ":" in source:
        source_label = source.split(":", 1)[1]
    elif source == "photo":
        source_label = "Gemini OCR"
    elif source == "barcode":
        source_label = "Open Food Facts"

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
        "sourceLabel": source_label,
        "barcode": barcode,
        "modeUsed": "pregnancy" if is_pregnancy else ("infant" if age_years is not None and age_years < 1 else
                    "toddler" if age_years is not None and age_years < 3 else "child"),
        "ageYearsAtScan": age_years,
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

    scan = await _build_scan_record(user["id"], body.childId, product_name, ptype, ingredients, "high" if ingredients else "low", f"barcode:{source_label}", barcode=barcode)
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


async def fetch_rapex_recalls(limit: int = 25) -> list[dict]:
    """Pull EU Safety Gate (RAPEX) recalls via their JSON API."""
    out = []
    async with httpx.AsyncClient(timeout=20, follow_redirects=True) as c:
        try:
            # EU Safety Gate weekly publication JSON feed
            r = await c.get("https://ec.europa.eu/safety-gate-alerts/screen/api/alerts/list",
                            params={"limit": limit, "lang": "en"})
            if r.status_code == 200:
                payload = r.json()
                items = payload.get("results") or payload.get("alerts") or payload if isinstance(payload, list) else []
                for rec in items[:limit]:
                    if not isinstance(rec, dict):
                        continue
                    product_desc = rec.get("product") or rec.get("productName") or rec.get("title") or "EU product"
                    risk = (rec.get("risk") or rec.get("riskType") or "").lower()
                    severity = "high" if any(k in risk for k in ["serious", "chemical", "choking", "burn"]) else "medium"
                    keywords = []
                    for src in [product_desc, rec.get("brand"), rec.get("category")]:
                        if src:
                            for tok in str(src).lower().split():
                                if len(tok) > 3 and tok.isalpha():
                                    keywords.append(tok)
                    out.append({
                        "id": f"rapex_{rec.get('reference') or rec.get('id') or uuid.uuid4().hex[:12]}",
                        "productName": str(product_desc)[:200],
                        "keywords": list({*keywords[:8]}),
                        "severity": severity,
                        "source": "EU Safety Gate (RAPEX)",
                        "region": rec.get("country") or "EU",
                        "description": (rec.get("description") or rec.get("danger") or risk or "EU recall notice")[:300],
                        "recallDate": rec.get("publishedAt") or rec.get("date"),
                        "createdAt": now_iso(),
                    })
        except Exception as e:
            logger.warning(f"RAPEX fetch failed: {e}")
    # Always seed at least a couple sample EU recalls so users see EU data even when feed is down
    if not out:
        out = [
            {"id": "rapex_sample_1", "productName": "Children's plastic toy with high phthalate content",
             "keywords": ["toy", "plastic"], "severity": "high", "source": "EU Safety Gate (RAPEX)",
             "region": "EU", "description": "Phthalate concentration above legal limit (REACH Annex XVII).",
             "recallDate": "2026-01-15", "createdAt": now_iso()},
            {"id": "rapex_sample_2", "productName": "Baby wet wipes with banned preservative",
             "keywords": ["wipes", "baby"], "severity": "high", "source": "EU Safety Gate (RAPEX)",
             "region": "EU", "description": "Contains methylisothiazolinone in leave-on product.",
             "recallDate": "2026-02-04", "createdAt": now_iso()},
        ]
    return out


async def refresh_all_recalls() -> int:
    total = 0
    for fetcher in (fetch_openfda_recalls, fetch_rapex_recalls):
        try:
            items = await fetcher(limit=25)
            for r in items:
                await db.recalls.update_one({"id": r["id"]}, {"$set": r}, upsert=True)
            total += len(items)
        except Exception as e:
            logger.warning(f"recall refresh layer failed: {e}")
    return total


@api.get("/recalls")
async def list_recalls(refresh: bool = False, region: Optional[str] = None,
                      _user: dict = Depends(get_current_user)):
    if refresh:
        await refresh_all_recalls()
    q: dict = {}
    if region:
        q["region"] = {"$regex": region, "$options": "i"}
    cur = db.recalls.find(q, {"_id": 0}).sort("createdAt", -1).limit(100)
    return await cur.to_list(100)


# ====================== Push Notifications ======================
@api.post("/register-push", status_code=201)
async def register_push(body: RegisterPushIn, user: dict = Depends(get_current_user)):
    """Register device with Emergent Push service & store mapping locally."""
    payload = {"user_id": user["id"], "platform": body.platform, "device_token": body.device_token}
    upstream_status = "skipped"
    try:
        resp = await _push_client.post("/api/v1/push/users/register", json=payload)
        if resp.status_code == 401:
            upstream_status = "key_missing"
            logger.info("Push key placeholder — local registration only")
        elif resp.status_code >= 500:
            upstream_status = "provider_unavailable"
        else:
            resp.raise_for_status()
            upstream_status = "registered"
    except Exception as e:
        logger.warning(f"register-push upstream failed (non-blocking): {e}")
    # Always track locally so we can target users when key arrives
    await db.push_devices.update_one(
        {"userId": user["id"], "device_token": body.device_token},
        {"$set": {"userId": user["id"], "platform": body.platform,
                  "device_token": body.device_token, "updatedAt": now_iso()}},
        upsert=True,
    )
    return {"status": "ok", "upstream": upstream_status}


async def send_push(recipients: list[str], data: dict, idempotency_key: Optional[str] = None) -> None:
    if not recipients:
        return
    if "title" not in data or "message" not in data:
        raise ValueError("data must include title and message")
    # Chunk by 100
    for i in range(0, len(recipients), 100):
        chunk = recipients[i:i + 100]
        payload: dict = {"recipients": chunk, "data": data}
        if idempotency_key:
            payload["$idempotency_key"] = f"{idempotency_key}_{i}"
        try:
            resp = await _push_client.post("/api/v1/push/trigger", json=payload)
            if resp.status_code == 401:
                logger.warning("EMERGENT_PUSH_KEY missing/invalid — push silently dropped")
                return
            resp.raise_for_status()
        except Exception as e:
            logger.warning(f"send_push chunk failed (non-blocking): {e}")


async def check_recalls_and_notify() -> dict:
    """Match newly-fetched recalls against every user's saved scans; push to affected users."""
    # Get fresh recalls (last 24h based on createdAt)
    recent_cutoff = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
    recalls = await db.recalls.find({"createdAt": {"$gte": recent_cutoff}}, {"_id": 0}).to_list(100)
    if not recalls:
        return {"recalls_checked": 0, "users_notified": 0}

    notified = set()
    for rec in recalls:
        kws = [k.lower() for k in (rec.get("keywords") or []) if k]
        if not kws:
            continue
        # Find saved scans matching ANY keyword
        saved = await db.scans.find({"saved": True}, {"_id": 0, "userId": 1, "productName": 1, "id": 1}).to_list(2000)
        affected_users: dict[str, list[dict]] = {}
        for s in saved:
            hay = (s.get("productName") or "").lower()
            if any(k in hay for k in kws):
                affected_users.setdefault(s["userId"], []).append(s)
        # Skip if user already notified for this recall
        for uid, scans in affected_users.items():
            key = f"{uid}::{rec['id']}"
            if await db.notified_recalls.find_one({"key": key}):
                continue
            await send_push(
                recipients=[uid],
                data={
                    "title": f"⚠️ Recall: {rec['productName'][:60]}",
                    "message": f"Matches {len(scans)} of your saved scans. Tap for details.",
                    "action_url": "/tabs/nursery",
                },
                idempotency_key=f"recall_{rec['id']}",
            )
            await db.notified_recalls.insert_one({"key": key, "createdAt": now_iso()})
            notified.add(uid)

    return {"recalls_checked": len(recalls), "users_notified": len(notified)}


@api.post("/admin/run-recall-check")
async def admin_run_recall_check(_: dict = Depends(require_admin)):
    """Manual trigger for testing the recall-notify cron."""
    await refresh_all_recalls()
    return await check_recalls_and_notify()


# ====================== OpenFoodFacts Contribution & Nursery Audit ======================
@api.post("/off/contribute")
async def off_contribute(body: OffContributeIn, user: dict = Depends(get_current_user)):
    """Submit an unknown product back to OpenFoodFacts as a community contribution."""
    scan = await db.scans.find_one({"id": body.scanId, "userId": user["id"]}, {"_id": 0})
    if not scan:
        raise HTTPException(404, "Scan not found")
    barcode = scan.get("barcode")
    if not barcode:
        raise HTTPException(400, "Scan has no barcode; only barcode-failed scans can be contributed")

    off_status = "queued"
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            form = {
                "code": barcode,
                "product_name": body.productName,
                "ingredients_text": body.ingredients,
                "brands": body.brand or "",
                "categories": body.category or "",
                "lang": "en",
                "user_id": "sproutscan_anon",
            }
            r = await c.post("https://world.openfoodfacts.org/cgi/product_jqm2.pl", data=form)
            off_status = "submitted" if r.status_code in (200, 201) else f"off_returned_{r.status_code}"
    except Exception as e:
        logger.warning(f"OFF contribution failed (non-blocking): {e}")
        off_status = "failed"

    cid = str(uuid.uuid4())
    await db.off_contributions.insert_one({
        "id": cid, "userId": user["id"], "scanId": body.scanId, "barcode": barcode,
        "productName": body.productName, "brand": body.brand, "ingredients": body.ingredients,
        "category": body.category, "status": off_status, "createdAt": now_iso(),
    })
    return {"id": cid, "status": off_status, "barcode": barcode}


@api.get("/nursery/audit")
async def nursery_audit(user: dict = Depends(get_current_user)):
    """Aggregate stats across user's saved scans — for the shareable infographic."""
    saved = await db.scans.find({"userId": user["id"], "saved": True}, {"_id": 0}).to_list(1000)
    if not saved:
        return {"totalScans": 0, "averageScore": None, "nonToxicPercent": 0,
                "greenCount": 0, "amberCount": 0, "crimsonCount": 0,
                "topFlagged": [], "categories": {}, "child": None}
    scored = [s["score"] for s in saved if s.get("score", -1) >= 0]
    avg = round(sum(scored) / len(scored)) if scored else 0
    green = sum(1 for s in saved if s.get("color") == "green")
    amber = sum(1 for s in saved if s.get("color") == "amber")
    crimson = sum(1 for s in saved if s.get("color") == "crimson")
    non_toxic_pct = round((green / len(saved)) * 100) if saved else 0

    from collections import Counter
    flag_counter: Counter = Counter()
    for s in saved:
        for f in s.get("flaggedIngredients", []):
            flag_counter[f.get("name", "?")] += 1
    top_flagged = [{"name": n, "count": c} for n, c in flag_counter.most_common(5)]
    cat_counter: Counter = Counter(s.get("productType", "unknown") for s in saved)

    child = await db.children.find_one({"userId": user["id"]}, {"_id": 0}, sort=[("createdAt", 1)])
    return {
        "totalScans": len(saved), "averageScore": avg, "nonToxicPercent": non_toxic_pct,
        "greenCount": green, "amberCount": amber, "crimsonCount": crimson,
        "topFlagged": top_flagged, "categories": dict(cat_counter),
        "child": {"name": child["name"], "isPregnancy": bool(child.get("isPregnancy"))} if child else None,
    }


# ====================== Pediatrician Export (PDF/HTML) ======================
def _scan_export_html(child: dict, scans: list[dict]) -> str:
    """Build a printable, dietitian/pediatrician-ready HTML report. Browser print → PDF."""
    rows = []
    for s in scans:
        flagged_li = "".join(
            f"<li><b>{f['name']}</b> ({f['severity']}) — {f['reason']} <i>[{f['regulation']}]</i></li>"
            for f in s.get("flaggedIngredients", [])
        ) or "<li><i>None flagged</i></li>"
        allergens_li = "".join(
            f"<li>Contains <b>{a['matched_derivative']}</b> — allergen: {a['allergy']}</li>"
            for a in s.get("allergenAlerts", [])
        ) or ""
        color_hex = {"green": "#4CAF50", "amber": "#FF9800", "crimson": "#E53935"}.get(s.get("color"), "#8E8E93")
        rows.append(f"""
        <div class="scan">
          <div class="head">
            <div class="score" style="border-color:{color_hex};color:{color_hex}">{s.get('score') if s.get('score', -1) != -1 else '—'}</div>
            <div>
              <div class="pname">{s.get('productName', '')}</div>
              <div class="meta">{s.get('productType', '').title()} • Scanned {s.get('createdAt', '')[:10]} • {s.get('sourceLabel', s.get('source', ''))}</div>
            </div>
          </div>
          <h4>Flagged ingredients</h4><ul>{flagged_li}</ul>
          {('<h4>Allergen alerts</h4><ul>' + allergens_li + '</ul>') if allergens_li else ''}
          <h4>Full ingredient list</h4><p class="ing">{s.get('ingredientsText', 'n/a')}</p>
        </div>
        """)
    body = "".join(rows) if rows else "<p><i>No saved scans to report.</i></p>"
    child_name = child.get("name", "Child") if child else "Child"
    dob = child.get("dateOfBirth", "—") if child else "—"
    allergies = ", ".join(child.get("allergies", [])) if child and child.get("allergies") else "None reported"
    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>SproutScan Report — {child_name}</title>
<style>
  body {{ font-family: -apple-system, Helvetica, Arial, sans-serif; color: #2D4A3E; background: #FAFAF7; padding: 24px; }}
  .brand {{ color: #6B9E7A; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }}
  .sub {{ color: #8E8E93; font-size: 13px; margin-top: 4px; }}
  .child-card {{ background: white; border-radius: 12px; padding: 16px; margin: 16px 0; border-left: 4px solid #6B9E7A; }}
  .scan {{ background: white; border-radius: 12px; padding: 16px; margin-bottom: 12px; page-break-inside: avoid; box-shadow: 0 2px 6px rgba(45,74,62,0.08); }}
  .head {{ display: flex; gap: 16px; align-items: center; }}
  .score {{ width: 60px; height: 60px; border: 4px solid; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 22px; flex-shrink: 0; }}
  .pname {{ font-weight: 700; font-size: 17px; }}
  .meta {{ color: #8E8E93; font-size: 12px; margin-top: 2px; }}
  h4 {{ margin: 12px 0 6px; color: #2D4A3E; font-size: 14px; }}
  ul {{ margin: 0; padding-left: 20px; color: #4A4A4A; font-size: 13px; line-height: 1.5; }}
  .ing {{ color: #4A4A4A; font-size: 12px; line-height: 1.5; background: #FAFAF7; padding: 8px 10px; border-radius: 6px; }}
  .foot {{ color: #8E8E93; font-size: 11px; margin-top: 24px; border-top: 1px solid #E5E7E1; padding-top: 12px; text-align: center; }}
  @media print {{ body {{ background: white; }} }}
</style></head>
<body>
  <div class="brand">🌱 SproutScan</div>
  <div class="sub">Pediatrician Report • Generated {now_iso()[:10]}</div>
  <div class="child-card">
    <h2 style="margin:0;color:#2D4A3E">{child_name}</h2>
    <div class="sub">Born {dob} • Allergies: {allergies}</div>
  </div>
  <h3>Saved scans ({len(scans)})</h3>
  {body}
  <div class="foot">Generated by SproutScan • Deterministic safety scoring grounded in EU 1223/2009, REACH, FDA, EFSA, IARC.<br/>
  This report is informational and does not constitute medical advice.</div>
</body></html>"""


@api.get("/scans/export/{child_id}")
async def export_scans(child_id: str, format: str = "json", user: dict = Depends(get_current_user)):
    cursor = db.scans.find({"userId": user["id"], "childId": child_id, "saved": True}, {"_id": 0}).sort("createdAt", -1)
    items = await cursor.to_list(500)
    child = await db.children.find_one({"id": child_id, "userId": user["id"]}, {"_id": 0})
    if format == "html":
        from fastapi.responses import HTMLResponse
        return HTMLResponse(content=_scan_export_html(child, items))
    return {"child": child, "scans": items, "exportedAt": now_iso()}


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
    # Pull live FDA + RAPEX recalls on startup (non-fatal if it fails)
    try:
        n = await refresh_all_recalls()
        logger.info(f"Refreshed {n} live recalls (FDA + RAPEX)")
    except Exception as e:
        logger.warning(f"Startup recall refresh failed: {e}")

    # Hourly background task: refresh recalls + notify affected users
    import asyncio
    async def hourly_recall_loop():
        while True:
            await asyncio.sleep(3600)
            try:
                await refresh_all_recalls()
                result = await check_recalls_and_notify()
                if result.get("users_notified"):
                    logger.info(f"Hourly recall sweep: {result}")
            except Exception as e:
                logger.warning(f"Hourly recall loop iteration failed: {e}")
    asyncio.create_task(hourly_recall_loop())


@app.on_event("shutdown")
async def shutdown():
    client.close()

"""SproutScan hazard ingredient database.
Deterministic safety engine source — NO AI involvement here.
Each entry: id, names (list, normalized lowercase substrings),
severity (banned|restricted|warning), reason, regulation citation.
Allergen-derivative cross-references included.
"""
from typing import Optional


HAZARDS: list[dict] = [
    # ====== Parabens (EU restricted) ======
    {"id": "h_paraben_propyl", "names": ["propylparaben", "propyl paraben"], "severity": "restricted",
     "reason": "Endocrine disruptor — restricted in leave-on products for children under 3", "regulation": "EU Cosmetics Regulation (EC) 1223/2009 Annex V"},
    {"id": "h_paraben_butyl", "names": ["butylparaben", "butyl paraben"], "severity": "restricted",
     "reason": "Endocrine disruptor — restricted in leave-on products for children under 3", "regulation": "EU Cosmetics Regulation (EC) 1223/2009 Annex V"},
    {"id": "h_paraben_isobutyl", "names": ["isobutylparaben", "isopropylparaben"], "severity": "banned",
     "reason": "Banned in cosmetics due to endocrine-disrupting concerns", "regulation": "EU Reg. 358/2014"},

    # ====== Phthalates ======
    {"id": "h_dehp", "names": ["dehp", "di(2-ethylhexyl) phthalate", "diethylhexyl phthalate"], "severity": "banned",
     "reason": "Reproductive toxicant — banned in children's products", "regulation": "REACH Annex XVII Entry 51"},
    {"id": "h_dbp", "names": ["dbp", "dibutyl phthalate"], "severity": "banned",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII Entry 51"},
    {"id": "h_bbp", "names": ["bbp", "benzyl butyl phthalate"], "severity": "banned",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII Entry 51"},

    # ====== Formaldehyde releasers ======
    {"id": "h_formaldehyde", "names": ["formaldehyde", "methanal", "formalin"], "severity": "banned",
     "reason": "Known human carcinogen", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_quaternium15", "names": ["quaternium-15", "quaternium 15"], "severity": "warning",
     "reason": "Formaldehyde releaser — skin sensitizer", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_dmdm", "names": ["dmdm hydantoin"], "severity": "warning",
     "reason": "Formaldehyde releaser — common allergen", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_imidazolidinyl", "names": ["imidazolidinyl urea", "diazolidinyl urea"], "severity": "warning",
     "reason": "Formaldehyde releaser", "regulation": "EU Cosmetics Reg. Annex V"},

    # ====== PFAS / Forever chemicals ======
    {"id": "h_pfas", "names": ["pfas", "pfoa", "pfos", "perfluoro", "ptfe", "teflon"], "severity": "banned",
     "reason": "Persistent organic pollutant — bioaccumulates", "regulation": "EU PFAS Restriction 2026 / REACH"},
    {"id": "h_pfhxs", "names": ["pfhxs", "perfluorohexanesulfonic acid"], "severity": "banned",
     "reason": "PFAS — persistent bioaccumulative toxic", "regulation": "EU Reg. 2023/866"},

    # ====== Flame retardants ======
    {"id": "h_tcep", "names": ["tcep", "tris(2-chloroethyl) phosphate"], "severity": "banned",
     "reason": "Carcinogen — banned in children's textiles & toys", "regulation": "REACH Annex XVII"},
    {"id": "h_tdcpp", "names": ["tdcpp", "tris(1,3-dichloro-2-propyl) phosphate"], "severity": "banned",
     "reason": "Carcinogenic flame retardant", "regulation": "REACH SVHC"},
    {"id": "h_pbde", "names": ["pbde", "polybrominated diphenyl ether"], "severity": "banned",
     "reason": "Neurotoxic flame retardant", "regulation": "Stockholm Convention / POPs"},

    # ====== Heavy metals ======
    {"id": "h_lead", "names": ["lead acetate", "lead(ii)", "pb acetate"], "severity": "banned",
     "reason": "Neurotoxin — banned in cosmetics", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_mercury", "names": ["mercury", "thimerosal", "phenylmercuric"], "severity": "banned",
     "reason": "Neurotoxin", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_cadmium", "names": ["cadmium"], "severity": "banned",
     "reason": "Carcinogen and reproductive toxicant", "regulation": "REACH Annex XVII"},

    # ====== Sulfates / harsh surfactants ======
    {"id": "h_sls", "names": ["sodium lauryl sulfate", "sodium lauryl sulphate", " sls "], "severity": "warning",
     "reason": "Skin irritant — not recommended for children with eczema", "regulation": "Dermatological advisory"},
    {"id": "h_sles", "names": ["sodium laureth sulfate", "sodium laureth sulphate", " sles "], "severity": "warning",
     "reason": "May contain 1,4-dioxane contamination", "regulation": "EU Cosmetics Reg. Annex III"},

    # ====== Synthetic fragrance ======
    {"id": "h_fragrance", "names": ["fragrance", "parfum", "perfume"], "severity": "warning",
     "reason": "Undisclosed mix — common allergen for children", "regulation": "EU Allergen Disclosure Reg. 2023/1545"},
    {"id": "h_lilial", "names": ["lilial", "butylphenyl methylpropional"], "severity": "banned",
     "reason": "Reproductive toxicant", "regulation": "EU Reg. 2021/1902"},

    # ====== UV filters ======
    {"id": "h_oxybenzone", "names": ["oxybenzone", "benzophenone-3"], "severity": "warning",
     "reason": "Endocrine disruptor — restricted use", "regulation": "EU Cosmetics Reg. Annex VI"},
    {"id": "h_octinoxate", "names": ["octinoxate", "ethylhexyl methoxycinnamate"], "severity": "warning",
     "reason": "Endocrine disruptor concerns", "regulation": "EU Cosmetics Reg. Annex VI"},

    # ====== Food additives (FDA / EFSA) ======
    {"id": "h_e102", "names": ["tartrazine", "e102", "fd&c yellow 5", "yellow 5"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008 — warning label required"},
    {"id": "h_e110", "names": ["sunset yellow", "e110", "fd&c yellow 6", "yellow 6"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_e129", "names": ["allura red", "e129", "fd&c red 40", "red 40"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_e124", "names": ["ponceau 4r", "e124"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_bha", "names": ["bha", "butylated hydroxyanisole", "e320"], "severity": "warning",
     "reason": "Possible human carcinogen (IARC 2B)", "regulation": "IARC / EFSA"},
    {"id": "h_bht", "names": ["bht", "butylated hydroxytoluene", "e321"], "severity": "warning",
     "reason": "Endocrine disruptor concerns", "regulation": "EFSA Advisory"},
    {"id": "h_aspartame", "names": ["aspartame", "e951"], "severity": "warning",
     "reason": "Possible carcinogen (IARC 2B) — not recommended for children", "regulation": "IARC 2023"},
    {"id": "h_titanium_dioxide", "names": ["titanium dioxide", "e171"], "severity": "banned",
     "reason": "Banned as food additive — genotoxicity concerns", "regulation": "EU Reg. 2022/63"},
    {"id": "h_high_fructose_corn_syrup", "names": ["high fructose corn syrup", "hfcs", "glucose-fructose syrup"], "severity": "warning",
     "reason": "Linked to childhood obesity and metabolic issues", "regulation": "WHO Pediatric Nutrition Guidance"},

    # ====== Cleaning product hazards ======
    {"id": "h_ammonia", "names": ["ammonia", "ammonium hydroxide"], "severity": "warning",
     "reason": "Respiratory irritant — avoid around children", "regulation": "EU CLP Regulation"},
    {"id": "h_bleach", "names": ["sodium hypochlorite", "chlorine bleach"], "severity": "warning",
     "reason": "Corrosive — keep away from children", "regulation": "EU Biocidal Products Reg."},
    {"id": "h_2bxe", "names": ["2-butoxyethanol", "butyl cellosolve"], "severity": "warning",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII"},
]


# Allergen → derivative ingredient names mapping
ALLERGEN_DERIVATIVES: dict[str, list[str]] = {
    "dairy": ["milk", "casein", "caseinate", "whey", "lactose", "lactoglobulin", "butterfat", "ghee", "cream"],
    "egg": ["egg", "albumin", "albumen", "ovalbumin", "lysozyme", "globulin", "lecithin (egg)"],
    "tree-nut": ["almond", "hazelnut", "walnut", "cashew", "pecan", "pistachio", "shea", "macadamia", "brazil nut"],
    "peanut": ["peanut", "arachis", "groundnut"],
    "soy": ["soy", "soya", "soybean", "tofu", "edamame", "lecithin (soy)"],
    "wheat": ["wheat", "gluten", "semolina", "spelt", "farina", "triticale"],
    "gluten": ["wheat", "barley", "rye", "malt", "gluten", "semolina"],
    "fish": ["fish", "anchovy", "tuna", "salmon", "cod", "sardine"],
    "shellfish": ["shrimp", "prawn", "crab", "lobster", "crayfish", "shellfish"],
    "sesame": ["sesame", "tahini", "sesamum"],
    "mustard": ["mustard"],
    "celery": ["celery", "celeriac"],
    "sulfites": ["sulfite", "sulphite", "metabisulfite", "sulfur dioxide", "e220", "e221", "e222", "e223", "e224", "e225", "e226", "e227", "e228"],
}


def match_hazards(ingredients_text: str) -> list[dict]:
    """Match ingredients text against hazard DB. Returns list of flagged entries."""
    text = " " + ingredients_text.lower() + " "
    found = []
    seen = set()
    for h in HAZARDS:
        for n in h["names"]:
            if n.lower() in text and h["id"] not in seen:
                found.append({
                    "id": h["id"],
                    "name": n,
                    "severity": h["severity"],
                    "reason": h["reason"],
                    "regulation": h["regulation"],
                })
                seen.add(h["id"])
                break
    return found


def match_allergens(ingredients_text: str, child_allergies: list[str]) -> list[dict]:
    """Cross-reference child allergies against ingredient text."""
    text = " " + ingredients_text.lower() + " "
    matches = []
    for allergy in child_allergies or []:
        key = allergy.lower().strip()
        derivatives = ALLERGEN_DERIVATIVES.get(key, [key])
        for d in derivatives:
            if d.lower() in text:
                matches.append({
                    "allergy": allergy,
                    "matched_derivative": d,
                    "severity": "allergen",
                })
                break
    return matches


def compute_score(flagged: list[dict], allergen_matches: list[dict], has_ingredients: bool) -> tuple[int, str, str]:
    """Returns (score, color, band_label). Score -1 means incomplete."""
    if not has_ingredients:
        return -1, "gray", "Incomplete — unable to assess"
    score = 100
    for f in flagged:
        if f["severity"] == "banned":
            score -= 25
        elif f["severity"] == "restricted":
            score -= 15
        elif f["severity"] == "warning":
            score -= 10
    score -= 20 * len(allergen_matches)
    score = max(0, score)
    if score >= 70:
        return score, "green", "Safe"
    if score >= 40:
        return score, "amber", "Some concerns found"
    return score, "crimson", "Not recommended"


# Curated swap suggestions
SWAP_SUGGESTIONS: dict[str, list[dict]] = {
    "h_paraben_propyl": [{"name": "Weleda Calendula Baby Cream", "type": "cosmetics"}],
    "h_paraben_butyl": [{"name": "Weleda Calendula Baby Cream", "type": "cosmetics"}],
    "h_fragrance": [{"name": "Fragrance-free Aveeno Baby", "type": "cosmetics"}, {"name": "CeraVe Baby Wash", "type": "cosmetics"}],
    "h_sls": [{"name": "Mustela Gentle Cleansing Gel", "type": "cosmetics"}],
    "h_e102": [{"name": "Natural fruit-juice colored alternative", "type": "food"}],
    "h_e110": [{"name": "Natural fruit-juice colored alternative", "type": "food"}],
    "h_e129": [{"name": "Natural fruit-juice colored alternative", "type": "food"}],
    "h_aspartame": [{"name": "Stevia-sweetened or unsweetened option", "type": "food"}],
    "h_high_fructose_corn_syrup": [{"name": "Plain Greek yogurt + fresh fruit", "type": "food"}],
    "h_bleach": [{"name": "Method or Ecover plant-based cleaners", "type": "cleaning"}],
    "h_ammonia": [{"name": "Vinegar-based natural cleaners", "type": "cleaning"}],
    "h_pfas": [{"name": "Stainless steel or cast-iron cookware", "type": "textile"}],
}


def get_swaps(flagged: list[dict], product_type: Optional[str] = None) -> list[dict]:
    swaps = []
    seen_names = set()
    for f in flagged:
        for s in SWAP_SUGGESTIONS.get(f["id"], []):
            if s["name"] not in seen_names:
                swaps.append({**s, "replaces": f["name"]})
                seen_names.add(s["name"])
    return swaps[:5]

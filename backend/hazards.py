"""SproutScan hazard ingredient database (expanded ~150 entries).
Deterministic safety engine source — NO AI involvement here.
Each entry: id, names (lowercase substrings to scan against ingredient text),
severity (banned|restricted|warning), reason, regulation citation.
"""
from typing import Optional


HAZARDS: list[dict] = [
    # ============ PARABENS (EU Annex V restrictions / Annex II bans) ============
    {"id": "h_methylparaben", "names": ["methylparaben", "methyl paraben"], "severity": "warning",
     "reason": "Common preservative — potential endocrine disruptor", "regulation": "EU Cosmetics Reg. (EC) 1223/2009 Annex V"},
    {"id": "h_ethylparaben", "names": ["ethylparaben", "ethyl paraben"], "severity": "warning",
     "reason": "Potential endocrine disruptor", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_propylparaben", "names": ["propylparaben", "propyl paraben"], "severity": "restricted",
     "reason": "Endocrine disruptor — restricted in leave-on products for children under 3", "regulation": "EU Reg. 1004/2014"},
    {"id": "h_butylparaben", "names": ["butylparaben", "butyl paraben"], "severity": "restricted",
     "reason": "Endocrine disruptor — restricted in leave-on products for children under 3", "regulation": "EU Reg. 1004/2014"},
    {"id": "h_isobutylparaben", "names": ["isobutylparaben"], "severity": "banned",
     "reason": "Banned in cosmetics — endocrine disruptor", "regulation": "EU Reg. 358/2014"},
    {"id": "h_isopropylparaben", "names": ["isopropylparaben"], "severity": "banned",
     "reason": "Banned in cosmetics — endocrine disruptor", "regulation": "EU Reg. 358/2014"},
    {"id": "h_benzylparaben", "names": ["benzylparaben"], "severity": "banned",
     "reason": "Banned in cosmetics", "regulation": "EU Reg. 358/2014"},
    {"id": "h_pentylparaben", "names": ["pentylparaben"], "severity": "banned",
     "reason": "Banned in cosmetics", "regulation": "EU Reg. 358/2014"},
    {"id": "h_phenylparaben", "names": ["phenylparaben"], "severity": "banned",
     "reason": "Banned in cosmetics", "regulation": "EU Reg. 358/2014"},

    # ============ PHTHALATES ============
    {"id": "h_dehp", "names": ["dehp", "di(2-ethylhexyl) phthalate", "diethylhexyl phthalate"], "severity": "banned",
     "reason": "Reproductive toxicant — banned in children's products", "regulation": "REACH Annex XVII Entry 51"},
    {"id": "h_dbp", "names": ["dbp", "dibutyl phthalate"], "severity": "banned",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII Entry 51"},
    {"id": "h_bbp", "names": ["bbp", "benzyl butyl phthalate"], "severity": "banned",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII Entry 51"},
    {"id": "h_dibp", "names": ["dibp", "diisobutyl phthalate"], "severity": "banned",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII Entry 51"},
    {"id": "h_dnop", "names": ["dnop", "di-n-octyl phthalate"], "severity": "restricted",
     "reason": "Restricted in children's toys", "regulation": "REACH Annex XVII Entry 52"},
    {"id": "h_dinp", "names": ["dinp", "diisononyl phthalate"], "severity": "restricted",
     "reason": "Restricted in mouthable children's articles", "regulation": "REACH Annex XVII Entry 52"},
    {"id": "h_didp", "names": ["didp", "diisodecyl phthalate"], "severity": "restricted",
     "reason": "Restricted in mouthable children's articles", "regulation": "REACH Annex XVII Entry 52"},

    # ============ FORMALDEHYDE & RELEASERS ============
    {"id": "h_formaldehyde", "names": ["formaldehyde", "methanal", "formalin"], "severity": "banned",
     "reason": "Known human carcinogen (IARC Group 1)", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_quaternium15", "names": ["quaternium-15", "quaternium 15"], "severity": "warning",
     "reason": "Formaldehyde releaser — strong skin sensitizer", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_dmdm", "names": ["dmdm hydantoin"], "severity": "warning",
     "reason": "Formaldehyde releaser — common allergen", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_imidazolidinyl", "names": ["imidazolidinyl urea"], "severity": "warning",
     "reason": "Formaldehyde releaser", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_diazolidinyl", "names": ["diazolidinyl urea"], "severity": "warning",
     "reason": "Formaldehyde releaser", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_bronopol", "names": ["bronopol", "2-bromo-2-nitropropane"], "severity": "warning",
     "reason": "Formaldehyde releaser — can form nitrosamines", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_methylisothiazolinone", "names": ["methylisothiazolinone", " mit ", "kathon"], "severity": "warning",
     "reason": "Strong skin sensitizer — banned in leave-on products", "regulation": "EU Reg. 2017/1224"},
    {"id": "h_methylchloroisothiazolinone", "names": ["methylchloroisothiazolinone", " cmit "], "severity": "warning",
     "reason": "Skin sensitizer — restricted concentrations", "regulation": "EU Cosmetics Reg. Annex V"},

    # ============ PFAS / FOREVER CHEMICALS ============
    {"id": "h_pfoa", "names": ["pfoa", "perfluorooctanoic acid"], "severity": "banned",
     "reason": "PFAS — persistent, bioaccumulative, toxic", "regulation": "Stockholm Convention 2019 / EU Reg. 2020/784"},
    {"id": "h_pfos", "names": ["pfos", "perfluorooctane sulfonate"], "severity": "banned",
     "reason": "PFAS — persistent, bioaccumulative, toxic", "regulation": "Stockholm Convention / REACH Annex XVII"},
    {"id": "h_pfhxs", "names": ["pfhxs", "perfluorohexanesulfonic acid"], "severity": "banned",
     "reason": "PFAS — endocrine disruptor", "regulation": "EU Reg. 2023/866"},
    {"id": "h_pfas_generic", "names": [" pfas ", "perfluoro", "polyfluoro"], "severity": "warning",
     "reason": "PFAS family — generally persistent organic pollutants", "regulation": "EU PFAS Restriction Proposal 2026"},
    {"id": "h_ptfe", "names": ["ptfe", "polytetrafluoroethylene", "teflon"], "severity": "warning",
     "reason": "Fluoropolymer — releases PFAS in degradation", "regulation": "EU REACH"},

    # ============ FLAME RETARDANTS ============
    {"id": "h_tcep", "names": ["tcep", "tris(2-chloroethyl) phosphate"], "severity": "banned",
     "reason": "Carcinogen — banned in children's textiles & toys", "regulation": "REACH Annex XVII"},
    {"id": "h_tdcpp", "names": ["tdcpp", "tris(1,3-dichloro-2-propyl) phosphate"], "severity": "banned",
     "reason": "Carcinogenic flame retardant", "regulation": "REACH SVHC List"},
    {"id": "h_pbde", "names": ["pbde", "polybrominated diphenyl ether"], "severity": "banned",
     "reason": "Neurotoxic flame retardant", "regulation": "Stockholm Convention / POPs"},
    {"id": "h_decabde", "names": ["decabde", "decabromodiphenyl"], "severity": "banned",
     "reason": "Persistent, bioaccumulative neurotoxin", "regulation": "EU Reg. 2017/227"},
    {"id": "h_hbcd", "names": ["hbcd", "hexabromocyclododecane"], "severity": "banned",
     "reason": "Persistent organic pollutant", "regulation": "Stockholm Convention"},

    # ============ HEAVY METALS ============
    {"id": "h_lead", "names": ["lead acetate", "lead(ii)", "pb acetate"], "severity": "banned",
     "reason": "Neurotoxin — banned in cosmetics", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_mercury", "names": ["mercury", "thimerosal", "phenylmercuric"], "severity": "banned",
     "reason": "Neurotoxin", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_cadmium", "names": ["cadmium"], "severity": "banned",
     "reason": "Carcinogen and reproductive toxicant", "regulation": "REACH Annex XVII"},
    {"id": "h_arsenic", "names": ["arsenic"], "severity": "banned",
     "reason": "Carcinogen — banned in cosmetics", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_antimony", "names": ["antimony"], "severity": "restricted",
     "reason": "Restricted in children's toys", "regulation": "EN 71-3 Toy Safety"},
    {"id": "h_nickel", "names": ["nickel sulfate", "nickel sulphate"], "severity": "warning",
     "reason": "Common contact allergen", "regulation": "REACH Annex XVII"},

    # ============ SULFATES / SURFACTANTS ============
    {"id": "h_sls", "names": ["sodium lauryl sulfate", "sodium lauryl sulphate", " sls "], "severity": "warning",
     "reason": "Skin irritant — not recommended for children with eczema", "regulation": "Dermatological advisory"},
    {"id": "h_sles", "names": ["sodium laureth sulfate", "sodium laureth sulphate", " sles "], "severity": "warning",
     "reason": "May contain 1,4-dioxane contamination", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_ammonium_lauryl_sulfate", "names": ["ammonium lauryl sulfate"], "severity": "warning",
     "reason": "Strong surfactant — skin irritant for sensitive skin", "regulation": "Dermatological advisory"},
    {"id": "h_cocamide_dea", "names": ["cocamide dea", "cocamide diethanolamine"], "severity": "warning",
     "reason": "Possible human carcinogen (IARC 2B)", "regulation": "IARC 2013"},
    {"id": "h_dea", "names": ["diethanolamine", " dea "], "severity": "warning",
     "reason": "Can form carcinogenic nitrosamines", "regulation": "IARC 2B"},
    {"id": "h_tea", "names": ["triethanolamine", " tea "], "severity": "warning",
     "reason": "Can form carcinogenic nitrosamines", "regulation": "Cosmetic safety advisory"},

    # ============ FRAGRANCE / ALLERGEN COMPOUNDS ============
    {"id": "h_fragrance", "names": ["fragrance", "parfum", "perfume"], "severity": "warning",
     "reason": "Undisclosed mix — common allergen for children", "regulation": "EU Allergen Disclosure Reg. 2023/1545"},
    {"id": "h_lilial", "names": ["lilial", "butylphenyl methylpropional"], "severity": "banned",
     "reason": "Reproductive toxicant", "regulation": "EU Reg. 2021/1902"},
    {"id": "h_hicc", "names": ["hicc", "hydroxyisohexyl 3-cyclohexene"], "severity": "banned",
     "reason": "Strong allergen — banned 2021", "regulation": "EU Reg. 2017/1410"},
    {"id": "h_limonene", "names": ["limonene"], "severity": "warning",
     "reason": "Fragrance allergen — must be declared above 0.001%", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_linalool", "names": ["linalool"], "severity": "warning",
     "reason": "Fragrance allergen — must be declared", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_citronellol", "names": ["citronellol"], "severity": "warning",
     "reason": "Fragrance allergen", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_geraniol", "names": ["geraniol"], "severity": "warning",
     "reason": "Fragrance allergen", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_eugenol", "names": ["eugenol"], "severity": "warning",
     "reason": "Fragrance allergen — possible skin sensitizer", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_cinnamal", "names": ["cinnamal", "cinnamaldehyde"], "severity": "warning",
     "reason": "Strong fragrance allergen", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_oakmoss", "names": ["evernia prunastri", "oakmoss"], "severity": "warning",
     "reason": "Fragrance allergen — concentration restricted", "regulation": "EU Reg. 2017/1410"},

    # ============ UV FILTERS ============
    {"id": "h_oxybenzone", "names": ["oxybenzone", "benzophenone-3"], "severity": "warning",
     "reason": "Endocrine disruptor — restricted use", "regulation": "EU Cosmetics Reg. Annex VI"},
    {"id": "h_octinoxate", "names": ["octinoxate", "ethylhexyl methoxycinnamate"], "severity": "warning",
     "reason": "Endocrine disruptor concerns", "regulation": "EU Cosmetics Reg. Annex VI"},
    {"id": "h_octocrylene", "names": ["octocrylene"], "severity": "warning",
     "reason": "Can degrade to benzophenone (probable carcinogen)", "regulation": "Cosmetic safety advisory"},
    {"id": "h_homosalate", "names": ["homosalate"], "severity": "warning",
     "reason": "Endocrine disruptor concerns", "regulation": "EU SCCS Opinion 2020"},
    {"id": "h_4mbc", "names": ["4-mbc", "4-methylbenzylidene camphor"], "severity": "warning",
     "reason": "Endocrine disruptor", "regulation": "EU SCCS Opinion"},

    # ============ FOOD COLORINGS (EU "Southampton six" + FDA) ============
    {"id": "h_e102", "names": ["tartrazine", "e102", "fd&c yellow 5", "yellow 5"], "severity": "warning",
     "reason": "Linked to hyperactivity in children (Southampton study)", "regulation": "EU Reg. 1333/2008 — warning label required"},
    {"id": "h_e104", "names": ["quinoline yellow", "e104"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_e110", "names": ["sunset yellow", "e110", "fd&c yellow 6", "yellow 6"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_e122", "names": ["azorubine", "carmoisine", "e122"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_e124", "names": ["ponceau 4r", "e124"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_e129", "names": ["allura red", "e129", "fd&c red 40", "red 40"], "severity": "warning",
     "reason": "Linked to hyperactivity in children", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_e123", "names": ["amaranth", "e123"], "severity": "restricted",
     "reason": "Restricted use — banned in US", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_e127", "names": ["erythrosine", "e127", "red 3"], "severity": "warning",
     "reason": "Thyroid concerns — banned in US food (2026)", "regulation": "FDA 2026 / EU Reg. 1333/2008"},
    {"id": "h_titanium_dioxide", "names": ["titanium dioxide", "e171"], "severity": "banned",
     "reason": "Banned as food additive — genotoxicity concerns", "regulation": "EU Reg. 2022/63"},
    {"id": "h_brilliant_blue", "names": ["brilliant blue", "e133", "blue 1"], "severity": "warning",
     "reason": "Allergic reactions reported in children", "regulation": "EFSA Advisory"},
    {"id": "h_indigotine", "names": ["indigotine", "e132", "blue 2"], "severity": "warning",
     "reason": "Allergic reactions reported", "regulation": "EFSA Advisory"},

    # ============ PRESERVATIVES & ANTIOXIDANTS (food) ============
    {"id": "h_bha", "names": [" bha ", "butylated hydroxyanisole", "e320"], "severity": "warning",
     "reason": "Possible human carcinogen (IARC 2B)", "regulation": "IARC / EFSA"},
    {"id": "h_bht", "names": [" bht ", "butylated hydroxytoluene", "e321"], "severity": "warning",
     "reason": "Endocrine disruptor concerns", "regulation": "EFSA Advisory"},
    {"id": "h_tbhq", "names": ["tbhq", "tert-butylhydroquinone"], "severity": "warning",
     "reason": "Restricted use — long-term safety concerns", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_sodium_nitrite", "names": ["sodium nitrite", "e250"], "severity": "warning",
     "reason": "Can form carcinogenic nitrosamines (esp. in cured meats for children)", "regulation": "IARC 2A processed meats"},
    {"id": "h_sodium_nitrate", "names": ["sodium nitrate", "e251"], "severity": "warning",
     "reason": "Can convert to nitrites — same nitrosamine pathway", "regulation": "EFSA Advisory"},
    {"id": "h_propyl_gallate", "names": ["propyl gallate", "e310"], "severity": "warning",
     "reason": "Endocrine disruptor concerns", "regulation": "EFSA Advisory"},

    # ============ SWEETENERS ============
    {"id": "h_aspartame", "names": ["aspartame", "e951"], "severity": "warning",
     "reason": "Possible carcinogen (IARC 2B 2023) — not recommended for children", "regulation": "IARC 2023"},
    {"id": "h_acesulfame_k", "names": ["acesulfame", "e950"], "severity": "warning",
     "reason": "Long-term safety in children debated", "regulation": "EFSA Re-evaluation"},
    {"id": "h_saccharin", "names": ["saccharin", "e954"], "severity": "warning",
     "reason": "Not recommended in pediatric diets", "regulation": "EFSA Advisory"},
    {"id": "h_sucralose", "names": ["sucralose", "e955"], "severity": "warning",
     "reason": "May affect gut microbiota in children", "regulation": "EFSA Advisory"},
    {"id": "h_hfcs", "names": ["high fructose corn syrup", "hfcs", "glucose-fructose syrup"], "severity": "warning",
     "reason": "Linked to childhood obesity and metabolic issues", "regulation": "WHO Pediatric Nutrition Guidance"},
    {"id": "h_corn_syrup", "names": ["corn syrup"], "severity": "warning",
     "reason": "Added sugars exceed pediatric daily limits quickly", "regulation": "WHO Sugar Guidelines"},

    # ============ FATS & OILS ============
    {"id": "h_trans_fat", "names": ["partially hydrogenated", "trans fat"], "severity": "banned",
     "reason": "Banned in EU and US food supply", "regulation": "EU Reg. 2019/649 / FDA 2018"},
    {"id": "h_palm_oil_rbd", "names": ["refined palm oil", "rbd palm"], "severity": "warning",
     "reason": "Refined palm oil may contain 3-MCPD esters", "regulation": "EFSA 2018 Risk Assessment"},

    # ============ MSG & FLAVOR ENHANCERS ============
    {"id": "h_msg", "names": ["monosodium glutamate", " msg ", "e621"], "severity": "warning",
     "reason": "Reports of headaches in sensitive children", "regulation": "EFSA Re-evaluation 2017"},
    {"id": "h_disodium_inosinate", "names": ["disodium inosinate", "e631"], "severity": "warning",
     "reason": "Flavor enhancer — often paired with MSG; avoid in gout/asthma", "regulation": "EFSA Advisory"},

    # ============ COSMETIC / SKINCARE CONCERNS ============
    {"id": "h_mineral_oil", "names": ["mineral oil", "paraffinum liquidum", "petrolatum"], "severity": "warning",
     "reason": "Risk of MOAH (mineral oil aromatic hydrocarbons) contamination", "regulation": "EU SCCS Opinion 2017"},
    {"id": "h_talc", "names": ["talc"], "severity": "warning",
     "reason": "Possible asbestos contamination — avoid on infants", "regulation": "FDA 2024 Cosmetic Talc Rule"},
    {"id": "h_triclosan", "names": ["triclosan"], "severity": "banned",
     "reason": "Endocrine disruptor — banned in cosmetics", "regulation": "EU Reg. 358/2014"},
    {"id": "h_triclocarban", "names": ["triclocarban"], "severity": "banned",
     "reason": "Endocrine disruptor — banned in cosmetics", "regulation": "EU Reg. 358/2014"},
    {"id": "h_hydroquinone", "names": ["hydroquinone"], "severity": "banned",
     "reason": "Banned in cosmetics — toxicity concerns", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_resorcinol", "names": ["resorcinol"], "severity": "warning",
     "reason": "Thyroid disruptor — restricted concentrations", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_toluene", "names": ["toluene"], "severity": "warning",
     "reason": "Developmental toxin — banned in cosmetics for under-18s", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_dibutyl_phthalate_nail", "names": ["dibutyl phthalate"], "severity": "banned",
     "reason": "Reproductive toxicant — banned in cosmetics", "regulation": "EU Cosmetics Reg. Annex II"},
    {"id": "h_coal_tar", "names": ["coal tar"], "severity": "warning",
     "reason": "Possible human carcinogen (IARC 2A)", "regulation": "IARC 2A"},
    {"id": "h_alpha_arbutin", "names": ["alpha-arbutin"], "severity": "warning",
     "reason": "Restricted concentration for safety", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_kojic_acid", "names": ["kojic acid"], "severity": "warning",
     "reason": "Skin sensitizer — restricted concentration", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_retinyl_palmitate", "names": ["retinyl palmitate", "retinol"], "severity": "warning",
     "reason": "Avoid in cosmetics for children — photosensitivity risks", "regulation": "EU SCCS 2016"},
    {"id": "h_alpha_lipoic", "names": ["thioctic acid"], "severity": "warning",
     "reason": "Not recommended for pediatric skincare", "regulation": "EU SCCS Advisory"},
    {"id": "h_aha_glycolic", "names": ["glycolic acid"], "severity": "warning",
     "reason": "Photosensitizer — not for children's skin", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_salicylic_acid_high", "names": ["salicylic acid"], "severity": "warning",
     "reason": "Not recommended for children under 3 (leave-on)", "regulation": "EU Reg. 2019/1257"},
    {"id": "h_aluminium_chloride", "names": ["aluminium chloride", "aluminum chloride"], "severity": "warning",
     "reason": "Antiperspirant — not recommended for young children", "regulation": "EU SCCS 2020"},
    {"id": "h_aluminium_chlorohydrate", "names": ["aluminium chlorohydrate", "aluminum chlorohydrate"], "severity": "warning",
     "reason": "Not recommended for young children", "regulation": "EU SCCS 2020"},
    {"id": "h_petroleum_distillates", "names": ["petroleum distillate", "petroleum hydrocarbon"], "severity": "warning",
     "reason": "Possible MOAH contamination", "regulation": "EU SCCS"},
    {"id": "h_phenoxyethanol", "names": ["phenoxyethanol"], "severity": "warning",
     "reason": "Avoid on broken skin / infants — FDA advisory", "regulation": "FDA Advisory 2008"},
    {"id": "h_iodopropynyl", "names": ["iodopropynyl butylcarbamate"], "severity": "warning",
     "reason": "Skin sensitizer — restricted in baby products", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_chlorhexidine", "names": ["chlorhexidine"], "severity": "warning",
     "reason": "Restricted concentration in cosmetics", "regulation": "EU Cosmetics Reg. Annex V"},
    {"id": "h_polyacrylamide", "names": ["polyacrylamide"], "severity": "warning",
     "reason": "May contain residual acrylamide (carcinogen)", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_silica_nano", "names": ["silica (nano)"], "severity": "warning",
     "reason": "Nano forms require labeling — inhalation risk", "regulation": "EU Cosmetics Reg. Art. 16"},
    {"id": "h_zinc_oxide_nano", "names": ["zinc oxide (nano)"], "severity": "warning",
     "reason": "Nano form labeling — inhalation risk", "regulation": "EU Cosmetics Reg. Art. 16"},
    {"id": "h_titanium_dioxide_nano", "names": ["titanium dioxide (nano)"], "severity": "warning",
     "reason": "Nano form labeling required", "regulation": "EU Cosmetics Reg. Art. 16"},

    # ============ HAIR DYES ============
    {"id": "h_ppd", "names": ["p-phenylenediamine", "p-phenylene diamine", " ppd "], "severity": "warning",
     "reason": "Strong allergen — banned for under-16 hair dye use", "regulation": "EU Cosmetics Reg. Annex III"},
    {"id": "h_toluene_diamine", "names": ["toluene-2,5-diamine", "2,5-diaminotoluene"], "severity": "warning",
     "reason": "Hair dye allergen — restricted", "regulation": "EU Cosmetics Reg. Annex III"},

    # ============ CLEANING PRODUCT HAZARDS ============
    {"id": "h_ammonia", "names": ["ammonia", "ammonium hydroxide"], "severity": "warning",
     "reason": "Respiratory irritant — avoid around children", "regulation": "EU CLP Regulation"},
    {"id": "h_bleach", "names": ["sodium hypochlorite", "chlorine bleach"], "severity": "warning",
     "reason": "Corrosive — keep away from children", "regulation": "EU Biocidal Products Reg."},
    {"id": "h_2bxe", "names": ["2-butoxyethanol", "butyl cellosolve"], "severity": "warning",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII"},
    {"id": "h_naphthalene", "names": ["naphthalene"], "severity": "warning",
     "reason": "Possible carcinogen (IARC 2B) — common in mothballs", "regulation": "IARC 2B"},
    {"id": "h_paradichlorobenzene", "names": ["paradichlorobenzene", "p-dichlorobenzene"], "severity": "warning",
     "reason": "Possible carcinogen — found in air fresheners", "regulation": "IARC 2B"},
    {"id": "h_glycol_ether_dge", "names": ["diethylene glycol"], "severity": "warning",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII"},
    {"id": "h_glycol_ether_meg", "names": ["2-methoxyethanol"], "severity": "warning",
     "reason": "Reproductive toxicant", "regulation": "REACH Annex XVII"},
    {"id": "h_perchloroethylene", "names": ["perchloroethylene", "tetrachloroethylene"], "severity": "warning",
     "reason": "Possible carcinogen — used in dry cleaning", "regulation": "IARC 2A"},
    {"id": "h_methylene_chloride", "names": ["methylene chloride", "dichloromethane"], "severity": "banned",
     "reason": "Carcinogen — banned in consumer paint strippers", "regulation": "REACH Annex XVII / EPA 2024"},
    {"id": "h_d_limonene_cleaner", "names": ["d-limonene"], "severity": "warning",
     "reason": "Indoor air quality — reacts with ozone forming formaldehyde", "regulation": "Air quality advisory"},
    {"id": "h_quaternary_ammonium", "names": ["benzalkonium chloride"], "severity": "warning",
     "reason": "Asthma trigger and skin sensitizer", "regulation": "EU Biocidal Products Reg."},
    {"id": "h_ddac", "names": ["didecyldimonium chloride"], "severity": "warning",
     "reason": "Skin and respiratory irritant", "regulation": "EU Biocidal Products Reg."},

    # ============ ENDOCRINE DISRUPTORS / PLASTICS ============
    {"id": "h_bpa", "names": [" bpa ", "bisphenol a"], "severity": "banned",
     "reason": "Endocrine disruptor — banned in baby bottles and infant food packaging", "regulation": "EU Reg. 2018/213 / FDA 2012"},
    {"id": "h_bps", "names": [" bps ", "bisphenol s"], "severity": "warning",
     "reason": "BPA replacement — similar endocrine concerns", "regulation": "EFSA Re-evaluation 2023"},
    {"id": "h_bpf", "names": [" bpf ", "bisphenol f"], "severity": "warning",
     "reason": "BPA replacement — similar endocrine concerns", "regulation": "EFSA Re-evaluation 2023"},
    {"id": "h_styrene", "names": ["styrene"], "severity": "warning",
     "reason": "Possible carcinogen — found in expanded polystyrene", "regulation": "IARC 2A"},
    {"id": "h_pvc", "names": [" pvc ", "polyvinyl chloride"], "severity": "warning",
     "reason": "Often contains phthalates — restricted in toys", "regulation": "REACH Annex XVII"},

    # ============ TEXTILE CHEMICALS ============
    {"id": "h_azo_dye", "names": ["azo dye"], "severity": "warning",
     "reason": "Some azo dyes release carcinogenic amines", "regulation": "REACH Annex XVII Entry 43"},
    {"id": "h_chromium_vi", "names": ["chromium(vi)", "hexavalent chromium"], "severity": "banned",
     "reason": "Carcinogen — banned in leather articles", "regulation": "REACH Annex XVII Entry 47"},
    {"id": "h_nonylphenol", "names": ["nonylphenol", " npe "], "severity": "banned",
     "reason": "Endocrine disruptor — banned in textiles", "regulation": "REACH Annex XVII Entry 46"},
    {"id": "h_nonylphenol_ethoxylates", "names": ["nonylphenol ethoxylate"], "severity": "banned",
     "reason": "Endocrine disruptor", "regulation": "REACH Annex XVII"},

    # ============ ADDITIONAL FOOD ADDITIVES ============
    {"id": "h_carrageenan", "names": ["carrageenan", "e407"], "severity": "warning",
     "reason": "May cause GI inflammation in sensitive children", "regulation": "EFSA Re-evaluation 2018"},
    {"id": "h_polysorbate80", "names": ["polysorbate 80", "e433"], "severity": "warning",
     "reason": "May affect gut microbiota", "regulation": "EFSA Advisory"},
    {"id": "h_carboxymethyl_cellulose", "names": ["carboxymethyl cellulose", "e466"], "severity": "warning",
     "reason": "May affect gut microbiota in children", "regulation": "EFSA Advisory"},
    {"id": "h_potassium_bromate", "names": ["potassium bromate", "e924"], "severity": "banned",
     "reason": "Carcinogen — banned in EU food", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_azodicarbonamide", "names": ["azodicarbonamide", "e927a"], "severity": "banned",
     "reason": "Banned in EU as food additive", "regulation": "EU Reg. 1333/2008"},
    {"id": "h_brominated_vegetable_oil", "names": ["brominated vegetable oil"], "severity": "banned",
     "reason": "Banned in US food (2024) and EU", "regulation": "FDA 2024"},
    {"id": "h_caffeine_added", "names": ["added caffeine"], "severity": "warning",
     "reason": "Not recommended for children under 12", "regulation": "EFSA Pediatric Advisory"},
    {"id": "h_ethylene_oxide", "names": ["ethylene oxide"], "severity": "banned",
     "reason": "Carcinogen — banned as food contaminant", "regulation": "EU Reg. 396/2005"},
    {"id": "h_acrylamide", "names": ["acrylamide"], "severity": "warning",
     "reason": "Process contaminant — possible carcinogen", "regulation": "EU Reg. 2017/2158"},

    # ============ SULFITES (allergens often listed) ============
    {"id": "h_sodium_sulfite", "names": ["sodium sulfite", "e221"], "severity": "warning",
     "reason": "Asthma trigger in sensitive children", "regulation": "EU Allergen Disclosure"},
    {"id": "h_sodium_bisulfite", "names": ["sodium bisulfite", "e222"], "severity": "warning",
     "reason": "Asthma trigger in sensitive children", "regulation": "EU Allergen Disclosure"},
    {"id": "h_potassium_metabisulfite", "names": ["potassium metabisulfite", "e224"], "severity": "warning",
     "reason": "Asthma trigger in sensitive children", "regulation": "EU Allergen Disclosure"},
    {"id": "h_sulfur_dioxide", "names": ["sulfur dioxide", "sulphur dioxide", "e220"], "severity": "warning",
     "reason": "Asthma trigger", "regulation": "EU Allergen Disclosure"},

    # ============ MISC / EXTRA ============
    {"id": "h_propylene_glycol", "names": ["propylene glycol"], "severity": "warning",
     "reason": "Possible skin irritant in high concentrations on children", "regulation": "EU SCCS Advisory"},
    {"id": "h_ethanolamine", "names": ["ethanolamine"], "severity": "warning",
     "reason": "Respiratory and skin irritant", "regulation": "EU CLP"},
    {"id": "h_pthalate_generic", "names": ["phthalate"], "severity": "warning",
     "reason": "Phthalate family — many are restricted in children's products", "regulation": "REACH Annex XVII"},
    {"id": "h_diethyl_phthalate", "names": ["diethyl phthalate", " dep "], "severity": "warning",
     "reason": "Common in fragrance — endocrine concerns", "regulation": "REACH SVHC"},
    {"id": "h_butylated_compounds", "names": ["butyl methoxydibenzoylmethane"], "severity": "warning",
     "reason": "UV filter — potential allergen", "regulation": "EU Cosmetics Reg. Annex VI"},
]


# Allergen → derivative ingredient names mapping
ALLERGEN_DERIVATIVES: dict[str, list[str]] = {
    "dairy": ["milk", "casein", "caseinate", "whey", "lactose", "lactoglobulin", "butterfat", "ghee", "cream", "lactalbumin"],
    "egg": ["egg", "albumin", "albumen", "ovalbumin", "lysozyme", "globulin", "lecithin (egg)"],
    "tree-nut": ["almond", "hazelnut", "walnut", "cashew", "pecan", "pistachio", "shea", "macadamia", "brazil nut", "pine nut"],
    "peanut": ["peanut", "arachis", "groundnut"],
    "soy": ["soy", "soya", "soybean", "tofu", "edamame", "lecithin (soy)"],
    "wheat": ["wheat", "gluten", "semolina", "spelt", "farina", "triticale"],
    "gluten": ["wheat", "barley", "rye", "malt", "gluten", "semolina", "spelt"],
    "fish": ["fish", "anchovy", "tuna", "salmon", "cod", "sardine", "tilapia"],
    "shellfish": ["shrimp", "prawn", "crab", "lobster", "crayfish", "shellfish", "scampi"],
    "sesame": ["sesame", "tahini", "sesamum"],
    "mustard": ["mustard"],
    "celery": ["celery", "celeriac"],
    "sulfites": ["sulfite", "sulphite", "metabisulfite", "sulfur dioxide", "e220", "e221", "e222", "e223", "e224", "e225", "e226", "e227", "e228"],
    "lupin": ["lupin", "lupine"],
    "mollusks": ["mussel", "clam", "oyster", "scallop", "squid", "octopus"],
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
                    "name": n.strip(),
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


def compute_score(flagged: list[dict], allergen_matches: list[dict], has_ingredients: bool,
                  child_age_years: Optional[float] = None, is_pregnancy: bool = False) -> tuple[int, str, str]:
    """Returns (score, color, band_label). Score -1 means incomplete.
    Age & pregnancy mode escalate hazard severity per EU pediatric/prenatal guidance.
    """
    if not has_ingredients:
        return -1, "gray", "Incomplete — unable to assess"
    score = 100
    for f in flagged:
        sev = f["severity"]
        # Pregnancy mode: pregnancy-unsafe hazards escalate to restricted minimum
        if is_pregnancy and f.get("pregnancy_unsafe"):
            if sev == "warning":
                sev = "restricted"
        # Age-based escalation
        if child_age_years is not None:
            if child_age_years < 1:
                if sev == "warning":
                    sev = "restricted"
                elif sev == "restricted":
                    sev = "banned"
            elif child_age_years < 3:
                if sev == "warning":
                    sev = "restricted"
        if sev == "banned":
            score -= 25
        elif sev == "restricted":
            score -= 15
        else:
            score -= 10
    score -= 20 * len(allergen_matches)
    score = max(0, score)
    if score >= 70:
        return score, "green", "Safe"
    if score >= 40:
        return score, "amber", "Some concerns found"
    return score, "crimson", "Not recommended"


# ============ PREGNANCY-SPECIFIC HAZARDS ============
PREGNANCY_HAZARDS: list[dict] = [
    {"id": "p_retinol", "names": ["retinol", "retinyl palmitate", "retinyl acetate", "retinaldehyde", "tretinoin", "isotretinoin"],
     "severity": "banned", "reason": "Vitamin A derivative — high doses linked to birth defects",
     "regulation": "FDA Pregnancy Category — avoid in topical and oral form", "pregnancy_unsafe": True},
    {"id": "p_salicylic", "names": ["salicylic acid", "beta hydroxy acid", " bha "],
     "severity": "warning", "reason": "Avoid high-concentration BHA during pregnancy",
     "regulation": "ACOG Pregnancy Skincare Guidance", "pregnancy_unsafe": True},
    {"id": "p_hydroquinone_preg", "names": ["hydroquinone"],
     "severity": "banned", "reason": "High systemic absorption — avoid during pregnancy",
     "regulation": "ACOG / FDA Advisory", "pregnancy_unsafe": True},
    {"id": "p_formaldehyde_preg", "names": ["formaldehyde", "formalin"],
     "severity": "banned", "reason": "Carcinogen — strictly avoid during pregnancy",
     "regulation": "ACOG Prenatal Exposure Guidance", "pregnancy_unsafe": True},
    {"id": "p_aluminum_chloride_preg", "names": ["aluminium chloride", "aluminum chloride"],
     "severity": "warning", "reason": "Avoid high-dose aluminum antiperspirants in pregnancy",
     "regulation": "EU SCCS Advisory", "pregnancy_unsafe": True},
    {"id": "p_high_mercury_fish", "names": ["swordfish", "shark", "king mackerel", "tilefish"],
     "severity": "banned", "reason": "High-mercury fish — avoid during pregnancy",
     "regulation": "FDA/EPA Joint Advisory 2024", "pregnancy_unsafe": True},
    {"id": "p_raw_fish", "names": ["raw fish", "sushi", "sashimi"],
     "severity": "warning", "reason": "Listeria/parasite risk — cook to 63°C",
     "regulation": "FSA Pregnancy Food Safety", "pregnancy_unsafe": True},
    {"id": "p_unpasteurized", "names": ["unpasteurized", "raw milk", "raw cheese"],
     "severity": "banned", "reason": "Listeria contamination risk",
     "regulation": "FSA/CDC Pregnancy Food Safety", "pregnancy_unsafe": True},
    {"id": "p_deli_meat", "names": ["deli meat", "lunch meat", "pâté", "pate", "prosciutto"],
     "severity": "warning", "reason": "Listeria risk — heat to steaming before eating",
     "regulation": "CDC Pregnancy Food Safety", "pregnancy_unsafe": True},
    {"id": "p_alcohol", "names": ["alcohol", "ethanol", "wine", "beer"],
     "severity": "banned", "reason": "No safe level during pregnancy",
     "regulation": "WHO Pregnancy Guideline", "pregnancy_unsafe": True},
    {"id": "p_caffeine_high", "names": ["caffeine"],
     "severity": "warning", "reason": "Limit to <200mg/day during pregnancy",
     "regulation": "ACOG Pregnancy Caffeine Guidance", "pregnancy_unsafe": True},
    {"id": "p_phthalates_preg", "names": ["phthalate"],
     "severity": "banned", "reason": "Endocrine disruptor — avoid during pregnancy",
     "regulation": "REACH Annex XVII / ACOG", "pregnancy_unsafe": True},
    {"id": "p_bpa_preg", "names": [" bpa ", "bisphenol a", " bps ", "bisphenol s"],
     "severity": "restricted", "reason": "Endocrine disruptor — minimize during pregnancy",
     "regulation": "EFSA 2023 Re-evaluation", "pregnancy_unsafe": True},
    {"id": "p_essential_oils_pregnancy", "names": ["sage oil", "rosemary oil", "wormwood", "pennyroyal"],
     "severity": "banned", "reason": "Essential oils contraindicated in pregnancy",
     "regulation": "International Federation of Aromatherapists", "pregnancy_unsafe": True},
    {"id": "p_chemical_sunscreens", "names": ["oxybenzone", "octinoxate"],
     "severity": "restricted", "reason": "Endocrine disruptors — prefer mineral sunscreens during pregnancy",
     "regulation": "ACOG Pregnancy Skincare", "pregnancy_unsafe": True},
]


def match_hazards_with_mode(ingredients_text: str, is_pregnancy: bool = False) -> list[dict]:
    """Match against main hazard DB + (optionally) pregnancy hazards. Marks pregnancy_unsafe flag."""
    text = " " + ingredients_text.lower() + " "
    found = []
    seen = set()
    # Tag main hazards that also appear in pregnancy list
    preg_ids_by_name = {}
    for ph in PREGNANCY_HAZARDS:
        for n in ph["names"]:
            preg_ids_by_name[n.lower()] = ph
    for h in HAZARDS:
        for n in h["names"]:
            if n.lower() in text and h["id"] not in seen:
                preg_flag = any(pn in (m.lower() for m in [n]) for pn in preg_ids_by_name) or \
                            any(pn in n.lower() for pn in preg_ids_by_name.keys())
                found.append({
                    "id": h["id"],
                    "name": n.strip(),
                    "severity": h["severity"],
                    "reason": h["reason"],
                    "regulation": h["regulation"],
                    "pregnancy_unsafe": preg_flag,
                })
                seen.add(h["id"])
                break
    # Add pregnancy-only hazards (only when in pregnancy mode)
    if is_pregnancy:
        for h in PREGNANCY_HAZARDS:
            if h["id"] in seen:
                continue
            for n in h["names"]:
                if n.lower() in text:
                    found.append({
                        "id": h["id"],
                        "name": n.strip(),
                        "severity": h["severity"],
                        "reason": h["reason"],
                        "regulation": h["regulation"],
                        "pregnancy_unsafe": True,
                    })
                    seen.add(h["id"])
                    break
    return found


# Curated swap suggestions
SWAP_SUGGESTIONS: dict[str, list[dict]] = {
    "h_methylparaben": [{"name": "Weleda Calendula Baby Cream", "type": "cosmetics"}],
    "h_propylparaben": [{"name": "Weleda Calendula Baby Cream", "type": "cosmetics"}],
    "h_butylparaben": [{"name": "Weleda Calendula Baby Cream", "type": "cosmetics"}],
    "h_fragrance": [{"name": "Fragrance-free Aveeno Baby", "type": "cosmetics"}, {"name": "CeraVe Baby Wash", "type": "cosmetics"}],
    "h_sls": [{"name": "Mustela Gentle Cleansing Gel", "type": "cosmetics"}],
    "h_sles": [{"name": "Mustela Gentle Cleansing Gel", "type": "cosmetics"}],
    "h_e102": [{"name": "Natural fruit-juice colored alternative", "type": "food"}],
    "h_e110": [{"name": "Natural fruit-juice colored alternative", "type": "food"}],
    "h_e129": [{"name": "Natural fruit-juice colored alternative", "type": "food"}],
    "h_e124": [{"name": "Natural fruit-juice colored alternative", "type": "food"}],
    "h_aspartame": [{"name": "Stevia-sweetened or unsweetened option", "type": "food"}],
    "h_sucralose": [{"name": "Plain or stevia-sweetened option", "type": "food"}],
    "h_hfcs": [{"name": "Plain Greek yogurt + fresh fruit", "type": "food"}],
    "h_bleach": [{"name": "Method or Ecover plant-based cleaners", "type": "cleaning"}],
    "h_ammonia": [{"name": "Vinegar-based natural cleaners", "type": "cleaning"}],
    "h_pfas_generic": [{"name": "Stainless steel or cast-iron cookware", "type": "textile"}],
    "h_ptfe": [{"name": "Stainless steel or cast-iron cookware", "type": "textile"}],
    "h_oxybenzone": [{"name": "Mineral sunscreen (zinc oxide, non-nano)", "type": "cosmetics"}],
    "h_octinoxate": [{"name": "Mineral sunscreen (zinc oxide, non-nano)", "type": "cosmetics"}],
    "h_msg": [{"name": "MSG-free seasoning blend", "type": "food"}],
    "h_bpa": [{"name": "Glass or stainless steel bottles", "type": "textile"}],
    "h_trans_fat": [{"name": "Avocado-oil based snack", "type": "food"}],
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

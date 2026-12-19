import re
from typing import List, Tuple
import httpx
from app.config import Settings
from app.schemas.ai_schemas import ChatRequest, ChatResponse, ProductContextItem, SalonCandidateInput

MEDICAL_KEYWORDS = (
    "alopecia",
    "hair loss",
    "balding",
    "shedding",
    "infection",
    "fungal",
    "psoriasis",
    "eczema",
    "bleeding",
    "scalp sore",
    "diagnose",
    "medication",
    "minoxidil",
    "finasteride",
    "cure",
    "regrow hair",
    "guarantee hair growth",
)


def _contains_medical_query(text: str) -> bool:
    lower = text.lower()
    return any(kw in lower for kw in MEDICAL_KEYWORDS)


def _match_products(req: ChatRequest) -> List[ProductContextItem]:
    if not req.products:
        return []
    q = req.message.lower()
    pref_style = (req.preferredHairstyle or "").lower()
    pref_type = (req.hairType or "").upper()
    query_tokens = [t for t in re.findall(r"[a-zA-Z]+", q) if len(t) > 2]

    scored: List[Tuple[int, ProductContextItem]] = []
    for p in req.products:
        if p.stock <= 0:
            continue
        score = 0
        hay = f"{p.name} {p.category} {p.description} {' '.join(p.suitableHairstyles)} {' '.join(p.suitableHairTypes)}".lower()
        for tok in query_tokens:
            if tok in hay:
                score += 3
        if pref_style and any(pref_style in s.lower() for s in p.suitableHairstyles):
            score += 6
        if pref_type and pref_type in [ht.upper() for ht in p.suitableHairTypes]:
            score += 3
        if score > 0 or ("product" in q or "suggest" in q or "wax" in q or "oil" in q or "shampoo" in q or "serum" in q):
            scored.append((score if score > 0 else 1, p))

    scored.sort(key=lambda item: (item[0], item[1].rating), reverse=True)
    return [p for _, p in scored[:3]]


def _match_salons(req: ChatRequest) -> List[SalonCandidateInput]:
    if not req.salons:
        return []
    q = req.message.lower()
    if not any(w in q for w in ("salon", "nearby", "book", "service", "where", "appointment", "cut", "fade", "spa")):
        return req.salons[:2]
    query_tokens = [t for t in re.findall(r"[a-zA-Z]+", q) if len(t) > 2]
    scored: List[Tuple[int, SalonCandidateInput]] = []
    for s in req.salons:
        hay = f"{s.salonName} {s.city} {s.matchingService.name} {s.topWorker.specialization if s.topWorker else ''}".lower()
        score = sum(2 for tok in query_tokens if tok in hay)
        if s.isOpenNow:
            score += 2
        if s.nextAvailableSlot:
            score += 2
        scored.append((score, s))
    scored.sort(key=lambda item: (item[0], item[1].rating), reverse=True)
    return [s for _, s in scored[:3]]


def _local_grounded_reply(
    req: ChatRequest,
    matched_products: List[ProductContextItem],
    matched_salons: List[SalonCandidateInput],
    medical_triggered: bool,
) -> str:
    lines: List[str] = []
    q = req.message.lower()

    if medical_triggered:
        lines.append(
            "Important Medical Guidance: StyleHub AI Assistant provides cosmetic grooming and styling guidance only—I cannot diagnose scalp conditions, prescribe treatments, or guarantee hair growth. Please consult a qualified dermatologist or healthcare professional for persistent hair shedding, scalp irritation, or medical hair concerns."
        )

    # Context-aware general cosmetic guidance
    if "face shape" in q or req.faceShape:
        fs = (req.faceShape or "OVAL").upper()
        shape_tips = {
            "OVAL": "Oval proportions suit Textured Crops, Side Parts, Pompadours, Layered Hair, and Bob Cuts.",
            "ROUND": "Round proportions benefit from crown height and sharp temple lines such as High Fades, Pompadours, Textured Crops, or Layered Hair.",
            "SQUARE": "Square jawlines pair cleanly with Low/Mid Fades, Crew Cuts, Long Waves, and soft layered cuts.",
            "RECTANGLE": "Rectangle proportions look balanced with Curtain Bangs, Textured Crops, Undercuts, and Side-Swept Layers.",
            "HEART": "Heart shapes harmonize with Chin/Shoulder-Length Lobs, Side Parts, Curtain Bangs, and Mid Fades.",
            "DIAMOND": "Diamond cheekbones shine with Textured Crops, Undercuts, Pixie Cuts, or Long Waves.",
        }
        lines.append(f"General Styling Guidance: {shape_tips.get(fs, shape_tips['OVAL'])}")

    if "how often" in q or "trim" in q or "maintain" in q or "less maintenance" in q:
        lines.append(
            "Maintenance Cadence: Skin fades typically stay sharp with trims every 2–3 weeks; Textured Crops, Side Parts, and Layered Cuts hold shape cleanly for 4–6 weeks and require lower daily styling effort."
        )
    elif not lines:
        lines.append(
            "General Styling Guidance: Match product weight to your hair density—lightweight mists or water-soluble creams suit fine hair, while matte clays and botanical serums tame thick or wavy texture without greasiness."
        )

    if matched_products:
        prod_summary = "; ".join(
            f"{p.name} by {p.brand} (₹{int(p.price)}, {p.stock} in stock)"
            for p in matched_products
        )
        lines.append(f"Verified Database Products Matching Your Needs: {prod_summary}.")

    if matched_salons:
        salon_summary = "; ".join(
            f"{s.salonName} in {s.city} ({s.matchingService.name} ₹{int(s.matchingService.price)}"
            + (f", next slot {s.nextAvailableSlot} IST" if s.nextAvailableSlot else "")
            + ")"
            for s in matched_salons
        )
        lines.append(f"Verified StyleHub Salons Available: {salon_summary}.")

    return "\n\n".join(lines)


async def generate_assistant_reply(req: ChatRequest, settings: Settings) -> ChatResponse:
    medical_triggered = _contains_medical_query(req.message)
    matched_products = _match_products(req)
    matched_salons = _match_salons(req)

    if settings.openai_enabled and not medical_triggered:
        system_prompt = (
            "You are StyleHub AI Assistant, a luxury salon & grooming advisor. Rules:\n"
            "1. Never make medical diagnoses or guarantee hair growth.\n"
            "2. Recommend ONLY products and salons listed in the verified database JSON below.\n"
            "3. Distinguish General Styling Guidance from Verified Database Products/Salons clearly.\n"
            f"Customer context: faceShape={req.faceShape}, hairType={req.hairType}, "
            f"hairTexture={req.hairTexture}, preferredHairstyle={req.preferredHairstyle}.\n"
            f"Verified Products: {[p.model_dump() for p in matched_products]}\n"
            f"Verified Salons: {[s.model_dump() for s in matched_salons]}"
        )
        messages = [{"role": "system", "content": system_prompt}]
        for h in req.history[-6:]:
            messages.append({"role": h.role.lower(), "content": h.content})
        messages.append({"role": "user", "content": req.message})

        try:
            async with httpx.AsyncClient(timeout=settings.REQUEST_TIMEOUT_SECONDS) as client:
                res = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={"model": settings.OPENAI_MODEL, "messages": messages, "temperature": 0.4},
                )
                res.raise_for_status()
                content = res.json()["choices"][0]["message"]["content"]
                return ChatResponse(
                    reply=content,
                    matchedProductIds=[p.id for p in matched_products],
                    matchedSalonIds=[s.salonId for s in matched_salons],
                    providerMode="openai_grounded",
                    isDemoMode=False,
                    medicalDisclaimerTriggered=False,
                )
        except Exception:
            # Graceful fallback cleanly labelled
            pass

    reply = _local_grounded_reply(req, matched_products, matched_salons, medical_triggered)
    return ChatResponse(
        reply=reply,
        matchedProductIds=[p.id for p in matched_products],
        matchedSalonIds=[s.salonId for s in matched_salons],
        providerMode="grounded_assistant_demo",
        isDemoMode=True,
        medicalDisclaimerTriggered=medical_triggered,
    )

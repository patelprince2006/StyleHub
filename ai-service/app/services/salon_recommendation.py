from typing import List
from app.models.hairstyle_catalog import DEFAULT_HAIRSTYLE_CATALOG
from app.schemas.ai_schemas import (
    HairstyleItemSchema,
    RecommendHairstylesRequest,
    RecommendHairstylesResponse,
    RecommendedHairstyleItem,
    RecommendedSalonResult,
    RecommendSalonsRequest,
    RecommendSalonsResponse,
    ScoreBreakdown,
)

RECOMMENDATION_DISCLAIMER = (
    "Recommendations are cosmetic style suggestions weighted by facial proportions and stated preferences; "
    "hair growth patterns and personal texture can influence final studio styling."
)


def recommend_hairstyles(req: RecommendHairstylesRequest) -> RecommendHairstylesResponse:
    catalog_items = (
        [item.model_dump() for item in req.catalog]
        if req.catalog
        else [
            {k: v for k, v in row.items() if k not in ("prompt", "toneTint", "crownBoost", "sideTrim")}
            for row in DEFAULT_HAIRSTYLE_CATALOG
        ]
    )

    scored: List[RecommendedHairstyleItem] = []
    pref_lower = (req.preferredHairstyle or "").strip().lower()

    for item in catalog_items:
        if req.preferredCategory and item["category"] != req.preferredCategory:
            continue

        score = 35
        reasons: List[str] = []

        if req.faceShape in item["faceShapes"]:
            score += 28
            reasons.append(f"Complements an estimated {req.faceShape.lower()} face proportion.")

        if item["hairLength"] == req.hairLength:
            score += 14
            reasons.append(f"Matches your {req.hairLength.lower()} hair length preference.")

        if item["hairTexture"] == req.hairTexture:
            score += 12
            reasons.append(f"Works naturally with {req.hairTexture.lower()} texture.")

        if item["hairType"] == req.hairType:
            score += 8
            reasons.append(f"Suitable for {req.hairType.lower()} hair density.")

        if item["maintenance"] == req.maintenance:
            score += 8
            reasons.append(f"Fits a {req.maintenance.lower()}-maintenance grooming routine.")

        if pref_lower and (
            pref_lower in item["name"].lower()
            or pref_lower in item["description"].lower()
            or any(pref_lower in kw.lower() for kw in item.get("matchingServiceKeywords", []))
        ):
            score += 10
            reasons.append("Aligns closely with your preferred style notes.")

        if not reasons:
            reasons.append(f"Versatile option adaptable during an in-salon consultation for {req.hairTexture.lower()} hair.")

        bounded = min(99, max(45, score))
        scored.append(
            RecommendedHairstyleItem(
                hairstyle=HairstyleItemSchema(**item),
                suitabilityScore=bounded,
                explanation=" ".join(reasons) + " " + item["stylingTips"],
            )
        )

    scored.sort(key=lambda r: r.suitabilityScore, reverse=True)
    return RecommendHairstylesResponse(
        recommendations=scored[:6],
        disclaimer=RECOMMENDATION_DISCLAIMER,
        providerMode="weighted_rule_engine_v1",
    )


def score_and_rank_salons(req: RecommendSalonsRequest) -> RecommendSalonsResponse:
    """
    Scores ONLY real salon candidates provided from PostgreSQL via NestJS.
    Normalizes each criterion to [0, 1] before applying configurable weights.
    """
    candidates = req.candidates
    if not candidates:
        return RecommendSalonsResponse(recommendations=[], weightsUsed=req.weights)

    prices = [c.matchingService.price for c in candidates]
    min_price = min(prices)
    max_price = max(prices)
    price_span = max(max_price - min_price, 1.0)

    weights = req.weights
    total_w = max(
        weights.expertise + weights.rating + weights.distance + weights.availability + weights.price,
        0.0001,
    )
    w_exp = weights.expertise / total_w
    w_rat = weights.rating / total_w
    w_dist = weights.distance / total_w
    w_avail = weights.availability / total_w
    w_price = weights.price / total_w

    style_tokens = {tok.lower() for tok in req.hairstyleName.split() if len(tok) > 2}
    for kw in req.hairstyleKeywords:
        style_tokens.add(kw.lower())

    results: List[RecommendedSalonResult] = []
    max_radius = max(req.radiusKm, 5.0)

    for c in candidates:
        # 1. Expertise score (0..1)
        svc_name = c.matchingService.name.lower()
        worker_spec = c.topWorker.specialization.lower() if c.topWorker else ""
        keyword_hits = sum(1 for tok in style_tokens if tok in svc_name or tok in worker_spec)
        exp_years_score = min((c.topWorker.experience if c.topWorker else 2) / 10.0, 1.0)
        expertise_norm = min(1.0, 0.45 + min(keyword_hits * 0.2, 0.35) + exp_years_score * 0.2)

        # 2. Rating score (0..1)
        rating_norm = min(max(c.rating / 5.0, 0.0), 1.0) if c.reviewCount > 0 or c.rating > 0 else 0.7

        # 3. Distance score (0..1)
        if c.distanceKm is not None:
            distance_norm = max(0.0, min(1.0, 1.0 - (c.distanceKm / max_radius)))
        else:
            distance_norm = 0.5

        # 4. Availability score (0..1)
        availability_norm = 1.0 if (c.isOpenNow and c.nextAvailableSlot) else (0.55 if c.nextAvailableSlot else 0.2)

        # 5. Price suitability (0..1)
        price_norm = 1.0 if max_price == min_price else max(0.0, 1.0 - ((c.matchingService.price - min_price) / price_span))

        weighted_score = (
            expertise_norm * w_exp
            + rating_norm * w_rat
            + distance_norm * w_dist
            + availability_norm * w_avail
            + price_norm * w_price
        ) * 100.0

        reasons: List[str] = [f"Offers {c.matchingService.name} (₹{int(c.matchingService.price)} · {c.matchingService.durationMinutes} min)."]
        if c.topWorker:
            reasons.append(
                f"Stylist {c.topWorker.name} brings {c.topWorker.experience} yrs experience in {c.topWorker.specialization}."
            )
        if c.rating >= 4.0 and c.reviewCount > 0:
            reasons.append(f"Rated {c.rating:.1f}/5 across {c.reviewCount} verified customer review(s).")
        if c.isOpenNow and c.nextAvailableSlot:
            reasons.append(f"Currently open with next live slot at {c.nextAvailableSlot} IST.")
        elif c.nextAvailableSlot:
            reasons.append(f"Next bookable appointment available on {c.nextAvailableDate} at {c.nextAvailableSlot} IST.")
        else:
            reasons.append("Verified salon on StyleHub (check studio calendar for upcoming slots).")

        if c.distanceKm is not None:
            reasons.append(f"Located {c.distanceKm:.1f} km from your search coordinates.")

        results.append(
            RecommendedSalonResult(
                salonId=c.salonId,
                salonName=c.salonName,
                salonCoverImage=c.salonCoverImage,
                city=c.city,
                address=c.address,
                rating=c.rating,
                reviewCount=c.reviewCount,
                distanceKm=c.distanceKm,
                isOpenNow=c.isOpenNow,
                nextAvailableSlot=c.nextAvailableSlot,
                nextAvailableDate=c.nextAvailableDate,
                matchingService=c.matchingService,
                topWorker=c.topWorker,
                recommendationScore=round(weighted_score, 1),
                scoreBreakdown=ScoreBreakdown(
                    expertise=round(expertise_norm * 100, 1),
                    rating=round(rating_norm * 100, 1),
                    distance=round(distance_norm * 100, 1),
                    availability=round(availability_norm * 100, 1),
                    price=round(price_norm * 100, 1),
                ),
                reasons=reasons,
            )
        )

    results.sort(key=lambda r: r.recommendationScore, reverse=True)
    return RecommendSalonsResponse(recommendations=results, weightsUsed=req.weights)

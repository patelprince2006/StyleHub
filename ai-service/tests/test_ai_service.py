import io
import time
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from app.config import get_settings
from app.main import app

client = TestClient(app)
API_HEADERS = {"X-AI-Service-Key": get_settings().AI_SERVICE_API_KEY}


def _make_portrait_bytes(width: int = 420, height: int = 520, fmt: str = "JPEG") -> bytes:
    img = Image.new("RGB", (width, height), (242, 234, 224))
    draw = ImageDraw.Draw(img)
    # Draw hair crown silhouette
    draw.ellipse([105, 55, 315, 250], fill=(38, 30, 26))
    # Draw oval face with facial features for realistic CV contrast
    draw.ellipse([125, 110, 295, 385], fill=(226, 188, 158))
    draw.ellipse([160, 210, 186, 224], fill=(45, 35, 30))
    draw.ellipse([234, 210, 260, 224], fill=(45, 35, 30))
    draw.line([(210, 220), (206, 275), (218, 280)], fill=(175, 128, 102), width=3)
    draw.arc([182, 300, 238, 330], start=10, end=170, fill=(165, 85, 82), width=3)
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    return buf.getvalue()


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "activeTryOnProvider" in body


def test_internal_api_key_required():
    img_bytes = _make_portrait_bytes()
    res = client.post(
        "/ai/analyze-face",
        files={"image": ("portrait.jpg", img_bytes, "image/jpeg")},
    )
    assert res.status_code == 401


def test_valid_portrait_face_analysis():
    img_bytes = _make_portrait_bytes()
    res = client.post(
        "/ai/analyze-face",
        headers=API_HEADERS,
        files={"image": ("portrait.jpg", img_bytes, "image/jpeg")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["estimatedFaceShape"] in {"OVAL", "ROUND", "SQUARE", "RECTANGLE", "HEART", "DIAMOND"}
    assert 0.0 < data["confidence"] <= 1.0
    assert data["measurements"]["faceLengthPx"] > 0
    assert len(data["landmarks"]) >= 9
    assert len(data["recommendedHairstyles"]) >= 1
    assert "not a medical" in data["disclaimer"].lower()


def test_invalid_file_and_undersized_and_oversized_rejected():
    # Invalid text file
    bad_file = client.post(
        "/ai/analyze-face",
        headers=API_HEADERS,
        files={"image": ("notes.txt", b"not an image", "text/plain")},
    )
    assert bad_file.status_code == 400

    # Undersized 80x80 image
    small_bytes = _make_portrait_bytes(width=80, height=80, fmt="PNG")
    too_small = client.post(
        "/ai/analyze-face",
        headers=API_HEADERS,
        files={"image": ("tiny.png", small_bytes, "image/png")},
    )
    assert too_small.status_code == 400

    # Oversized > 8MB payload
    oversized_bytes = b"\xff\xd8\xff" + (b"0" * (9 * 1024 * 1024))
    too_big = client.post(
        "/ai/analyze-face",
        headers=API_HEADERS,
        files={"image": ("huge.jpg", oversized_bytes, "image/jpeg")},
    )
    assert too_big.status_code == 413


def test_async_virtual_tryon_job_lifecycle():
    img_bytes = _make_portrait_bytes()
    create_res = client.post(
        "/ai/try-on",
        headers=API_HEADERS,
        data={"hairstyleId": "mid-fade", "consentGranted": "true"},
        files={"image": ("portrait.jpg", img_bytes, "image/jpeg")},
    )
    assert create_res.status_code == 200
    job = create_res.json()
    assert job["hairstyleId"] == "mid-fade"
    job_id = job["jobId"]

    # Poll until completed
    final_data = None
    for _ in range(15):
        poll_res = client.get(f"/ai/try-on/jobs/{job_id}", headers=API_HEADERS)
        assert poll_res.status_code == 200
        body = poll_res.json()
        if body["status"] == "COMPLETED":
            final_data = body
            break
        time.sleep(0.1)

    assert final_data is not None
    assert final_data["generatedImageDataUrl"].startswith("data:image/jpeg;base64,")
    assert "providerLabel" in final_data


def test_hairstyle_and_salon_recommendations():
    hs_res = client.post(
        "/ai/recommend-hairstyles",
        headers=API_HEADERS,
        json={
            "faceShape": "ROUND",
            "hairLength": "MEDIUM",
            "hairTexture": "STRAIGHT",
            "hairType": "MEDIUM",
            "maintenance": "LOW",
            "preferredCategory": "MEN",
        },
    )
    assert hs_res.status_code == 200
    recs = hs_res.json()["recommendations"]
    assert len(recs) >= 3
    names = [r["hairstyle"]["name"] for r in recs]
    assert any(n in names for n in ("Textured Crop", "Side Part", "Low Fade"))

    salon_res = client.post(
        "/ai/recommend-salons",
        headers=API_HEADERS,
        json={
            "hairstyleName": "Mid Fade",
            "hairstyleKeywords": ["fade", "barber"],
            "radiusKm": 20,
            "candidates": [
                {
                    "salonId": "s1",
                    "salonName": "Urban Cuts",
                    "city": "Mumbai",
                    "address": "Bandra West",
                    "rating": 4.9,
                    "reviewCount": 40,
                    "distanceKm": 1.5,
                    "isOpenNow": True,
                    "nextAvailableSlot": "17:00",
                    "nextAvailableDate": "2026-12-20",
                    "matchingService": {
                        "id": "sv1",
                        "name": "Precision Mid Fade",
                        "category": "Haircut & Styling",
                        "price": 500,
                        "durationMinutes": 45,
                    },
                    "topWorker": {
                        "id": "w1",
                        "name": "Vikram",
                        "specialization": "Master Barber & Fade Specialist",
                        "experience": 9,
                        "averageRating": 4.9,
                    },
                },
                {
                    "salonId": "s2",
                    "salonName": "Far Budget Salon",
                    "city": "Mumbai",
                    "address": "Powai",
                    "rating": 3.8,
                    "reviewCount": 5,
                    "distanceKm": 18.0,
                    "isOpenNow": False,
                    "nextAvailableSlot": None,
                    "nextAvailableDate": None,
                    "matchingService": {
                        "id": "sv2",
                        "name": "Basic Haircut",
                        "category": "Haircut & Styling",
                        "price": 750,
                        "durationMinutes": 30,
                    },
                    "topWorker": None,
                },
            ],
        },
    )
    assert salon_res.status_code == 200
    ranked = salon_res.json()["recommendations"]
    assert ranked[0]["salonId"] == "s1"
    assert ranked[0]["recommendationScore"] > ranked[1]["recommendationScore"]
    assert len(ranked[0]["reasons"]) >= 3


def test_chatbot_medical_guardrail_and_product_grounding():
    med_res = client.post(
        "/ai/chat",
        headers=API_HEADERS,
        json={"message": "Can you diagnose why I have alopecia and bleeding scalp sores?"},
    )
    assert med_res.status_code == 200
    med_data = med_res.json()
    assert med_data["medicalDisclaimerTriggered"] is True
    assert "dermatologist" in med_data["reply"].lower()

    prod_res = client.post(
        "/ai/chat",
        headers=API_HEADERS,
        json={
            "message": "Suggest a product for styling my textured crop",
            "preferredHairstyle": "Textured Crop",
            "products": [
                {
                    "id": "p1",
                    "name": "Atelier Matte Sculpting Clay Wax",
                    "brand": "Maison Noir",
                    "category": "Hair Wax",
                    "description": "Matte clay for Textured Crop",
                    "price": 690,
                    "volume": "100 g",
                    "stock": 12,
                    "rating": 4.8,
                    "suitableHairTypes": ["MEDIUM"],
                    "suitableHairstyles": ["Textured Crop", "Mid Fade"],
                }
            ],
        },
    )
    assert prod_res.status_code == 200
    prod_data = prod_res.json()
    assert "p1" in prod_data["matchedProductIds"]
    assert "Atelier Matte Sculpting Clay Wax" in prod_data["reply"]

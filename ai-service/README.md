# StyleHub AI Service (FastAPI)

Python microservice powering StyleHub Phase 3 AI capabilities:
- **Face Shape Analysis (`POST /ai/analyze-face`)**: MediaPipe FaceMesh 468-landmark proportion estimation (with OpenCV Cascade/contour fallback) outputting `OVAL`, `ROUND`, `SQUARE`, `RECTANGLE`, `HEART`, or `DIAMOND`, proportion telemetry, uncertainty notes, and non-medical disclaimer.
- **Virtual Hairstyle Try-On (`POST /ai/try-on`, `GET /ai/try-on/jobs/{jobId}`)**: Async job queue with Replicate / Hugging Face external model integration when tokens are provided, plus a clearly labelled Local CV Preview fallback mode (`isDemoMode=true`).
- **Recommendation Engines (`POST /ai/recommend-hairstyles`, `POST /ai/recommend-salons`)**: Preference-based hairstyle recommendation and configurable-weight scoring over real PostgreSQL salon records.
- **StyleHub AI Assistant (`POST /ai/chat`)**: Optional OpenAI-backed grounded chat (when `OPENAI_API_KEY` is configured) or grounded database synthesis (`grounded_assistant_demo`) with strict medical safety guardrails.

## Setup & Local Run

```bash
cd ai-service
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Tests

```bash
.venv\Scripts\pytest.exe tests -v
```

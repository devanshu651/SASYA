# SASYA

Climate-resilient post-harvest storage and supply chain optimization for Team
Lazarus. The first demo tracks one onion lot and compares selling today with
waiting.

## Repository layout

| Path | Owner | Purpose |
| --- | --- | --- |
| `backend/` | Developer A | FastAPI service, Python dependencies and tests |
| `contracts/v1/` | Developer A | Shared JSON examples from pages 3–4 of the development plan |
| `scripts/` | Developer A | Reserved for the simulator and smoke test |
| `frontend/` | Developer B | React dashboard |
| `firmware/` | Developer B | ESP32 sketch and hardware setup notes |

## Run the API on Windows

Install Python 3.11. Open Command Prompt in the repository root and run:

```bat
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

In a second Command Prompt, check the health endpoint:

```bat
curl.exe -i http://127.0.0.1:8000/api/v1/health
```

Expected response is HTTP 200 with `{"ok":true}`. Run the health test from
`backend/` with:

```bat
.venv\Scripts\python.exe -m pytest
```

## Developer B setup

See the [dashboard setup](frontend/README.md) and [firmware setup](firmware/README.md).
The shared API examples are in `contracts/v1/`. The backend currently serves
the health endpoint.

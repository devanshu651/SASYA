# SASYA

Climate-resilient post-harvest storage and supply chain optimization for Team
Lazarus. The first demo tracks one onion lot and compares selling today with
waiting.

## Repository layout

| Path | Owner | Purpose |
| --- | --- | --- |
| `backend/` | Developer A | FastAPI service, Python dependencies and tests |
| `contracts/v1/` | Developer A | Shared JSON examples from pages 3–4 of the development plan |
| `scripts/` | Developer A | ESP32 simulator |
| `frontend/` | Developer B | React dashboard |
| `firmware/` | Developer B | ESP32 sketch and hardware setup notes |

## Run the API on Windows

Install Python 3.11. Open Command Prompt in the repository root and run:

```bat
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
set "DEVICE_KEY=replace-with-a-temporary-demo-key"
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

In a second Command Prompt, check the health endpoint:

```bat
curl.exe -i http://127.0.0.1:8000/api/v1/health
```

Expected response is HTTP 200 with `{"ok":true}`. Run the backend tests from
`backend/` with:

```bat
.venv\Scripts\python.exe -m pytest
```

## Send a reading

Use the same temporary key in the server and sender prompts. Replace the
placeholder in both commands. Set `DEVICE_KEY` before starting Uvicorn each
time you open a new Command Prompt. Keep the key out of the dashboard and Git.

From the repository root in the second prompt, send the v1 example twice.

```bat
set "DEVICE_KEY=replace-with-a-temporary-demo-key"
curl.exe -i -H "Content-Type: application/json" -H "X-Device-Key: %DEVICE_KEY%" --data-binary "@contracts/v1/reading.json" http://127.0.0.1:8000/api/v1/readings
```

The first save returns HTTP 200 with `{"accepted":true,"duplicate":false}`.
Running the curl command again returns `{"accepted":true,"duplicate":true}`.
SQLite keeps the first row for each `(device_id, event_id)` in `backend/sasya.db`,
including across restarts. For live uploads, send the UTC capture time ending
in `Z` and a unique boot ID plus counter for each new event. Reuse both on retries.

Missing or incorrect keys return HTTP 401. Invalid readings return HTTP 422.

## Run the simulator on Windows

Start the API first. In a second Command Prompt at the repository root,
use the same temporary key you set for Uvicorn.

```bat
set "DEVICE_KEY=replace-with-a-temporary-demo-key"
backend\.venv\Scripts\python.exe scripts\simulate.py
```

The simulator sends a fresh `ESP-01` reading for `LOT-001` every five seconds.
Each run gets a new boot ID. Readings use `source: "simulated"` and cycle
through a 30-second demo. The simulated fan turns on at 70% humidity and
turns off below 65%.

For a dashboard check, run Vite with `VITE_USE_MOCK=false` and
`VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`. Open the
[warehouse dashboard](http://127.0.0.1:5173/app/dashboard) and watch the
capture time advance. Expect both `INSPECT` and `NORMAL` during the cycle.
Press Ctrl+C in the simulator window before switching to the ESP32.
With the API still running and the feed stopped, the dashboard should
show `STALE` on the first refresh after 30 seconds.

## Check the latest reading

Open [the latest reading for LOT-001](http://127.0.0.1:8000/api/v1/lots/LOT-001/latest)
in a browser. The dashboard can request this URL every five seconds without a
device key. The API selects the newest capture time and breaks ties by the
last inserted row, so a delayed upload cannot replace a newer reading.

| Demo condition | Status |
| --- | --- |
| No readings saved yet | `NO_DATA` with `reading: null` |
| Reading older than 30 seconds | `STALE` with the last reading |
| Fresh reading at 70% humidity or higher | `INSPECT` |
| Fresh reading below 70% humidity | `NORMAL` |

The example in `reading.json` has a fixed timestamp. Its status is `STALE`
once that timestamp is over 30 seconds old, even if you just uploaded it.

## Developer B setup

See the [dashboard setup](frontend/README.md) and [firmware setup](firmware/README.md).
The shared API examples are in `contracts/v1/`.

import os
from secrets import compare_digest
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .readings import LatestReading, Reading, latest_reading, save_reading

app = FastAPI(title="SASYA")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/api/v1/health")
def health() -> dict[str, bool]:
    return {"ok": True}


def require_device_key(x_device_key: Annotated[str | None, Header()] = None) -> None:
    expected = os.getenv("DEVICE_KEY")
    if not expected or not x_device_key or not compare_digest(
        x_device_key.encode(), expected.encode()
    ):
        raise HTTPException(status_code=401, detail="Missing or invalid device key")


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
    error = exc.errors()[0]
    field = ".".join(str(part) for part in error["loc"])
    return JSONResponse(status_code=422, content={"detail": f"{field}: {error['msg']}"})


@app.post("/api/v1/readings", dependencies=[Depends(require_device_key)])
def post_reading(reading: Reading) -> dict[str, bool]:
    inserted = save_reading(reading)
    return {"accepted": True, "duplicate": not inserted}


@app.get("/api/v1/lots/{lot_id}/latest")
def get_latest(lot_id: str, response: Response) -> LatestReading:
    if lot_id != "LOT-001":
        raise HTTPException(status_code=404, detail="Unknown lot")
    response.headers["Cache-Control"] = "no-store"
    return latest_reading(lot_id)

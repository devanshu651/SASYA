import sqlite3
from collections.abc import Iterator
from contextlib import closing, contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

DATABASE = Path(__file__).resolve().parents[1] / "sasya.db"
# Compare UTC seconds and fractional digits separately so .1Z and .100Z tie.
LATEST_ORDER = """
    substr(captured_at, 1, 19) DESC,
    rtrim(substr(captured_at, 21), '0Z') DESC,
    id DESC
"""


class Reading(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", allow_inf_nan=False)

    device_id: Literal["ESP-01"]
    lot_id: Literal["LOT-001"]
    event_id: str = Field(pattern=r"\S")
    captured_at: str = Field(
        pattern=r"^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z$"
    )
    temperature_c: float
    humidity_pct: float = Field(ge=0, le=100)
    fan_on: bool
    source: Literal["device", "simulated"]

    @field_validator("captured_at")
    @classmethod
    def validate_capture_time(cls, value: str) -> str:
        if datetime.fromisoformat(value) > datetime.now(UTC) + timedelta(seconds=30):
            raise ValueError("Reading is more than 30 seconds in the future")
        return value


class LatestReading(BaseModel):
    reading: Reading | None
    status: Literal["NO_DATA", "STALE", "INSPECT", "NORMAL"]


@contextmanager
def open_database() -> Iterator[sqlite3.Connection]:
    with closing(sqlite3.connect(DATABASE)) as db, db:
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS readings (
                id INTEGER PRIMARY KEY,
                device_id TEXT NOT NULL,
                lot_id TEXT NOT NULL,
                event_id TEXT NOT NULL,
                captured_at TEXT NOT NULL,
                temperature_c REAL NOT NULL,
                humidity_pct REAL NOT NULL,
                fan_on INTEGER NOT NULL,
                source TEXT NOT NULL,
                UNIQUE (device_id, event_id)
            )
            """
        )
        db.execute(
            f"CREATE INDEX IF NOT EXISTS readings_latest ON readings (lot_id, {LATEST_ORDER})"
        )
        yield db


def save_reading(reading: Reading) -> bool:
    """Return True only for the first insert of a device event."""
    with open_database() as db:
        cursor = db.execute(
            """
            INSERT INTO readings (
                device_id, lot_id, event_id, captured_at,
                temperature_c, humidity_pct, fan_on, source
            ) VALUES (
                :device_id, :lot_id, :event_id, :captured_at,
                :temperature_c, :humidity_pct, :fan_on, :source
            )
            ON CONFLICT (device_id, event_id) DO NOTHING
            """,
            reading.model_dump(),
        )
        return cursor.rowcount == 1


def latest_reading(lot_id: str) -> LatestReading:
    with open_database() as db:
        db.row_factory = sqlite3.Row
        row = db.execute(
            f"""
            SELECT device_id, lot_id, event_id, captured_at,
                   temperature_c, humidity_pct, fan_on, source
            FROM readings
            WHERE lot_id = ?
            ORDER BY {LATEST_ORDER}
            LIMIT 1
            """,
            (lot_id,),
        ).fetchone()

    if row is None:
        return LatestReading(reading=None, status="NO_DATA")

    data = dict(row)
    data["fan_on"] = bool(data["fan_on"])
    reading = Reading.model_validate(data)
    age = datetime.now(UTC) - datetime.fromisoformat(reading.captured_at)
    if age > timedelta(seconds=30):
        status = "STALE"
    elif reading.humidity_pct >= 70:
        status = "INSPECT"
    else:
        status = "NORMAL"
    return LatestReading(reading=reading, status=status)

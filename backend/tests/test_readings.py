import json
import sqlite3
from contextlib import closing
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app import readings
from app.main import app

URL = "/api/v1/readings"
LATEST_URL = "/api/v1/lots/LOT-001/latest"
HEADERS = {"X-Device-Key": "test-key"}
EXAMPLE = Path(__file__).resolve().parents[2] / "contracts" / "v1" / "reading.json"


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(readings, "DATABASE", tmp_path / "test.db")
    monkeypatch.setenv("DEVICE_KEY", "test-key")
    with TestClient(app) as client:
        yield client


@pytest.fixture
def reading():
    data = json.loads(EXAMPLE.read_text(encoding="utf-8"))
    data["captured_at"] = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    return data


def test_retry_preserves_original_reading(client, reading):
    first = client.post(URL, headers=HEADERS, json=reading)
    assert first.status_code == 200
    assert first.json() == {"accepted": True, "duplicate": False}

    replay = client.post(URL, headers=HEADERS, json={**reading, "humidity_pct": 10})
    assert replay.status_code == 200
    assert replay.json() == {"accepted": True, "duplicate": True}

    with closing(sqlite3.connect(readings.DATABASE)) as db:
        db.row_factory = sqlite3.Row
        rows = db.execute("SELECT * FROM readings").fetchall()
    assert len(rows) == 1
    assert {key: rows[0][key] for key in reading} == reading


def test_distinct_device_events_are_saved(client, reading):
    for counter, humidity in enumerate([0, 100]):
        event = dict(reading, source="device", event_id=f"boot8-{counter}", humidity_pct=humidity)
        response = client.post(URL, headers=HEADERS, json=event)
        assert response.status_code == 200
        assert response.json() == {"accepted": True, "duplicate": False}

    with closing(sqlite3.connect(readings.DATABASE)) as db:
        assert db.execute("SELECT COUNT(*) FROM readings").fetchone()[0] == 2


@pytest.mark.parametrize("headers", [{}, {"X-Device-Key": "wrong"}])
def test_missing_or_wrong_key(client, reading, headers):
    response = client.post(URL, headers=headers, json=reading)
    assert response.status_code == 401
    assert isinstance(response.json()["detail"], str)
    assert not readings.DATABASE.exists()


def test_unconfigured_key_rejects_writes(client, reading, monkeypatch):
    monkeypatch.delenv("DEVICE_KEY")
    assert client.post(URL, headers=HEADERS, json=reading).status_code == 401
    assert not readings.DATABASE.exists()


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("device_id", "ESP-02"),
        ("lot_id", "LOT-002"),
        ("event_id", " "),
        ("captured_at", "2026-02-30T00:00:00Z"),
        ("captured_at", "2026-01-01T00:00:00+00:00"),
        ("temperature_c", "28.5"),
        ("temperature_c", True),
        ("humidity_pct", -1),
        ("humidity_pct", 101),
        ("fan_on", 1),
        ("source", "unknown"),
    ],
)
def test_invalid_fields(client, reading, field, value):
    reading[field] = value
    response = client.post(URL, headers=HEADERS, json=reading)
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)
    assert not readings.DATABASE.exists()


def test_missing_field_and_future_reading(client, reading):
    future = datetime.now(UTC) + timedelta(minutes=1)
    reading["captured_at"] = future.isoformat().replace("+00:00", "Z")
    assert client.post(URL, headers=HEADERS, json=reading).status_code == 422
    del reading["captured_at"]
    assert client.post(URL, headers=HEADERS, json=reading).status_code == 422
    assert not readings.DATABASE.exists()


@pytest.mark.parametrize("body", ['{"device_id":', EXAMPLE.read_text().replace("28.5", "1e999")])
def test_malformed_or_nonfinite_json(client, body):
    response = client.post(
        URL, headers={**HEADERS, "Content-Type": "application/json"}, content=body
    )
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)
    assert not readings.DATABASE.exists()


def test_latest_before_first_upload(client):
    response = client.get(LATEST_URL)
    assert response.status_code == 200
    assert response.json() == {"reading": None, "status": "NO_DATA"}


def test_unknown_lot(client):
    response = client.get("/api/v1/lots/LOT-002/latest")
    assert response.status_code == 404
    assert response.json() == {"detail": "Unknown lot"}


def test_dashboard_example_and_stale_cutoff(client):
    sample = json.loads(EXAMPLE.read_text(encoding="utf-8"))
    expected = json.loads(EXAMPLE.with_name("latest.json").read_text(encoding="utf-8"))
    captured = datetime.fromisoformat(sample["captured_at"])
    origin = "http://127.0.0.1:5173"
    with patch("app.readings.datetime", wraps=datetime) as clock:
        clock.now.return_value = captured + timedelta(seconds=5)
        assert client.post(URL, headers=HEADERS, json=sample).status_code == 200
        response = client.get(LATEST_URL, headers={"Origin": origin})
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == origin
        assert response.headers["cache-control"] == "no-store"
        assert response.json() == expected
        assert response.json()["reading"]["fan_on"] is True

        clock.now.return_value = captured + timedelta(seconds=30)
        assert client.get(LATEST_URL).json()["status"] == "INSPECT"
        clock.now.return_value += timedelta(microseconds=1)
        assert client.get(LATEST_URL).json() == {"reading": sample, "status": "STALE"}


@pytest.mark.parametrize(("humidity", "status"), [(69.9, "NORMAL"), (70, "INSPECT")])
def test_device_humidity_threshold(client, reading, humidity, status):
    reading.update(humidity_pct=humidity, source="device", fan_on=False)
    assert client.post(URL, headers=HEADERS, json=reading).status_code == 200
    result = client.get(LATEST_URL).json()
    assert result == {"reading": reading, "status": status}
    assert result["reading"]["fan_on"] is False


@pytest.mark.parametrize(
    ("first", "second", "winner"),
    [
        ("08:00:02Z", "08:00:01Z", "boot7-1"),
        ("08:00:01Z", "08:00:01Z", "boot7-2"),
        ("08:00:01.0001Z", "08:00:01Z", "boot7-1"),
        ("08:00:01.100Z", "08:00:01.1Z", "boot7-2"),
    ],
)
def test_latest_uses_capture_time_then_insertion_order(client, reading, first, second, winner):
    for count, timestamp in enumerate([first, second], start=1):
        reading.update(event_id=f"boot7-{count}", captured_at=f"2025-01-01T{timestamp}")
        assert client.post(URL, headers=HEADERS, json=reading).status_code == 200
    assert client.get(LATEST_URL).json()["reading"]["event_id"] == winner

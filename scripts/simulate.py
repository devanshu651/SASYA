"""Send simulated ESP-01 readings to the local SASYA API every five seconds."""

import os
import time
from datetime import UTC, datetime
from itertools import cycle
from uuid import uuid4

import httpx

URL = "http://127.0.0.1:8000/api/v1/readings"
INTERVAL_SECONDS = 5
# (temperature in Celsius, relative humidity in percent)
SAMPLES = [(28.5, 75), (28.1, 72), (27.8, 68), (27.4, 63), (27.6, 66), (28.0, 70)]


def simulated_readings():
    boot_id = uuid4().hex
    fan_on = False
    for counter, (temperature, humidity) in enumerate(cycle(SAMPLES), start=1):
        if humidity >= 70:
            fan_on = True
        elif humidity < 65:
            fan_on = False

        yield {
            "device_id": "ESP-01",
            "lot_id": "LOT-001",
            "event_id": f"{boot_id}-{counter}",
            "captured_at": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "temperature_c": temperature,
            "humidity_pct": humidity,
            "fan_on": fan_on,
            "source": "simulated",
        }


def main():
    key = os.getenv("DEVICE_KEY")
    if not key:
        raise SystemExit("Set DEVICE_KEY to the same temporary key used by the backend.")

    print(f"Sending simulated readings to {URL}. Press Ctrl+C to stop.")
    with httpx.Client(headers={"X-Device-Key": key}, timeout=3, trust_env=False) as client:
        for reading in simulated_readings():
            next_send = time.monotonic() + INTERVAL_SECONDS
            try:
                response = client.post(URL, json=reading)
                if response.status_code == 401:
                    raise SystemExit("HTTP 401. Check DEVICE_KEY in both terminals.")
                response.raise_for_status()
                print(
                    f"{reading['captured_at']}  {reading['temperature_c']} C  "
                    f"{reading['humidity_pct']}%  fan={reading['fan_on']}  {response.text}"
                )
            except httpx.HTTPError as error:
                print(f"Upload failed ({error}). Sending a fresh reading next cycle.")
            time.sleep(max(0, next_send - time.monotonic()))


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("Simulator stopped.")

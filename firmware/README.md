# SASYA ESP32 firmware

The first Arduino sketch targets ESP32 DevKit V1. ESP-01 and LOT-001 are the current v1 example IDs for SASYA's multi-crop platform.

The shared contract was read from pages 3–4 of SASYA_Development_Plan.pdf in Downloads before implementation. This workspace has no contracts/v1/reading.json.

## Serial-only default

Open SasyaDevice/SasyaDevice.ino. With no Settings.h present, the sketch prints one simulated JSON reading every five seconds at 115200 baud. It needs no Wi-Fi configuration or backend. Compilation requires the ESP32 board package. Running Serial output requires an ESP32.

Example output (the actual boot identifier changes).

~~~json
{"device_id":"ESP-01","lot_id":"LOT-001","event_id":"0123456789abcdef0123456789abcdef-1","captured_at":"2026-12-29T08:00:05Z","temperature_c":28.5,"humidity_pct":75.0,"fan_on":false,"source":"simulated"}
~~~

All nine fields use the v1 names and types. Humidity is numeric percent, fan_on is boolean and source is simulated. Diagnostics start with # so JSON lines can be identified easily.

Serial-only time is an example clock starting at 2026-12-29T08:00:00Z plus monotonic uptime. It is illustrative UTC. Wi-Fi mode uses synchronized UTC instead. A random 128-bit boot identifier plus a 64-bit counter identifies each reading. Replays preserve the complete original payload.

The sample fan state is false. No GPIO is driven. Tomorrow, replace acquireSample() with DHT11 acquisition, return false on sensor failure and set source to device. The shared formatter and transport keep the same JSON shape.

## Arduino IDE setup

1. Install Arduino IDE 2.x. In File > Preferences, add this stable index to Additional Boards Manager URLs.

   https://espressif.github.io/arduino-esp32/package_esp32_index.json

2. Install esp32 by Espressif Systems through Boards Manager. The sketch targets Arduino-ESP32 3.x. Record the exact package version when the first board compile is performed.
3. Open SasyaDevice/SasyaDevice.ino and select ESP32 Dev Module for the planned ESP32 DevKit V1.
4. Keep Settings.h absent and select Verify. A connected board is unnecessary for compilation. Uploading requires the physical ESP32 and its USB serial port.
5. After uploading, open Serial Monitor at 115200 baud. Expect the Serial-only diagnostic and the first JSON line after about five seconds. Subsequent lines should be about five seconds apart.
6. Confirm event counters and example capture times advance, source is simulated, numeric fields are unquoted and fan_on is false. Reset and confirm a new boot identifier.

Only libraries included in the ESP32 board package are needed. DHT11 acquisition and library selection follow during the sensor test. [Official installation guide](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html)

If Arduino CLI and the ESP32 board package are installed, run from the SASYA root.

~~~powershell
arduino-cli compile --fqbn esp32:esp32:esp32 --build-path firmware/build/esp32 firmware/SasyaDevice
~~~

## Optional private LAN mode

Copy SasyaDevice/Settings.example.h to SasyaDevice/Settings.h and replace its dummy values. The example opts into Wi-Fi mode. The firmware .gitignore excludes Settings.h files and build output. Keep credentials and the ingestion key in the local settings file.

Set READINGS_URL to the full laptop LAN URL ending in /api/v1/readings. Use the laptop LAN IP rather than 127.0.0.1. Coordinate the port, private network listener and DEVICE_KEY with Developer A. The ESP32 needs a reachable 2.4 GHz Wi-Fi network and NTP server.

Wi-Fi connection is asynchronous. No readings are captured or posted until the time synchronization callback runs. UTC is configured with zero offsets. Before sync, Serial prints a waiting diagnostic. After sync, the clock continues through network outages.

Each valid reading is printed and queued for POST with Content-Type application/json and X-Device-Key. Only HTTP 200 removes an acknowledged reading, including a duplicate acknowledgement. Transient failures retain the payload and retry after five seconds. Permanent 4xx rejections other than 408/429 remove the rejected payload and print its status.

The queue holds 60 readings in RAM, drops the oldest on overflow and clears on reboot. Successful requests can drain the backlog at 100 ms intervals. Wi-Fi reconnection attempts are spaced 15 seconds apart. Bounded HTTP timeouts may delay the Serial cadence during networking.

This initial transport uses the private HTTP LAN endpoint from the plan. SSID, password, device key, URL and response bodies are excluded from Serial diagnostics. A future remote transport needs an agreed TLS configuration.

## Verification performed

- Read all seven pages of the shared plan.
- No installed Arduino IDE, PlatformIO or ESP32 core was found. A later official Arduino CLI download was blocked by Windows Application Control before execution. Both Serial-only and dummy Wi-Fi compile attempts were blocked. See [the compile verification report](COMPILE_VERIFICATION.md) for exact errors, commands and results.
- Compiled tests/reading_test.cpp with MinGW g++ using C++11, Wall, Wextra and Werror. This checks host compilation of the shared formatter, queue and test harness.
- Windows Application Control blocked executing that host binary, including an elevated retry. Its runtime assertions remain unexecuted.
- Ran tests/verify_contract.py successfully against the formatter's actual JSON template. It checks exact fields, IDs, numeric/boolean types and the UTC example. This validates the extracted template only.
- Confirmed the demo epoch resolves to 2026-12-29T08:00:00Z.
- Physical Serial timing, boot IDs, Wi-Fi, UTC synchronization, HTTP ingestion and replay remain pending.

The host C++ harness includes invalid sample rejection, output buffer sizing, overflow and queue retry preservation. On a workstation that permits local executables, run these from the SASYA root.

~~~powershell
New-Item -ItemType Directory -Force firmware/build
g++ -std=c++11 -Wall -Wextra -Werror firmware/tests/reading_test.cpp -o firmware/build/reading_test.exe
firmware/build/reading_test.exe
python firmware/tests/verify_contract.py
~~~

## Planned hardware and handoff

| Part | Future role |
| --- | --- |
| ESP32 DevKit V1 | Controller and Wi-Fi |
| DHT11 | Temperature and humidity |
| 5 V DC fan and D4184 module | Ventilation bench test |
| Red/green LEDs and active buzzer | Local indications |
| Breadboard and jumper wires | Prototype |
| External regulated power supply | Fan power |

Pin assignments, DHT11 acquisition, fan wiring/control and physical tests are future hardware work. With Developer A, verify fresh simulated ingestion, duplicate replay, invalid key rejection and latest-reading behavior before moving to the sensor.

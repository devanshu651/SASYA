# SASYA firmware

Team Lazarus is planning a single onion-storage device, ESP-01, for lot LOT-001.
Phase 1 covers planning only. Firmware implementation, pin assignments, wiring
and bench verification are pending.

## Planned hardware

| Part | Intended role |
| --- | --- |
| ESP32 DevKit V1 | Controller and Wi-Fi client |
| DHT11 | Temperature and relative humidity |
| 5 V DC cooling fan | Ventilation |
| D4184 MOSFET driver module | Fan switching |
| Red and green LEDs | Local status indicators |
| Active buzzer | Audible indication |
| Breadboard and jumper wires | Prototype connections |
| External regulated power supply | Power for the fan circuit |

## Future Developer B work

- Record verified pins, board support package and library versions. Test sensor acquisition before connecting the fan.
- Implement the Arduino C++ bench rules. Start the fan off, turn it on at 70% humidity or above and turn it off below 65%. Between those thresholds retain the last state. On sensor failure turn the fan off and skip that reading. These thresholds are for the demonstration.
- Verify driver compatibility and supply ratings, use common ground and power the fan from its supply. Keep local fan control available during Wi-Fi outages.
- Synchronise UTC and post one reading every five seconds to the laptop's private LAN address at `/api/v1/readings`. Use source `device`, a boot ID plus counter, and a locally configured device key.
- Buffer up to 60 readings in memory while offline. Drop the oldest on overflow, preserve IDs and timestamps on replay and expect the queue to clear on reboot.
- Coordinate ingestion and duplicate checks with Developer A. Record physical test results after the hardware is available.

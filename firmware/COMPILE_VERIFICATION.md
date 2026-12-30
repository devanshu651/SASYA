# ESP32 compile verification

Date checked was 30 December 2026.

## Target and tooling

- Selected board is classic ESP32 Dev Module, FQBN esp32:esp32:esp32.
- No Arduino IDE, Arduino CLI on PATH, PlatformIO or installed ESP32 core was found.
- Downloaded the official Arduino CLI Windows 64-bit release into firmware/build/tools.
- ESP32 core version is unavailable because no core is installed and the CLI cannot execute.
- Followed the stable package index from the [Espressif installation instructions](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html).
- Tool configuration, downloads, dummy configuration and logs are inside the ignored firmware/build folder.

## Actual results

| Configuration | Result |
| --- | --- |
| Default Serial-only sketch | Compilation blocked before the compiler could run |
| Wi-Fi sketch with dummy Settings.h | Compilation blocked before the compiler could run |
| Shared formatter and queue host compilation | Passed using MinGW g++, C++11, Wall, Wextra and Werror |
| v1 JSON template verification | Passed using Python |
| Default sketch settings | Settings.h absent, SASYA_ENABLE_WIFI defaults to 0 |

The exact Windows error was the same for CLI version detection and both compile attempts, including elevated execution.

~~~text
Program 'arduino-cli.exe' failed to run: An Application Control policy has blocked this file
CategoryInfo          : ResourceUnavailable: (:) [], ApplicationFailedException
FullyQualifiedErrorId : NativeCommandFailed
~~~

No ESP32 compiler diagnostics were produced. ESP32 build success, core compatibility and binary size remain unverified. No sketch code changes were required by the checks that could run.

## Reproduction after the Windows execution blocker is resolved

From the SASYA root in PowerShell, use the isolated CLI configuration.

~~~powershell
$sasyaCli = Join-Path (Get-Location) 'firmware/build/tools/arduino-cli.exe'
$sasyaConfig = Join-Path (Get-Location) 'firmware/build/arduino-cli.yaml'
& $sasyaCli --config-file $sasyaConfig core update-index
& $sasyaCli --config-file $sasyaConfig core install esp32:esp32
& $sasyaCli --config-file $sasyaConfig core list
& $sasyaCli --config-file $sasyaConfig compile --fqbn esp32:esp32:esp32 --build-path firmware/build/esp32-serial firmware/SasyaDevice
& $sasyaCli --config-file $sasyaConfig compile --fqbn esp32:esp32:esp32 --build-path firmware/build/esp32-wifi firmware/build/wifi/SasyaDevice
~~~

The Wi-Fi copy contains the same sketch and Reading.h, plus Settings.example.h copied as Settings.h with dummy values. The default source sketch remains Serial-only.

Detailed errors are in firmware/build/compile-serial.log and firmware/build/compile-wifi.log. Installation, both ESP32 builds and recording the installed core version require a Windows environment that permits Arduino CLI and its compiler tools to run. Upload, Serial timing, Wi-Fi, NTP, HTTP ingestion and hardware tests follow when the physical board arrives.

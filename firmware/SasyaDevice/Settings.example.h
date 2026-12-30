#pragma once
// Copy to Settings.h to opt into the private LAN demonstration.
#define SASYA_ENABLE_WIFI 1
constexpr char WIFI_SSID[] = "YOUR_2_4_GHZ_WIFI";
constexpr char WIFI_PASSWORD[] = "DUMMY_WIFI_PASSWORD";
constexpr char READINGS_URL[] = "http://192.168.1.50:8000/api/v1/readings";
constexpr char DEVICE_KEY[] = "DUMMY_DEVICE_KEY";
constexpr char NTP_SERVER[] = "pool.ntp.org";

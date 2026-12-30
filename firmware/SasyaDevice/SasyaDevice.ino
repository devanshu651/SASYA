#include <Arduino.h>
#include <esp_system.h>
#include <esp_timer.h>
#include <time.h>
#include <atomic>
#include "Reading.h"

#if __has_include("Settings.h")
#include "Settings.h"
#endif
#ifndef SASYA_ENABLE_WIFI
#define SASYA_ENABLE_WIFI 0
#endif

#if SASYA_ENABLE_WIFI
#include <WiFi.h>
#include <HTTPClient.h>
#include <esp_sntp.h>
static sasya::ReadingQueue pending;
static std::atomic<bool> utcSynchronized{false};
static uint32_t lastPostMs = 0;
static uint32_t postIntervalMs = 5000;
static uint32_t lastConnectMs = 0;
static void onTimeSynchronized(struct timeval*) { utcSynchronized.store(true); }
#endif

static uint32_t lastReadingMs = 0;
static uint64_t sequenceNumber = 0;
static char bootId[33];

// Tomorrow's DHT11 acquisition belongs here. Return false on sensor failure,
// and set source to "device" for measured values. The serializer stays shared.
static bool acquireSample(sasya::Sample& sample) {
  sample = {28.5f, 75.0f, false, "simulated"};
  return sasya::validSample(sample);
}

static bool captureTime(char* output, size_t capacity) {
  time_t now;
#if SASYA_ENABLE_WIFI
  if (!utcSynchronized.load()) return false;
  time(&now);
#else
  // 2026-12-29 08:00:00 UTC plus uptime. Serial demonstration clock only.
  now = static_cast<time_t>(1798531200LL + esp_timer_get_time() / 1000000LL);
#endif
  struct tm utc;
  if (gmtime_r(&now, &utc) == nullptr) return false;
  return strftime(output, capacity, "%Y-%m-%dT%H:%M:%SZ", &utc) > 0;
}

#if SASYA_ENABLE_WIFI
static void serviceNetwork(uint32_t nowMs) {
  if (WiFi.status() != WL_CONNECTED) {
    if (static_cast<uint32_t>(nowMs - lastConnectMs) >= 15000) {
      lastConnectMs = nowMs;
      WiFi.reconnect();
    }
    return;
  }
  if (!utcSynchronized.load() || pending.size() == 0 ||
      static_cast<uint32_t>(nowMs - lastPostMs) < postIntervalMs) return;
  lastPostMs = nowMs;
  postIntervalMs = 5000;
  // This initial transport targets the private HTTP LAN endpoint in the plan.
  // Credentials and server response bodies never go to Serial.
  WiFiClient client;
  HTTPClient http;
  http.setConnectTimeout(1500);
  http.setTimeout(1500);
  http.setFollowRedirects(HTTPC_DISABLE_FOLLOW_REDIRECTS);
  if (!http.begin(client, READINGS_URL)) {
    Serial.println("# HTTP initialization failed; reading retained");
    return;
  }
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  const int status = http.POST(String(pending.front()));
  http.end();
  if (status == 200) {
    pending.pop();
    postIntervalMs = 100;
    Serial.println("# HTTP 200; reading acknowledged");
  } else if (status >= 400 && status < 500 && status != 408 && status != 429) {
    // A permanent rejection cannot be repaired by replaying the same payload.
    pending.pop();
    Serial.printf("# HTTP %d; rejected reading removed; check local settings/contract\n", status);
  } else {
    Serial.printf("# HTTP result %d; reading retained for retry\n", status);
  }
}
#endif

void setup() {
  Serial.begin(115200);
  uint32_t randomWords[4];
  esp_fill_random(randomWords, sizeof(randomWords));
  snprintf(bootId, sizeof(bootId), "%08lx%08lx%08lx%08lx",
           static_cast<unsigned long>(randomWords[0]),
           static_cast<unsigned long>(randomWords[1]),
           static_cast<unsigned long>(randomWords[2]),
           static_cast<unsigned long>(randomWords[3]));
#if SASYA_ENABLE_WIFI
  Serial.println("# Wi-Fi mode; waiting for synchronized UTC before capturing/posting");
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  sntp_set_time_sync_notification_cb(onTimeSynchronized);
  configTime(0, 0, NTP_SERVER);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
#else
  Serial.println("# Serial-only; simulated readings; example UTC clock; networking disabled");
#endif
  lastReadingMs = millis();
}

void loop() {
  const uint32_t nowMs = millis();
  if (static_cast<uint32_t>(nowMs - lastReadingMs) >= sasya::READING_INTERVAL_MS) {
    lastReadingMs = nowMs;
    sasya::Sample sample;
    char capturedAt[21];
    char eventId[64];
    char json[sasya::JSON_CAPACITY];
    if (!captureTime(capturedAt, sizeof(capturedAt))) {
      Serial.println("# Waiting for synchronized UTC; no reading captured");
    } else if (!acquireSample(sample)) {
      Serial.println("# Invalid sensor sample skipped");
    } else {
      snprintf(eventId, sizeof(eventId), "%s-%llu", bootId,
               static_cast<unsigned long long>(++sequenceNumber));
      if (sasya::formatReading(json, sizeof(json), eventId, capturedAt, sample)) {
        Serial.println(json);
#if SASYA_ENABLE_WIFI
        if (pending.push(json)) Serial.println("# Queue full; oldest reading dropped");
#endif
      } else {
        Serial.println("# Invalid or oversized reading skipped");
      }
    }
  }
#if SASYA_ENABLE_WIFI
  serviceNetwork(nowMs);
#endif
  delay(1);
}

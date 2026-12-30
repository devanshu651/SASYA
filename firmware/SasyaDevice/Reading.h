#pragma once
#include <cmath>
#include <cstddef>
#include <cstdio>
#include <cstring>

namespace sasya {
constexpr unsigned long READING_INTERVAL_MS = 5000;
constexpr std::size_t JSON_CAPACITY = 512;
constexpr std::size_t QUEUE_CAPACITY = 60;

struct Sample {
  float temperatureC;
  float humidityPct;
  bool fanOn;
  const char* source;
};

inline bool validSample(const Sample& sample) {
  return std::isfinite(sample.temperatureC) &&
         std::isfinite(sample.humidityPct) &&
         sample.humidityPct >= 0 && sample.humidityPct <= 100 &&
         sample.source != nullptr &&
         (std::strcmp(sample.source, "simulated") == 0 ||
          std::strcmp(sample.source, "device") == 0);
}

// IDs and UTC strings come exclusively from the firmware's generators.
inline bool formatReading(char* output, std::size_t capacity,
                          const char* eventId, const char* capturedAt,
                          const Sample& sample) {
  if (!validSample(sample)) return false;
  const int length = std::snprintf(
      output, capacity,
      "{\"device_id\":\"ESP-01\",\"lot_id\":\"LOT-001\","
      "\"event_id\":\"%s\",\"captured_at\":\"%s\","
      "\"temperature_c\":%.1f,\"humidity_pct\":%.1f,"
      "\"fan_on\":%s,\"source\":\"%s\"}",
      eventId, capturedAt, static_cast<double>(sample.temperatureC),
      static_cast<double>(sample.humidityPct),
      sample.fanOn ? "true" : "false", sample.source);
  return length > 0 && static_cast<std::size_t>(length) < capacity;
}

class ReadingQueue {
 public:
  bool push(const char* json) {
    const bool droppedOldest = count_ == QUEUE_CAPACITY;
    if (droppedOldest) pop();
    std::snprintf(entries_[(head_ + count_) % QUEUE_CAPACITY],
                  JSON_CAPACITY, "%s", json);
    ++count_;
    return droppedOldest;
  }
  const char* front() const { return count_ ? entries_[head_] : nullptr; }
  void pop() {
    if (count_) {
      head_ = (head_ + 1) % QUEUE_CAPACITY;
      --count_;
    }
  }
  std::size_t size() const { return count_; }

 private:
  char entries_[QUEUE_CAPACITY][JSON_CAPACITY] = {};
  std::size_t head_ = 0;
  std::size_t count_ = 0;
};
}  // namespace sasya

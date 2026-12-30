#include "../SasyaDevice/Reading.h"
#include <cassert>
#include <limits>
#include <string>

int main() {
  sasya::Sample sample = {28.5f, 75.0f, false, "simulated"};
  char json[sasya::JSON_CAPACITY];
  assert(sasya::formatReading(json, sizeof(json), "boot-test-1",
                             "2026-12-29T08:00:05Z", sample));
  puts(json);
  char tooSmall[8];
  assert(!sasya::formatReading(tooSmall, sizeof(tooSmall), "id", "time", sample));
  sample.temperatureC = std::numeric_limits<float>::quiet_NaN();
  assert(!sasya::validSample(sample));
  sample = {28.5f, 101, false, "simulated"};
  assert(!sasya::validSample(sample));
  sample = {28.5f, 75, false, "device"};
  assert(sasya::validSample(sample));
  sasya::ReadingQueue queue;
  assert(queue.front() == nullptr);
  for (unsigned int i = 0; i < 61; ++i) {
    char id[16];
    snprintf(id, sizeof(id), "reading-%u", i);
    assert(queue.push(id) == (i == 60));
  }
  assert(queue.size() == 60);
  assert(std::string(queue.front()) == "reading-1");
  assert(std::string(queue.front()) == "reading-1"); // failed POST leaves it intact
  queue.pop();
  assert(std::string(queue.front()) == "reading-2");
  for (int i = 0; i < 59; ++i) queue.pop();
  assert(queue.size() == 0);
  assert(queue.front() == nullptr);
  return 0;
}

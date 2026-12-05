#include <FastLED.h>

#define DATA_PIN 6
#define COLOR_ORDER BRG
#define MAX_LEDS 150  // ponytail: fixed ceiling; 150 pixels = 4.5 ms per show(), raise if the strip is longer
#define MAX_MILLIAMPS 900

CRGB leds[MAX_LEDS];

static int readByte() {
  unsigned long start = millis();
  while (!Serial.available())
    if (millis() - start > 50) return -1;
  return Serial.read();
}

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  FastLED.addLeds<WS2811_400, DATA_PIN, COLOR_ORDER>(leds, MAX_LEDS);
  FastLED.setMaxPowerInVoltsAndMilliamps(12, MAX_MILLIAMPS);
  FastLED.show();
  Serial.begin(1000000);
  Serial.setTimeout(50);
  Serial.print("Ada\n");
}

void loop() {
  if (readByte() != 'A' || readByte() != 'd' || readByte() != 'a') return;
  int hi = readByte(), lo = readByte(), chk = readByte();
  if (chk != (hi ^ lo ^ 0x55)) return;
  uint16_t count = ((hi << 8) | lo) + 1;
  if (count > MAX_LEDS) return;
  if (Serial.readBytes((char *)leds, count * 3) != count * 3) return;
  fill_solid(leds + count, MAX_LEDS - count, CRGB::Black);
  FastLED.show();
  // show() blocks interrupts and drops serial bytes, so the host waits for this before the next frame.
  Serial.write('k');
  digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN));
}

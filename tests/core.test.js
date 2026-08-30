const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./load-core');

test('rgbDistance matches the theory doc example', () => {
  const { rgbDistance } = core();
  const d = rgbDistance({ r: 255, g: 0, b: 0 }, { r: 203, g: 51, b: 126 });
  assert.ok(Math.abs(d - 145.5) < 0.1, `got ${d}`);
  assert.equal(rgbDistance({ r: 9, g: 9, b: 9 }, { r: 9, g: 9, b: 9 }), 0);
});

test('valueToFreq is exponential between lo and hi and clamps', () => {
  const { valueToFreq, CHANNEL_RANGES } = core();
  assert.equal(valueToFreq(0, 55, 220), 55);
  assert.equal(valueToFreq(255, 55, 220), 220);
  assert.ok(Math.abs(valueToFreq(127.5, 55, 220) - 110) < 1e-9); // geometric midpoint = one octave
  assert.equal(valueToFreq(-40, 55, 220), 55);
  assert.equal(valueToFreq(900, 55, 220), 220);
  assert.deepEqual(CHANNEL_RANGES, { r: [55, 220], g: [110, 440], b: [220, 880] });
});

test('canvasToPixel scales and clamps', () => {
  const { canvasToPixel } = core();
  assert.deepEqual(canvasToPixel(0, 0, 320, 200, 640, 400), { x: 0, y: 0 });
  assert.deepEqual(canvasToPixel(160, 100, 320, 200, 640, 400), { x: 320, y: 200 });
  assert.deepEqual(canvasToPixel(319.9, 199.9, 320, 200, 640, 400), { x: 639, y: 399 });
  assert.deepEqual(canvasToPixel(-5, 999, 320, 200, 640, 400), { x: 0, y: 399 });
});

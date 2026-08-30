const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./load-core');

test('rgbDistance matches the theory doc example', () => {
  const { rgbDistance } = core();
  const d = rgbDistance({ r: 255, g: 0, b: 0 }, { r: 203, g: 51, b: 126 });
  assert.ok(Math.abs(d - 145.5) < 0.1, `got ${d}`);
  assert.equal(rgbDistance({ r: 9, g: 9, b: 9 }, { r: 9, g: 9, b: 9 }), 0);
  const dMax = rgbDistance({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 });
  assert.ok(Math.abs(dMax - Math.sqrt(3 * 255 * 255)) < 1e-9, `got ${dMax}`); // black vs white, upper end of range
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

const fs = require('node:fs');
const path = require('node:path');

test('sonify.html embeds the default image as a well-formed JPEG data URI', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'sonify.html'), 'utf8');
  const m = html.match(/<script id="default-image" type="text\/plain">\s*(data:image\/jpeg;base64,[A-Za-z0-9+/=]+)\s*<\/script>/);
  assert.ok(m, 'no <script id="default-image"> block holding a jpeg data URI');
  const b64 = m[1].slice('data:image/jpeg;base64,'.length);
  const bytes = Buffer.from(b64, 'base64');
  assert.equal(bytes[0], 0xff, 'first byte of the decoded image should be 0xFF');
  assert.equal(bytes[1], 0xd8, 'decoded image should start with the JPEG SOI marker FFD8');
  assert.equal(bytes.length, fs.statSync(path.join(__dirname, '..', 'Images', 'sonify_granular')).size,
    'embedded image should decode to exactly the bytes of Images/sonify_granular');
});

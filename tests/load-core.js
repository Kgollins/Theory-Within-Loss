const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

module.exports = function loadCore() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'sonify.html'), 'utf8');
  const m = html.match(/<script id="core">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('no <script id="core"> block in sonify.html');
  const ctx = {};
  vm.createContext(ctx);
  const exports = vm.runInContext(
    m[1] + '\n;({ rgbDistance, valueToFreq, canvasToPixel, CHANNEL_RANGES });',
    ctx
  );
  // Objects/arrays crossing the vm boundary carry the sandbox realm's own
  // Object/Array prototypes, so assert.deepEqual (== deepStrictEqual under
  // node:assert/strict, which checks prototype identity) fails even when
  // the values match. Rehydrate the object-returning results (CHANNEL_RANGES,
  // canvasToPixel's {x,y}) into host-realm values via a JSON round-trip;
  // rgbDistance and valueToFreq return plain numbers, which need no such
  // rehydration and can be returned directly.
  return {
    CHANNEL_RANGES: JSON.parse(JSON.stringify(exports.CHANNEL_RANGES)),
    rgbDistance: exports.rgbDistance,
    valueToFreq: exports.valueToFreq,
    canvasToPixel: (...args) => JSON.parse(JSON.stringify(exports.canvasToPixel(...args))),
  };
};

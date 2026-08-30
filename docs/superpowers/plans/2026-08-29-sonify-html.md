# Sonify (HTML) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single self-contained `sonify.html` that loads an image, tracks the mouse over it, and drives a three-oscillator Web Audio drone from the pixel's RGB and the RGB distance (φ) to the previous pixel.

**Architecture:** Pure mapping functions (`rgbDistance`, `valueToFreq`, `canvasToPixel`) live in a tagged `<script id="core">` block so Node can test them by extracting the block. `ImagePanel` owns the canvas + pixel lookup, `DroneVoice` owns the Web Audio graph, and a small `App` wires controls and the Glide/Tempo modes. No external libraries.

**Tech Stack:** HTML5, Canvas 2D, Web Audio API, vanilla JS (ES2020). Tests: Node 18+ built-in `node:test` for pure functions; Playwright (MCP) for the interactive smoke test.

**Spec:** `docs/superpowers/specs/2026-08-29-sonify-html-design.md`

## Global Constraints

- One deliverable file: `sonify.html`. No external scripts/styles, no build step, must open from `file://`.
- Per-channel pitch ranges: R 55–220 Hz, G 110–440 Hz, B 220–880 Hz; mapping is exponential `lo·(hi/lo)^(v/255)`.
- φ = `Math.hypot(r1−r2, g1−g2, b1−b2)`, range 0–441.67.
- Default mode Glide; glide slider 0.02–2 s; Tempo BPM 20–240, default 60.
- Cursor marker: red 3×3 pixel block at the current image pixel.
- No image loaded → drone runs on (128,128,128), φ=0.
- Play must create/resume the AudioContext inside the click handler.
- Test files go in `tests/`; they must not be needed at runtime.

---

## File Structure

| File | Responsibility |
|---|---|
| `sonify.html` | Everything runtime: `<style>`, markup, `<script id="core">` (pure functions), `<script>` (ImagePanel, DroneVoice, App). |
| `tests/load-core.js` | Helper: reads `sonify.html`, extracts the `<script id="core">` text, evaluates it, returns the exported functions. |
| `tests/core.test.js` | `node:test` unit tests for the pure functions. |
| `.gitignore` | `node_modules/` (none expected, but harmless). |

---

### Task 1: Repo init + pure core functions (TDD)

**Files:**
- Create: `sonify.html`, `tests/load-core.js`, `tests/core.test.js`, `.gitignore`

**Interfaces:**
- Produces (global, inside `<script id="core">`):
  - `rgbDistance(a, b) → number` where `a`,`b` are `{r,g,b}`
  - `valueToFreq(v, lo, hi) → number` (v clamped to 0–255)
  - `canvasToPixel(cx, cy, canvasW, canvasH, imgW, imgH) → {x, y}` (integers, clamped into image)
  - `CHANNEL_RANGES = { r:[55,220], g:[110,440], b:[220,880] }`

- [ ] **Step 1: Init git and gitignore**

```bash
cd /home/kenny/Documents/Loss && git init -q && printf 'node_modules/\n' > .gitignore
```

- [ ] **Step 2: Write the loader helper**

`tests/load-core.js`:
```js
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

module.exports = function loadCore() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'sonify.html'), 'utf8');
  const m = html.match(/<script id="core">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('no <script id="core"> block in sonify.html');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(m[1], ctx);
  return ctx; // globals defined by the block are properties of ctx
};
```

- [ ] **Step 3: Write failing tests**

`tests/core.test.js`:
```js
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
```

- [ ] **Step 4: Run tests, expect failure**

Run: `node --test tests/`
Expected: FAIL — "no <script id="core"> block" (file doesn't exist yet → ENOENT).

- [ ] **Step 5: Create `sonify.html` skeleton with the core block only**

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sonify — Loss</title>
<style>
  /* filled in Task 2 */
</style>
</head>
<body>
<script id="core">
const CHANNEL_RANGES = { r: [55, 220], g: [110, 440], b: [220, 880] };

function rgbDistance(a, b) {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

function valueToFreq(v, lo, hi) {
  const t = Math.min(255, Math.max(0, v)) / 255;
  return lo * Math.pow(hi / lo, t);
}

function canvasToPixel(cx, cy, canvasW, canvasH, imgW, imgH) {
  const x = Math.floor(cx * imgW / canvasW);
  const y = Math.floor(cy * imgH / canvasH);
  return {
    x: Math.min(imgW - 1, Math.max(0, x)),
    y: Math.min(imgH - 1, Math.max(0, y)),
  };
}
</script>
<!-- markup + app script added in Tasks 2–4 -->
</body>
</html>
```

- [ ] **Step 6: Run tests, expect pass**

Run: `node --test tests/`
Expected: 3 passing.

- [ ] **Step 7: Commit**

```bash
git add .gitignore sonify.html tests/ docs/ Archive/ Images/
git commit -m "feat: core mapping functions with tests; import 2014 archive"
```

---

### Task 2: Layout, controls, and ImagePanel (image load + mouse → pixel + marker)

**Files:**
- Modify: `sonify.html` (`<style>`, markup after the core block, new `<script>` with `ImagePanel`)

**Interfaces:**
- Consumes: `canvasToPixel` from Task 1.
- Produces:
  - `class ImagePanel { constructor(canvasEl, statusEl); loadFile(file): Promise<void>; pixelAt(x, y) → {r,g,b}; current → {x,y,r,g,b}|null; onMove: (pix) => void; hasImage → boolean }`
  - DOM ids used by later tasks: `#canvas #status #file #play #modeGlide #modeTempo #glide #bpm #basePitch #phiSens #wave #delayMix #volume #drop`

- [ ] **Step 1: Add styles**

Replace the `<style>` body:
```css
:root { color-scheme: dark; --bg:#111; --fg:#ddd; --muted:#888; --accent:#e33; }
html,body { margin:0; height:100%; background:var(--bg); color:var(--fg); font:14px system-ui,sans-serif; }
#app { display:grid; grid-template-rows:auto 1fr auto; height:100%; }
#bar { display:flex; flex-wrap:wrap; gap:.6rem 1rem; align-items:center; padding:.5rem .8rem; border-bottom:1px solid #222; }
#bar label { display:flex; align-items:center; gap:.3rem; color:var(--muted); white-space:nowrap; }
#bar input[type=range] { width:90px; }
button { background:#222; color:var(--fg); border:1px solid #444; padding:.35rem .8rem; border-radius:4px; cursor:pointer; }
button.on { background:var(--accent); border-color:var(--accent); color:#fff; }
#stage { display:flex; align-items:center; justify-content:center; overflow:hidden; position:relative; }
#canvas { max-width:100%; max-height:100%; image-rendering:pixelated; cursor:crosshair; }
#drop { position:absolute; inset:0; display:none; align-items:center; justify-content:center; font-size:1.4rem; background:rgba(0,0,0,.6); pointer-events:none; }
#drop.show { display:flex; }
#status { padding:.4rem .8rem; border-top:1px solid #222; font-family:ui-monospace,monospace; color:var(--muted); }
```

- [ ] **Step 2: Add markup after the core `<script>` block (replace the placeholder comment)**

```html
<div id="app">
  <div id="bar">
    <button id="load">Load Image</button>
    <input id="file" type="file" accept="image/*" hidden>
    <button id="play">Play</button>
    <label><input type="radio" name="mode" id="modeGlide" checked> Glide</label>
    <label><input type="radio" name="mode" id="modeTempo"> Tempo</label>
    <label>Glide <input id="glide" type="range" min="0.02" max="2" step="0.01" value="0.2"></label>
    <label>BPM <input id="bpm" type="range" min="20" max="240" step="1" value="60"></label>
    <label>Pitch <input id="basePitch" type="range" min="-12" max="12" step="1" value="0"></label>
    <label>φ sens <input id="phiSens" type="range" min="0" max="12" step="0.1" value="3"></label>
    <label>Wave <select id="wave"><option>triangle</option><option>sine</option><option>sawtooth</option></select></label>
    <label>Delay <input id="delayMix" type="range" min="0" max="1" step="0.01" value="0.3"></label>
    <label>Vol <input id="volume" type="range" min="0" max="1" step="0.01" value="0.5"></label>
  </div>
  <div id="stage">
    <canvas id="canvas" width="640" height="400"></canvas>
    <div id="drop">Drop image</div>
  </div>
  <div id="status">Load an image, press Play, move the mouse.</div>
</div>
<script>
// ImagePanel — Task 2. DroneVoice + App follow in Tasks 3–4.
</script>
```

- [ ] **Step 3: Implement `ImagePanel` inside the second `<script>`**

```js
class ImagePanel {
  constructor(canvasEl, statusEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.status = statusEl;
    this.off = document.createElement('canvas');   // native-resolution copy
    this.data = null;                                // Uint8ClampedArray RGBA
    this.imgW = 0; this.imgH = 0;
    this.current = null;
    this.onMove = () => {};
    canvasEl.addEventListener('mousemove', (e) => this._move(e));
    window.addEventListener('resize', () => this.redraw());
    this._paintGray();
  }

  get hasImage() { return this.data !== null; }

  _paintGray() {
    this.ctx.fillStyle = '#808080';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  loadFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      this.status.textContent = 'Not an image file.';
      return Promise.resolve();
    }
    return createImageBitmap(file).then((bmp) => {
      this.imgW = bmp.width; this.imgH = bmp.height;
      this.off.width = bmp.width; this.off.height = bmp.height;
      const octx = this.off.getContext('2d');
      octx.drawImage(bmp, 0, 0);
      this.data = octx.getImageData(0, 0, bmp.width, bmp.height).data;
      this.canvas.width = bmp.width; this.canvas.height = bmp.height; // CSS scales it
      this.current = null;
      this.redraw();
      this.status.textContent = `Loaded ${file.name} (${bmp.width}×${bmp.height})`;
    });
  }

  pixelAt(x, y) {
    if (!this.data) return { r: 128, g: 128, b: 128 };
    const i = (y * this.imgW + x) * 4;
    return { r: this.data[i], g: this.data[i + 1], b: this.data[i + 2] };
  }

  _move(e) {
    if (!this.data) return;
    const rect = this.canvas.getBoundingClientRect();
    const { x, y } = canvasToPixel(e.clientX - rect.left, e.clientY - rect.top,
                                   rect.width, rect.height, this.imgW, this.imgH);
    if (this.current && this.current.x === x && this.current.y === y) return;
    this.current = { x, y, ...this.pixelAt(x, y) };
    this.redraw();
    this.onMove(this.current);
  }

  redraw() {
    if (!this.data) { this._paintGray(); return; }
    this.ctx.drawImage(this.off, 0, 0);
    if (this.current) {
      this.ctx.fillStyle = '#f00';
      this.ctx.fillRect(this.current.x - 1, this.current.y - 1, 3, 3); // MATLAB 3×3 marker
    }
  }
}

// Wiring for load button + drag/drop (App in Task 4 will reuse `panel`).
const panel = new ImagePanel(document.getElementById('canvas'), document.getElementById('status'));
document.getElementById('load').onclick = () => document.getElementById('file').click();
document.getElementById('file').onchange = (e) => panel.loadFile(e.target.files[0]);
const stage = document.getElementById('stage'), drop = document.getElementById('drop');
stage.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('show'); });
stage.addEventListener('dragleave', () => drop.classList.remove('show'));
stage.addEventListener('drop', (e) => {
  e.preventDefault(); drop.classList.remove('show');
  panel.loadFile(e.dataTransfer.files[0]);
});
```

- [ ] **Step 4: Verify in browser (Playwright MCP)**

1. `browser_navigate` to `file:///home/kenny/Documents/Loss/sonify.html`.
2. `browser_file_upload` on `#file` with `/home/kenny/Documents/Loss/Images/sonify_granular`.
3. `browser_evaluate`: `() => document.getElementById('status').textContent` → contains `640×427`.
4. `browser_hover` the canvas, then `browser_evaluate`: `() => panel.current` → object with `x`,`y`,`r`,`g`,`b` numbers.
5. `browser_console_messages` → no errors.
6. `browser_take_screenshot` → image visible with red marker.

- [ ] **Step 5: Re-run unit tests** — `node --test tests/` still 3 passing (core block unchanged).

- [ ] **Step 6: Commit**

```bash
git add sonify.html && git commit -m "feat: image panel with load, drag-drop, mouse→pixel, marker"
```

---

### Task 3: DroneVoice (Web Audio graph)

**Files:**
- Modify: `sonify.html` (append to the second `<script>`, before the `panel` wiring)

**Interfaces:**
- Consumes: `valueToFreq`, `CHANNEL_RANGES`, `rgbDistance`.
- Produces:
  - `class DroneVoice { start(): Promise<void>; stop(): Promise<void>; running: boolean; setPixel(rgb, phi, ramp): void; setParams({wave, delayMix, volume, basePitch, phiSens}): void; freqs → {r,g,b} }`

- [ ] **Step 1: Implement `DroneVoice`**

```js
class DroneVoice {
  constructor() {
    this.ctx = null;
    this.running = false;
    this.params = { wave: 'triangle', delayMix: 0.3, volume: 0.5, basePitch: 0, phiSens: 3 };
    this.freqs = { r: 0, g: 0, b: 0 };
    this.channels = {};   // key → { oscs:[a,b], filter, gain }
  }

  _build() {
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0;
    this.master.connect(c.destination);
    // feedback delay for the tape-loop feel
    this.delay = c.createDelay(2.0); this.delay.delayTime.value = 0.45;
    this.fb = c.createGain(); this.fb.gain.value = 0.5;
    this.wet = c.createGain(); this.wet.gain.value = this.params.delayMix;
    this.delay.connect(this.fb); this.fb.connect(this.delay);
    this.delay.connect(this.wet); this.wet.connect(this.master);
    for (const key of ['r', 'g', 'b']) {
      const gain = c.createGain(); gain.gain.value = 0.25;
      const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 0.7;
      filter.connect(gain); gain.connect(this.master); gain.connect(this.delay);
      const oscs = [-6, 6].map((cents) => {
        const o = c.createOscillator(); o.type = this.params.wave; o.detune.value = cents;
        o.connect(filter); o.start(); return o;
      });
      this.channels[key] = { oscs, filter, gain };
    }
    this.setPixel({ r: 128, g: 128, b: 128 }, 0, 0.01);
  }

  async start() {
    if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this._build(); }
    await this.ctx.resume();
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(this.params.volume, this.ctx.currentTime, 0.05);
    this.running = true;
  }

  async stop() {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    await new Promise((r) => setTimeout(r, 120));
    await this.ctx.suspend();
    this.running = false;
  }

  setPixel(rgb, phi, ramp) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const transpose = Math.pow(2, this.params.basePitch / 12);
    const kick = Math.pow(2, (phi / 441.67) * this.params.phiSens / 12); // φ → transient pitch bump
    for (const key of ['r', 'g', 'b']) {
      const [lo, hi] = CHANNEL_RANGES[key];
      const f = valueToFreq(rgb[key], lo, hi) * transpose;
      this.freqs[key] = f;
      const ch = this.channels[key];
      for (const o of ch.oscs) {
        o.frequency.cancelScheduledValues(now);
        if (kick > 1) o.frequency.setValueAtTime(f * kick, now);        // instant phase shift
        o.frequency.setTargetAtTime(f, now, Math.max(0.005, ramp / 3)); // then settle
      }
      ch.filter.frequency.cancelScheduledValues(now);
      ch.filter.frequency.setTargetAtTime(f * 4, now, Math.max(0.005, ramp / 3));
    }
  }

  setParams(p) {
    Object.assign(this.params, p);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (p.wave) for (const ch of Object.values(this.channels)) ch.oscs.forEach((o) => (o.type = p.wave));
    if (p.delayMix !== undefined) this.wet.gain.setTargetAtTime(p.delayMix, now, 0.05);
    if (p.volume !== undefined && this.running) this.master.gain.setTargetAtTime(p.volume, now, 0.05);
  }
}
```

- [ ] **Step 2: Verify in browser (Playwright MCP)**

1. Navigate to the file, then `browser_evaluate`:
   `async () => { const v = new DroneVoice(); await v.start(); v.setPixel({r:255,g:0,b:0}, 145.5, 0.2); return [v.ctx.state, v.freqs]; }`
   Expected: `["running", {r:220, g:110, b:220}]` (r=255→220, g=0→110, b=0→220).
2. `browser_console_messages` → no errors.

- [ ] **Step 3: Commit**

```bash
git add sonify.html && git commit -m "feat: three-oscillator Web Audio drone voice with φ pitch kick"
```

---

### Task 4: App wiring — Play/Stop, Glide/Tempo modes, sliders, status line

**Files:**
- Modify: `sonify.html` (replace the `panel` wiring block from Task 2 with the App below)

**Interfaces:**
- Consumes: `ImagePanel`, `DroneVoice`, `rgbDistance`.
- Produces: globals `panel`, `voice`, `app` (used by tests/Playwright).

- [ ] **Step 1: Replace the wiring block with the App**

```js
const $ = (id) => document.getElementById(id);
const panel = new ImagePanel($('canvas'), $('status'));
const voice = new DroneVoice();

const app = {
  mode: 'glide',
  prev: null,          // previous {r,g,b} for φ
  timer: null,
  lastPhi: 0,

  applyPixel(pix, ramp) {
    const phi = this.prev ? rgbDistance(this.prev, pix) : 0;
    this.prev = { r: pix.r, g: pix.g, b: pix.b };
    this.lastPhi = phi;
    voice.setPixel(pix, phi, ramp);
    this.updateStatus(pix);
  },

  updateStatus(pix) {
    const f = voice.freqs;
    $('status').textContent =
      `(${pix.x}, ${pix.y})  RGB(${pix.r},${pix.g},${pix.b})  φ=${this.lastPhi.toFixed(1)}` +
      `  R:${f.r.toFixed(1)}Hz G:${f.g.toFixed(1)}Hz B:${f.b.toFixed(1)}Hz`;
  },

  setMode(mode) {
    this.mode = mode;
    clearInterval(this.timer); this.timer = null;
    if (mode === 'tempo') this.startTempo();
  },

  startTempo() {
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (panel.current && voice.running) this.applyPixel(panel.current, 0.01);
    }, 60000 / Number($('bpm').value));
  },
};

panel.onMove = (pix) => {
  if (app.mode === 'glide' && voice.running) app.applyPixel(pix, Number($('glide').value));
  else app.updateStatus(pix);
};

$('load').onclick = () => $('file').click();
$('file').onchange = (e) => panel.loadFile(e.target.files[0]);
const stage = $('stage'), drop = $('drop');
stage.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('show'); });
stage.addEventListener('dragleave', () => drop.classList.remove('show'));
stage.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('show'); panel.loadFile(e.dataTransfer.files[0]); });

$('play').onclick = async () => {
  if (voice.running) { await voice.stop(); $('play').textContent = 'Play'; $('play').classList.remove('on'); return; }
  await voice.start();
  $('play').textContent = 'Stop'; $('play').classList.add('on');
  app.prev = null;
  app.applyPixel(panel.current || { x: 0, y: 0, r: 128, g: 128, b: 128 }, 0.01);
};

$('modeGlide').onchange = () => app.setMode('glide');
$('modeTempo').onchange = () => app.setMode('tempo');
$('bpm').oninput = () => { if (app.mode === 'tempo') app.startTempo(); };
$('wave').onchange = (e) => voice.setParams({ wave: e.target.value });
$('delayMix').oninput = (e) => voice.setParams({ delayMix: Number(e.target.value) });
$('volume').oninput = (e) => voice.setParams({ volume: Number(e.target.value) });
$('basePitch').oninput = (e) => { voice.setParams({ basePitch: Number(e.target.value) }); if (panel.current) app.applyPixel(panel.current, 0.05); };
$('phiSens').oninput = (e) => voice.setParams({ phiSens: Number(e.target.value) });
```

- [ ] **Step 2: Verify in browser (Playwright MCP)**

1. Navigate; upload `Images/sonify_granular` via `#file`.
2. `browser_click` `#play` → `browser_evaluate` `() => [voice.ctx.state, voice.running, document.getElementById('play').textContent]` → `["running", true, "Stop"]`.
3. `browser_hover` the canvas at two different positions; `browser_evaluate` `() => document.getElementById('status').textContent` → matches `/\(\d+, \d+\)\s+RGB\(\d+,\d+,\d+\)\s+φ=[\d.]+\s+R:[\d.]+Hz/`.
4. `browser_click` `#modeTempo`; `browser_evaluate` `() => app.mode === 'tempo' && app.timer !== null` → `true`.
5. `browser_click` `#play` again → `voice.running === false`, button text `Play`.
6. Play with **no image** (fresh navigate, click play): status shows `RGB(128,128,128)` and no console errors.
7. `browser_console_messages` → no errors.

- [ ] **Step 3: Run unit tests** — `node --test tests/` → 3 passing.

- [ ] **Step 4: Commit**

```bash
git add sonify.html && git commit -m "feat: play/stop, glide and tempo modes, live parameter controls"
```

---

### Task 5: README + user listening pass

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README**

```markdown
# Loss — image sonification

Recreation of the 2014 MATLAB/Kinect piece (see `Archive/`) as a single HTML file.

**Run:** open `sonify.html` in a browser. Load an image (or drop one on the canvas), press **Play**, move the mouse.

- R, G, B of the pixel under the cursor each drive one oscillator (55–220 / 110–440 / 220–880 Hz).
- φ = RGB distance to the previous pixel gives a transient pitch kick (theory doc's phase shift). `φ sens` = 0 disables it.
- **Glide** morphs continuously; **Tempo** samples the cursor pixel on each beat.

**Tests:** `node --test tests/`
```

- [ ] **Step 2: Commit**

```bash
git add README.md && git commit -m "docs: README"
```

- [ ] **Step 3: Hand off for listening** — ask the user to open `sonify.html`, load `Images/sonify_granular`, and report on the drone's feel (pitch ranges, φ kick strength, delay amount). Tune constants in `DroneVoice` per feedback.

---

### Task 6: Auto-load the bundled image on startup

**Added after the original plan was written, at the user's request:** the page should come up with `Images/sonify_granular` already loaded, so Play works immediately with no picker step.

**Why a data URI:** a `file://` page cannot `fetch` or `XMLHttpRequest` a sibling file — Chrome treats every `file://` document as an opaque origin and blocks it, with no flag the user would want to launch with. A `data:` URI *is* fetchable from `file://` (verified in headless Chrome: `fetch('data:image/png;base64,…') → blob → createImageBitmap → getImageData` returns correct pixels). Embedding also preserves the plan's Global Constraint that `sonify.html` is one self-contained file with no external resources.

**Cost:** 124,223 raw bytes → 165,632 base64 chars, so `sonify.html` grows to roughly 175 KB. Acceptable for a single-file deliverable; the base64 sits in one clearly-labelled block at the end of the file so it never obstructs reading the code.

**Files:**
- Modify: `sonify.html` (add the embedded-image block, an `ImagePanel.loadDataURI` method, and the startup call)
- Modify: `README.md` (note the bundled default image)
- Test: `tests/core.test.js` (extend — assert the embedded block exists and is a well-formed JPEG data URI)

**Interfaces:**
- Consumes: `ImagePanel` (Task 2) — specifically the body of `loadFile`'s success path.
- Produces: `ImagePanel.loadDataURI(uri, label) → Promise<void>`; `DEFAULT_IMAGE_URI` (a page global holding the data URI); `DEFAULT_IMAGE_LABEL = 'sonify_granular'`.

- [ ] **Step 1: Write the failing test**

Append to `tests/core.test.js`:
```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test`
Expected: FAIL — "no `<script id="default-image">` block holding a jpeg data URI".

- [ ] **Step 3: Refactor `loadFile` so the decode path is shared**

In `ImagePanel`, extract the existing success body into a private `_useBitmap(bmp, label)` and have both entry points call it. Do not change `loadFile`'s external behaviour — the decode-failure `.catch` scoping from Task 2 must survive intact.

```js
  _useBitmap(bmp, label) {
    this.imgW = bmp.width; this.imgH = bmp.height;
    this.off.width = bmp.width; this.off.height = bmp.height;
    const octx = this.off.getContext('2d');
    octx.drawImage(bmp, 0, 0);
    this.data = octx.getImageData(0, 0, bmp.width, bmp.height).data;
    this.canvas.width = bmp.width; this.canvas.height = bmp.height; // CSS scales it
    this.current = null;
    this.redraw();
    this.status.textContent = `Loaded ${label} (${bmp.width}×${bmp.height})`;
  }

  loadDataURI(uri, label) {
    return fetch(uri)
      .then((r) => r.blob())
      .then((blob) => createImageBitmap(blob))
      .catch(() => { this.status.textContent = 'Bundled image failed to load.'; return null; })
      .then((bmp) => { if (bmp) this._useBitmap(bmp, label); });
  }
```

- [ ] **Step 4: Add the embedded image block**

Generate it rather than pasting by hand:
```bash
python3 - <<'PY'
import base64
b64 = base64.b64encode(open('Images/sonify_granular','rb').read()).decode()
html = open('sonify.html').read()
block = ('<script id="default-image" type="text/plain">data:image/jpeg;base64,'
         + b64 + '</script>\n')
marker = '</body>'
assert marker in html and 'id="default-image"' not in html
open('sonify.html','w').write(html.replace(marker, block + marker))
PY
```

- [ ] **Step 5: Auto-load on startup**

At the end of the second `<script>` block, after the wiring:
```js
const DEFAULT_IMAGE_LABEL = 'sonify_granular';
const defaultImageEl = document.getElementById('default-image');
if (defaultImageEl) panel.loadDataURI(defaultImageEl.textContent.trim(), DEFAULT_IMAGE_LABEL);
```
The Load button and drag-and-drop keep working and simply replace it.

- [ ] **Step 6: Run tests to verify they pass**

Run: `node --test`
Expected: 4 passing.

- [ ] **Step 7: Verify in the browser**

Navigate to the page with NO file upload and no clicks, then check:
1. `() => [panel.hasImage, panel.imgW, panel.imgH]` → `[true, 640, 427]`
2. `() => document.getElementById('status').textContent` → `Loaded sonify_granular (640×427)`
3. Console messages → no errors.
4. Screenshot → the photo is visible on load.
5. Loading a different image afterwards via `#file` still replaces it.

- [ ] **Step 8: Update README**

Add under the run instructions: "The page opens with `Images/sonify_granular` already loaded (embedded in the file as a data URI, so it works from `file://`); Load Image or drag-and-drop replaces it."

- [ ] **Step 9: Commit**

```bash
git add sonify.html tests/core.test.js README.md
git commit -m "feat: bundle and auto-load the default image"
```

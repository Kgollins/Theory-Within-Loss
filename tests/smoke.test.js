// Interactive smoke test called for by docs/superpowers/specs/2026-08-29-sonify-html-design.md
// (Testing section): open the file, load an image, move the mouse, assert the status text
// updates and there are no console errors, and assert the AudioContext is `running` after
// Play. No test-runner dependency is added: this drives the machine's own installed Chrome
// binary headlessly, over a plain file:// URL, from a node:test file.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync, spawnSync } = require('node:child_process');

const STATUS_RE = /\(\d+, \d+\)\s+RGB\(\d+,\d+,\d+\)\s+φ=[\d.]+\s+R:[\d.]+Hz/;

function findBrowser() {
  const candidates = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome'];
  for (const name of candidates) {
    try {
      const out = execFileSync('which', [name], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      if (out) return out.split('\n')[0];
    } catch {
      // not on PATH under this name — try the next candidate
    }
  }
  return null;
}

const CHROME_PATH = findBrowser();

// Appended verbatim (via String.raw, so its \d / \s / \( regex escapes survive as literal
// backslashes rather than being interpreted as template-literal escape sequences) as an
// inline <script> just before index.html's closing </body>. Runs inside the real page,
// drives it exactly as a person would, and reports one line of JSON via console.log so the
// node:test side can read it back out of Chrome's --enable-logging=stderr output.
const PROBE_JS = String.raw`
(function () {
  var pageErrors = [];
  var origError = console.error.bind(console);
  console.error = function () {
    pageErrors.push(Array.prototype.slice.call(arguments).join(' '));
    origError.apply(console, arguments);
  };
  window.addEventListener('error', function (e) {
    pageErrors.push('uncaught: ' + (e.message || (e.error && e.error.message) || String(e)));
  });

  function emit(obj) { console.log('RESULT ' + JSON.stringify(obj)); }
  function fail(step, e) {
    emit({ ok: false, step: step, error: String((e && e.stack) || e), pageErrors: pageErrors });
  }

  // Polls a fixed number of times rather than against a wall-clock deadline: under
  // --virtual-time-budget, Date.now()/performance.now() run on the accelerated virtual
  // clock, so a Date.now()-based timeout can elapse in a handful of real milliseconds,
  // well before genuinely async work (image decode, AudioContext setup) which runs on
  // real wall-clock time actually finishes. An iteration cap has no such mismatch.
  function waitFor(cond, maxTries, intervalMs) {
    return new Promise(function (resolve, reject) {
      var tries = 0;
      (function poll() {
        var v;
        try { v = cond(); } catch (e) { return reject(e); }
        if (v) return resolve();
        tries++;
        if (tries > maxTries) return reject(new Error('condition not met after ' + maxTries + ' tries'));
        setTimeout(poll, intervalMs || 20);
      })();
    });
  }

  // index.html tracks pointermove/pointerdown (not mousemove) so mobile touch
  // input works, so the probe drives it with PointerEvent, isPrimary: true,
  // exactly as a real mouse or touch pointer would report itself.
  function pointerAt(el, type, fx, fy) {
    var rect = el.getBoundingClientRect();
    var x = rect.left + rect.width * fx;
    var y = rect.top + rect.height * fy;
    var ev = new PointerEvent(type, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 1, isPrimary: true, pointerType: 'mouse',
    });
    el.dispatchEvent(ev);
  }

  function downAt(el, fx, fy) { pointerAt(el, 'pointerdown', fx, fy); }
  function moveAt(el, fx, fy) { pointerAt(el, 'pointermove', fx, fy); }

  var STATUS_RE = /\(\d+, \d+\)\s+RGB\(\d+,\d+,\d+\)\s+φ=[\d.]+\s+R:[\d.]+Hz/;
  var TRIES = 2000, INTERVAL = 20;

  waitFor(function () { return typeof panel !== 'undefined' && panel.hasImage; }, TRIES, INTERVAL)
    .then(function () {
      var imgW = panel.imgW, imgH = panel.imgH;
      var ctxNullBeforePlay = voice.ctx === null;

      document.getElementById('play').click();
      return waitFor(function () { return voice.ctx && voice.ctx.state === 'running'; }, TRIES, INTERVAL)
        .then(function () {
          var runningState = voice.ctx.state;
          var canvas = document.getElementById('canvas');
          // pointerdown (a tap) should sound a pixel immediately, with no
          // pointermove needed first — this is the mobile input path.
          downAt(canvas, 0.05, 0.05);
          return waitFor(function () {
            return STATUS_RE.test(document.getElementById('status').textContent);
          }, TRIES, INTERVAL).then(function () {
            var statusText = document.getElementById('status').textContent;
            var freqsBefore = { r: voice.freqs.r, g: voice.freqs.g, b: voice.freqs.b };
            // Then a pointermove (a drag) to a differently-coloured pixel
            // should retune the voice, same as the old mousemove path did.
            moveAt(canvas, 0.9, 0.8);
            return waitFor(function () {
              var f = voice.freqs;
              return f.r !== freqsBefore.r || f.g !== freqsBefore.g || f.b !== freqsBefore.b;
            }, TRIES, INTERVAL).then(function () {
              emit({
                ok: true,
                imgW: imgW, imgH: imgH,
                ctxNullBeforePlay: ctxNullBeforePlay,
                runningState: runningState,
                statusText: statusText,
                statusMatches: STATUS_RE.test(statusText),
                freqsBefore: freqsBefore,
                freqsAfter: { r: voice.freqs.r, g: voice.freqs.g, b: voice.freqs.b },
                pageErrors: pageErrors,
              });
            }).catch(function (e) { fail('mousemove2-freqs-change', e); });
          }).catch(function (e) { fail('mousemove1-status', e); });
        }).catch(function (e) { fail('play-running', e); });
    }).catch(function (e) { fail('image-autoload', e); });
})();
`;

function buildTempHtml() {
  const htmlPath = path.join(__dirname, '..', 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  // lastIndexOf, not replace(): a code comment in index.html contains the literal text
  // "</body>" (describing where the default-image <script> block sits), and a naive
  // string replace corrupts the page by splicing the probe into that comment instead.
  const idx = html.lastIndexOf('</body>');
  assert.notEqual(idx, -1, 'index.html has no </body> tag');
  const withProbe = html.slice(0, idx) + '<script>\n' + PROBE_JS + '\n</script>\n' + html.slice(idx);
  const tmpFile = path.join(os.tmpdir(), `sonify-smoke-${process.pid}-${Date.now()}.html`);
  fs.writeFileSync(tmpFile, withProbe);
  return tmpFile;
}

function runChromeOnce(fileUrl) {
  const args = [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required',
    '--window-size=1000,700', // deterministic layout for the mousemove coordinates below
    // 15000 (the spec's example budget) was observed to be flaky in verification here
    // (~50% of runs produced no RESULT line at all: the renderer was cut off mid-flight,
    // between AudioContext setup and the image decode settling, before it could log
    // anything). 30000 was reliable across repeated runs, so is used here instead.
    '--virtual-time-budget=30000',
    '--enable-logging=stderr',
    '--dump-dom',
    fileUrl,
  ];
  return spawnSync(CHROME_PATH, args, { encoding: 'utf8', timeout: 55000, maxBuffer: 16 * 1024 * 1024 });
}

function extractResult(stderr) {
  for (const line of stderr.split('\n')) {
    if (!line.includes('RESULT {')) continue;
    const m = line.match(/RESULT (\{.*\})", source:/);
    if (m) {
      return JSON.parse(m[1]);
    }
  }
  return null;
}

test(
  'index.html end-to-end smoke test in headless Chrome',
  { skip: CHROME_PATH ? false : 'no google-chrome/chromium binary found on PATH', timeout: 120000 },
  async () => {
    const tmpFile = buildTempHtml();
    try {
      const fileUrl = pathToFileURL(tmpFile).href;
      let result = null;
      let lastStderr = '';
      const maxAttempts = 2; // absorbs residual virtual-time/real-time race flakiness
      for (let attempt = 1; attempt <= maxAttempts && !result; attempt++) {
        const proc = runChromeOnce(fileUrl);
        lastStderr = proc.stderr || '';
        result = extractResult(lastStderr);
      }

      assert.ok(
        result,
        `No RESULT line found in Chrome output after ${maxAttempts} attempt(s).\n--- captured stderr ---\n${lastStderr}`
      );

      if (result.ok === false) {
        assert.fail(
          `Page-side probe failed at step "${result.step}": ${result.error}\n` +
            `pageErrors: ${JSON.stringify(result.pageErrors)}`
        );
      }

      assert.equal(result.imgW, 640, 'bundled image should auto-load at its native width');
      assert.equal(result.imgH, 427, 'bundled image should auto-load at its native height');
      assert.equal(
        result.ctxNullBeforePlay, true,
        'the AudioContext must not be constructed before Play is clicked'
      );
      assert.equal(result.runningState, 'running', 'AudioContext should be running after Play');
      assert.equal(
        result.statusMatches, true,
        `status text did not match the running-state format: ${JSON.stringify(result.statusText)}`
      );
      assert.match(result.statusText, STATUS_RE);
      assert.notDeepEqual(
        result.freqsBefore, result.freqsAfter,
        'voice.freqs should change after moving to a differently-coloured pixel'
      );
      assert.deepEqual(
        result.pageErrors, [],
        'the page itself must not emit console errors or uncaught exceptions'
      );
    } finally {
      fs.rmSync(tmpFile, { force: true });
    }
  }
);

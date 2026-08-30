# Sonify (HTML) — Design

Recreation of the 2014 MATLAB "Loss" sonification project as a single self-contained HTML file.
Original: `Archive/sonify_gui.m`, `Archive/mouseMove.m`, `Archive/The Theory Within Loss.docx`.

## Goal
Load an image, move the mouse over it, and hear a continuous drone whose character is driven by the
color of the pixel under the cursor and by the color *change* from the previous pixel (the theory
doc's phase shift φ = √((R1−R2)² + (G1−G2)² + (B1−B2)²)).

## Platform
- One file: `sonify.html`. No external libraries, no build step. Opens from `file://` or as an Artifact.
- Web Audio API for synthesis, `<canvas>` for the image, plain HTML controls.

## Components

### ImagePanel
- `<canvas>` sized to fit the available area while preserving aspect ratio.
- Holds an offscreen canvas at native image resolution; `getImageData` once per load → `Uint8ClampedArray`.
- `mousemove` → map canvas coords to image pixel `(x, y)` (clamped) → `{r,g,b}`.
- Draws the image plus a red 3×3 marker at the current pixel (matches MATLAB `J(x±1,y±1)=[255 0 0]`).
- Input: file picker (`<input type=file accept=image/*>`) and drag-and-drop onto the canvas.
- Mouse leaving the canvas: hold last pixel (drone sustains).

### DroneVoice (synth engine)
Graph per channel (×3, for R, G, B):
```
osc A ─┐
       ├─ lowpass filter ─ channel gain ─┐
osc B ─┘  (A/B detuned ± cents)          │
                                          ├─ master gain ─ destination
                       feedback delay ────┘   (shared, mix slider)
```
- Waveform: selectable (sine / triangle / sawtooth), default triangle.
- Pitch mapping: channel value v∈[0,255] → `freq = lo · (hi/lo)^(v/255)` (exponential) with per-channel
  ranges — R: 55–220 Hz, G: 110–440 Hz, B: 220–880 Hz. A "base pitch" slider transposes all three.
- Filter cutoff tracks pitch (≈ 4× freq) so brighter colors don't get harsh.
- φ handling: `phi = rgbDistance(prev, cur)`; applies a transient frequency offset of
  `phi/441 · sensitivity` semitones to all oscillators that decays via `setTargetAtTime` back to the
  target pitch (a momentary frequency bump is a phase shift). Sensitivity slider, 0 disables.
- API: `start()`, `stop()`, `setPixel({r,g,b}, phi, rampSeconds)`, `setParams({...})`.
- `start()` creates/resumes the AudioContext (browser autoplay policy requires a gesture).

### Motion modes
- **Glide** (default): every mousemove calls `setPixel` with ramp = glide slider (0.02–2 s,
  `setTargetAtTime`).
- **Tempo**: `setInterval(60000/bpm)` samples the pixel currently under the mouse and calls
  `setPixel` with a 10 ms ramp. Mouse movement between beats only updates the marker/status.
  BPM slider 20–240, default 60 (MATLAB default `Tempo = 60/bpm`).
- Radio toggle; switching modes never stops audio.

### Controls
Load Image · Play/Stop · Mode (Glide | Tempo) · Glide time · BPM · Base pitch · φ sensitivity ·
Waveform · Delay mix · Master volume.
Status line: `(x, y)  RGB(r,g,b)  φ=…  R:…Hz G:…Hz B:…Hz`.

## Behavior edge cases
- Play with no image: drone runs on mid-gray (128,128,128), φ=0.
- Non-image file: status message, image unchanged.
- Play toggles to Stop; Stop fades master gain over 50 ms then suspends the context.
- Window resize redraws canvas scaling; pixel mapping uses the ratio image/canvas.

## Testing
- Pure functions (`rgbDistance`, `valueToFreq`, `canvasToPixel`) live in a `<script id="core">` block;
  `tests/core.test.js` (Node `node:test`) extracts and runs that block. Tests are not needed at runtime.
- Playwright: open file, load `Images/sonify_granular`, move mouse, assert status text updates and
  no console errors; assert AudioContext state is `running` after Play.
- Sound quality is verified by ear by the user.

## Out of scope
Kinect / webcam tracking, saving recordings, Python port.

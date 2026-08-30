# The Theory Within Loss

**[Open the instrument](https://kgollins.github.io/Theory-Within-Loss/)**

Analog photographs have the unique quality to convocate a deep visceral reaction within their viewer. This effect is largely due to the dismal quality of the image itself. The photographic image taken through analog means will result in impurities, causing a grain-like effect, which in return softens the image and will often make it more pleasing. These imperfections correlate to a loss in the photograph's ability to represent reality, however this loss is not always unwanted. In this study we examine that loss and its ability to allow the image to transcend from its two dimensional form into a means of examining other aspects of reality, in real time.

When converted to a digital form, the transitional quality of an analog image is a function of the pixel size. However if the digital image is viewed at high magnification, at any level of quality, it can be seen that the pixels do not have a linear transition, but rather a noisy one. The photograph bundled with this instrument, `Images/sonify_granular`, is such an image.

## Sonification

The pixelation of an image can be represented by sound, or in this case, can be used to manipulate sound. This sonification is achieved by noting the difference between two adjacent pixels. That difference is the driving factor towards shaping the sound. If pixel 1 is of the same RGB value as pixel 2, there is no change in the sound. If there is any variance, the sound is adjusted accordingly.

The original study drove a single sine wave,

```
y(t) = A sin(ωt + φ)
```

where A is the amplitude, ω the frequency, φ the phase shift and t is time. The colour differential supplied the phase shift, defined as the Euclidean distance between the two pixels in RGB space:

```
φ = sqrt( (R₁ - R₂)² + (G₁ - G₂)² + (B₁ - B₂)² )
```

This definition is unchanged in the present version. Its range is 0 to sqrt(3 · 255²), or 441.67, which is the distance from black to white.

## What this version changes

The 2014 study used a single sound file, granulated and re-pitched by the sum of the three channels. That sum discards which channel carried the change, so a shift toward red and an equal shift toward blue produced the same result. Here the three channels are separated. Each one drives its own oscillator, and the colour is heard as a chord rather than as a single index.

The channel value v is mapped to frequency geometrically, so that equal steps in colour give equal musical intervals rather than equal numbers of hertz:

```
f(v) = f_lo · (f_hi / f_lo)^(v / 255)
```

Each channel is given its own octave span, one octave apart, so the three voices sit in register rather than crowding one another:

| channel | f_lo | f_hi |
|---|---|---|
| red | 55 Hz | 220 Hz |
| green | 110 Hz | 440 Hz |
| blue | 220 Hz | 880 Hz |

![Figure 1](docs/figures/fig1-channel-mapping.png)

A channel at zero rests at the bottom of its span, a channel at full sits two octaves above it. A neutral grey therefore sounds as a stack of three pitches near the middle of each range, and a saturated colour pulls one voice away from the others.

## The phase shift

An oscillator that is already running cannot have its phase set from outside. It can, however, be pushed off its frequency for a moment and allowed to return, and over a short interval the two are equivalent: the wave arrives late. The differential φ is therefore applied as a transient frequency multiplier,

```
k = 2^( (φ / 441.67) · S / 12 )
```

where S is the sensitivity in semitones, set from the interface. The multiplier is applied at the instant the pixel changes and then decays back to the target frequency. When two adjacent pixels share a value, φ is zero, k is one, and the sound does not change. When they differ, the sound is displaced and settles.

Taking the two transitions of the original study, with S at its default of 3 semitones:

**RGB(255, 0, 0) to RGB(255, 0, 0)** gives φ = 0, and no shift.

**RGB(255, 0, 0) to RGB(203, 51, 126)** gives φ = 145.5, and a shift of 0.99 semitones.

![Figure 2](docs/figures/fig2-transition.png)

The left panel is unchanged across the transition. The right panel is displaced at the dashed line and drifts back as the transient decays.

![Figure 3](docs/figures/fig3-kick-decay.png)

Figure 3 shows the same transition as frequency against time. Each voice jumps at the change and relaxes toward its new pitch. The relaxation is exponential, with a time constant of one third of the glide setting, so the shift is heard as an articulation of the edge and not as a new note.

## The rest of the voice

Each channel is a pair of oscillators detuned by six cents either side of the target, which produces a slow beating within the voice. The pair passes through a lowpass filter tracking four times the fundamental, so a rising pitch does not also become harsh. The three channels are summed and fed to a delay of 0.45 seconds with 0.5 feedback, which gives the looping quality of the early tape works this piece takes after. A limiter sits before the output, since the summed channels and the delay return can otherwise exceed full scale and clip.

## From the dancer to the cursor

In the original study the transition between pixels was performed by a dancer, given full autonomy to move freely and manipulate the music as they wished. The dancer's position was tracked with an Xbox Kinect and correlated to a position in the image by software written in MATLAB, which is preserved in `Archive/`.

The Kinect is no longer manufactured and the MATLAB toolchain is no longer at hand. The tracking is therefore performed by the cursor, which is a reduction in the physical sense but not in the acoustic one: the instrument reads a position over an image and sounds the colour beneath it, as before. The tracked point is drawn as a red marker over the image, as it was in the original `mouseMove.m`.

Two modes are provided. **Glide** follows the cursor continuously, so the sound morphs as the hand moves. **Tempo** samples the pixel beneath the cursor once per beat, defaulting to 60 beats per minute, which reproduces the stepped behaviour of the original `Tempo = 60/bpm`.

## Use

Open the page, press **Play**, and move over the image. The bundled photograph is already loaded. Load Image, or a drop onto the canvas, replaces it.

On a phone, press Play, then drag a finger over the image. A touch sounds the pixel under it right away, a drag moves through the image the same way the cursor does on desktop, and lifting the finger holds the last chord and lets it sustain. On a narrow screen the sliders are tucked behind a Controls button next to Play, so the image has the room it needs.

| control | effect |
|---|---|
| Glide | time constant of the morph, 0.02 to 2 seconds |
| BPM | beat rate in Tempo mode, 20 to 240 |
| Pitch | transposes all three voices, plus or minus 12 semitones |
| φ sens | S in the equation above, 0 to 12 semitones; at 0 the phase shift is disabled |
| Wave | oscillator shape |
| Delay | amount of the delay return |
| Vol | output level |

The status line reports the cursor position, the RGB value beneath it, the current φ, and the three frequencies being sounded.

## Files

| path | contents |
|---|---|
| `index.html` | the instrument, self contained, no dependencies |
| `Images/sonify_granular` | the photograph, also embedded in the page |
| `Archive/` | the 2014 MATLAB implementation and the original paper |
| `tests/` | unit tests for the mapping functions and an end to end check |

The page is one file with no libraries and no build step. The photograph is embedded as a data URI, since a page opened from `file://` is not permitted to read a neighbouring file, so `index.html` may be opened directly from disk or served without any change.

Tests run with `node --test`. The end to end check drives headless Chrome if it is installed and skips if it is not.

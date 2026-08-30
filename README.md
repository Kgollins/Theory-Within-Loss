# Loss — image sonification

Recreation of the 2014 MATLAB/Kinect piece (see `Archive/`) as a single HTML file.

**Run:** open `sonify.html` in a browser. Load an image (or drop one on the canvas), press **Play**, move the mouse.

The page opens with `Images/sonify_granular` already loaded (embedded in the file as a data URI, so it works from `file://`); Load Image or drag-and-drop replaces it.

- R, G, B of the pixel under the cursor each drive one oscillator (55–220 / 110–440 / 220–880 Hz).
- φ = RGB distance to the previous pixel gives a transient pitch kick (theory doc's phase shift). `φ sens` = 0 disables it.
- **Glide** morphs continuously; **Tempo** samples the cursor pixel on each beat.

**Tests:** `node --test`

# Marimba Astrolabe

A 2D HTML5 Canvas celestial alignment puzzle set in an ancient percussion
amphitheater. The current correction pass makes the Bronze Court a playable
astrolabe puzzle; Level II and later-batch mechanics remain reserved.

## Run locally

From the project directory:

```powershell
python -m http.server 8080
```

Open `http://localhost:8080`.

## Solve the Bronze Court

1. Select the outer ring with `1` and the inner ring with `2`.
2. Pick a mallet pitch with `Z`–`M` or the pitch buttons. Each pitch has a
   distinct tone and rotation step from 1° to 12°.
3. Tap `A`/`D`, the arrow keys, or the on-screen CCW/CW buttons to turn the
   selected ring by the chosen pitch step. Drag a ring for continuous fine
   adjustment.
4. Align both moving index needles with their fixed cyan target diamonds. Use
   the ring readout and progress meter to check your angles.
5. Sight Sirius, Vega, and Deneb in order. A cyan/red sight line reports the
   actual bearing calculated from both ring offsets; each star must fall within
   its bearing tolerance.
6. Keep the rings aligned and finish the star path before the 2:30 dawn
   countdown expires.

Each pitch maps to its own angular step: C4 1°, D4 2°, E4 3°, G4 4°, A4 6°,
C5 9°, and D5 12°. The live star bearing is calculated from that star's target
plus its calibrated outer- and inner-ring offsets. Changing either ring moves
the actual sight line; prior sightings are invalidated if their bearing drifts.

`P` or `Escape` pauses. `R` instantly restarts the puzzle. The Settings menu
provides master volume and mute controls. Ring adjustments use original,
procedurally generated Web Audio mallet tones and a synthesized ambient bed.

## Project modules

- `js/config.js`: shared dimensions and puzzle parameters
- `js/astroblade.js`: ring state, alignment, and star-bearing sequence
- `js/renderer.js`: canvas scenery and astrolabe illustration
- `js/game.js`: input-driven puzzle state and countdown outcomes
- `js/input.js`: keyboard and pointer input
- `js/audio.js`: generated ambient and feedback audio
- `js/hud.js`: alignment, targets, timer, and status
- `js/main.js`: menus, tutorial, settings, and screen transitions

## Verification

Validated in a browser served with `python -m http.server 8080`:

- Canvas and observatory render at desktop and narrow viewport sizes without
  distorting the 16:9 playfield.
- All seven pitch keys produce their configured rotation steps; pointer drags
  rotate the selected ring continuously.
- Actual star bearings change with both ring offsets. Misaligned shots report
  angular error; out-of-order sights reset; moving a ring invalidates a sight
  whose bearing drifts. Victory requires all three valid bearings and both
  rings within tolerance.
- Pause/resume, instant restart, tutorial retry/demonstrations, level selection,
  volume, and mute controls respond.
- No browser console or page errors were observed during the checks.

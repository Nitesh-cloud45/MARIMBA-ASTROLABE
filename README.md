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
2. Rotate with `A`/`D` or the left/right arrows. You can also drag either ring.
3. Match each moving index needle to its fixed cyan target diamond.
4. Once both rings are aligned, click the star bearings in order: Sirius, Vega,
   then Deneb.
5. Complete both tasks before the 2:30 dawn countdown expires.

`P` or `Escape` pauses. `R` instantly restarts the puzzle. The Settings menu
provides master volume and mute controls. Ring adjustments use original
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
- Keyboard ring selection/rotation and pointer dragging both adjust ring
  bearings.
- Each ring confirms independently; star clicks before alignment are rejected,
  out-of-order sightings reset, and the ordered three-star path wins only after
  both rings align.
- Pause/resume, instant restart, tutorial retry/demonstrations, level selection,
  volume, and mute controls respond.
- No browser console or page errors were observed during the checks.

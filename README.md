# Marimba Astrolabe

A 2D HTML5 Canvas celestial puzzle campaign set in five ancient percussion
chambers. Tune the altitude rings, triangulate sequential star bearings, and
hold back the dawn.

## Run locally

From the project directory:

```powershell
python -m http.server 8080
```

Open `http://localhost:8080`.

## Campaign

| Level | Chamber | Alignment stages | Stars | Dawn | Final-ring window |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 · FIRST LIGHT | The Bronze Court | 1 | 3 | 210 s | 20 s |
| 2 · RESONANCE CHAMBER | Resonance Chamber | 2 | 7 | 200 s | 16 s |
| 3 · BROKEN CONSTELLATION | Broken Constellation | 3 | 13 | 190 s | 13 s |
| 4 · THE DISSONANT VAULT | The Dissonant Vault | 3 | 14 | 180 s | 10 s |
| 5 · BEFORE THE LAST DAWN | The Last Meridian | 4 | 22 | 170 s | 8 s |

Only Level 1 is initially unlocked. Completing a chamber unlocks the next;
completed levels remain replayable. Progress is stored in browser
`localStorage` under `marimbaAstrolabeCampaign`.

## Play

1. Select the first ring shown in the HUD. Choose a mallet pitch with `Z`–`M`
   or the pitch buttons, then rotate with `A`/`D`, the arrow keys, or the
   on-screen controls. Drag a ring for fine adjustment.
2. Align the first ring to start the final-ring countdown. Align the other ring
   before it expires. If the window expires or the first ring drifts, repeat
   the sequence.
3. Keep both rings aligned and sight each highlighted star in order. Bearings
   are calculated from the current stage's ring positions; every stage has its
   own target arrangement and constellation sequence.
4. Levels 2–5 add moving acoustic dampeners. Their active positions disrupt
   ring adjustments, so watch their warning beats and wait for a clear moment
   before turning through a marker.
5. Levels 4 and 5 add floor runs between alignment stages. Move with `WASD` or
   the arrow keys. A stepped tile cracks and collapses after two seconds; move
   off it before it falls. A fall restores the local floor checkpoint without
   discarding completed stages.
6. Complete every stage before the main dawn countdown.

`P` or `Escape` pauses, and `R` retries the current level with fresh timers.
Settings provide separate generated sound-effect and ambient-music volumes,
plus mute. Audio is synthesized with Web Audio; no commercial music or
external assets are required.

## GitHub Pages

The game is a static site: `index.html`, `style.css`, and the relative `js/`
module paths work from the repository root. Push the repository, then open
**Settings → Pages**, choose **Deploy from a branch**, select `master` and
`/(root)`, and save. No build step or external asset hosting is needed.

## Project modules

- `js/config.js`: shared dimensions, pitch controls, and puzzle tolerances
- `js/levels.js`: five-level, stage, environment, timing, and hazard data
- `js/astroblade.js`: ring alignment and star-bearing validation
- `js/hazards.js`: timed floor tiles and off-beat dampener timing
- `js/player.js` / `js/collision.js`: floor-run movement and collision resolution
- `js/game.js`: stage timing, hazards, input, checkpoints, and campaign outcomes
- `js/renderer.js`: canvas scenery, precision rings, stars, dampeners, and effects
- `js/input.js`: keyboard and pointer input
- `js/audio.js`: generated ambient and feedback audio
- `js/hud.js`: campaign, alignment, bearing, and countdown status
- `js/main.js`: menus, tutorial, and campaign persistence

## Verification

The project has no build dependencies. Run it locally with the command above.
`tests/mechanics.test.js` exports `runMechanicsAudit()` for browser-based
checks of all five level paths, ring timing, star ordering, dampener disruption,
tile timing, and checkpoint recovery. From the project root in a browser
console, run:

```js
const { runMechanicsAudit } = await import("./tests/mechanics.test.js");
runMechanicsAudit();
```

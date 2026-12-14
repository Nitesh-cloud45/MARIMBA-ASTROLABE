# Marimba Astrolabe

A 2D HTML5 Canvas celestial puzzle campaign set in five ancient percussion
chambers. Tune the altitude rings, reconnect the celestial circuits, and sight
the star bearings before each chamber's dawn.

## Run locally

From the project directory:

```powershell
python -m http.server 8080
```

Open `http://localhost:8080`.

## Campaign

| Level | Chamber | Stages | Dawn | Final-ring window | Circuit |
| --- | --- | ---: | ---: | ---: | --- |
| 1 · FIRST LIGHT | The Bronze Court | 1 | 210 s | 20 s | None |
| 2 · RESONANCE CHAMBER | Resonance Chamber | 2 | 200 s | 16 s | 2 × 2, introductory branches |
| 3 · BROKEN CONSTELLATION | Broken Constellation | 2 | 190 s | 13 s | 3 × 3, paired sources and destinations |
| 4 · THE DISSONANT VAULT | The Dissonant Vault | 2 | 180 s | 10 s | 3 × 3 branches, locked nodes, floor run |
| 5 · BEFORE THE LAST DAWN | The Last Meridian | 3 | 170 s | 8 s | Two 4 × 3 multi-route circuits and floor runs |

Only Level 1 is initially unlocked. Completing a chamber unlocks the next;
completed levels remain replayable. Progress is stored in browser
`localStorage` under `marimbaAstrolabeCampaign`.

## Play

1. Select the first ring shown in the HUD. Choose a mallet pitch with `Z`–`M`
   or the pitch buttons, then rotate with `A`/`D`, the arrow keys, or the
   on-screen controls. Drag a ring for fine adjustment.
2. Align the first ring to start the prominent final-ring countdown. Align the
   other ring before it expires. If the window expires or the first ring drifts,
   the sequence resets and the first ring must be aligned again.
3. Keep both rings aligned and sight Sirius, Vega, and Deneb in order. Bearings
   are calculated from the current stage's ring offsets.
4. In circuit interludes, connect every numbered source to its paired
   destination. The live path is animated in the direction energy flows.
   Correct connections stabilize the network; faulty turns raise the overload
   meter. At maximum instability, only the current circuit returns to its
   initial arrangement. Click nodes or focus them and press `←` / `→`; locked
   nodes cannot turn. Reset is always available.
5. Levels 2–5 have visible dampener warning beats. A mistimed interaction
   briefly disrupts controls; wait for a clear beat and try again.
6. Levels 4 and 5 add short floor runs between solved stages. Move left to
   right with `WASD` or the arrow keys. A stepped tile cracks and collapses
   after two seconds; falling restores the floor-run checkpoint without
   discarding completed stages.
7. Complete every stage before the main dawn countdown.

`P` or `Escape` pauses, and `R` retries the current level with fresh timers.
Settings provide separate generated sound-effect and ambient-music volumes,
plus mute. Audio is synthesized with Web Audio; no commercial music or
external assets are required.

## GitHub Pages

The game is a static site: `index.html`, `style.css`, and the relative `js/`
module paths work from the repository root. Push the repository, then open
**Settings → Pages**, choose **Deploy from a branch**, select `master` and
`/(root)`, and save. GitHub Pages will publish the game at the repository's
Pages URL; no build step or external asset hosting is needed.

## Project modules

- `js/config.js`: shared dimensions, pitch controls, and puzzle tolerances
- `js/levels.js`: five-level, stage, environment, timing, and circuit data
- `js/astroblade.js`: stage-specific ring alignment and star-bearing validation
- `js/circuit.js`: directional circuit rotation and source-to-target traversal
- `js/hazards.js`: timed floor tiles and off-beat dampener timing
- `js/player.js` / `js/collision.js`: floor-run movement and collision resolution
- `js/game.js`: stage timing, hazards, input, checkpoints, and campaign outcomes
- `js/renderer.js`: canvas scenery, precision rings, stars, dampeners, and effects
- `js/input.js`: keyboard and pointer input
- `js/audio.js`: generated ambient and feedback audio
- `js/hud.js`: campaign, alignment, bearing, and countdown status
- `js/main.js`: menus, tutorial, campaign persistence, and circuit UI

## Verification

The project has no build dependencies. Run it locally with the command above.
`tests/mechanics.test.js` exports `runMechanicsAudit()` for browser-based
checks of circuit solvability, overload recovery, tile timing, and dampener
rhythm. From the project root in a browser console, run:

```js
const { runMechanicsAudit } = await import("./tests/mechanics.test.js");
runMechanicsAudit();
```

The game itself uses only relative URLs and is compatible with a root-based
GitHub Pages deployment.

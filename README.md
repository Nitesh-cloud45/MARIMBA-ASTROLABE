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
| 3 · BROKEN CONSTELLATION | Broken Constellation | 2 | 190 s | 13 s | 3 × 3, multiple branches |
| 4 · THE DISSONANT VAULT | The Dissonant Vault | 2 | 180 s | 10 s | 3 × 3, branching routes and locked nodes |
| 5 · BEFORE THE LAST DAWN | The Last Meridian | 3 | 170 s | 8 s | Two 4 × 3 branched circuits |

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
4. After the first astrolabe stage in Levels 2–5, solve the circuit interlude:
   rotate nodes until the source connects to the destination. Click a node to
   rotate clockwise; focus it and use `←` / `→` to turn either way. Locked
   nodes cannot rotate. Use Reset to restore the initial puzzle.
5. Moving acoustic dampeners briefly block ring adjustments in Levels 2–5;
   wait for a clear beat. Complete all stages before the main dawn countdown.

`P` or `Escape` pauses, and `R` retries the current level with fresh timers.
Ring adjustments use generated Web Audio mallet tones and a synthesized
ambient bed.

## Project modules

- `js/config.js`: shared dimensions, pitch controls, and puzzle tolerances
- `js/levels.js`: five-level, stage, environment, timing, and circuit data
- `js/astroblade.js`: stage-specific ring alignment and star-bearing validation
- `js/circuit.js`: directional circuit rotation and source-to-target traversal
- `js/game.js`: stage timing, dampeners, input, and campaign outcomes
- `js/renderer.js`: canvas scenery, rings, stars, and moving dampeners
- `js/input.js`: keyboard and pointer input
- `js/audio.js`: generated ambient and feedback audio
- `js/hud.js`: campaign, alignment, bearing, and countdown status
- `js/main.js`: menus, tutorial, campaign persistence, and circuit UI

## Verification

Browser verification covered the playable Level 1 sequence and campaign
unlocking, each level's stage and bearing configuration, circuit connectivity
and unsolved initial states, two-stage alignment timing and expiry reset,
campaign completion logic, locked-level rejection, dampener input blocking,
and retry/reset paths. Every configured circuit has a valid source-to-target
solution. The app launches through the local HTTP server without module or
browser-console errors.

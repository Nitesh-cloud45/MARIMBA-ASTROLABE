# Marimba Astrolabe

A responsive HTML5 Canvas puzzle-game foundation for an ancient percussion
observatory. Batch 1 provides the responsive shell, amphitheater renderer,
controllable player, mouse aim foundation, HUD, pause state, restart state,
collision boundaries, and stable animation loop.

## Run locally

Serve the project folder over HTTP because the game uses JavaScript modules:

```powershell
python -m http.server 4173
```

Then open `http://localhost:4173`.

## Controls

- Move: `WASD` or arrow keys
- Aim: mouse
- Pause/resume: `P` or `Escape`
- Restart: `R`

## Batch 1 scope

- Responsive 16:9 canvas
- Ancient celestial observatory environment
- Level 1 playable foundation
- Keyboard and mouse input
- Player/environment collision
- HUD and countdown
- Pause and restart foundations

Level 2 is reserved for later batches and is not yet active.

## Batch 1 verification

- Canvas renders at the configured 1280 x 720 logical resolution
- The page launches successfully over a local HTTP server
- Keyboard movement updates the player status
- Mouse position is mapped into canvas coordinates
- `P` / `Escape` opens and closes the pause overlay
- `R` resets the active level foundation
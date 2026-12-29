# Marimba Astrolabe

An HTML5 Canvas + ES Modules celestial percussion puzzle game. Control mallet-pitch astrolabe networks inside ancient percussion amphitheaters to triangulate star bearings before dawn while avoiding off-beat acoustic dampeners and crumbling terracotta floor tiles.

## Features
- **5 Progressive Campaign Levels:** The Meridian Courtyard, The Solstice Rotunda, The Eclipse Nave, The Zenith Cloister, and The Dawn Observatory.
- **Interactive Rotating Astrolabes:** Rotate harmonic rings with `SPACE`/`E`, mouse click, or marimba pitch keys `1`–`4` (`C4`, `E4`, `G4`, `C5`).
- **Star Triangulation:** Align each astrolabe's sightline onto reference stars (Polaris, Vega, Altair, Rigel, Deneb, Sirius, Arcturus).
- **Hazards & Strategy:** 2-second crumbling terracotta tiles with countdown indicators, off-beat acoustic dampener pulses, `Shift` stabilizer shield charges, and a separate **Final Ring Timer** after the first lock.
- **Procedural Web Audio:** Warm marimba bar synthesis, ambient pentatonic music loop, sound effects, mute toggle, and master volume slider.
- **Full UI:** Main Menu, Levels, Tutorial, Settings, Credits, Pause/Resume (`Esc`/`P`), Scoring, and Victory/Game Over screens.

## Run Locally
```powershell
python -m http.server 8080
```
Then open `http://localhost:8080` (or launch via `.vscode/launch.json`).

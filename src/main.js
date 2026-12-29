import { SoundEngine } from "./audio/soundEngine.js";
import { Game } from "./core/game.js";
import { HudController } from "./ui/hudController.js";

const canvas = document.getElementById("game-canvas");
const sound = new SoundEngine();
const ui = new HudController();

const game = new Game(canvas, sound, {
  onHudUpdate: (state) => ui.update(state),
  onStageClear: (stage) => ui.showStageClear(stage),
  onVictory: () => ui.showVictory(),
  onGameOver: (title, reason) => ui.showGameOver(title, reason),
});

document.getElementById("btn-start").addEventListener("click", () => {
  sound.unlock();
  ui.hideAllOverlays();
  ui.showHud();
  game.startFirstStage();
});

document.getElementById("btn-next-stage").addEventListener("click", () => {
  sound.unlock();
  ui.hideAllOverlays();
  ui.showHud();
  game.nextStage();
});

document.getElementById("btn-retry").addEventListener("click", () => {
  sound.unlock();
  ui.hideAllOverlays();
  ui.showHud();
  game.retryStage();
});

document.getElementById("btn-restart-all").addEventListener("click", () => {
  sound.unlock();
  ui.hideAllOverlays();
  ui.showHud();
  game.startFirstStage();
});

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  sound.unlock();
  game.handleKeyDown(e.code);
});

window.addEventListener("keyup", (e) => {
  game.handleKeyUp(e.code);
});

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  game.update(dt);
  game.render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

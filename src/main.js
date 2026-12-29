import { SoundEngine } from "./audio.js";
import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const hud = document.getElementById("hud");
const controlsBar = document.getElementById("controls-bar");

const hudStage = document.getElementById("hud-stage");
const hudBearings = document.getElementById("hud-bearings");
const hudDawnBar = document.getElementById("hud-dawn-bar");
const hudDawnTime = document.getElementById("hud-dawn-time");
const hudDampenerBadge = document.getElementById("hud-dampener-badge");

const overlayStart = document.getElementById("overlay-start");
const overlayStageClear = document.getElementById("overlay-stage-clear");
const overlayVictory = document.getElementById("overlay-victory");
const overlayGameOver = document.getElementById("overlay-gameover");

const clearTitle = document.getElementById("clear-title");
const clearDesc = document.getElementById("clear-desc");
const gameOverTitle = document.getElementById("gameover-title");
const gameOverReason = document.getElementById("gameover-reason");

const sound = new SoundEngine();

function hideAllOverlays() {
  overlayStart.classList.add("hidden");
  overlayStageClear.classList.add("hidden");
  overlayVictory.classList.add("hidden");
  overlayGameOver.classList.add("hidden");
}

function showHud() {
  hud.classList.remove("hidden");
  controlsBar.classList.remove("hidden");
}

const game = new Game(canvas, sound, {
  onHudUpdate(state) {
    hudStage.textContent = `${state.stageNum} / ${state.stageTotal}`;
    hudBearings.textContent = `${state.lockedCount} / ${state.nodeTotal}`;
    const ratio = state.dawnTotal > 0 ? state.dawnRemaining / state.dawnTotal : 0;
    hudDawnBar.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
    hudDawnTime.textContent = `${state.dawnRemaining.toFixed(1)}s`;

    if (state.offBeatActive) {
      hudDampenerBadge.textContent = "OFF-BEAT";
      hudDampenerBadge.classList.add("danger");
    } else {
      hudDampenerBadge.textContent = "SAFE";
      hudDampenerBadge.classList.remove("danger");
    }
  },
  onStageClear(stage) {
    hideAllOverlays();
    clearTitle.textContent = `Stage ${stage.id} Complete`;
    clearDesc.textContent = `${stage.name} is aligned. Ready for the Solstice Rotunda.`;
    overlayStageClear.classList.remove("hidden");
  },
  onVictory() {
    hideAllOverlays();
    overlayVictory.classList.remove("hidden");
  },
  onGameOver(title, reason) {
    hideAllOverlays();
    gameOverTitle.textContent = title;
    gameOverReason.textContent = reason;
    overlayGameOver.classList.remove("hidden");
  },
});

document.getElementById("btn-start").addEventListener("click", () => {
  sound.unlock();
  hideAllOverlays();
  showHud();
  game.startFirstStage();
});

document.getElementById("btn-next-stage").addEventListener("click", () => {
  sound.unlock();
  hideAllOverlays();
  showHud();
  game.nextStage();
});

document.getElementById("btn-retry").addEventListener("click", () => {
  sound.unlock();
  hideAllOverlays();
  showHud();
  game.retryStage();
});

document.getElementById("btn-restart-all").addEventListener("click", () => {
  sound.unlock();
  hideAllOverlays();
  showHud();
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

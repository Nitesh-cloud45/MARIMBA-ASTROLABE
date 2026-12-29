import { SoundEngine } from "./audio/soundEngine.js";
import { Game } from "./core/game.js";
import { HudController } from "./ui/hudController.js";

const canvas = document.getElementById("game-canvas");
const sound = new SoundEngine();
const ui = new HudController();

const game = new Game(canvas, sound, {
  onHudUpdate: (state) => ui.update(state),
  onStageClear: (stage, score) => ui.showStageClear(stage, score),
  onVictory: (score) => ui.showVictory(score),
  onGameOver: (title, reason) => ui.showGameOver(title, reason),
  onPitchPlayed: (label) => ui.pulsePitchKey(label),
});

function startStage(index) {
  sound.unlock();
  sound.startMusic();
  ui.hideAllOverlays();
  ui.showHud();
  game.loadStage(index);
}

// Main menu navigation
document.getElementById("btn-play").addEventListener("click", () => startStage(0));
document.getElementById("btn-levels").addEventListener("click", () => ui.showOverlay("levels"));
document.getElementById("btn-tutorial").addEventListener("click", () => ui.showOverlay("tutorial"));
document.getElementById("btn-settings").addEventListener("click", () => ui.showOverlay("settings"));
document.getElementById("btn-credits").addEventListener("click", () => ui.showOverlay("credits"));

function togglePause() {
  if (game.mode === "playing") {
    game.mode = "paused";
    ui.showOverlay("pause");
  } else if (game.mode === "paused") {
    game.mode = "playing";
    ui.hideAllOverlays();
  }
}

document.getElementById("btn-hud-pause").addEventListener("click", togglePause);
document.getElementById("btn-resume").addEventListener("click", togglePause);
document.getElementById("btn-pause-restart").addEventListener("click", () => {
  sound.unlock();
  ui.hideAllOverlays();
  ui.showHud();
  game.retryStage();
});

document.getElementById("btn-hud-menu").addEventListener("click", () => {
  game.mode = "title";
  sound.stopMusic();
  ui.hideHud();
  ui.showOverlay("menu");
});

document.querySelectorAll("[data-back='menu']").forEach((btn) => {
  btn.addEventListener("click", () => {
    game.mode = "title";
    sound.stopMusic();
    ui.hideHud();
    ui.showOverlay("menu");
  });
});

document.querySelectorAll(".level-card").forEach((card) => {
  card.addEventListener("click", () => startStage(Number(card.dataset.stage)));
});

// Settings
const muteToggle = document.getElementById("setting-mute");
const volumeSlider = document.getElementById("setting-volume");
muteToggle.addEventListener("change", () => sound.setMuted(muteToggle.checked));
volumeSlider.addEventListener("input", () => sound.setVolume(volumeSlider.value));

// Stage flow buttons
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

document.getElementById("btn-restart-all").addEventListener("click", () => startStage(0));

// Phase 4: Marimba Pitch Bar clicks
document.querySelectorAll(".pitch-key").forEach((btn) => {
  btn.addEventListener("click", () => {
    sound.unlock();
    if (game.mode === "playing") {
      game.triggerPitch(btn.dataset.note);
    }
  });
});

// Phase 3: Mouse hover & click-to-rotate astrolabe rings
function canvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * canvas.width,
    y: ((e.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener("mousemove", (e) => {
  const { x, y } = canvasCoords(e);
  game.handlePointerMove(x, y);
});

canvas.addEventListener("click", (e) => {
  sound.unlock();
  const { x, y } = canvasCoords(e);
  game.handlePointerClick(x, y);
});

// Keyboard
window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === "Escape" || e.code === "KeyP") {
    if (game.mode === "playing" || game.mode === "paused") {
      togglePause();
    }
    return;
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

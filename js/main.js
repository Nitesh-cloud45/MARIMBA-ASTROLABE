import { CONFIG } from "./config.js";
import { InputManager } from "./input.js";
import { Renderer } from "./renderer.js";
import { Game } from "./game.js";

const canvas = document.querySelector("#gameCanvas");
const startOverlay = document.querySelector("#startOverlay");
const pauseOverlay = document.querySelector("#pauseOverlay");
const startButton = document.querySelector("#startButton");
const resumeButton = document.querySelector("#resumeButton");

canvas.width = CONFIG.LOGICAL_WIDTH;
canvas.height = CONFIG.LOGICAL_HEIGHT;

const input = new InputManager(canvas);
const renderer = new Renderer(canvas);
const game = new Game(canvas, input, renderer);

function hideStartOverlay() {
  startOverlay.classList.add("hidden");
  game.start();
}

startButton.addEventListener("click", hideStartOverlay);
resumeButton.addEventListener("click", () => {
  pauseOverlay.classList.add("hidden");
  game.start();
});

const originalPause = game.pause.bind(game);
game.pause = () => {
  originalPause();
  if (game.state === "paused") {
    pauseOverlay.classList.remove("hidden");
  } else {
    pauseOverlay.classList.add("hidden");
  }
};

window.addEventListener("keydown", (event) => {
  if ((event.code === "KeyP" || event.code === "Escape") && game.state === "running") {
    event.preventDefault();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.state === "running") {
    game.pausedByVisibility = true;
    game.pause();
  }
});

game.hud.update({
  levelNumber: CONFIG.LEVEL,
  dawnSeconds: CONFIG.DAWN_SECONDS,
  objective: game.level.objective,
  status: "Ready",
});
game.render();
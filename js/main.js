import { CONFIG } from "./config.js";
import { InputManager } from "./input.js";
import { Renderer } from "./renderer.js";
import { Game } from "./game.js";
import { AudioManager } from "./audio.js";
import { HUD } from "./hud.js";

const canvas = document.querySelector("#gameCanvas");
const overlayIds = [
  "homeOverlay",
  "pauseOverlay",
  "tutorialOverlay",
  "levelsOverlay",
  "settingsOverlay",
  "successOverlay",
  "failureOverlay",
];
const overlays = Object.fromEntries(overlayIds.map((id) => [id, document.getElementById(id)]));

const input = new InputManager(canvas);
const renderer = new Renderer(canvas);
const audio = new AudioManager();
const hud = new HUD();
const game = new Game(input, renderer, audio, hud);
let tutorialStep = 0;

const tutorialSteps = [
  {
    title: "The astrolabe",
    text: "This bronze instrument reads the heavens. Set its altitude rings to the target marks, then sight three stars in sequence before dawn.",
  },
  {
    title: "Two altitude rings",
    text: "The broad outer ring sets the horizon altitude. The smaller inner ring sets the instrument's secondary altitude. The brighter halo identifies the selected ring.",
  },
  {
    title: "Turn the rings",
    text: "Press 1 or 2 to select a ring. Choose a mallet pitch with Z–M, then tap A/D (or the arrow keys) to rotate by that pitch's step size. Low pitches make fine 1° turns; higher pitches turn up to 12°. Drag a ring for smooth fine adjustment.",
  },
  {
    title: "Read the target",
    text: "Match each moving index needle with its fixed cyan diamond. When the marks meet, the ring glows mint and chimes. Both rings must align; turning alone never solves the puzzle.",
  },
  {
    title: "Triangulate the stars",
    text: "Once both rings align, click the star bearings in order: Sirius, Vega, then Deneb. An incorrect sighting resets the sequence. The path lights as each bearing is confirmed.",
  },
  {
    title: "Before the dawn",
    text: "The 2:30 countdown runs only during play. Pause with P or Escape if you need a moment. Align both rings and complete the three-star path before the timer expires.",
  },
  {
    title: "Ready to begin",
    text: "You can replay this field guide at any time from the main menu. Start the level with a fresh instrument and full time; press R to instantly retry.",
  },
];

function showOnly(name) {
  for (const [id, overlay] of Object.entries(overlays)) {
    overlay.classList.toggle("hidden", id !== name);
  }
}

function showTutorialStep() {
  const step = tutorialSteps[tutorialStep];
  document.getElementById("tutorialStepLabel").textContent = `FIELD GUIDE · ${tutorialStep + 1} / ${tutorialSteps.length}`;
  document.getElementById("tutorialTitle").textContent = step.title;
  document.getElementById("tutorialText").textContent = step.text;
  document.getElementById("tutorialBackButton").disabled = tutorialStep === 0;
  document.getElementById("tutorialNextButton").textContent =
    tutorialStep === tutorialSteps.length - 1 ? "Finish" : "Next";

  const demo = document.getElementById("tutorialDemoButton");
  const demoSteps = {
    2: { label: "Try a small turn", action: () => game.tutorialRotateDemo() },
    3: { label: "Show target alignment", action: () => game.tutorialDemo() },
    4: { label: "Trace the star path", action: () => game.tutorialBearingDemo() },
  };
  const demoStep = demoSteps[tutorialStep];
  demo.classList.toggle("hidden", !demoStep);
  if (demoStep) {
    demo.textContent = demoStep.label;
    demo.onclick = demoStep.action;
  }
}

game.onStateChange = (state) => {
  if (state === "home") showOnly("homeOverlay");
  else if (state === "paused") showOnly("pauseOverlay");
  else if (state === "tutorial") showOnly("tutorialOverlay");
  else if (state === "won") showOnly("successOverlay");
  else if (state === "lost") showOnly("failureOverlay");
  else for (const overlay of Object.values(overlays)) overlay.classList.add("hidden");
};
game.onRestart = () => {
  for (const overlay of Object.values(overlays)) overlay.classList.add("hidden");
};
const pitchButtons = Array.from(document.querySelectorAll("[data-pitch]"));
game.onPitchChange = (index) => {
  const pitch = CONFIG.MALLET_PITCHES[index];
  for (const button of pitchButtons) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.pitch) === index));
  }
  document.getElementById("pitchFeedback").textContent =
    `${pitch.name} moves the selected ring ${pitch.stepDegrees}° per tap.`;
};
game.onPitchChange(game.astroblade.selectedPitch);

for (const button of pitchButtons) {
  button.addEventListener("click", () => game.setPitch(Number(button.dataset.pitch)));
}
document.getElementById("rotateCounterclockwise").addEventListener("click", () => game.rotateSelected(-1));
document.getElementById("rotateClockwise").addEventListener("click", () => game.rotateSelected(1));

document.getElementById("playButton").addEventListener("click", () => game.start());
document.getElementById("levelOneButton").addEventListener("click", () => game.start());
document.getElementById("tutorialButton").addEventListener("click", () => {
  tutorialStep = 0;
  game.openTutorial();
  showTutorialStep();
});
document.getElementById("tutorialBackButton").addEventListener("click", () => {
  tutorialStep = Math.max(0, tutorialStep - 1);
  showTutorialStep();
});
document.getElementById("tutorialNextButton").addEventListener("click", () => {
  if (tutorialStep === tutorialSteps.length - 1) {
    game.showHome();
    return;
  }
  tutorialStep += 1;
  showTutorialStep();
});
document.getElementById("tutorialRetryButton").addEventListener("click", () => {
  tutorialStep = 0;
  game.astroblade.reset();
  showTutorialStep();
});
document.getElementById("tutorialCloseButton").addEventListener("click", () => game.showHome());
document.getElementById("levelsButton").addEventListener("click", () => showOnly("levelsOverlay"));
document.getElementById("levelsCloseButton").addEventListener("click", () => showOnly("homeOverlay"));
document.getElementById("settingsButton").addEventListener("click", () => {
  audio.initialize();
  showOnly("settingsOverlay");
});
document.getElementById("settingsCloseButton").addEventListener("click", () => showOnly("homeOverlay"));
document.getElementById("resumeButton").addEventListener("click", () => game.resume());
document.getElementById("pauseHomeButton").addEventListener("click", () => game.showHome());
document.getElementById("successHomeButton").addEventListener("click", () => game.showHome());
document.getElementById("failureHomeButton").addEventListener("click", () => game.showHome());
document.getElementById("successRetryButton").addEventListener("click", () => game.restart());
document.getElementById("failureRetryButton").addEventListener("click", () => game.restart());

const volumeSlider = document.getElementById("volumeSlider");
const volumeValue = document.getElementById("volumeValue");
const muteButton = document.getElementById("muteButton");
volumeSlider.addEventListener("input", () => {
  const volume = Number(volumeSlider.value) / 100;
  audio.setVolume(volume);
  volumeValue.value = `${volumeSlider.value}%`;
  volumeValue.textContent = `${volumeSlider.value}%`;
});
muteButton.addEventListener("click", () => {
  const muted = audio.toggleMuted();
  muteButton.textContent = muted ? "Unmute audio" : "Mute audio";
});

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
    event.preventDefault();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.state === "running") {
    game.pause();
  }
});
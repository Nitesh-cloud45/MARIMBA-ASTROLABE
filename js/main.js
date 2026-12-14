import { CONFIG } from "./config.js";
import { InputManager } from "./input.js";
import { Renderer } from "./renderer.js";
import { Game } from "./game.js";
import { AudioManager } from "./audio.js";
import { HUD } from "./hud.js";
import { LEVELS, isLevelPlayable } from "./levels.js";

const STORAGE_KEY = "marimbaAstrolabeCampaign";
const canvas = document.querySelector("#gameCanvas");
const overlayIds = [
  "homeOverlay",
  "pauseOverlay",
  "tutorialOverlay",
  "levelsOverlay",
  "circuitOverlay",
  "settingsOverlay",
  "successOverlay",
  "failureOverlay",
  "campaignVictoryOverlay",
];
const overlays = Object.fromEntries(overlayIds.map((id) => [id, document.getElementById(id)]));

function readProgress() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { unlockedLevel: 1, completedLevels: [] };
    const parsed = JSON.parse(stored);
    const completedLevels = Array.isArray(parsed.completedLevels)
      ? [...new Set(parsed.completedLevels.filter((id) => isLevelPlayable(id)))]
      : [];
    const impliedUnlock = completedLevels.length > 0 ? Math.max(...completedLevels) + 1 : 1;
    return {
      unlockedLevel: Math.min(LEVELS.length, Math.max(1, Number(parsed.unlockedLevel) || 1, impliedUnlock)),
      completedLevels,
    };
  } catch (error) {
    console.warn("Campaign progress could not be loaded; starting at Level 1.", error);
    return { unlockedLevel: 1, completedLevels: [] };
  }
}

function writeProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.error("Campaign progress could not be saved.", error);
  }
}

const input = new InputManager(canvas);
const renderer = new Renderer(canvas);
const audio = new AudioManager();
const hud = new HUD();
const game = new Game(input, renderer, audio, hud);
const progress = readProgress();
game.setCampaignProgress(progress);
let tutorialStep = 0;

const tutorialSteps = [
  {
    title: "The astrolabe",
    text: "Each chamber asks you to tune the altitude rings, then sight Sirius, Vega, and Deneb in order. Later chambers add interlocking circuits and moving dampeners.",
  },
  {
    title: "Two altitude rings",
    text: "The broad outer ring sets the horizon altitude. The smaller inner ring sets the secondary altitude. The brighter halo identifies the selected ring.",
  },
  {
    title: "Turn the rings",
    text: "Press 1 or 2 to select a ring. Choose a mallet pitch with Z–M, then tap A/D (or arrow keys) to rotate by that pitch's step size. Drag for fine adjustment.",
  },
  {
    title: "Two-stage alignment",
    text: "Align the marked first ring. That starts the final-ring countdown. Align the other ring before it expires, then sight all three stars while keeping both rings on target.",
  },
  {
    title: "Celestial circuits",
    text: "Levels 2–5 use deterministic branching circuits. Route every source to its paired destination; correct connections lower instability, while too many faulty turns trigger a local reset.",
  },
  {
    title: "Before the dawn",
    text: "Dampeners flash before their off-beat pulse. In the later chambers, cross each cracked floor tile within two seconds; a collapse returns you to the nearby checkpoint. Pause with P/Escape or retry with R.",
  },
  {
    title: "Safe passage",
    text: "During a floor run, move with WASD or the arrow keys from the bronze start mark to the cyan safe platform. Keep moving when cracks appear; a fall resets only that run, not the completed puzzle stages.",
  },
];

function hideOverlays() {
  for (const overlay of Object.values(overlays)) overlay.classList.add("hidden");
}

function showOnly(name) {
  for (const [id, overlay] of Object.entries(overlays)) {
    overlay.classList.toggle("hidden", id !== name);
  }
}

function renderLevelSelection() {
  const list = document.getElementById("levelList");
  list.replaceChildren();
  for (const level of LEVELS) {
    const button = document.createElement("button");
    const completed = game.completedLevels.has(level.id);
    const unlocked = level.id <= game.unlockedLevel;
    const numeral = ["I", "II", "III", "IV", "V"][level.id - 1];
    button.type = "button";
    button.className = `level-choice${unlocked ? " primary-button" : ""}`;
    button.disabled = !unlocked;
    button.setAttribute("aria-label", `${level.id}. ${level.name}${completed ? ", completed" : unlocked ? "" : ", locked"}`);
    button.innerHTML = `<span>${numeral} · ${level.name}<small>${level.difficulty}</small></span><span>${completed ? "COMPLETE ✓" : unlocked ? "PLAY" : "LOCKED"}</span>`;
    button.addEventListener("click", () => game.start(level.id));
    list.append(button);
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

function renderCircuit(circuit, configuration, level) {
  const board = document.getElementById("circuitBoard");
  board.replaceChildren();
  board.style.setProperty("--circuit-columns", configuration.columns);
  document.getElementById("circuitKicker").textContent = `LEVEL ${level.id} · CIRCUIT ${game.stageIndex + 1}`;
  document.getElementById("circuitTitle").textContent = `${level.name} · RESTORE THE PATH`;
  document.getElementById("circuitBeatStatus").textContent =
    game.dampenerField?.getBeatState() ?? "DAMPENERS · NONE";

  const powered = circuit.getPoweredNodes();
  const poweredConnections = circuit.getPoweredConnections();
  const flowDirections = circuit.getFlowDirections();
  const sources = configuration.sources ?? [configuration.source];
  const destinations = configuration.destinations ?? [configuration.destination];
  const routeCount = (configuration.routes ?? [configuration]).length;
  document.getElementById("circuitInstructions").textContent =
    `Connect all ${routeCount} numbered source-to-destination pairs. Click a node or focus it and press ← / →. Wait through off-beat pulses.`;
  configuration.nodes.forEach((node, index) => {
    const button = document.createElement("button");
    const mask = circuit.getMask(index);
    const nodeSources = sources.map((port, portIndex) => port.node === index ? portIndex + 1 : 0).filter(Boolean);
    const nodeDestinations = destinations.map((port, portIndex) => port.node === index ? portIndex + 1 : 0).filter(Boolean);
    const isSource = nodeSources.length > 0;
    const isDestination = nodeDestinations.length > 0;
    button.type = "button";
    button.className = "circuit-node";
    button.classList.toggle("powered", powered.has(index));
    button.classList.toggle("locked", node.locked);
    button.disabled = node.locked || circuit.complete;
    button.dataset.node = String(index);
    button.setAttribute("aria-label", `Node ${index + 1}${isSource ? ", source" : ""}${isDestination ? ", destination" : ""}${node.locked ? ", locked" : `, turn ${circuit.rotations[index] + 1} of 4`}`);
    const glyph = document.createElement("span");
    glyph.className = "circuit-glyph";
    for (const port of ["up", "right", "down", "left"]) {
      const arm = document.createElement("span");
      arm.className = `circuit-port port-${port}`;
      const direction = port === "up" ? 1 : port === "right" ? 2 : port === "down" ? 4 : 8;
      arm.classList.toggle("connected", (mask & direction) !== 0);
      arm.classList.toggle("powered", poweredConnections.has(`${index}:${direction}`));
      const flow = flowDirections.get(`${index}:${direction}`);
      if (flow) arm.classList.add(`flow-${flow}`);
      glyph.append(arm);
    }
    const hub = document.createElement("span");
    hub.className = "circuit-hub";
    glyph.append(hub);
    button.append(glyph);
    if (isSource || isDestination) {
      const label = document.createElement("span");
      label.className = "circuit-node-label";
      label.textContent = [
        ...nodeSources.map((port) => `IN ${port}`),
        ...nodeDestinations.map((port) => `OUT ${port}`),
      ].join(" · ");
      button.append(label);
    } else if (node.locked) {
      const label = document.createElement("span");
      label.className = "circuit-node-label";
      label.textContent = "LOCKED";
      button.append(label);
    }
    board.append(button);
  });

  const status = document.getElementById("circuitStatus");
  const metrics = circuit.getMetrics();
  status.textContent = circuit.lastAction === "overload"
    ? "OVERLOAD · NETWORK RESET TO CHECKPOINT"
    : circuit.complete
    ? "PATH COMPLETE · NEXT ASTROLABE STAGE UNLOCKED"
    : powered.size === 0
      ? `SOURCES DISCONNECTED · ${metrics.faults} MISALIGNED CONNECTIONS`
      : `${metrics.completeRoutes}/${circuit.routes.length} ROUTES · ${metrics.faults} MISALIGNED · ${powered.size}/${configuration.nodes.length} NODES`;
  status.classList.toggle("complete", circuit.complete);
  status.classList.toggle("overload", circuit.lastAction === "overload");
  const instability = document.getElementById("circuitInstabilityBar");
  const instabilityValue = document.getElementById("circuitInstabilityValue");
  const instabilityTrack = instability.parentElement;
  instability.style.width = `${circuit.instability}%`;
  instabilityValue.textContent = `${Math.round(circuit.instability)}%`;
  instabilityTrack.setAttribute("aria-valuenow", String(Math.round(circuit.instability)));
  instabilityTrack.parentElement.classList.toggle("critical", circuit.instability >= 70);
  document.getElementById("circuitContinueButton").disabled = !circuit.complete;
}

game.onStateChange = (state) => {
  if (state === "home") showOnly("homeOverlay");
  else if (state === "paused") showOnly("pauseOverlay");
  else if (state === "tutorial") showOnly("tutorialOverlay");
  else if (state === "circuit") showOnly("circuitOverlay");
  else if (state === "won") showOnly("successOverlay");
  else if (state === "lost") showOnly("failureOverlay");
  else if (state === "campaignWon") showOnly("campaignVictoryOverlay");
  else hideOverlays();
};
game.onRestart = hideOverlays;
game.onLevelComplete = (levelId, unlockedLevel, completedLevels) => {
  const savedProgress = { unlockedLevel, completedLevels };
  writeProgress(savedProgress);
  renderLevelSelection();
  const completed = LEVELS[levelId - 1];
  document.getElementById("successTitle").textContent = `${completed.name} COMPLETE`;
  document.getElementById("successCopy").textContent =
    levelId === LEVELS.length
      ? "The final constellation is restored. The campaign is complete."
      : `${completed.chamber} is in harmony. ${LEVELS[levelId].name} is now unlocked.`;
  const continueButton = document.getElementById("successContinueButton");
  continueButton.textContent = `Continue to ${LEVELS[Math.min(levelId, LEVELS.length - 1)].name}`;
  continueButton.classList.toggle("hidden", levelId === LEVELS.length);
};
game.onCircuitChange = renderCircuit;
game.onDampenerBeatChange = (status) => {
  const beat = document.getElementById("circuitBeatStatus");
  beat.textContent = status;
  beat.classList.toggle("active", status === "OFF-BEAT · WAIT");
};
game.onOutcome = (outcome) => {
  if (outcome === "lost") {
    document.getElementById("failureCopy").textContent =
      `Dawn reached ${game.level.chamber} before the star path was complete. Retry this level to restore its full timers.`;
  }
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
renderLevelSelection();

for (const button of pitchButtons) {
  button.addEventListener("click", () => game.setPitch(Number(button.dataset.pitch)));
}
document.getElementById("rotateCounterclockwise").addEventListener("click", () => game.rotateSelected(-1));
document.getElementById("rotateClockwise").addEventListener("click", () => game.rotateSelected(1));
document.getElementById("playButton").addEventListener("click", () => game.start());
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
  game.astroblade.reset(game.level.stages[0]);
  showTutorialStep();
});
document.getElementById("tutorialCloseButton").addEventListener("click", () => game.showHome());
document.getElementById("levelsButton").addEventListener("click", () => {
  renderLevelSelection();
  showOnly("levelsOverlay");
});
document.getElementById("levelsCloseButton").addEventListener("click", () => showOnly("homeOverlay"));
document.getElementById("settingsButton").addEventListener("click", () => {
  audio.initialize();
  showOnly("settingsOverlay");
});
document.getElementById("settingsCloseButton").addEventListener("click", () => showOnly("homeOverlay"));
document.getElementById("resumeButton").addEventListener("click", () => game.resume());
document.getElementById("pauseHomeButton").addEventListener("click", () => game.showHome());
document.getElementById("successContinueButton").addEventListener("click", () => game.start(Math.min(game.level.id + 1, game.unlockedLevel)));
document.getElementById("successHomeButton").addEventListener("click", () => game.showHome());
document.getElementById("successRetryButton").addEventListener("click", () => game.restart());
document.getElementById("failureHomeButton").addEventListener("click", () => game.showHome());
document.getElementById("failureRetryButton").addEventListener("click", () => game.restart());
document.getElementById("campaignReplayButton").addEventListener("click", () => game.start(LEVELS.length));
document.getElementById("campaignHomeButton").addEventListener("click", () => game.showHome());
document.getElementById("circuitResetButton").addEventListener("click", () => game.resetCircuit());
document.getElementById("circuitContinueButton").addEventListener("click", () => game.continueCircuit());
document.getElementById("circuitBoard").addEventListener("click", (event) => {
  const button = event.target.closest("[data-node]");
  if (button) game.rotateCircuitNode(Number(button.dataset.node), 1);
});
document.getElementById("circuitBoard").addEventListener("keydown", (event) => {
  if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") return;
  const button = event.target.closest("[data-node]");
  if (!button) return;
  event.preventDefault();
  game.rotateCircuitNode(Number(button.dataset.node), event.code === "ArrowRight" ? 1 : -1);
});

const volumeSlider = document.getElementById("volumeSlider");
const volumeValue = document.getElementById("volumeValue");
const musicVolumeSlider = document.getElementById("musicVolumeSlider");
const musicVolumeValue = document.getElementById("musicVolumeValue");
const muteButton = document.getElementById("muteButton");
volumeSlider.addEventListener("input", () => {
  const volume = Number(volumeSlider.value) / 100;
  audio.setVolume(volume);
  volumeValue.value = `${volumeSlider.value}%`;
  volumeValue.textContent = `${volumeSlider.value}%`;
});
musicVolumeSlider.addEventListener("input", () => {
  const volume = Number(musicVolumeSlider.value) / 100;
  audio.setMusicVolume(volume);
  musicVolumeValue.value = `${musicVolumeSlider.value}%`;
  musicVolumeValue.textContent = `${musicVolumeSlider.value}%`;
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
  if (document.hidden && ["running", "circuit", "traverse"].includes(game.state)) game.pause();
});

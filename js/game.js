import { CONFIG } from "./config.js";
import { Astroblade, normalizeAngle } from "./astroblade.js";

const PITCH_NAMES = ["C4", "D4", "E4", "G4", "A4", "C5", "D5"];

export class Game {
  constructor(input, renderer, audio, hud) {
    this.input = input;
    this.renderer = renderer;
    this.audio = audio;
    this.hud = hud;
    this.astroblade = new Astroblade();
    this.state = "home";
    this.dawnSeconds = CONFIG.DAWN_SECONDS;
    this.lastTime = 0;
    this.animationFrame = 0;
    this.activeDrag = false;
    this.dragAngle = 0;
    this.lastNoteAt = 0;
    this.wasAligned = { outer: false, inner: false };
    this.onStateChange = () => {};
    this.onRestart = () => {};
    this.onOutcome = () => {};
    this.loop = this.loop.bind(this);
    this.hud.update({
      levelNumber: CONFIG.LEVEL,
      dawnSeconds: this.dawnSeconds,
      objective: CONFIG.OBJECTIVE,
      status: "OUTER RING",
      astroblade: this.astroblade,
    });
    this.renderer.draw(this.astroblade);
  }

  startLoop() {
    if (this.animationFrame) return;
    this.lastTime = performance.now();
    this.animationFrame = requestAnimationFrame(this.loop);
  }

  start() {
    this.audio.initialize();
    this.dawnSeconds = CONFIG.DAWN_SECONDS;
    this.astroblade.reset();
    this.wasAligned = { outer: false, inner: false };
    this.setState("running");
    this.startLoop();
  }

  resume() {
    if (this.state !== "paused") return;
    this.audio.initialize();
    this.lastTime = performance.now();
    this.setState("running");
  }

  pause() {
    if (this.state === "running") this.setState("paused");
    else if (this.state === "paused") this.resume();
  }

  openTutorial() {
    this.audio.initialize();
    this.astroblade.reset();
    this.setState("tutorial");
    this.startLoop();
  }

  showHome() {
    this.activeDrag = false;
    this.setState("home");
  }

  restart() {
    this.audio.initialize();
    this.dawnSeconds = CONFIG.DAWN_SECONDS;
    this.astroblade.reset();
    this.wasAligned = { outer: false, inner: false };
    this.activeDrag = false;
    this.setState("running");
    this.onRestart();
    this.startLoop();
  }

  tutorialDemo() {
    this.astroblade.rings.outer.angle = this.astroblade.rings.outer.target;
    this.astroblade.rings.inner.angle = this.astroblade.rings.inner.target;
    this.wasAligned = { outer: true, inner: true };
    this.audio.playAlignment();
    this.updateHud();
  }

  tutorialRotateDemo() {
    this.astroblade.rotate("outer", 0.22);
    this.astroblade.rotate("inner", -0.22);
    this.audio.playMallet(3);
    this.updateHud();
  }

  tutorialBearingDemo() {
    this.astroblade.rings.outer.angle = this.astroblade.rings.outer.target;
    this.astroblade.rings.inner.angle = this.astroblade.rings.inner.target;
    this.astroblade.bearingIndex = 3;
    this.audio.playVictory();
    this.updateHud();
  }

  setState(state) {
    this.state = state;
    this.onStateChange(state);
  }

  loop(timestamp) {
    const deltaTime = Math.min(Math.max(0, (timestamp - this.lastTime) / 1000), 0.05);
    this.lastTime = timestamp;

    if (this.input.consume("KeyP") || this.input.consume("Escape")) {
      if (this.state === "running" || this.state === "paused") this.pause();
    }

    const shouldRestart = this.input.consume("KeyR");
    if (shouldRestart && ["running", "paused", "tutorial", "won", "lost"].includes(this.state)) {
      this.restart();
    } else if (this.state === "running") {
      this.update(deltaTime, timestamp);
    } else {
      this.input.consumePointerPress();
      this.activeDrag = false;
    }

    this.renderer.draw(this.astroblade, deltaTime);
    this.input.endFrame();
    this.animationFrame = requestAnimationFrame(this.loop);
  }

  update(deltaTime, timestamp) {
    this.dawnSeconds = Math.max(0, this.dawnSeconds - deltaTime);
    this.processKeyboard(deltaTime, timestamp);
    this.processPointer(timestamp);
    this.checkAlignment();
    this.updateHud();

    if (this.dawnSeconds <= 0) {
      this.setState("lost");
      this.onOutcome("lost");
      return;
    }

    if (this.astroblade.getAllRingsAligned() && this.astroblade.bearingIndex === 3) {
      this.setState("won");
      this.astroblade.winPulse = 1.8;
      this.audio.playVictory();
      this.onOutcome("won");
    }
  }

  processKeyboard(deltaTime, timestamp) {
    if (this.input.consume("Digit1") || this.input.consume("Numpad1")) {
      this.astroblade.selectRing("outer");
    }
    if (this.input.consume("Digit2") || this.input.consume("Numpad2")) {
      this.astroblade.selectRing("inner");
    }

    let direction = 0;
    if (this.input.isDown("KeyA", "ArrowLeft", "KeyQ")) direction -= 1;
    if (this.input.isDown("KeyD", "ArrowRight", "KeyE")) direction += 1;
    if (direction === 0) return;

    const ring = this.astroblade.selectedRing;
    this.astroblade.rotate(ring, direction * deltaTime * 1.05);
    this.playAdjustmentNote(ring, timestamp);
  }

  processPointer(timestamp) {
    if (this.input.consumePointerPress()) {
      const { x, y } = this.input.mouse;
      const dx = x - this.astroblade.center.x;
      const dy = y - this.astroblade.center.y;
      const distance = Math.hypot(dx, dy);
      const star = this.astroblade.getBearingPoints().find((point) => Math.hypot(point.x - x, point.y - y) < 22);

      if (star) {
        this.activeDrag = false;
        const result = this.astroblade.clickBearing(star.index);
        if (result.accepted) this.audio.playAlignment();
        return;
      }

      const outerDistance = Math.abs(distance - this.astroblade.rings.outer.radius);
      const innerDistance = Math.abs(distance - this.astroblade.rings.inner.radius);
      if (Math.min(outerDistance, innerDistance) < 24) {
        const ring = outerDistance < innerDistance ? "outer" : "inner";
        this.astroblade.selectRing(ring);
        this.activeDrag = true;
        this.dragAngle = Math.atan2(dy, dx);
      }
    }

    if (!this.input.mouse.down) {
      this.activeDrag = false;
      return;
    }
    if (!this.activeDrag) return;

    const dx = this.input.mouse.x - this.astroblade.center.x;
    const dy = this.input.mouse.y - this.astroblade.center.y;
    const angle = Math.atan2(dy, dx);
    const delta = normalizeAngle(angle - this.dragAngle);
    if (Math.abs(delta) > 0.0005) {
      const ring = this.astroblade.selectedRing;
      this.astroblade.rotate(ring, delta);
      this.dragAngle = angle;
      this.playAdjustmentNote(ring, timestamp);
    }
  }

  playAdjustmentNote(ring, timestamp) {
    if (timestamp - this.lastNoteAt < 125) return;
    const angle = this.astroblade.rings[ring].angle;
    const pitchIndex = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * PITCH_NAMES.length) % PITCH_NAMES.length;
    this.audio.playMallet(pitchIndex);
    this.lastNoteAt = timestamp;
  }

  checkAlignment() {
    for (const ring of ["outer", "inner"]) {
      const aligned = this.astroblade.ringAligned(ring);
      if (aligned && !this.wasAligned[ring]) this.audio.playAlignment();
      this.wasAligned[ring] = aligned;
    }
  }

  updateHud() {
    const selected = this.astroblade.selectedRing;
    const angle = this.astroblade.rings[selected].angle;
    const bearing = (Math.round((((angle * 180 / Math.PI) + 360) % 360) / 5) * 5) % 360;
    const pitchIndex = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * PITCH_NAMES.length) % PITCH_NAMES.length;
    const pitch = PITCH_NAMES[pitchIndex];
    let status = `${selected.toUpperCase()} · ${String(bearing).padStart(3, "0")}° · ${pitch}`;
    if (this.astroblade.ringAligned(selected)) status = `${selected.toUpperCase()} · ALIGNED · ${pitch}`;
    if (this.astroblade.bearingIndex === 3) status = "STAR BEARINGS TRIANGULATED";

    this.hud.update({
      levelNumber: CONFIG.LEVEL,
      dawnSeconds: this.dawnSeconds,
      objective: CONFIG.OBJECTIVE,
      status,
      astroblade: this.astroblade,
    });
  }
}

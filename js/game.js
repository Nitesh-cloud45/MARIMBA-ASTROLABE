import { CONFIG } from "./config.js";
import { Astroblade, normalizeAngle } from "./astroblade.js";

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
    this.onPitchChange = () => {};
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
    this.onPitchChange(this.astroblade.selectedPitch);
    this.setState("running");
    this.updateHud();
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
    this.onPitchChange(this.astroblade.selectedPitch);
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
    this.onPitchChange(this.astroblade.selectedPitch);
    this.setState("running");
    this.updateHud();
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

  setPitch(index) {
    if (!Number.isInteger(index) || index < 0 || index >= CONFIG.MALLET_PITCHES.length) {
      return false;
    }
    if (this.astroblade.selectedPitch === index) return true;
    this.astroblade.selectedPitch = index;
    this.audio.playMallet(index);
    this.onPitchChange(index);
    this.updateHud();
    return true;
  }

  rotateSelected(direction) {
    if (this.state !== "running" || (direction !== -1 && direction !== 1)) return false;
    this.astroblade.rotateSelectedByPitch(direction);
    this.audio.playMallet(this.astroblade.selectedPitch);
    this.astroblade.revalidateBearings();
    this.checkAlignment();
    this.updateHud();
    return true;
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
    this.astroblade.revalidateBearings();
    this.checkAlignment();
    this.updateHud();

    if (this.dawnSeconds <= 0) {
      this.setState("lost");
      this.updateHud();
      this.onOutcome("lost");
      return;
    }

    if (this.astroblade.getAllRingsAligned() && this.astroblade.bearingIndex === 3) {
      this.setState("won");
      this.astroblade.winPulse = 1.8;
      this.updateHud();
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

    CONFIG.MALLET_PITCHES.forEach((pitch, index) => {
      if (this.input.consume(pitch.key)) this.setPitch(index);
    });

    const counterclockwise = this.input.consume("KeyA") || this.input.consume("ArrowLeft");
    const clockwise = this.input.consume("KeyD") || this.input.consume("ArrowRight");
    if (counterclockwise !== clockwise) {
      this.rotateSelected(counterclockwise ? -1 : 1);
    }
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
        else this.audio.playError();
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
      this.playAdjustmentNote(timestamp);
    }
  }

  playAdjustmentNote(timestamp) {
    if (timestamp - this.lastNoteAt < 125) return;
    this.audio.playMallet(this.astroblade.selectedPitch);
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
    const bearing = Math.round(((angle * 180 / Math.PI) + 360) % 360);
    let status = `${selected.toUpperCase()} · ${String(bearing).padStart(3, "0")}°`;
    if (this.astroblade.ringAligned(selected)) status = `${selected.toUpperCase()} · ALIGNED`;
    if (this.astroblade.bearingIndex === 3) status = "STAR BEARINGS TRIANGULATED";
    if (this.state === "won") status = "PUZZLE COMPLETE";
    if (this.state === "lost") status = "DAWN · RETRY AVAILABLE";

    this.hud.update({
      levelNumber: CONFIG.LEVEL,
      dawnSeconds: this.dawnSeconds,
      objective: CONFIG.OBJECTIVE,
      status,
      astroblade: this.astroblade,
    });
  }
}

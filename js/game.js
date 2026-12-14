import { CONFIG } from "./config.js";
import { Astroblade, normalizeAngle } from "./astroblade.js";
import { CelestialCircuit } from "./circuit.js";
import { Player } from "./player.js";
import { AcousticDampenerField, CrumblingFloor } from "./hazards.js";
import { getLevel, isLevelPlayable, LEVELS } from "./levels.js";

export class Game {
  constructor(input, renderer, audio, hud) {
    this.input = input;
    this.renderer = renderer;
    this.audio = audio;
    this.hud = hud;
    this.level = LEVELS[0];
    this.levelNumber = this.level.id;
    this.stageIndex = 0;
    this.stage = this.level.stages[0];
    this.astroblade = new Astroblade(this.stage);
    this.circuit = null;
    this.player = new Player({ x: 54, y: 676 });
    this.floor = null;
    this.dampenerField = null;
    this.disruptionSeconds = 0;
    this.disruptionCooldown = 0;
    this.state = "home";
    this.resumeState = "running";
    this.unlockedLevel = 1;
    this.completedLevels = new Set();
    this.dawnSeconds = this.level.dawnSeconds;
    this.finalRingSeconds = null;
    this.alignmentPhase = 1;
    this.stageMessage = "";
    this.elapsed = 0;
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
    this.onLevelComplete = () => {};
    this.onCircuitChange = () => {};
    this.onDampenerBeatChange = () => {};
    this.lastDampenerStatus = "DAMPENERS · NONE";
    this.loop = this.loop.bind(this);
    this.updateHud();
    this.renderer.draw(this.astroblade, 0, this.level, this);
  }

  initializeLevelHazards() {
    this.dampenerField = this.level.dampeners
      ? new AcousticDampenerField(this.level.dampeners)
      : null;
    this.lastDampenerStatus = this.dampenerField?.getBeatState() ?? "DAMPENERS · NONE";
    this.floor = null;
    this.player.reset(this.level.floorRoute?.spawn ?? { x: 54, y: 676 });
    this.disruptionSeconds = 0;
    this.disruptionCooldown = 0;
  }

  setCampaignProgress({ unlockedLevel = 1, completedLevels = [] } = {}) {
    this.unlockedLevel = Math.max(1, Math.min(LEVELS.length, Math.floor(unlockedLevel)));
    this.completedLevels = new Set(completedLevels.filter((id) => isLevelPlayable(id)));
  }

  startLoop() {
    if (this.animationFrame) return;
    this.lastTime = performance.now();
    this.animationFrame = requestAnimationFrame(this.loop);
  }

  start(levelNumber = this.unlockedLevel) {
    if (!isLevelPlayable(levelNumber) || levelNumber > this.unlockedLevel) return false;
    this.audio.initialize();
    this.levelNumber = levelNumber;
    this.level = getLevel(levelNumber);
    this.dawnSeconds = this.level.dawnSeconds;
    this.elapsed = 0;
    this.circuit = null;
    this.initializeLevelHazards();
    this.beginStage(0, false);
    this.setState("running");
    this.onPitchChange(this.astroblade.selectedPitch);
    this.updateHud();
    this.startLoop();
    return true;
  }

  beginStage(stageIndex, changeState = true) {
    this.stageIndex = stageIndex;
    this.stage = this.level.stages[stageIndex];
    this.astroblade.reset(this.stage);
    this.alignmentPhase = 1;
    this.finalRingSeconds = null;
    this.stageMessage = `STAGE ${stageIndex + 1} · ALIGN THE ${this.stage.firstRing.toUpperCase()} RING FIRST`;
    this.wasAligned = { outer: false, inner: false };
    this.activeDrag = false;
    this.circuit = null;
    this.floor = null;
    if (changeState) this.setState("running");
    this.onPitchChange(this.astroblade.selectedPitch);
    this.updateHud();
  }

  resume() {
    if (this.state !== "paused") return;
    this.audio.initialize();
    this.lastTime = performance.now();
    this.setState(this.resumeState);
  }

  pause() {
    if (this.state === "running" || this.state === "circuit" || this.state === "traverse") {
      this.resumeState = this.state;
      this.setState("paused");
    } else if (this.state === "paused") {
      this.resume();
    }
  }

  openTutorial() {
    this.audio.initialize();
    this.astroblade.reset(this.level.stages[0]);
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
    this.dawnSeconds = this.level.dawnSeconds;
    this.elapsed = 0;
    this.circuit = null;
    this.initializeLevelHazards();
    this.beginStage(0, false);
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
    this.astroblade.bearingIndex = this.stage.stars.length;
    this.audio.playVictory();
    this.updateHud();
  }

  setPitch(index) {
    if (!Number.isInteger(index) || index < 0 || index >= CONFIG.MALLET_PITCHES.length) return false;
    if (this.astroblade.selectedPitch === index) return true;
    this.astroblade.selectedPitch = index;
    this.audio.playMallet(index);
    this.onPitchChange(index);
    this.updateHud();
    return true;
  }

  rotateSelected(direction) {
    if (this.state !== "running" || (direction !== -1 && direction !== 1)) return false;
    if (this.disruptionSeconds > 0) return false;
    const ringName = this.astroblade.selectedRing;
    if (this.isRingDampened(ringName)) {
      this.triggerDampenerDisruption("ring");
      return false;
    }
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
      if (["running", "paused", "circuit", "traverse"].includes(this.state)) this.pause();
    }

    const shouldRestart = this.input.consume("KeyR");
    if (shouldRestart && ["running", "paused", "tutorial", "circuit", "traverse", "won", "lost", "campaignWon"].includes(this.state)) {
      this.restart();
    } else if (this.state === "running" || this.state === "circuit" || this.state === "traverse") {
      this.update(deltaTime, timestamp);
    } else {
      this.input.consumePointerPress();
      this.activeDrag = false;
    }

    this.renderer.draw(this.astroblade, deltaTime, this.level, this);
    this.input.endFrame();
    this.animationFrame = requestAnimationFrame(this.loop);
  }

  update(deltaTime, timestamp) {
    if (this.state !== "running" && this.state !== "circuit" && this.state !== "traverse") return;
    this.elapsed += deltaTime;
    this.disruptionSeconds = Math.max(0, this.disruptionSeconds - deltaTime);
    this.disruptionCooldown = Math.max(0, this.disruptionCooldown - deltaTime);
    this.dampenerField?.update(deltaTime);
    const dampenerStatus = this.dampenerField?.getBeatState() ?? "DAMPENERS · NONE";
    if (dampenerStatus !== this.lastDampenerStatus) {
      this.lastDampenerStatus = dampenerStatus;
      this.onDampenerBeatChange(dampenerStatus);
    }
    this.dawnSeconds = Math.max(0, this.dawnSeconds - deltaTime);
    if (this.dawnSeconds <= 0) {
      this.finalRingSeconds = null;
      this.setState("lost");
      this.updateHud();
      this.audio.playDefeat();
      this.onOutcome("lost");
      return;
    }

    if (this.state === "traverse") {
      this.updateTraversal(deltaTime);
    } else if (this.state === "running") {
      if (this.alignmentPhase === 2) this.finalRingSeconds = Math.max(0, this.finalRingSeconds - deltaTime);
      this.processKeyboard(timestamp);
      this.processPointer(timestamp);
      this.astroblade.revalidateBearings();
      this.checkAlignment();
      if (this.state !== "running") return;
      if (this.alignmentPhase === 2 && this.finalRingSeconds <= 0) {
        this.resetAlignmentSequence("FINAL RING WINDOW EXPIRED · ALIGN THE FIRST RING AGAIN");
      }
    }

    this.updateHud();
  }

  processKeyboard(timestamp) {
    if (this.input.consume("Digit1") || this.input.consume("Numpad1")) this.astroblade.selectRing("outer");
    if (this.input.consume("Digit2") || this.input.consume("Numpad2")) this.astroblade.selectRing("inner");

    CONFIG.MALLET_PITCHES.forEach((pitch, index) => {
      if (this.input.consume(pitch.key)) this.setPitch(index);
    });

    const counterclockwise = this.input.consume("KeyA") || this.input.consume("ArrowLeft");
    const clockwise = this.input.consume("KeyD") || this.input.consume("ArrowRight");
    if (counterclockwise !== clockwise) this.rotateSelected(counterclockwise ? -1 : 1);
  }

  processPointer(timestamp) {
    if (this.input.consumePointerPress()) {
      if (this.state !== "running" || this.disruptionSeconds > 0) return;
      const { x, y } = this.input.mouse;
      const dx = x - this.astroblade.center.x;
      const dy = y - this.astroblade.center.y;
      const distance = Math.hypot(dx, dy);
      const star = this.astroblade.getBearingPoints().find((point) => Math.hypot(point.x - x, point.y - y) < 22);

      if (star) {
        this.activeDrag = false;
        const result = this.astroblade.clickBearing(star.index);
        if (result.accepted) {
          this.audio.playAlignment();
          this.renderer.emitBurst?.(star.x, star.y, "#8de1c7");
        } else {
          this.audio.playError();
          this.renderer.emitBurst?.(star.x, star.y, "#ef8f7a", 8);
        }
        if (result.accepted && result.complete) this.completeStage();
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
      if (!this.isRingDampened(ring)) {
        if (this.disruptionSeconds > 0) {
          this.dragAngle = angle;
          return;
        }
        this.astroblade.rotate(ring, delta);
        this.dragAngle = angle;
        this.playAdjustmentNote(timestamp);
      } else {
        this.dragAngle = angle;
        this.triggerDampenerDisruption("ring");
      }
    }
  }

  playAdjustmentNote(timestamp) {
    if (timestamp - this.lastNoteAt < 125) return;
    this.audio.playMallet(this.astroblade.selectedPitch);
    this.lastNoteAt = timestamp;
  }

  checkAlignment() {
    const firstRing = this.stage.firstRing;
    const finalRing = firstRing === "outer" ? "inner" : "outer";
    const firstAligned = this.astroblade.ringAligned(firstRing);
    const finalAligned = this.astroblade.ringAligned(finalRing);

    if (this.alignmentPhase === 1 && firstAligned) {
      this.alignmentPhase = 2;
      this.finalRingSeconds = this.level.finalRingSeconds;
      this.stageMessage = `FIRST RING ALIGNED · FINAL RING: ${this.level.finalRingSeconds} SECONDS`;
    } else if (this.alignmentPhase === 2) {
      if (!firstAligned) {
        this.resetAlignmentSequence("FIRST RING DRIFTED · REPEAT THE ALIGNMENT SEQUENCE");
      } else if (finalAligned) {
        this.alignmentPhase = 3;
        this.finalRingSeconds = null;
        this.stageMessage = "BOTH RINGS ALIGNED · SIGHT THE STARS IN ORDER";
      }
    } else if (this.alignmentPhase === 3) {
      if (!firstAligned) {
        this.resetAlignmentSequence("FIRST RING DRIFTED · REPEAT THE ALIGNMENT SEQUENCE");
      } else if (!finalAligned) {
        this.alignmentPhase = 2;
        this.finalRingSeconds = this.level.finalRingSeconds;
        this.astroblade.bearingIndex = 0;
        this.stageMessage = `FINAL RING MOVED · REALIGN WITHIN ${this.level.finalRingSeconds} SECONDS`;
      }
    }

    for (const ring of ["outer", "inner"]) {
      const aligned = this.astroblade.ringAligned(ring);
      if (aligned && !this.wasAligned[ring]) {
        this.audio.playAlignment();
        this.astroblade.rings[ring].alignmentPulse = 1;
        const angle = this.astroblade.rings[ring].target;
        this.renderer.emitBurst?.(
          this.astroblade.center.x + Math.cos(angle) * this.astroblade.rings[ring].radius,
          this.astroblade.center.y + Math.sin(angle) * this.astroblade.rings[ring].radius,
          "#8de1c7",
        );
      }
      this.wasAligned[ring] = aligned;
    }
  }

  resetAlignmentSequence(message) {
    const firstRing = this.stage.firstRing;
    const start = this.stage.rings[firstRing].start;
    this.astroblade.rings[firstRing].angle = start;
    this.astroblade.bearingIndex = 0;
    this.astroblade.bearingError = "";
    this.alignmentPhase = 1;
    this.finalRingSeconds = null;
    this.stageMessage = message;
    this.wasAligned[firstRing] = false;
    this.audio.playError();
  }

  getDampenerAngles() {
    return this.dampenerField?.getMarkers().map((marker) => marker.angle) ?? [];
  }

  getDampenerStates() {
    return this.dampenerField?.getMarkers() ?? [];
  }

  isRingDampened(ringName) {
    const ring = this.astroblade.rings[ringName];
    return Boolean(this.dampenerField?.isActiveAtAngle(ring.angle));
  }

  triggerDampenerDisruption(target) {
    if (this.disruptionCooldown > 0) return false;
    this.disruptionSeconds = 0.85;
    this.disruptionCooldown = 1.6;
    this.stageMessage = target === "circuit"
      ? "OFF-BEAT PULSE · CIRCUIT INPUT DISRUPTED"
      : "OFF-BEAT PULSE · CONTROLS DISRUPTED";
    if (target === "circuit" && this.circuit) {
      if (this.circuit.addInstability(6)) {
        this.audio.playOverload();
        this.stageMessage = "ACOUSTIC SURGE · CIRCUIT RESET";
      } else {
        this.audio.playError();
      }
      this.onCircuitChange(this.circuit, this.level.circuits[this.stageIndex], this.level);
    } else {
      this.audio.playDampener();
    }
    this.updateHud();
    return true;
  }

  completeStage() {
    this.astroblade.winPulse = 1.8;
    if (this.stageIndex + 1 >= this.level.stages.length) {
      this.completeLevel();
      return;
    }
    this.audio.playAlignment();

    const circuitConfig = this.level.circuits[this.stageIndex];
    if (circuitConfig) {
      this.circuit = new CelestialCircuit(circuitConfig);
      this.stageMessage = "STAR PATH COMPLETE · RESTORE THE CELESTIAL CIRCUIT";
      this.setState("circuit");
      this.onCircuitChange(this.circuit, circuitConfig, this.level);
      this.updateHud();
      return;
    }
    this.advanceAfterInterlude();
  }

  rotateCircuitNode(index, direction = 1) {
    if (this.state !== "circuit" || !this.circuit) return false;
    if (this.disruptionSeconds > 0) return false;
    if (this.dampenerField?.isActive()) {
      this.triggerDampenerDisruption("circuit");
      return false;
    }
    const rotated = this.circuit.rotate(index, direction);
    if (rotated) {
      if (this.circuit.lastAction === "overload") {
        this.audio.playOverload();
        this.stageMessage = "CELESTIAL OVERLOAD · CIRCUIT RESTORED TO CHECKPOINT";
      } else if (this.circuit.lastAction === "stabilized") {
        this.audio.playCircuitConnect();
      } else {
        this.audio.playMallet((this.circuit.rotations[index] + 2) % CONFIG.MALLET_PITCHES.length);
      }
      this.onCircuitChange(this.circuit, this.level.circuits[this.stageIndex], this.level);
    }
    return rotated;
  }

  resetCircuit() {
    if (this.state !== "circuit" || !this.circuit) return false;
    this.circuit.reset();
    this.audio.playCircuitReset();
    this.onCircuitChange(this.circuit, this.level.circuits[this.stageIndex], this.level);
    return true;
  }

  continueCircuit() {
    if (this.state !== "circuit" || !this.circuit || !this.circuit.complete) return false;
    this.audio.playAlignment();
    this.advanceAfterInterlude();
    return true;
  }

  advanceAfterInterlude() {
    if (this.level.floorRoute && this.stageIndex + 1 < this.level.stages.length) {
      this.beginFloorTraversal();
      return;
    }
    this.beginStage(this.stageIndex + 1);
  }

  beginFloorTraversal() {
    this.floor = new CrumblingFloor(this.level.floorRoute);
    this.player.reset(this.level.floorRoute.spawn);
    this.activeDrag = false;
    this.stageMessage = "CROSS THE CRACKING FLOOR · MOVE WITH WASD OR ARROWS";
    this.setState("traverse");
    this.updateHud();
  }

  updateTraversal(deltaTime) {
    if (!this.floor) return;
    this.player.update(deltaTime, this.input, []);
    const events = this.floor.update(deltaTime, this.player);
    let fell = false;
    for (const event of events) {
      if (event.type === "warning") {
        this.audio.playFloorWarning();
        this.stageMessage = "FLOOR CRACKING · KEEP MOVING";
      } else if (event.type === "collapse") {
        this.audio.playCollapse();
        this.renderer.emitBurst?.(
          event.tile.x + event.tile.width / 2,
          event.tile.y + event.tile.height / 2,
          "#d59b5b",
          12,
        );
      } else if (event.type === "fall") {
        fell = true;
      }
    }

    if (fell) {
      this.player.reset(this.level.floorRoute.spawn);
      this.floor.reset();
      this.stageMessage = "TILE COLLAPSED · CHECKPOINT RESTORED · TRY THE RUN AGAIN";
      this.audio.playError();
      this.updateHud();
      return;
    }

    if (this.player.x + this.player.radius >= this.level.floorRoute.exitX) {
      this.floor = null;
      this.beginStage(this.stageIndex + 1);
    }
  }

  completeLevel() {
    const levelId = this.level.id;
    this.completedLevels.add(levelId);
    this.unlockedLevel = Math.max(this.unlockedLevel, Math.min(LEVELS.length, levelId + 1));
    const finalCampaignLevel = levelId === LEVELS.length;
    this.setState(finalCampaignLevel ? "campaignWon" : "won");
    this.updateHud();
    this.audio.playVictory();
    this.onLevelComplete(levelId, this.unlockedLevel, Array.from(this.completedLevels));
    this.onOutcome(finalCampaignLevel ? "campaignWon" : "won");
  }

  updateHud() {
    const selected = this.astroblade.selectedRing;
    const angle = this.astroblade.rings[selected].angle;
    const bearing = Math.round(((angle * 180 / Math.PI) + 360) % 360) % 360;
    let status = `${selected.toUpperCase()} · ${String(bearing).padStart(3, "0")}°`;
    if (this.astroblade.ringAligned(selected)) status = `${selected.toUpperCase()} · ALIGNED`;
    if (this.alignmentPhase === 2) status = "FINAL RING · COUNTDOWN ACTIVE";
    if (this.alignmentPhase === 3) status = `STAR ${Math.min(this.astroblade.bearingIndex + 1, this.stage.stars.length)} / ${this.stage.stars.length}`;
    if (this.state === "circuit") status = "CELESTIAL CIRCUIT";
    if (this.state === "won") status = "LEVEL COMPLETE";
    if (this.state === "campaignWon") status = "CAMPAIGN COMPLETE";
    if (this.state === "lost") status = "DAWN · RETRY AVAILABLE";

    this.hud.update({
      levelNumber: this.level.id,
      levelCount: LEVELS.length,
      levelName: this.level.name,
      stageNumber: this.stageIndex + 1,
      stageCount: this.level.stages.length,
      dawnSeconds: this.dawnSeconds,
      finalRingSeconds: this.finalRingSeconds,
      alignmentPhase: this.alignmentPhase,
      stageMessage: this.stageMessage,
      dampenersEnabled: Boolean(this.level.dampeners),
      dampened: this.isRingDampened(selected),
      dampenerStatus: this.dampenerField?.getBeatState() ?? "DAMPENERS · NONE",
      disruptionSeconds: this.disruptionSeconds,
      traversal: this.state === "traverse",
      circuitInstability: this.circuit?.instability ?? 0,
      objective: this.level.objective,
      status,
      astroblade: this.astroblade,
    });
  }
}

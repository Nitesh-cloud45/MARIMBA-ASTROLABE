import { CONFIG } from "./config.js";

export class HUD {
  constructor() {
    this.level = document.querySelector("#levelValue");
    this.stage = document.querySelector("#stageValue");
    this.dawn = document.querySelector("#dawnValue");
    this.finalRing = document.querySelector("#finalRingValue");
    this.finalRingBlock = document.querySelector("#finalRingBlock");
    this.objective = document.querySelector("#objectiveValue");
    this.stageMessage = document.querySelector("#stageMessage");
    this.dampener = document.querySelector("#dampenerValue");
    this.status = document.querySelector("#statusValue");
    this.alignment = document.querySelector("#alignmentValue");
    this.alignmentProgress = document.querySelector("#alignmentProgress");
    this.positions = document.querySelector("#positionValue");
    this.bearings = document.querySelector("#bearingValue");
    this.bearingActual = document.querySelector("#bearingActualValue");
    this.pitch = document.querySelector("#pitchValue");
  }

  update({
    levelNumber,
    levelCount,
    stageNumber,
    stageCount,
    dawnSeconds,
    finalRingSeconds,
    stageMessage,
    dampenersEnabled,
    dampened,
    dampenerStatus,
    disruptionSeconds,
    objective,
    status,
    astroblade,
  }) {
    this.level.textContent = `${levelNumber} / ${levelCount}`;
    this.stage.textContent = `${stageNumber} / ${stageCount}`;
    const minutes = Math.max(0, Math.floor(dawnSeconds / 60));
    const seconds = Math.max(0, Math.floor(dawnSeconds % 60));
    this.dawn.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    this.finalRingBlock.classList.toggle("hidden", finalRingSeconds === null);
    this.finalRing.textContent = finalRingSeconds === null ? "--" : `${Math.ceil(finalRingSeconds)}s`;
    this.finalRingBlock.classList.toggle("urgent", finalRingSeconds !== null && finalRingSeconds <= 5);
    this.stageMessage.textContent = stageMessage;
    this.dampener.textContent = disruptionSeconds > 0
      ? `DISRUPTED · ${Math.ceil(disruptionSeconds)}s`
      : !dampenersEnabled ? "DAMPENERS · NONE"
        : dampened ? "OFF-BEAT · WAIT" : dampenerStatus;
    this.dampener.classList.toggle("active", dampened || disruptionSeconds > 0);
    this.objective.textContent = objective;
    this.status.textContent = status;
    if (astroblade) {
      const outer = astroblade.getAlignmentProgress("outer");
      const inner = astroblade.getAlignmentProgress("inner");
      this.alignment.textContent = `Outer ${outer}% · Inner ${inner}%`;
      this.alignmentProgress.style.width = `${Math.round((outer + inner) / 2)}%`;
      this.positions.textContent = ["outer", "inner"].map((ringName) => {
        const ring = astroblade.rings[ringName];
        const current = toBearingDegrees(ring.angle);
        const target = toBearingDegrees(ring.target);
        const prefix = ringName === "outer" ? "O" : "I";
        return `${prefix} ${formatBearing(current)}° / ${formatBearing(target)}°`;
      }).join(" · ");

      const bearing = astroblade.getBearingPoints()[astroblade.bearingIndex];
      if (bearing) {
        const target = toBearingDegrees(bearing.angle);
        const actual = toBearingDegrees(bearing.actualBearing);
        const error = Math.round(Math.abs(bearing.error) * 180 / Math.PI);
        this.bearings.textContent = `${bearing.name} · TARGET ${formatBearing(target)}°`;
        const bearingStatus = astroblade.bearingAligned(bearing.index)
          ? astroblade.getAllRingsAligned() ? "ON BEARING" : "BEARING OK · ALIGN RINGS"
          : "ACTUAL";
        this.bearingActual.textContent = `${bearingStatus} ${formatBearing(actual)}° · ERROR ${error}°`;
      } else {
        this.bearings.textContent = "ALL THREE BEARINGS SIGHTED";
        this.bearingActual.textContent = "TRIANGULATION COMPLETE";
      }

      const pitch = CONFIG.MALLET_PITCHES[astroblade.selectedPitch];
      this.pitch.textContent = `${pitch.name} · ${pitch.stepDegrees}° STEP`;
      if (astroblade.bearingError) this.bearingActual.textContent = astroblade.bearingError;
    }
  }
}

function toBearingDegrees(angle) {
  return Math.round(((angle * 180 / Math.PI) + 360) % 360) % 360;
}

function formatBearing(degrees) {
  return String(degrees).padStart(3, "0");
}
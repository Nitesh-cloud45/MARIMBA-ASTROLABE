import { CONFIG } from "./config.js";

export class HUD {
  constructor() {
    this.level = document.querySelector("#levelValue");
    this.dawn = document.querySelector("#dawnValue");
    this.objective = document.querySelector("#objectiveValue");
    this.status = document.querySelector("#statusValue");
    this.alignment = document.querySelector("#alignmentValue");
    this.alignmentProgress = document.querySelector("#alignmentProgress");
    this.positions = document.querySelector("#positionValue");
    this.bearings = document.querySelector("#bearingValue");
    this.bearingActual = document.querySelector("#bearingActualValue");
    this.pitch = document.querySelector("#pitchValue");
  }

  update({ levelNumber, dawnSeconds, objective, status, astroblade }) {
    this.level.textContent = `${levelNumber} / 1`;
    const minutes = Math.max(0, Math.floor(dawnSeconds / 60));
    const seconds = Math.max(0, Math.floor(dawnSeconds % 60));
    this.dawn.textContent = dawnSeconds === null
      ? "--:--"
      : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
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
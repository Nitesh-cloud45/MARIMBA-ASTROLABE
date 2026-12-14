export class HUD {
  constructor() {
    this.level = document.querySelector("#levelValue");
    this.dawn = document.querySelector("#dawnValue");
    this.objective = document.querySelector("#objectiveValue");
    this.status = document.querySelector("#statusValue");
    this.alignment = document.querySelector("#alignmentValue");
    this.alignmentProgress = document.querySelector("#alignmentProgress");
    this.bearings = document.querySelector("#bearingValue");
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
      this.bearings.textContent = astroblade.bearingError
        || (astroblade.bearingIndex === 3 ? "TRIANGULATED" : `Next: ${["Sirius", "Vega", "Deneb"][astroblade.bearingIndex]}`);
    }
  }
}
export class HUD {
  constructor() {
    this.level = document.querySelector("#levelValue");
    this.dawn = document.querySelector("#dawnValue");
    this.objective = document.querySelector("#objectiveValue");
    this.status = document.querySelector("#statusValue");
  }

  update({ levelNumber, dawnSeconds, objective, status }) {
    this.level.textContent = `${levelNumber} / 1`;
    const minutes = Math.max(0, Math.floor(dawnSeconds / 60));
    const seconds = Math.max(0, Math.floor(dawnSeconds % 60));
    this.dawn.textContent = dawnSeconds === null
      ? "--:--"
      : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    this.objective.textContent = objective;
    this.status.textContent = status;
  }
}
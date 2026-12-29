// UI controller for HUD elements and overlay screens.

export class HudController {
  constructor() {
    this.hud = document.getElementById("hud");
    this.controlsBar = document.getElementById("controls-bar");

    this.hudStage = document.getElementById("hud-stage");
    this.hudBearings = document.getElementById("hud-bearings");
    this.hudDawnBar = document.getElementById("hud-dawn-bar");
    this.hudDawnTime = document.getElementById("hud-dawn-time");
    this.hudDampenerBadge = document.getElementById("hud-dampener-badge");

    this.overlayStart = document.getElementById("overlay-start");
    this.overlayStageClear = document.getElementById("overlay-stage-clear");
    this.overlayVictory = document.getElementById("overlay-victory");
    this.overlayGameOver = document.getElementById("overlay-gameover");

    this.clearTitle = document.getElementById("clear-title");
    this.clearDesc = document.getElementById("clear-desc");
    this.gameOverTitle = document.getElementById("gameover-title");
    this.gameOverReason = document.getElementById("gameover-reason");
  }

  hideAllOverlays() {
    this.overlayStart.classList.add("hidden");
    this.overlayStageClear.classList.add("hidden");
    this.overlayVictory.classList.add("hidden");
    this.overlayGameOver.classList.add("hidden");
  }

  showHud() {
    this.hud.classList.remove("hidden");
    this.controlsBar.classList.remove("hidden");
  }

  update(state) {
    this.hudStage.textContent = `${state.stageNum} / ${state.stageTotal}`;
    this.hudBearings.textContent = `${state.lockedCount} / ${state.nodeTotal}`;
    const ratio = state.dawnTotal > 0 ? state.dawnRemaining / state.dawnTotal : 0;
    this.hudDawnBar.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
    this.hudDawnTime.textContent = `${state.dawnRemaining.toFixed(1)}s`;

    if (state.offBeatActive) {
      this.hudDampenerBadge.textContent = "OFF-BEAT";
      this.hudDampenerBadge.classList.add("danger");
    } else {
      this.hudDampenerBadge.textContent = "SAFE";
      this.hudDampenerBadge.classList.remove("danger");
    }
  }

  showStageClear(stage) {
    this.hideAllOverlays();
    this.clearTitle.textContent = `Stage ${stage.id} Complete`;
    this.clearDesc.textContent = `${stage.name} is aligned. Ready for the Solstice Rotunda.`;
    this.overlayStageClear.classList.remove("hidden");
  }

  showVictory() {
    this.hideAllOverlays();
    this.overlayVictory.classList.remove("hidden");
  }

  showGameOver(title, reason) {
    this.hideAllOverlays();
    this.gameOverTitle.textContent = title;
    this.gameOverReason.textContent = reason;
    this.overlayGameOver.classList.remove("hidden");
  }
}

// UI controller for Main Menu, Levels, Tutorial, Settings, HUD, and Marimba Pitch Bar.

export class HudController {
  constructor() {
    this.hud = document.getElementById("hud");
    this.controlsBar = document.getElementById("controls-bar");
    this.marimbaBar = document.getElementById("marimba-bar");

    this.hudStage = document.getElementById("hud-stage");
    this.hudBearings = document.getElementById("hud-bearings");
    this.hudDawnBar = document.getElementById("hud-dawn-bar");
    this.hudDawnTime = document.getElementById("hud-dawn-time");
    this.hudDampenerBadge = document.getElementById("hud-dampener-badge");

    this.overlays = {
      menu: document.getElementById("overlay-menu"),
      levels: document.getElementById("overlay-levels"),
      tutorial: document.getElementById("overlay-tutorial"),
      settings: document.getElementById("overlay-settings"),
      credits: document.getElementById("overlay-credits"),
      pause: document.getElementById("overlay-pause"),
      stageClear: document.getElementById("overlay-stage-clear"),
      victory: document.getElementById("overlay-victory"),
      gameover: document.getElementById("overlay-gameover"),
    };

    this.clearTitle = document.getElementById("clear-title");
    this.clearDesc = document.getElementById("clear-desc");
    this.gameOverTitle = document.getElementById("gameover-title");
    this.gameOverReason = document.getElementById("gameover-reason");
    this.pitchKeys = Array.from(document.querySelectorAll(".pitch-key"));
  }

  hideAllOverlays() {
    Object.values(this.overlays).forEach((el) => el && el.classList.add("hidden"));
  }

  showOverlay(name) {
    this.hideAllOverlays();
    if (this.overlays[name]) {
      this.overlays[name].classList.remove("hidden");
    }
  }

  showHud() {
    this.hud.classList.remove("hidden");
    this.controlsBar.classList.remove("hidden");
    this.marimbaBar.classList.remove("hidden");
  }

  hideHud() {
    this.hud.classList.add("hidden");
    this.controlsBar.classList.add("hidden");
    this.marimbaBar.classList.add("hidden");
  }

  pulsePitchKey(label) {
    const btn = this.pitchKeys.find((b) => b.dataset.note === label);
    if (!btn) return;
    btn.classList.remove("active");
    void btn.offsetWidth;
    btn.classList.add("active");
    setTimeout(() => btn.classList.remove("active"), 180);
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

  showStageClear(stage, score = 0) {
    this.hideAllOverlays();
    this.clearTitle.textContent = `Level ${stage.id} Complete`;
    this.clearDesc.textContent = `${stage.name} aligned! Score: ${score} pts.`;
    const nextBtn = document.getElementById("btn-next-stage");
    if (nextBtn) nextBtn.textContent = `Enter Level ${stage.id + 1}`;
    this.overlays.stageClear.classList.remove("hidden");
  }

  showVictory(score = 0) {
    this.hideAllOverlays();
    const p = this.overlays.victory.querySelector(".subtitle");
    if (p && score) {
      p.textContent = `All five percussion amphitheaters are aligned! Final Level Score: ${score} pts.`;
    }
    this.overlays.victory.classList.remove("hidden");
  }

  showGameOver(title, reason) {
    this.hideAllOverlays();
    this.gameOverTitle.textContent = title;
    this.gameOverReason.textContent = reason;
    this.overlays.gameover.classList.remove("hidden");
  }
}

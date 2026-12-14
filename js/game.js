import { CONFIG } from "./config.js";
import { getLevel } from "./levels.js";
import { Player } from "./player.js";
import { HUD } from "./hud.js";

export class Game {
  constructor(canvas, input, renderer) {
    this.canvas = canvas;
    this.input = input;
    this.renderer = renderer;
    this.hud = new HUD();
    this.level = getLevel(CONFIG.LEVEL);
    this.player = new Player(this.level.spawn);
    this.state = "ready";
    this.dawnSeconds = CONFIG.DAWN_SECONDS;
    this.lastTime = 0;
    this.animationFrame = 0;
    this.pausedByVisibility = false;

    this.loop = this.loop.bind(this);
  }

  start() {
    this.state = "running";
    this.lastTime = performance.now();
    if (!this.animationFrame) {
      this.animationFrame = requestAnimationFrame(this.loop);
    }
  }

  pause() {
    if (this.state === "ready") return;
    this.state = this.state === "paused" ? "running" : "paused";
  }

  restart() {
    this.level = getLevel(CONFIG.LEVEL);
    this.player.reset(this.level.spawn);
    this.dawnSeconds = CONFIG.DAWN_SECONDS;
    this.lastTime = performance.now();
    this.state = "running";
  }

  loop(timestamp) {
    const deltaTime = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;

    if (this.input.consume("KeyP") || this.input.consume("Escape")) {
      this.pause();
    }
    if (this.input.consume("KeyR")) {
      this.restart();
    }

    if (this.state === "running") {
      this.update(deltaTime);
    }
    this.render();
    this.input.endFrame();
    this.animationFrame = requestAnimationFrame(this.loop);
  }

  update(deltaTime) {
    this.dawnSeconds = Math.max(0, this.dawnSeconds - deltaTime);
    const obstacles = [...this.level.pillars, ...this.level.platforms];
    this.player.update(deltaTime, this.input, obstacles);

    const status = this.player.moving ? "Moving" : "Ready";
    this.hud.update({
      levelNumber: CONFIG.LEVEL,
      dawnSeconds: this.dawnSeconds,
      objective: this.level.objective,
      status,
    });
  }

  render() {
    this.renderer.draw(this.level, this.player, this.input);
  }
}
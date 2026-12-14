import { CONFIG } from "./config.js";
import { WORLD_BOUNDS } from "./levels.js";
import { clamp, resolveCircleRect } from "./collision.js";

export class Player {
  constructor(spawn) {
    this.reset(spawn);
  }

  reset(spawn) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.radius = CONFIG.PLAYER_RADIUS;
    this.moving = false;
  }

  update(deltaTime, input, obstacles) {
    let dx = 0;
    let dy = 0;

    if (input.isDown("KeyA", "ArrowLeft")) dx -= 1;
    if (input.isDown("KeyD", "ArrowRight")) dx += 1;
    if (input.isDown("KeyW", "ArrowUp")) dy -= 1;
    if (input.isDown("KeyS", "ArrowDown")) dy += 1;

    this.moving = dx !== 0 || dy !== 0;
    if (!this.moving) return;

    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
    this.x += dx * CONFIG.PLAYER_SPEED * deltaTime;
    this.y += dy * CONFIG.PLAYER_SPEED * deltaTime;

    this.x = clamp(this.x, WORLD_BOUNDS.left, WORLD_BOUNDS.right);
    this.y = clamp(this.y, WORLD_BOUNDS.top, WORLD_BOUNDS.bottom);

    for (const obstacle of obstacles) {
      resolveCircleRect(this, obstacle);
    }
  }
}
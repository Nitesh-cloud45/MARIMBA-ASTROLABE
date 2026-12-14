import { CONFIG } from "./config.js";

export const LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    name: "The Bronze Court",
    objective: "Explore the observatory",
    spawn: Object.freeze({ x: 640, y: 550 }),
    pillars: Object.freeze([
      Object.freeze({ x: 286, y: 190, width: 70, height: 330 }),
      Object.freeze({ x: 924, y: 190, width: 70, height: 330 }),
    ]),
    platforms: Object.freeze([
      Object.freeze({ x: 390, y: 260, width: 500, height: 30 }),
      Object.freeze({ x: 470, y: 420, width: 340, height: 26 }),
    ]),
  }),
  Object.freeze({
    id: 2,
    name: "The Dampening Gallery",
    objective: "Locked in this batch",
    spawn: Object.freeze({ x: 0, y: 0 }),
    pillars: Object.freeze([]),
    platforms: Object.freeze([]),
  }),
]);

export function getLevel(levelNumber) {
  return LEVELS.find((level) => level.id === levelNumber) ?? LEVELS[0];
}

export function isLevelPlayable(levelNumber) {
  return levelNumber >= 1 && levelNumber <= 1;
}

export const WORLD_BOUNDS = Object.freeze({
  left: CONFIG.PLAYER_RADIUS,
  right: CONFIG.LOGICAL_WIDTH - CONFIG.PLAYER_RADIUS,
  top: 118,
  bottom: CONFIG.LOGICAL_HEIGHT - CONFIG.PLAYER_RADIUS,
});
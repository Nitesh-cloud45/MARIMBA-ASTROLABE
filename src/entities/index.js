// Entity factory helpers for Marimba Astrolabe.

export const CRUMBLE_DURATION = 2.0;

export function createTile(row, col, x, y, ch) {
  return {
    row,
    col,
    x,
    y,
    type: ch === "#" ? "void" : ch === "U" ? "unstable" : "solid",
    stepped: false,
    crumbleTimer: CRUMBLE_DURATION,
    collapsed: false,
  };
}

export function createPlayer(x, y) {
  return { x, y, radius: 16, hitFlash: 0, malletSwing: 0 };
}

export function createAstrolabeNode(def, x, y) {
  return {
    ...def,
    x,
    y,
    hits: 0,
    locked: false,
    ringPulse: 0,
  };
}

export function createDampener(def, x, y) {
  return {
    x,
    y,
    phaseOffset: def.phaseOffset,
    active: false,
    pulse: 0,
  };
}

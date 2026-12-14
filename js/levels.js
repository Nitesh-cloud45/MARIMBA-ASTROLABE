import { CONFIG } from "./config.js";

const STAR_NAMES = ["SIRIUS", "VEGA", "DENEB"];
const BEARING_FACTORS = [
  { outerFactor: 1, innerFactor: 0.55 },
  { outerFactor: -0.65, innerFactor: 1 },
  { outerFactor: 0.5, innerFactor: -1 },
];

export const CIRCUIT_DIRECTIONS = Object.freeze({
  UP: 1,
  RIGHT: 2,
  DOWN: 4,
  LEFT: 8,
});

function radians(degrees) {
  return degrees * Math.PI / 180;
}

function makeStage(id, starts, targets, bearings, firstRing = "outer") {
  return Object.freeze({
    id,
    firstRing,
    rings: Object.freeze({
      outer: Object.freeze({ start: radians(starts.outer), target: radians(targets.outer) }),
      inner: Object.freeze({ start: radians(starts.inner), target: radians(targets.inner) }),
    }),
    stars: Object.freeze(bearings.map((angleDegrees, index) => Object.freeze({
      name: STAR_NAMES[index],
      angle: radians(angleDegrees),
      ...BEARING_FACTORS[index],
    }))),
  });
}

function makeCircuit(columns, rows, turns, lockedNodes = []) {
  const { UP, RIGHT, DOWN, LEFT } = CIRCUIT_DIRECTIONS;
  const locked = new Set(lockedNodes);
  const nodes = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;
      let connections = 0;
      if (row > 0) connections |= UP;
      if (column < columns - 1) connections |= RIGHT;
      if (row < rows - 1) connections |= DOWN;
      if (column > 0) connections |= LEFT;
      if (index === 0) connections |= LEFT;
      if (index === columns * rows - 1) connections |= RIGHT;
      nodes.push(Object.freeze({
        row,
        column,
        connections,
        initialTurn: locked.has(index) || index === 0 || index === columns * rows - 1
          ? 0
          : turns[index] ?? ((index % 3) + 1),
        locked: locked.has(index) || index === 0 || index === columns * rows - 1,
      }));
    }
  }

  return Object.freeze({
    columns,
    rows,
    nodes: Object.freeze(nodes),
    source: Object.freeze({ node: 0, direction: LEFT }),
    destination: Object.freeze({ node: nodes.length - 1, direction: RIGHT }),
  });
}

export const LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    name: "FIRST LIGHT",
    chamber: "The Bronze Court",
    objective: "ALIGN BOTH ALTITUDE RINGS, THEN SIGHT SIRIUS, VEGA AND DENEB BEFORE DAWN.",
    dawnSeconds: 210,
    finalRingSeconds: 20,
    stages: Object.freeze([
      makeStage(1, { outer: -42, inner: 50 }, { outer: 28, inner: -39 }, [225, 345, 105]),
    ]),
    circuits: Object.freeze([]),
    dampeners: null,
    environment: Object.freeze({ skyTop: "#050b1b", skyBottom: "#192b35", stone: "#59604f", accent: "#72d6d0" }),
  }),
  Object.freeze({
    id: 2,
    name: "RESONANCE CHAMBER",
    chamber: "Resonance Chamber",
    objective: "TUNE TWO RING STAGES, BRIDGE THE CELESTIAL CIRCUIT, AND COMPLETE THE STAR SIGHTINGS.",
    dawnSeconds: 200,
    finalRingSeconds: 16,
    stages: Object.freeze([
      makeStage(1, { outer: -55, inner: 48 }, { outer: 35, inner: -35 }, [192, 312, 72]),
      makeStage(2, { outer: 78, inner: 124 }, { outer: -12, inner: 30 }, [238, 358, 118], "inner"),
    ]),
    circuits: Object.freeze([makeCircuit(2, 2, [0, 1, 3, 0])]),
    dampeners: Object.freeze({ count: 1, speed: 0.72, phase: 1.8 }),
    environment: Object.freeze({ skyTop: "#091329", skyBottom: "#1d3140", stone: "#62564a", accent: "#70d9d4" }),
  }),
  Object.freeze({
    id: 3,
    name: "BROKEN CONSTELLATION",
    chamber: "Broken Constellation",
    objective: "ALIGN TWO COMPLEX RING STAGES AND RECONNECT THE BRANCHED STAR CIRCUIT.",
    dawnSeconds: 190,
    finalRingSeconds: 13,
    stages: Object.freeze([
      makeStage(1, { outer: -104, inner: 92 }, { outer: 16, inner: -24 }, [215, 335, 95]),
      makeStage(2, { outer: 114, inner: -132 }, { outer: -28, inner: 42 }, [252, 12, 132], "inner"),
    ]),
    circuits: Object.freeze([makeCircuit(3, 3, [0, 1, 1, 0, 3, 1, 1, 3, 0])]),
    dampeners: Object.freeze({ count: 2, speed: 0.98, phase: 2.4 }),
    environment: Object.freeze({ skyTop: "#0a1028", skyBottom: "#263247", stone: "#66564b", accent: "#78d2d7" }),
  }),
  Object.freeze({
    id: 4,
    name: "THE DISSONANT VAULT",
    chamber: "The Dissonant Vault",
    objective: "WEAVE TWO PRECISE STAR PATTERNS THROUGH A FAST DAMPENER FIELD AND LOCKED NODES.",
    dawnSeconds: 180,
    finalRingSeconds: 10,
    stages: Object.freeze([
      makeStage(1, { outer: -146, inner: 128 }, { outer: 22, inner: -18 }, [205, 325, 85]),
      makeStage(2, { outer: 152, inner: -102 }, { outer: -36, inner: 54 }, [265, 25, 145], "inner"),
    ]),
    circuits: Object.freeze([makeCircuit(3, 3, [0, 1, 0, 3, 2, 1, 0, 3, 0], [2, 6])]),
    dampeners: Object.freeze({ count: 3, speed: 1.28, phase: 1.9 }),
    environment: Object.freeze({ skyTop: "#100d25", skyBottom: "#342b3e", stone: "#675347", accent: "#78cfd1" }),
  }),
  Object.freeze({
    id: 5,
    name: "BEFORE THE LAST DAWN",
    chamber: "The Last Meridian",
    objective: "MASTER THREE RING STAGES, TWO CELESTIAL CIRCUITS, AND THE FINAL CONSTELLATION.",
    dawnSeconds: 180,
    finalRingSeconds: 8,
    stages: Object.freeze([
      makeStage(1, { outer: -162, inner: 148 }, { outer: 8, inner: -8 }, [225, 345, 105]),
      makeStage(2, { outer: 132, inner: -154 }, { outer: -44, inner: 62 }, [278, 38, 158], "inner"),
      makeStage(3, { outer: -126, inner: 116 }, { outer: 52, inner: -58 }, [198, 318, 78]),
    ]),
    circuits: Object.freeze([
      makeCircuit(4, 3, [0, 3, 3, 0, 1, 2, 3, 1, 0, 3, 1, 0], [3, 8]),
      makeCircuit(4, 3, [0, 1, 3, 0, 2, 1, 3, 1, 0, 0, 3, 0], [3, 8]),
    ]),
    dampeners: Object.freeze({ count: 4, speed: 1.58, phase: 1.55 }),
    environment: Object.freeze({ skyTop: "#151023", skyBottom: "#3b2b3d", stone: "#70513e", accent: "#8ce0d4" }),
  }),
]);

export function getLevel(levelNumber) {
  return LEVELS.find((level) => level.id === levelNumber) ?? LEVELS[0];
}

export function isLevelPlayable(levelNumber) {
  return Number.isInteger(levelNumber) && LEVELS.some((level) => level.id === levelNumber);
}
import { CONFIG } from "./config.js";

const STAR_NAMES = ["SIRIUS", "VEGA", "DENEB", "ARCTURUS", "ALTAIR", "RIGEL", "SPICA", "CAPELLA"];
const BEARING_FACTORS = [
  { outerFactor: 1, innerFactor: 0.55 },
  { outerFactor: -0.65, innerFactor: 1 },
  { outerFactor: 0.5, innerFactor: -1 },
  { outerFactor: -1, innerFactor: 0.4 },
  { outerFactor: 0.75, innerFactor: 0.85 },
  { outerFactor: -0.35, innerFactor: -0.9 },
  { outerFactor: 0.9, innerFactor: -0.3 },
  { outerFactor: -0.8, innerFactor: -0.7 },
];

export const WORLD_BOUNDS = Object.freeze({
  left: 24,
  right: CONFIG.LOGICAL_WIDTH - 24,
  top: 658,
  bottom: CONFIG.LOGICAL_HEIGHT - 26,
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
      name: STAR_NAMES[index % STAR_NAMES.length],
      angle: radians(angleDegrees),
      ...BEARING_FACTORS[index % BEARING_FACTORS.length],
    }))),
  });
}

export const LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    name: "FIRST LIGHT",
    chamber: "The Bronze Court",
    difficulty: "GUIDED",
    objective: "ALIGN TWO ALTITUDE RINGS, THEN SIGHT THREE GUIDING STARS BEFORE DAWN.",
    dawnSeconds: 210,
    finalRingSeconds: 20,
    stages: Object.freeze([
      makeStage(1, { outer: -42, inner: 50 }, { outer: 28, inner: -39 }, [225, 345, 105]),
    ]),
    dampeners: null,
    floorRoute: null,
    environment: Object.freeze({ skyTop: "#050b1b", skyBottom: "#192b35", stone: "#59604f", accent: "#72d6d0" }),
  }),
  Object.freeze({
    id: 2,
    name: "RESONANCE CHAMBER",
    chamber: "Resonance Chamber",
    difficulty: "STEADY",
    objective: "DODGE MOVING OFF-BEAT DAMPENERS AND SIGHT SEVEN STARS ACROSS TWO ALIGNMENTS.",
    dawnSeconds: 200,
    finalRingSeconds: 16,
    stages: Object.freeze([
      makeStage(1, { outer: -55, inner: 48 }, { outer: 35, inner: -35 }, [192, 312, 72]),
      makeStage(2, { outer: 78, inner: 124 }, { outer: -12, inner: 30 }, [238, 358, 118, 298], "inner"),
    ]),
    dampeners: Object.freeze({ count: 1, speed: 0.72, phase: 1.8, beatPeriod: 3.2, activeWindow: 0.38, warningWindow: 0.5, beatOffset: 0.65 }),
    floorRoute: null,
    environment: Object.freeze({ skyTop: "#091329", skyBottom: "#1d3140", stone: "#62564a", accent: "#70d9d4" }),
  }),
  Object.freeze({
    id: 3,
    name: "BROKEN CONSTELLATION",
    chamber: "Broken Constellation",
    difficulty: "DEMANDING",
    objective: "SOLVE THREE DISTINCT RING PAIRS AND TRACE FOURTEEN LINKED STAR BEARINGS.",
    dawnSeconds: 190,
    finalRingSeconds: 13,
    stages: Object.freeze([
      makeStage(1, { outer: -104, inner: 92 }, { outer: 16, inner: -24 }, [215, 335, 95, 275]),
      makeStage(2, { outer: 114, inner: -132 }, { outer: -28, inner: 42 }, [252, 12, 132, 312], "inner"),
      makeStage(3, { outer: -64, inner: 106 }, { outer: 42, inner: -48 }, [180, 300, 60, 240, 30]),
    ]),
    dampeners: Object.freeze({ count: 2, speed: 0.98, phase: 2.4, beatPeriod: 2.8, activeWindow: 0.42, warningWindow: 0.48, beatOffset: 0.72 }),
    floorRoute: null,
    environment: Object.freeze({ skyTop: "#0a1028", skyBottom: "#263247", stone: "#66564b", accent: "#78d2d7" }),
  }),
  Object.freeze({
    id: 4,
    name: "THE DISSONANT VAULT",
    chamber: "The Dissonant Vault",
    difficulty: "ADVANCED",
    objective: "ALIGN THREE STAR PATTERNS, TIME THE DAMPENERS, AND CROSS THE CRUMBLING FLOOR.",
    dawnSeconds: 180,
    finalRingSeconds: 10,
    stages: Object.freeze([
      makeStage(1, { outer: -146, inner: 128 }, { outer: 22, inner: -18 }, [205, 325, 85, 265]),
      makeStage(2, { outer: 152, inner: -102 }, { outer: -36, inner: 54 }, [265, 25, 145, 325, 85], "inner"),
      makeStage(3, { outer: -92, inner: 138 }, { outer: 34, inner: -46 }, [188, 308, 68, 248, 8]),
    ]),
    dampeners: Object.freeze({ count: 3, speed: 1.28, phase: 1.9, beatPeriod: 2.35, activeWindow: 0.46, warningWindow: 0.44, beatOffset: 0.68 }),
    floorRoute: Object.freeze({
      spawn: Object.freeze({ x: 54, y: 676 }),
      exitX: 470,
      collapseSeconds: 2,
      tiles: Object.freeze([128, 224, 320].map((x) => Object.freeze({ x, y: 644, width: 60, height: 62 }))),
    }),
    environment: Object.freeze({ skyTop: "#100d25", skyBottom: "#342b3e", stone: "#675347", accent: "#78cfd1" }),
  }),
  Object.freeze({
    id: 5,
    name: "BEFORE THE LAST DAWN",
    chamber: "The Last Meridian",
    difficulty: "MASTER",
    objective: "MASTER FOUR TIMED RING ALIGNMENTS AND SIGHT TWENTY-TWO STARS TO COMPLETE THE CAMPAIGN.",
    dawnSeconds: 170,
    finalRingSeconds: 8,
    stages: Object.freeze([
      makeStage(1, { outer: -162, inner: 148 }, { outer: 8, inner: -8 }, [225, 345, 105, 285, 45]),
      makeStage(2, { outer: 132, inner: -154 }, { outer: -44, inner: 62 }, [278, 38, 158, 338, 98], "inner"),
      makeStage(3, { outer: -126, inner: 116 }, { outer: 52, inner: -58 }, [198, 318, 78, 258, 18, 138]),
      makeStage(4, { outer: 96, inner: -118 }, { outer: -26, inner: 40 }, [240, 0, 120, 300, 60, 180], "inner"),
    ]),
    dampeners: Object.freeze({ count: 4, speed: 1.58, phase: 1.55, beatPeriod: 2, activeWindow: 0.5, warningWindow: 0.42, beatOffset: 0.58 }),
    floorRoute: Object.freeze({
      spawn: Object.freeze({ x: 54, y: 676 }),
      exitX: 480,
      collapseSeconds: 2,
      tiles: Object.freeze([118, 196, 274, 352].map((x) => Object.freeze({ x, y: 644, width: 60, height: 62 }))),
    }),
    environment: Object.freeze({ skyTop: "#151023", skyBottom: "#3b2b3d", stone: "#70513e", accent: "#8ce0d4" }),
  }),
]);

export function getLevel(levelNumber) {
  return LEVELS.find((level) => level.id === levelNumber) ?? LEVELS[0];
}

export function isLevelPlayable(levelNumber) {
  return Number.isInteger(levelNumber) && LEVELS.some((level) => level.id === levelNumber);
}

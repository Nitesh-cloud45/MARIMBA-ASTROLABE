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
      name: STAR_NAMES[index],
      angle: radians(angleDegrees),
      ...BEARING_FACTORS[index],
    }))),
  });
}

function makeCircuit(
  columns,
  rows,
  turns,
  lockedNodes = [],
  extraLinks = [],
  configuredSources = null,
  configuredDestinations = null,
) {
  const { UP, RIGHT, DOWN, LEFT } = CIRCUIT_DIRECTIONS;
  const locked = new Set(lockedNodes);
  const nodes = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      nodes.push({
        row,
        column,
        connections: 0,
        initialTurn: locked.has(row * columns + column)
          ? 0
          : turns[row * columns + column] ?? ((row * columns + column) % 3) + 1,
        locked: locked.has(row * columns + column),
      });
    }
  }

  const path = [];
  if (columns === 2 && rows === 2) {
    path.push(0, 1, 3);
  } else {
    for (let row = 0; row < rows; row += 1) {
      for (let offset = 0; offset < columns; offset += 1) {
        const column = row % 2 === 0 ? offset : columns - offset - 1;
        path.push(row * columns + column);
      }
    }
  }
  const links = [];
  for (let index = 1; index < path.length; index += 1) {
    links.push([path[index - 1], path[index]]);
  }
  if (columns === 2 && rows === 2) links.push([0, 2]);
  links.push(...extraLinks);

  for (const [firstIndex, secondIndex] of links) {
    const first = nodes[firstIndex];
    const second = nodes[secondIndex];
    const rowDelta = second.row - first.row;
    const columnDelta = second.column - first.column;
    if (Math.abs(rowDelta) + Math.abs(columnDelta) !== 1) {
      throw new RangeError("Circuit connections must join adjacent grid nodes.");
    }
    const firstDirection = rowDelta < 0 ? UP : rowDelta > 0 ? DOWN : columnDelta < 0 ? LEFT : RIGHT;
    const secondDirection = firstDirection === UP ? DOWN
      : firstDirection === RIGHT ? LEFT
        : firstDirection === DOWN ? UP : RIGHT;
    first.connections |= firstDirection;
    second.connections |= secondDirection;
  }
  const sources = configuredSources ?? [{ node: 0, direction: LEFT }];
  const destinations = configuredDestinations ?? [{ node: nodes.length - 1, direction: RIGHT }];
  if (sources.length === 0 || sources.length !== destinations.length) {
    throw new RangeError("Every circuit source must have a paired destination.");
  }
  for (const port of [...sources, ...destinations]) {
    const node = nodes[port.node];
    if (!node || ![UP, RIGHT, DOWN, LEFT].includes(port.direction)) {
      throw new RangeError("Circuit power ports must reference a node and a valid direction.");
    }
    const isBoundaryPort = port.direction === UP ? node.row === 0
      : port.direction === RIGHT ? node.column === columns - 1
        : port.direction === DOWN ? node.row === rows - 1
          : node.column === 0;
    if (!isBoundaryPort) throw new RangeError("Circuit power ports must face the grid boundary.");
    node.connections |= port.direction;
  }

  const frozenSources = Object.freeze(sources.map((port) => Object.freeze({ ...port })));
  const frozenDestinations = Object.freeze(destinations.map((port) => Object.freeze({ ...port })));

  return Object.freeze({
    columns,
    rows,
    nodes: Object.freeze(nodes.map((node) => Object.freeze(node))),
    sources: frozenSources,
    destinations: frozenDestinations,
    routes: Object.freeze(frozenSources.map((source, index) => Object.freeze({
      source,
      destination: frozenDestinations[index],
    }))),
    source: frozenSources[0],
    destination: frozenDestinations[0],
  });
}

export const LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    name: "FIRST LIGHT",
    chamber: "The Bronze Court",
    difficulty: "GUIDED",
    objective: "ALIGN BOTH ALTITUDE RINGS, THEN SIGHT SIRIUS, VEGA AND DENEB BEFORE DAWN.",
    dawnSeconds: 210,
    finalRingSeconds: 20,
    stages: Object.freeze([
      makeStage(1, { outer: -42, inner: 50 }, { outer: 28, inner: -39 }, [225, 345, 105]),
    ]),
    circuits: Object.freeze([]),
    dampeners: null,
    floorRoute: null,
    environment: Object.freeze({ skyTop: "#050b1b", skyBottom: "#192b35", stone: "#59604f", accent: "#72d6d0" }),
  }),
  Object.freeze({
    id: 2,
    name: "RESONANCE CHAMBER",
    chamber: "Resonance Chamber",
    difficulty: "STEADY",
    objective: "TUNE TWO RING STAGES, BRIDGE THE CELESTIAL CIRCUIT, AND COMPLETE THE STAR SIGHTINGS.",
    dawnSeconds: 200,
    finalRingSeconds: 16,
    stages: Object.freeze([
      makeStage(1, { outer: -55, inner: 48 }, { outer: 35, inner: -35 }, [192, 312, 72]),
      makeStage(2, { outer: 78, inner: 124 }, { outer: -12, inner: 30 }, [238, 358, 118], "inner"),
    ]),
    circuits: Object.freeze([makeCircuit(2, 2, [0, 1, 3, 3])]),
    dampeners: Object.freeze({ count: 1, speed: 0.72, phase: 1.8, beatPeriod: 3.2, activeWindow: 0.38, warningWindow: 0.5, beatOffset: 0.65 }),
    floorRoute: null,
    environment: Object.freeze({ skyTop: "#091329", skyBottom: "#1d3140", stone: "#62564a", accent: "#70d9d4" }),
  }),
  Object.freeze({
    id: 3,
    name: "BROKEN CONSTELLATION",
    chamber: "Broken Constellation",
    difficulty: "DEMANDING",
    objective: "ALIGN TWO COMPLEX RING STAGES AND RECONNECT THE BRANCHED STAR CIRCUIT.",
    dawnSeconds: 190,
    finalRingSeconds: 13,
    stages: Object.freeze([
      makeStage(1, { outer: -104, inner: 92 }, { outer: 16, inner: -24 }, [215, 335, 95]),
      makeStage(2, { outer: 114, inner: -132 }, { outer: -28, inner: 42 }, [252, 12, 132], "inner"),
    ]),
    circuits: Object.freeze([makeCircuit(
      3,
      3,
      [3, 3, 3, 2, 2, 1, 1, 0, 2],
      [],
      [[1, 4], [5, 8]],
      [{ node: 0, direction: LEFT }, { node: 6, direction: LEFT }],
      [{ node: 2, direction: RIGHT }, { node: 8, direction: RIGHT }],
    )]),
    dampeners: Object.freeze({ count: 2, speed: 0.98, phase: 2.4, beatPeriod: 2.8, activeWindow: 0.42, warningWindow: 0.48, beatOffset: 0.72 }),
    floorRoute: null,
    environment: Object.freeze({ skyTop: "#0a1028", skyBottom: "#263247", stone: "#66564b", accent: "#78d2d7" }),
  }),
  Object.freeze({
    id: 4,
    name: "THE DISSONANT VAULT",
    chamber: "The Dissonant Vault",
    difficulty: "ADVANCED",
    objective: "WEAVE TWO PRECISE STAR PATTERNS THROUGH A FAST DAMPENER FIELD AND LOCKED NODES.",
    dawnSeconds: 180,
    finalRingSeconds: 10,
    stages: Object.freeze([
      makeStage(1, { outer: -146, inner: 128 }, { outer: 22, inner: -18 }, [205, 325, 85]),
      makeStage(2, { outer: 152, inner: -102 }, { outer: -36, inner: 54 }, [265, 25, 145], "inner"),
    ]),
    circuits: Object.freeze([makeCircuit(
      3,
      3,
      [3, 0, 0, 3, 3, 1, 0, 3, 3],
      [2, 6],
      [[1, 4], [4, 7], [0, 3]],
      [{ node: 0, direction: LEFT }, { node: 6, direction: LEFT }],
      [{ node: 2, direction: RIGHT }, { node: 8, direction: RIGHT }],
    )]),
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
    objective: "MASTER THREE RING STAGES, TWO CELESTIAL CIRCUITS, AND THE FINAL CONSTELLATION.",
    dawnSeconds: 170,
    finalRingSeconds: 8,
    stages: Object.freeze([
      makeStage(1, { outer: -162, inner: 148 }, { outer: 8, inner: -8 }, [225, 345, 105]),
      makeStage(2, { outer: 132, inner: -154 }, { outer: -44, inner: 62 }, [278, 38, 158], "inner"),
      makeStage(3, { outer: -126, inner: 116 }, { outer: 52, inner: -58 }, [198, 318, 78]),
    ]),
    circuits: Object.freeze([
      makeCircuit(
        4,
        3,
        [1, 2, 2, 0, 1, 1, 0, 1, 0, 3, 3, 3],
        [3, 8],
        [[1, 5], [2, 6], [5, 9], [6, 10]],
        [{ node: 0, direction: LEFT }, { node: 8, direction: LEFT }, { node: 3, direction: UP }],
        [{ node: 3, direction: RIGHT }, { node: 11, direction: RIGHT }, { node: 9, direction: DOWN }],
      ),
      makeCircuit(
        4,
        3,
        [3, 3, 3, 0, 1, 2, 1, 2, 0, 3, 3, 3],
        [3, 8],
        [[1, 5], [2, 6], [5, 9], [6, 10]],
        [{ node: 0, direction: LEFT }, { node: 8, direction: LEFT }, { node: 3, direction: UP }],
        [{ node: 3, direction: RIGHT }, { node: 11, direction: RIGHT }, { node: 9, direction: DOWN }],
      ),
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
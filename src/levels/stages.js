// Two percussion amphitheater stages.
// Tile legend:
//   '.' = solid marble amphitheater floor
//   'U' = unstable terracotta tile (crumbles 2.0s after being stepped on)
//   '#' = empty chasm / void (impassable)
//   'S' = player spawn (solid tile)
//   'A' = astrolabe pedestal (solid tile, paired with node definitions)

export const STAGES = [
  {
    id: 1,
    name: "The Meridian Courtyard",
    dawnSeconds: 70,
    bpm: 92,
    dampenerRadius: 115,
    starPosition: { col: 5.5, row: -0.6 },
    referenceStars: [
      { id: "polaris", name: "Polaris", col: 5.5, row: -0.6, color: "#fff1b8" },
      { id: "vega", name: "Vega", col: 1.5, row: -0.7, color: "#a8f0ff" },
      { id: "altair", name: "Altair", col: 9.5, row: -0.7, color: "#ffd89b" },
    ],
    grid: [
      "##.UU.UU.##",
      "#..A...A..#",
      "..U.U.U.U..",
      "..U..S..U..",
      "#..U.U.U..#",
      "##...A...##",
    ],
    nodes: [
      { col: 3, row: 1, pitchFreq: 261.63, label: "C4", requiredHits: 3 },
      { col: 7, row: 1, pitchFreq: 329.63, label: "E4", requiredHits: 3 },
      { col: 5, row: 5, pitchFreq: 392.0, label: "G4", requiredHits: 3 },
    ],
    dampeners: [
      { col: 5, row: 2.5, phaseOffset: 0.5 },
    ],
  },
  {
    id: 2,
    name: "The Solstice Rotunda",
    dawnSeconds: 80,
    bpm: 108,
    dampenerRadius: 120,
    starPosition: { col: 5.5, row: -0.6 },
    referenceStars: [
      { id: "polaris", name: "Polaris", col: 5.5, row: -0.6, color: "#fff1b8" },
      { id: "vega", name: "Vega", col: 1.5, row: -0.7, color: "#a8f0ff" },
      { id: "altair", name: "Altair", col: 9.5, row: -0.7, color: "#ffd89b" },
    ],
    grid: [
      "#A.UU.UU.A#",
      ".U..U.U..U.",
      ".UU..S..UU.",
      ".U.U.U.U.U.",
      ".U..U.U..U.",
      "#A.UU.UU.A#",
    ],
    nodes: [
      { col: 1, row: 0, pitchFreq: 261.63, label: "C4", requiredHits: 3 },
      { col: 9, row: 0, pitchFreq: 329.63, label: "E4", requiredHits: 3 },
      { col: 1, row: 5, pitchFreq: 392.0, label: "G4", requiredHits: 3 },
      { col: 9, row: 5, pitchFreq: 523.25, label: "C5", requiredHits: 3 },
    ],
    dampeners: [
      { col: 3, row: 2.5, phaseOffset: 0.5 },
      { col: 7, row: 2.5, phaseOffset: 0.0 },
    ],
  },
];

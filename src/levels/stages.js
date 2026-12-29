// Five progressive percussion amphitheater campaign levels.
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
    dawnSeconds: 75,
    finalRingSeconds: 35,
    stabilizerCharges: 2,
    bpm: 90,
    dampenerRadius: 110,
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
    finalRingSeconds: 30,
    stabilizerCharges: 2,
    bpm: 100,
    dampenerRadius: 115,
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
  {
    id: 3,
    name: "The Eclipse Nave",
    dawnSeconds: 80,
    finalRingSeconds: 28,
    stabilizerCharges: 3,
    bpm: 108,
    dampenerRadius: 118,
    starPosition: { col: 5.5, row: -0.6 },
    referenceStars: [
      { id: "polaris", name: "Polaris", col: 5.5, row: -0.6, color: "#fff1b8" },
      { id: "rigel", name: "Rigel", col: 1.2, row: -0.7, color: "#9ee8ff" },
      { id: "altair", name: "Altair", col: 9.8, row: -0.7, color: "#ffd89b" },
    ],
    grid: [
      "#A.UUUUU.A#",
      ".U.U...U.U.",
      ".U..US...U.",
      ".U.U.U.U.U.",
      ".UU..U..UU.",
      "#A.U...U.A#",
    ],
    nodes: [
      { col: 1, row: 0, pitchFreq: 261.63, label: "C4", requiredHits: 4 },
      { col: 9, row: 0, pitchFreq: 329.63, label: "E4", requiredHits: 4 },
      { col: 1, row: 5, pitchFreq: 392.0, label: "G4", requiredHits: 4 },
      { col: 9, row: 5, pitchFreq: 523.25, label: "C5", requiredHits: 4 },
    ],
    dampeners: [
      { col: 3, row: 2.0, phaseOffset: 0.5 },
      { col: 7, row: 3.0, phaseOffset: 0.0 },
    ],
  },
  {
    id: 4,
    name: "The Zenith Cloister",
    dawnSeconds: 85,
    finalRingSeconds: 25,
    stabilizerCharges: 3,
    bpm: 114,
    dampenerRadius: 118,
    starPosition: { col: 5.5, row: -0.6 },
    referenceStars: [
      { id: "vega", name: "Vega", col: 2.0, row: -0.7, color: "#a8f0ff" },
      { id: "polaris", name: "Polaris", col: 5.5, row: -0.6, color: "#fff1b8" },
      { id: "deneb", name: "Deneb", col: 9.0, row: -0.7, color: "#ffcf87" },
    ],
    grid: [
      "#A.UU.UU.A#",
      ".UU.U.U.UU.",
      ".U..USU..U.",
      "UUU.U.U.UUU",
      ".U..U.U..U.",
      "#A.UU.UU.A#",
    ],
    nodes: [
      { col: 1, row: 0, pitchFreq: 261.63, label: "C4", requiredHits: 4 },
      { col: 9, row: 0, pitchFreq: 329.63, label: "E4", requiredHits: 4 },
      { col: 1, row: 5, pitchFreq: 392.0, label: "G4", requiredHits: 4 },
      { col: 9, row: 5, pitchFreq: 523.25, label: "C5", requiredHits: 4 },
    ],
    dampeners: [
      { col: 2.5, row: 2.5, phaseOffset: 0.5 },
      { col: 5.5, row: 1.5, phaseOffset: 0.25 },
      { col: 8.5, row: 2.5, phaseOffset: 0.0 },
    ],
  },
  {
    id: 5,
    name: "The Dawn Observatory",
    dawnSeconds: 85,
    finalRingSeconds: 24,
    stabilizerCharges: 3,
    bpm: 120,
    dampenerRadius: 122,
    starPosition: { col: 5.5, row: -0.6 },
    referenceStars: [
      { id: "sirius", name: "Sirius", col: 1.5, row: -0.7, color: "#b6f2ff" },
      { id: "polaris", name: "Polaris", col: 5.5, row: -0.6, color: "#fff1b8" },
      { id: "arcturus", name: "Arcturus", col: 9.5, row: -0.7, color: "#ffc27a" },
    ],
    grid: [
      "#A.UUUUU.A#",
      ".UUUU.UUUU.",
      ".U.U.S.U.U.",
      ".UU.UUU.UU.",
      ".U.UUUUU.U.",
      "#A.UU.UU.A#",
    ],
    nodes: [
      { col: 1, row: 0, pitchFreq: 261.63, label: "C4", requiredHits: 5 },
      { col: 9, row: 0, pitchFreq: 329.63, label: "E4", requiredHits: 5 },
      { col: 1, row: 5, pitchFreq: 392.0, label: "G4", requiredHits: 5 },
      { col: 9, row: 5, pitchFreq: 523.25, label: "C5", requiredHits: 5 },
    ],
    dampeners: [
      { col: 2.5, row: 2.0, phaseOffset: 0.5 },
      { col: 5.5, row: 3.5, phaseOffset: 0.2 },
      { col: 8.5, row: 2.0, phaseOffset: 0.0 },
    ],
  },
];

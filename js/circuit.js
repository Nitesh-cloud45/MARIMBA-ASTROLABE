import { CIRCUIT_DIRECTIONS } from "./levels.js";

const DIRECTIONS = [
  { bit: CIRCUIT_DIRECTIONS.UP, row: -1, column: 0 },
  { bit: CIRCUIT_DIRECTIONS.RIGHT, row: 0, column: 1 },
  { bit: CIRCUIT_DIRECTIONS.DOWN, row: 1, column: 0 },
  { bit: CIRCUIT_DIRECTIONS.LEFT, row: 0, column: -1 },
];
const OPPOSITE_DIRECTION = Object.freeze({ 1: 4, 2: 8, 4: 1, 8: 2 });

export class CelestialCircuit {
  constructor(configuration) {
    if (!configuration || !Array.isArray(configuration.nodes)
      || configuration.nodes.length !== configuration.columns * configuration.rows) {
      throw new TypeError("Circuit configuration must contain one node for each grid cell.");
    }
    this.configuration = configuration;
    this.rotations = configuration.nodes.map((node) => ((node.initialTurn % 4) + 4) % 4);
    this.complete = false;
  }

  getMask(index) {
    const node = this.configuration.nodes[index];
    if (!node) return 0;
    let mask = node.connections;
    for (let turn = 0; turn < this.rotations[index]; turn += 1) {
      mask = ((mask << 1) & 15) | (mask >> 3);
    }
    return mask;
  }

  rotate(index, direction = 1) {
    const node = this.configuration.nodes[index];
    if (!node || node.locked || this.complete || (direction !== -1 && direction !== 1)) return false;
    this.rotations[index] = (this.rotations[index] + direction + 4) % 4;
    this.complete = this.isComplete();
    return true;
  }

  reset() {
    this.rotations = this.configuration.nodes.map((node) => ((node.initialTurn % 4) + 4) % 4);
    this.complete = this.isComplete();
  }

  getPoweredNodes() {
    const { source } = this.configuration;
    if ((this.getMask(source.node) & source.direction) === 0) return new Set();
    const powered = new Set([source.node]);
    const queue = [source.node];

    while (queue.length > 0) {
      const currentIndex = queue.shift();
      const current = this.configuration.nodes[currentIndex];
      const mask = this.getMask(currentIndex);
      for (const direction of DIRECTIONS) {
        if ((mask & direction.bit) === 0) continue;
        const row = current.row + direction.row;
        const column = current.column + direction.column;
        if (row < 0 || row >= this.configuration.rows || column < 0 || column >= this.configuration.columns) continue;
        const neighborIndex = row * this.configuration.columns + column;
        if (powered.has(neighborIndex)) continue;
        const reciprocal = OPPOSITE_DIRECTION[direction.bit];
        if ((this.getMask(neighborIndex) & reciprocal) !== 0) {
          powered.add(neighborIndex);
          queue.push(neighborIndex);
        }
      }
    }
    return powered;
  }

  getPoweredConnections() {
    const powered = this.getPoweredNodes();
    const connections = new Set();
    const { source, destination } = this.configuration;
    if (!powered.has(source.node)) return connections;
    connections.add(`${source.node}:${source.direction}`);
    for (const index of powered) {
      const current = this.configuration.nodes[index];
      const mask = this.getMask(index);
      for (const direction of DIRECTIONS) {
        if ((mask & direction.bit) === 0) continue;
        const row = current.row + direction.row;
        const column = current.column + direction.column;
        if (row < 0 || row >= this.configuration.rows || column < 0 || column >= this.configuration.columns) continue;
        const neighborIndex = row * this.configuration.columns + column;
        const reciprocal = OPPOSITE_DIRECTION[direction.bit];
        if (powered.has(neighborIndex) && (this.getMask(neighborIndex) & reciprocal) !== 0) {
          connections.add(`${index}:${direction.bit}`);
        }
      }
    }
    if (powered.has(destination.node) && (this.getMask(destination.node) & destination.direction) !== 0) {
      connections.add(`${destination.node}:${destination.direction}`);
    }
    return connections;
  }

  isComplete() {
    const { destination } = this.configuration;
    return (this.getMask(destination.node) & destination.direction) !== 0
      && this.getPoweredNodes().has(destination.node);
  }
}

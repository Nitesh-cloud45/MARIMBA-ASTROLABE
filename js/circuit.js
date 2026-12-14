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
    this.routes = configuration.routes ?? [{
      source: configuration.source,
      destination: configuration.destination,
    }];
    if (!this.routes.length || this.routes.some((route) => !route.source || !route.destination)) {
      throw new TypeError("Circuit configuration must define paired power sources and destinations.");
    }
    this.overloadCount = 0;
    this.reset();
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
    const before = this.getMetrics();
    this.rotations[index] = (this.rotations[index] + direction + 4) % 4;
    this.complete = this.isComplete();
    const after = this.getMetrics();

    if (this.complete) {
      this.instability = 0;
      this.lastAction = "complete";
    } else if (after.score > before.score) {
      this.instability = Math.max(0, this.instability - 8);
      this.lastAction = "stabilized";
    } else if (after.faults > before.faults) {
      this.instability = Math.min(100, this.instability + 6);
      this.lastAction = "misaligned";
    } else {
      this.instability = Math.min(100, this.instability + 3);
      this.lastAction = "misaligned";
    }

    if (this.instability >= 100) this.overload();
    return true;
  }

  addInstability(amount) {
    if (!Number.isFinite(amount) || amount <= 0 || this.complete) return false;
    this.instability = Math.min(100, this.instability + amount);
    this.lastAction = "misaligned";
    if (this.instability >= 100) {
      this.overload();
      return true;
    }
    return false;
  }

  reset() {
    this.rotations = this.configuration.nodes.map((node) => ((node.initialTurn % 4) + 4) % 4);
    this.instability = 0;
    this.complete = this.isComplete();
    this.lastAction = this.complete ? "complete" : "reset";
  }

  overload() {
    this.overloadCount += 1;
    this.rotations = this.configuration.nodes.map((node) => ((node.initialTurn % 4) + 4) % 4);
    this.instability = 0;
    this.complete = this.isComplete();
    this.lastAction = "overload";
  }

  getNeighbors(index) {
    const current = this.configuration.nodes[index];
    if (!current) return [];
    const mask = this.getMask(index);
    return DIRECTIONS.flatMap((direction) => {
      if ((mask & direction.bit) === 0) return [];
      const row = current.row + direction.row;
      const column = current.column + direction.column;
      if (row < 0 || row >= this.configuration.rows || column < 0 || column >= this.configuration.columns) return [];
      const neighborIndex = row * this.configuration.columns + column;
      if ((this.getMask(neighborIndex) & OPPOSITE_DIRECTION[direction.bit]) === 0) return [];
      return [{ index: neighborIndex, direction: direction.bit }];
    });
  }

  getRoutePath(route) {
    const { source, destination } = route;
    if ((this.getMask(source.node) & source.direction) === 0
      || (this.getMask(destination.node) & destination.direction) === 0) return null;

    const previous = new Map([[source.node, null]]);
    const queue = [source.node];
    while (queue.length > 0) {
      const current = queue.shift();
      if (current === destination.node) break;
      for (const neighbor of this.getNeighbors(current)) {
        if (previous.has(neighbor.index)) continue;
        previous.set(neighbor.index, current);
        queue.push(neighbor.index);
      }
    }
    if (!previous.has(destination.node)) return null;

    const path = [];
    for (let node = destination.node; node !== null; node = previous.get(node)) path.push(node);
    return path.reverse();
  }

  getPoweredNodes() {
    const powered = new Set();
    for (const route of this.routes) {
      if ((this.getMask(route.source.node) & route.source.direction) === 0) continue;
      const queue = [route.source.node];
      powered.add(route.source.node);
      while (queue.length > 0) {
        const current = queue.shift();
        for (const neighbor of this.getNeighbors(current)) {
          if (powered.has(neighbor.index)) continue;
          powered.add(neighbor.index);
          queue.push(neighbor.index);
        }
      }
    }
    return powered;
  }

  getPoweredConnections() {
    const powered = this.getPoweredNodes();
    const connections = new Set();
    for (const route of this.routes) {
      if (powered.has(route.source.node)
        && (this.getMask(route.source.node) & route.source.direction) !== 0) {
        connections.add(`${route.source.node}:${route.source.direction}`);
      }
      if (powered.has(route.destination.node)
        && (this.getMask(route.destination.node) & route.destination.direction) !== 0) {
        connections.add(`${route.destination.node}:${route.destination.direction}`);
      }
    }

    for (const index of powered) {
      for (const neighbor of this.getNeighbors(index)) {
        if (powered.has(neighbor.index)) connections.add(`${index}:${neighbor.direction}`);
      }
    }
    return connections;
  }

  getFlowDirections() {
    const directions = new Map();
    for (const route of this.routes) {
      const path = this.getRoutePath(route);
      if (!path) continue;
      directions.set(`${route.source.node}:${route.source.direction}`, "in");
      directions.set(`${route.destination.node}:${route.destination.direction}`, "out");
      for (let index = 0; index < path.length - 1; index += 1) {
        const fromIndex = path[index];
        const toIndex = path[index + 1];
        const from = this.configuration.nodes[fromIndex];
        const to = this.configuration.nodes[toIndex];
        const rowDelta = to.row - from.row;
        const columnDelta = to.column - from.column;
        const bit = rowDelta < 0 ? CIRCUIT_DIRECTIONS.UP
          : rowDelta > 0 ? CIRCUIT_DIRECTIONS.DOWN
            : columnDelta < 0 ? CIRCUIT_DIRECTIONS.LEFT : CIRCUIT_DIRECTIONS.RIGHT;
        directions.set(`${fromIndex}:${bit}`, "out");
        directions.set(`${toIndex}:${OPPOSITE_DIRECTION[bit]}`, "in");
      }
    }
    return directions;
  }

  getMetrics() {
    let matchedEdges = 0;
    let faults = 0;
    const nodes = this.configuration.nodes;
    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index];
      const mask = this.getMask(index);
      for (const direction of DIRECTIONS) {
        if ((mask & direction.bit) === 0) continue;
        const row = node.row + direction.row;
        const column = node.column + direction.column;
        if (row < 0 || row >= this.configuration.rows || column < 0 || column >= this.configuration.columns) {
          const configuredPort = this.routes.some((route) =>
            (route.source.node === index && route.source.direction === direction.bit)
            || (route.destination.node === index && route.destination.direction === direction.bit));
          if (!configuredPort) faults += 1;
          continue;
        }
        const neighborIndex = row * this.configuration.columns + column;
        if ((this.getMask(neighborIndex) & OPPOSITE_DIRECTION[direction.bit]) !== 0) {
          if (index < neighborIndex) matchedEdges += 1;
        } else {
          faults += 1;
        }
      }
    }
    const completeRoutes = this.routes.filter((route) => this.getRoutePath(route)).length;
    const validPorts = this.routes.reduce((count, route) => count
      + Number((this.getMask(route.source.node) & route.source.direction) !== 0)
      + Number((this.getMask(route.destination.node) & route.destination.direction) !== 0), 0);
    return {
      matchedEdges,
      faults,
      completeRoutes,
      score: matchedEdges * 2 + completeRoutes * 6 + validPorts,
    };
  }

  isComplete() {
    return this.routes.every((route) => this.getRoutePath(route) !== null)
      && this.getMetrics().faults === 0;
  }
}

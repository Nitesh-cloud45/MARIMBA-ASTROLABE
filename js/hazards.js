import { circleIntersectsRect } from "./collision.js";

export class CrumblingFloor {
  constructor(configuration) {
    if (!configuration || !Array.isArray(configuration.tiles) || configuration.tiles.length === 0) {
      throw new TypeError("A crumbling floor requires at least one configured tile.");
    }
    this.configuration = configuration;
    this.reset();
  }

  reset() {
    this.tiles = this.configuration.tiles.map((tile) => ({
      ...tile,
      state: "stable",
      remaining: this.configuration.collapseSeconds ?? 2,
    }));
  }

  update(deltaTime, player) {
    const events = [];
    for (const tile of this.tiles) {
      const occupied = circleIntersectsRect(player, tile);
      if (tile.state === "collapsed") {
        if (occupied) events.push({ type: "fall", tile });
        continue;
      }

      if (occupied && tile.state === "stable") {
        tile.state = "warning";
        tile.remaining = this.configuration.collapseSeconds ?? 2;
        events.push({ type: "warning", tile });
      }

      if (tile.state === "warning") {
        tile.remaining = Math.max(0, tile.remaining - deltaTime);
      }

      if (tile.state === "warning" && tile.remaining <= 0) {
        tile.state = "collapsed";
        events.push({ type: "collapse", tile });
        if (occupied) events.push({ type: "fall", tile });
      }
    }
    return events;
  }
}

export class AcousticDampenerField {
  constructor(configuration) {
    this.configuration = configuration;
    this.elapsed = 0;
  }

  update(deltaTime) {
    this.elapsed += deltaTime;
  }

  getMarkers() {
    const { count, speed, phase, beatPeriod, activeWindow, warningWindow, beatOffset } = this.configuration;
    return Array.from({ length: count }, (_, index) => {
      const beat = ((this.elapsed + index * beatOffset) % beatPeriod + beatPeriod) % beatPeriod;
      const state = beat < activeWindow
        ? "active"
        : beat < activeWindow + warningWindow ? "warning" : "clear";
      const angle = Math.atan2(
        Math.sin(this.elapsed * speed + index * phase),
        Math.cos(this.elapsed * speed + index * phase),
      );
      return { index, angle, state };
    });
  }

  isActive() {
    return this.getMarkers().some((marker) => marker.state === "active");
  }

  isActiveAtAngle(angle, tolerance = 0.13) {
    return this.getMarkers().some((marker) => marker.state === "active"
      && Math.abs(Math.atan2(Math.sin(marker.angle - angle), Math.cos(marker.angle - angle))) < tolerance);
  }

  getBeatState() {
    const states = this.getMarkers().map((marker) => marker.state);
    if (states.includes("active")) return "OFF-BEAT · WAIT";
    if (states.includes("warning")) return "DAMPENER APPROACHING";
    return "DAMPENER · CLEAR";
  }
}
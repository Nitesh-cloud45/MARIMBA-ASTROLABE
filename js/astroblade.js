import { CONFIG } from "./config.js";

const STAR_BEARINGS = Object.freeze([
  Object.freeze({ name: "SIRIUS", angle: -2.35 }),
  Object.freeze({ name: "VEGA", angle: -0.25 }),
  Object.freeze({ name: "DENEB", angle: 1.84 }),
]);

export function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export class Astroblade {
  constructor() {
    this.center = CONFIG.ASTROLABE_CENTER;
    this.rings = {
      outer: { angle: -0.72, target: 0.48, radius: CONFIG.OUTER_RING_RADIUS },
      inner: { angle: 0.88, target: -0.68, radius: CONFIG.INNER_RING_RADIUS },
    };
    this.selectedRing = "outer";
    this.bearingIndex = 0;
    this.bearingError = "";
    this.winPulse = 0;
  }

  selectRing(ring) {
    if (ring === "outer" || ring === "inner") {
      this.selectedRing = ring;
    }
  }

  rotate(ring, delta) {
    const target = this.rings[ring];
    if (!target || !Number.isFinite(delta)) return false;
    target.angle = normalizeAngle(target.angle + delta);
    this.bearingError = "";
    return true;
  }

  ringAligned(ring) {
    return Math.abs(normalizeAngle(this.rings[ring].angle - this.rings[ring].target)) <= CONFIG.RING_TOLERANCE;
  }

  getAlignmentProgress(ring) {
    const error = Math.abs(normalizeAngle(this.rings[ring].angle - this.rings[ring].target));
    return Math.round(Math.max(0, 100 * (1 - error / Math.PI)));
  }

  getAllRingsAligned() {
    return this.ringAligned("outer") && this.ringAligned("inner");
  }

  getBearingPoints() {
    const radius = CONFIG.OUTER_RING_RADIUS + 42;
    return STAR_BEARINGS.map((star, index) => ({
      ...star,
      index,
      x: this.center.x + Math.cos(star.angle) * radius,
      y: this.center.y + Math.sin(star.angle) * radius,
    }));
  }

  clickBearing(index) {
    if (!this.getAllRingsAligned()) {
      this.bearingError = "ALIGN BOTH RINGS FIRST";
      return { accepted: false, complete: false };
    }

    if (index !== this.bearingIndex) {
      this.bearingIndex = 0;
      this.bearingError = "BEARING ORDER RESET · START WITH SIRIUS";
      return { accepted: false, complete: false, reset: true };
    }

    this.bearingIndex += 1;
    this.bearingError = "";
    return { accepted: true, complete: this.bearingIndex === STAR_BEARINGS.length };
  }

  reset() {
    this.rings.outer.angle = -0.72;
    this.rings.inner.angle = 0.88;
    this.selectedRing = "outer";
    this.bearingIndex = 0;
    this.bearingError = "";
    this.winPulse = 0;
  }

  update(deltaTime) {
    this.winPulse = Math.max(0, this.winPulse - deltaTime);
  }
}

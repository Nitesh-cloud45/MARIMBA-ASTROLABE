import { CONFIG } from "./config.js";

const STAR_BEARINGS = Object.freeze([
  Object.freeze({ name: "SIRIUS", angle: -2.35, outerFactor: 1, innerFactor: 0.55 }),
  Object.freeze({ name: "VEGA", angle: -0.25, outerFactor: -0.65, innerFactor: 1 }),
  Object.freeze({ name: "DENEB", angle: 1.84, outerFactor: 0.5, innerFactor: -1 }),
]);

export function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export class Astroblade {
  constructor() {
    this.center = CONFIG.ASTROLABE_CENTER;
    this.rings = {
      outer: { angle: -0.72, renderAngle: -0.72, target: 0.48, radius: CONFIG.OUTER_RING_RADIUS },
      inner: { angle: 0.88, renderAngle: 0.88, target: -0.68, radius: CONFIG.INNER_RING_RADIUS },
    };
    this.selectedRing = "outer";
    this.selectedPitch = 3;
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

  rotateSelectedByPitch(direction) {
    const degrees = CONFIG.MALLET_PITCHES[this.selectedPitch].stepDegrees;
    return this.rotate(this.selectedRing, direction * degrees * Math.PI / 180);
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
    return STAR_BEARINGS.map((star, index) => {
      const actualBearing = this.getActualBearing(index);
      return {
        ...star,
        index,
        x: this.center.x + Math.cos(star.angle) * radius,
        y: this.center.y + Math.sin(star.angle) * radius,
        actualX: this.center.x + Math.cos(actualBearing) * radius,
        actualY: this.center.y + Math.sin(actualBearing) * radius,
        actualBearing,
        error: normalizeAngle(actualBearing - star.angle),
      };
    });
  }

  getActualBearing(index) {
    const star = STAR_BEARINGS[index];
    if (!star) return null;
    const outerOffset = normalizeAngle(this.rings.outer.angle - this.rings.outer.target);
    const innerOffset = normalizeAngle(this.rings.inner.angle - this.rings.inner.target);
    return normalizeAngle(star.angle + outerOffset * star.outerFactor + innerOffset * star.innerFactor);
  }

  bearingAligned(index) {
    const actual = this.getActualBearing(index);
    const target = STAR_BEARINGS[index]?.angle;
    return target !== undefined
      && Math.abs(normalizeAngle(actual - target)) <= CONFIG.BEARING_TOLERANCE;
  }

  clickBearing(index) {
    if (!this.getAllRingsAligned()) {
      this.bearingError = "ALIGN BOTH RINGS BEFORE SIGHTING";
      return { accepted: false, complete: false, misaligned: true };
    }

    if (index !== this.bearingIndex) {
      this.bearingIndex = 0;
      this.bearingError = "BEARING ORDER RESET · START WITH SIRIUS";
      return { accepted: false, complete: false, reset: true };
    }

    if (!this.bearingAligned(index)) {
      const point = this.getBearingPoints()[index];
      const error = Math.round(Math.abs(point.error) * 180 / Math.PI);
      this.bearingError = `${point.name} OFF BEARING · ${error}° ERROR`;
      return { accepted: false, complete: false, misaligned: true };
    }

    this.bearingIndex += 1;
    this.bearingError = "";
    return { accepted: true, complete: this.bearingIndex === STAR_BEARINGS.length };
  }

  revalidateBearings() {
    for (let index = 0; index < this.bearingIndex; index += 1) {
      if (!this.bearingAligned(index)) {
        const name = STAR_BEARINGS[index].name;
        this.bearingIndex = index;
        this.bearingError = `${name} BEARING DRIFTED · RETRACE`;
        return false;
      }
    }
    return true;
  }

  reset() {
    this.rings.outer.angle = -0.72;
    this.rings.outer.renderAngle = -0.72;
    this.rings.inner.angle = 0.88;
    this.rings.inner.renderAngle = 0.88;
    this.selectedRing = "outer";
    this.selectedPitch = 3;
    this.bearingIndex = 0;
    this.bearingError = "";
    this.winPulse = 0;
  }

  update(deltaTime) {
    this.winPulse = Math.max(0, this.winPulse - deltaTime);
    const easing = 1 - Math.exp(-16 * deltaTime);
    for (const ring of Object.values(this.rings)) {
      ring.renderAngle = normalizeAngle(ring.renderAngle + normalizeAngle(ring.angle - ring.renderAngle) * easing);
    }
  }
}

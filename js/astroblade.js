import { CONFIG } from "./config.js";

export function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export class Astroblade {
  constructor(stage) {
    this.center = CONFIG.ASTROLABE_CENTER;
    this.rings = {};
    this.selectedRing = "outer";
    this.selectedPitch = 3;
    this.bearingIndex = 0;
    this.bearingError = "";
    this.bearingFeedback = null;
    this.winPulse = 0;
    this.setStage(stage);
  }

  setStage(stage) {
    if (!stage || !stage.rings || !Array.isArray(stage.stars) || stage.stars.length === 0) {
      throw new TypeError("Astrolabe stage requires ring targets and star bearings.");
    }
    this.stage = stage;
    this.rings = {
      outer: { angle: stage.rings.outer.start, renderAngle: stage.rings.outer.start, target: stage.rings.outer.target, radius: CONFIG.OUTER_RING_RADIUS, alignmentPulse: 0 },
      inner: { angle: stage.rings.inner.start, renderAngle: stage.rings.inner.start, target: stage.rings.inner.target, radius: CONFIG.INNER_RING_RADIUS, alignmentPulse: 0 },
    };
    this.selectedRing = stage.firstRing;
    this.bearingIndex = 0;
    this.bearingError = "";
    this.bearingFeedback = null;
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
    return this.stage.stars.map((star, index) => {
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
    const star = this.stage.stars[index];
    if (!star) return null;
    const outerOffset = normalizeAngle(this.rings.outer.angle - this.rings.outer.target);
    const innerOffset = normalizeAngle(this.rings.inner.angle - this.rings.inner.target);
    return normalizeAngle(star.angle + outerOffset * star.outerFactor + innerOffset * star.innerFactor);
  }

  bearingAligned(index) {
    const actual = this.getActualBearing(index);
    const target = this.stage.stars[index]?.angle;
    return target !== undefined
      && Math.abs(normalizeAngle(actual - target)) <= CONFIG.BEARING_TOLERANCE;
  }

  clickBearing(index) {
    if (!this.getAllRingsAligned()) {
      this.bearingError = "ALIGN BOTH RINGS BEFORE SIGHTING";
      this.bearingFeedback = { index, kind: "error", remaining: 0.75 };
      return { accepted: false, complete: false, misaligned: true };
    }

    if (index !== this.bearingIndex) {
      this.bearingIndex = 0;
      this.bearingError = "BEARING ORDER RESET · START WITH SIRIUS";
      this.bearingFeedback = { index, kind: "error", remaining: 0.75 };
      return { accepted: false, complete: false, reset: true };
    }

    if (!this.bearingAligned(index)) {
      const point = this.getBearingPoints()[index];
      const error = Math.round(Math.abs(point.error) * 180 / Math.PI);
      this.bearingError = `${point.name} OFF BEARING · ${error}° ERROR`;
      this.bearingFeedback = { index, kind: "error", remaining: 0.75 };
      return { accepted: false, complete: false, misaligned: true };
    }

    this.bearingIndex += 1;
    this.bearingError = "";
    this.bearingFeedback = { index, kind: "success", remaining: 0.9 };
    return { accepted: true, complete: this.bearingIndex === this.stage.stars.length };
  }

  revalidateBearings() {
    for (let index = 0; index < this.bearingIndex; index += 1) {
      if (!this.bearingAligned(index)) {
        const name = this.stage.stars[index].name;
        this.bearingIndex = index;
        this.bearingError = `${name} BEARING DRIFTED · RETRACE`;
        return false;
      }
    }
    return true;
  }

  reset(stage = this.stage) {
    this.setStage(stage);
    this.selectedPitch = 3;
  }

  update(deltaTime) {
    this.winPulse = Math.max(0, this.winPulse - deltaTime);
    if (this.bearingFeedback) {
      this.bearingFeedback.remaining = Math.max(0, this.bearingFeedback.remaining - deltaTime);
      if (this.bearingFeedback.remaining === 0) this.bearingFeedback = null;
    }
    const easing = 1 - Math.exp(-16 * deltaTime);
    for (const ring of Object.values(this.rings)) {
      ring.renderAngle = normalizeAngle(ring.renderAngle + normalizeAngle(ring.angle - ring.renderAngle) * easing);
      ring.alignmentPulse = Math.max(0, ring.alignmentPulse - deltaTime);
    }
  }
}

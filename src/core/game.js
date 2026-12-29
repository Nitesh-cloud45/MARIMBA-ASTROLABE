import { STAGES } from "../levels/stages.js";
import {
  CRUMBLE_DURATION,
  createTile,
  createPlayer,
  createAstrolabeNode,
  createDampener,
} from "../entities/index.js";
const PLAYER_SPEED = 235;
const TILE_SIZE = 68;
const GRID_OFFSET_X = 98;
const GRID_OFFSET_Y = 148;

export class Game {
  constructor(canvas, sound, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.sound = sound;
    this.cb = callbacks;

    this.width = canvas.width;
    this.height = canvas.height;

    this.mode = "title"; // title | playing | stage_clear | victory | gameover
    this.stageIndex = 0;
    this.stage = null;

    this.keys = new Set();
    this.tiles = [];
    this.nodes = [];
    this.dampeners = [];
    this.particles = [];
    this.stars = this._createStars(90);
    this.hoveredNode = null;

    this.player = { x: 0, y: 0, radius: 16, hitFlash: 0, malletSwing: 0 };
    this.dawnRemaining = 60;
    this.elapsed = 0;
    this.beatAccum = 0;
    this.beatIndex = 0;
    this.offBeatActive = false;
    this.offBeatTimer = 0;
    this.shake = 0;
  }

  _createStars(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * this.width,
        y: Math.random() * 145,
        r: 0.8 + Math.random() * 1.8,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }

  loadStage(index) {
    this.stageIndex = index;
    this.stage = STAGES[index];
    this.mode = "playing";
    this.dawnRemaining = this.stage.dawnSeconds;
    this.elapsed = 0;
    this.beatAccum = 0;
    this.beatIndex = 0;
    this.offBeatActive = false;
    this.offBeatTimer = 0;
    this.shake = 0;
    this.particles = [];

    // Build tile grid
    this.tiles = [];
    let spawnX = this.width / 2;
    let spawnY = this.height / 2;

    for (let r = 0; r < this.stage.grid.length; r++) {
      const rowStr = this.stage.grid[r];
      const rowArr = [];
      for (let c = 0; c < rowStr.length; c++) {
        const ch = rowStr[c];
        const x = GRID_OFFSET_X + c * TILE_SIZE;
        const y = GRID_OFFSET_Y + r * TILE_SIZE;
        if (ch === "S") {
          spawnX = x + TILE_SIZE / 2;
          spawnY = y + TILE_SIZE / 2;
        }
        rowArr.push(createTile(r, c, x, y, ch));
      }
      this.tiles.push(rowArr);
    }

    this.player = createPlayer(spawnX, spawnY);
    this.stabilizerCharges = this.stage.stabilizerCharges || 2;
    this.stabilizerTimer = 0;
    this.finalRingActive = false;
    this.finalRingRemaining = this.stage.finalRingSeconds || 30;
    this.score = 0;

    // Build reference stars & astrolabe nodes with accurate astronomical bearing calculations
    this.refStars = (this.stage.referenceStars || [
      { id: "primary", name: "Polaris", col: this.stage.starPosition.col, row: this.stage.starPosition.row, color: "#fff1b8" },
    ]).map((s) => ({
      ...s,
      x: GRID_OFFSET_X + s.col * TILE_SIZE,
      y: GRID_OFFSET_Y + s.row * TILE_SIZE,
    }));

    this.nodes = this.stage.nodes.map((n, idx) => {
      const nx = GRID_OFFSET_X + n.col * TILE_SIZE + TILE_SIZE / 2;
      const ny = GRID_OFFSET_Y + n.row * TILE_SIZE + TILE_SIZE / 2;
      const refStar = this.refStars[idx % this.refStars.length];
      const targetAngle = Math.atan2(refStar.y - ny, refStar.x - nx);
      const step = (Math.PI * 2) / (n.requiredHits * 2);
      const initialAngle = targetAngle + n.requiredHits * step;
      return {
        ...createAstrolabeNode(n, nx, ny),
        refStar,
        targetAngle,
        angle: initialAngle,
        displayAngle: initialAngle,
        stepAngle: step,
        bearingErrorDeg: this._bearingErrorDeg(initialAngle, targetAngle),
      };
    });

    // Build dampeners
    this.dampeners = this.stage.dampeners.map((d) =>
      createDampener(
        d,
        GRID_OFFSET_X + d.col * TILE_SIZE + TILE_SIZE / 2,
        GRID_OFFSET_Y + d.row * TILE_SIZE + TILE_SIZE / 2
      )
    );

    this.cb.onHudUpdate(this._hudState());
  }

  startFirstStage() {
    this.loadStage(0);
  }

  nextStage() {
    if (this.stageIndex + 1 < STAGES.length) {
      this.loadStage(this.stageIndex + 1);
    } else {
      this.mode = "victory";
      this.cb.onVictory();
    }
  }

  retryStage() {
    this.loadStage(this.stageIndex);
  }

  handleKeyDown(code) {
    this.keys.add(code);
    if (code === "KeyR" && (this.mode === "playing" || this.mode === "gameover")) {
      this.retryStage();
      return;
    }
    if (code === "KeyM") {
      this.sound.toggleMute();
      return;
    }
    if ((code === "Space" || code === "KeyE") && this.mode === "playing") {
      this.strikeMallet();
      return;
    }
    if ((code === "ShiftLeft" || code === "ShiftRight") && this.mode === "playing") {
      this.activateStabilizer();
      return;
    }
    const pitchMap = { Digit1: "C4", Digit2: "E4", Digit3: "G4", Digit4: "C5" };
    if (pitchMap[code] && this.mode === "playing") {
      this.triggerPitch(pitchMap[code]);
    }
  }

  handlePointerMove(canvasX, canvasY) {
    if (this.mode !== "playing") {
      this.hoveredNode = null;
      return;
    }
    this.hoveredNode = this.nodes.find(
      (n) => Math.hypot(canvasX - n.x, canvasY - n.y) <= 34
    ) || null;
  }

  handlePointerClick(canvasX, canvasY) {
    if (this.mode !== "playing") return;
    const node = this.nodes.find(
      (n) => Math.hypot(canvasX - n.x, canvasY - n.y) <= 36
    );
    if (node) {
      this.rotateNode(node);
    }
  }

  triggerPitch(noteLabel) {
    const freqMap = { C4: 261.63, E4: 329.63, G4: 392.0, C5: 523.25 };
    const freq = freqMap[noteLabel] || 261.63;
    if (this.cb.onPitchPlayed) this.cb.onPitchPlayed(noteLabel);
    const matchingNode = this.nodes.find((n) => n.label === noteLabel && !n.locked);
    if (matchingNode) {
      this.rotateNode(matchingNode);
    } else {
      this.sound.playMarimba(freq, 0.2 * this.sound.masterVolume);
    }
  }

  activateStabilizer() {
    if (this.stabilizerCharges <= 0 || this.stabilizerTimer > 0) return;
    this.stabilizerCharges -= 1;
    this.stabilizerTimer = 2.5;
    this.sound.playMarimba(440, 0.2 * this.sound.masterVolume);
    this._spawnParticles(this.player.x, this.player.y, "#4ad7c4", 18);
  }

  _bearingErrorDeg(angle, target) {
    let diff = Math.abs((angle - target) * (180 / Math.PI)) % 360;
    if (diff > 180) diff = 360 - diff;
    return Math.round(diff);
  }

  rotateNode(node) {
    if (!node || node.locked) return;
    const dampened = this.stabilizerTimer <= 0 && this.dampeners.some((d) => {
      if (!d.active) return false;
      const dist = Math.hypot(this.player.x - d.x, this.player.y - d.y);
      return dist <= this.stage.dampenerRadius + this.player.radius;
    });

    if (dampened) {
      this.sound.playDampenerThud();
      this.player.hitFlash = 0.45;
      this.shake = 10;
      this._spawnParticles(node.x, node.y, "#e04f5f", 14);
      node.hits = Math.max(0, node.hits - 1);
      node.angle = node.targetAngle + (node.requiredHits - node.hits) * node.stepAngle;
      return;
    }

    node.hits += 1;
    node.angle = node.targetAngle + (node.requiredHits - node.hits) * node.stepAngle;
    node.bearingErrorDeg = this._bearingErrorDeg(node.angle, node.targetAngle);
    node.ringPulse = 1.0;
    const pitchStep = 1 + (node.hits - 1) * 0.08;
    this.sound.playMarimba(node.pitchFreq * pitchStep, 0.24 * this.sound.masterVolume);
    if (this.cb.onPitchPlayed) this.cb.onPitchPlayed(node.label);
    this._spawnParticles(node.x, node.y, "#e2b857", 10);

    if (node.hits >= node.requiredHits) {
      node.angle = node.targetAngle;
      node.bearingErrorDeg = 0;
      node.locked = true;
      this.sound.playNodeLock();
      this._spawnParticles(node.x, node.y, "#4ad7c4", 24);
      this.shake = 5;

      // Phase 11: Start final-ring countdown on first aligned ring
      if (!this.finalRingActive) {
        this.finalRingActive = true;
        this.finalRingRemaining = this.stage.finalRingSeconds || 30;
      }

      if (this.nodes.every((n) => n.locked)) {
        this.score = Math.round(
          this.dawnRemaining * 10 +
          this.finalRingRemaining * 15 +
          this.stabilizerCharges * 100
        );
        this.sound.playStageClear();
        if (this.stageIndex + 1 < STAGES.length) {
          this.mode = "stage_clear";
          this.cb.onStageClear(this.stage, this.score);
        } else {
          this.mode = "victory";
          this.cb.onVictory(this.score);
        }
      }
    }
  }

  handleKeyUp(code) {
    this.keys.delete(code);
  }

  strikeMallet() {
    this.player.malletSwing = 0.25;
    const node = this._nearestNode(105);
    if (node && !node.locked) {
      this.rotateNode(node);
    } else {
      this.sound.playMarimba(196, 0.08 * this.sound.masterVolume);
    }
  }

  _nearestNode(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const n of this.nodes) {
      const d = Math.hypot(this.player.x - n.x, this.player.y - n.y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  _spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        color,
        r: 2 + Math.random() * 3,
      });
    }
  }

  _tileAt(x, y) {
    const col = Math.floor((x - GRID_OFFSET_X) / TILE_SIZE);
    const row = Math.floor((y - GRID_OFFSET_Y) / TILE_SIZE);
    if (row < 0 || row >= this.tiles.length || col < 0 || col >= this.tiles[0].length) {
      return null;
    }
    return this.tiles[row][col];
  }

  _hudState() {
    const lockedCount = this.nodes.filter((n) => n.locked).length;
    return {
      stageNum: this.stageIndex + 1,
      stageTotal: STAGES.length,
      stageName: this.stage ? this.stage.name : "",
      lockedCount,
      nodeTotal: this.nodes.length,
      dawnRemaining: Math.max(0, this.dawnRemaining),
      dawnTotal: this.stage ? this.stage.dawnSeconds : 60,
      offBeatActive: this.offBeatActive,
    };
  }

  update(dt) {
    this.elapsed += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);

    // Update particles even outside active play
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.mode !== "playing") return;

    // Dawn countdown
    this.dawnRemaining -= dt;
    if (this.dawnRemaining <= 0) {
      this.dawnRemaining = 0;
      this.mode = "gameover";
      this.cb.onGameOver("Dawn Broke", "The horizon brightened before every star bearing could lock.");
      return;
    }

    // Phase 11: Final ring countdown after first alignment
    if (this.finalRingActive) {
      this.finalRingRemaining -= dt;
      if (this.finalRingRemaining <= 0) {
        this.finalRingRemaining = 0;
        this.mode = "gameover";
        this.cb.onGameOver("Final Ring Expired", "The remaining astrolabe rings lost resonance before locking.");
        return;
      }
    }

    // Beat / off-beat acoustic dampener timing
    const beatPeriod = 60 / this.stage.bpm;
    this.beatAccum += dt;
    if (this.beatAccum >= beatPeriod / 2) {
      this.beatAccum -= beatPeriod / 2;
      this.beatIndex += 1;
      const isOffBeat = this.beatIndex % 2 === 1;
      this.sound.playBeatTick(isOffBeat);
      if (isOffBeat) {
        this.offBeatActive = true;
        this.offBeatTimer = beatPeriod * 0.42;
      }
    }

    if (this.offBeatTimer > 0) {
      this.offBeatTimer -= dt;
      if (this.offBeatTimer <= 0) {
        this.offBeatActive = false;
      }
    }

    // Update dampeners pulse
    for (const d of this.dampeners) {
      const phase = ((this.elapsed / beatPeriod) + d.phaseOffset) % 1;
      d.active = this.offBeatActive && phase > 0.35;
      d.pulse = d.active ? 1.0 : Math.max(0, d.pulse - dt * 3.5);
    }

    // Node ring animations & smooth snapping rotation
    for (const n of this.nodes) {
      if (n.ringPulse > 0) n.ringPulse = Math.max(0, n.ringPulse - dt * 2.5);
      if (typeof n.displayAngle === "number" && typeof n.angle === "number") {
        n.displayAngle += (n.angle - n.displayAngle) * Math.min(1, dt * 10);
      }
    }

    // Player movement
    let dx = 0;
    let dy = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) dy -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) dy += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) dx -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      const nextX = this.player.x + dx * PLAYER_SPEED * dt;
      const nextY = this.player.y + dy * PLAYER_SPEED * dt;

      const tNext = this._tileAt(nextX, nextY);
      if (tNext && tNext.type !== "void") {
        this.player.x = nextX;
        this.player.y = nextY;
      }
    }

    if (this.player.hitFlash > 0) this.player.hitFlash = Math.max(0, this.player.hitFlash - dt);
    if (this.player.malletSwing > 0) this.player.malletSwing = Math.max(0, this.player.malletSwing - dt);
    if (this.stabilizerTimer > 0) this.stabilizerTimer = Math.max(0, this.stabilizerTimer - dt);

    // Trigger unstable tile crumble timers (slowed 50% while stabilized)
    const crumbleRate = this.stabilizerTimer > 0 ? 0.5 : 1.0;
    const currentTile = this._tileAt(this.player.x, this.player.y);
    if (currentTile && currentTile.type === "unstable" && !currentTile.collapsed) {
      currentTile.stepped = true;
    }

    for (const row of this.tiles) {
      for (const tile of row) {
        if (tile.type === "unstable" && tile.stepped && !tile.collapsed) {
          tile.crumbleTimer -= dt * crumbleRate;
          if (tile.crumbleTimer <= 0) {
            tile.crumbleTimer = 0;
            tile.collapsed = true;
            tile.collapseAnim = 1.0;
            this.sound.playCrumble();
            this._spawnParticles(
              tile.x + TILE_SIZE / 2,
              tile.y + TILE_SIZE / 2,
              "#c96f4b",
              16
            );
          }
        } else if (tile.collapsed && tile.collapseAnim > 0) {
          tile.collapseAnim = Math.max(0, tile.collapseAnim - dt * 2.5);
        }
      }
    }

    // Check if player is standing on a collapsed tile
    if (currentTile && currentTile.collapsed) {
      this.sound.playFall();
      this.mode = "gameover";
      this.cb.onGameOver("Floor Crumbled", "An unstable terracotta tile gave way beneath your feet.");
      return;
    }

    this.cb.onHudUpdate(this._hudState());
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shake > 0) {
      const sx = (Math.random() - 0.5) * this.shake;
      const sy = (Math.random() - 0.5) * this.shake;
      ctx.translate(sx, sy);
    }

    // Deep midnight-blue celestial sky shifting subtly warmer as dawn nears
    const dawnProgress = this.stage
      ? 1 - Math.max(0, this.dawnRemaining) / this.stage.dawnSeconds
      : 0;
    const sky = ctx.createLinearGradient(0, 0, 0, this.height);
    sky.addColorStop(0, dawnProgress > 0.7 ? "#1d1a3b" : "#070b1a");
    sky.addColorStop(0.24, dawnProgress > 0.7 ? "#4a2c4a" : "#0f1938");
    sky.addColorStop(0.55, "#101b36");
    sky.addColorStop(1, "#060a14");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle cyan/gold nebula glow near the zenith
    const nebula = ctx.createRadialGradient(this.width * 0.5, 95, 20, this.width * 0.5, 95, 360);
    nebula.addColorStop(0, "rgba(74, 215, 196, 0.14)");
    nebula.addColorStop(0.5, "rgba(226, 184, 87, 0.06)");
    nebula.addColorStop(1, "rgba(7, 11, 26, 0)");
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, this.width, 320);

    // Crescent moon
    this._drawMoon(ctx, 130, 82, 22);

    // Constellation lines
    ctx.save();
    ctx.strokeStyle = "rgba(170, 220, 240, 0.16)";
    ctx.lineWidth = 1;
    const cons = [
      [[190, 62], [238, 48], [286, 74], [332, 52]],
      [[660, 58], [712, 42], [764, 68], [820, 50], [858, 86]],
    ];
    for (const poly of cons) {
      ctx.beginPath();
      poly.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      for (const [x, y] of poly) {
        ctx.fillStyle = "rgba(255, 244, 214, 0.7)";
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Twinkling stars
    for (const s of this.stars) {
      const alpha = (0.35 + 0.55 * Math.sin(this.elapsed * 1.8 + s.twinkle)) * (1 - dawnProgress * 0.65);
      ctx.fillStyle = `rgba(255, 244, 214, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ancient stepped stone amphitheater tiers & architectural rings
    this._drawAmphitheaterArchitecture(ctx);

    if (this.stage) {
      // Multiple celestial reference stars for triangulation
      if (this.refStars) {
        for (const s of this.refStars) {
          this._drawStarTarget(ctx, s.x, s.y, s.name, s.color);
        }
      }

      // Tiles (carved stone platforms)
      for (const row of this.tiles) {
        for (const tile of row) {
          this._drawTile(ctx, tile);
        }
      }

      // Sightline rays (unlocked) and glowing triangulation beams (locked) to each node's reference star
      for (const n of this.nodes) {
        const rs = n.refStar || { x: starX, y: starY };
        if (n.locked) {
          ctx.save();
          ctx.strokeStyle = "rgba(74, 215, 196, 0.85)";
          ctx.lineWidth = 4;
          ctx.shadowColor = "#4ad7c4";
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(rs.x, rs.y);
          ctx.stroke();

          ctx.strokeStyle = "#f9efc7";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(rs.x, rs.y);
          ctx.stroke();
          ctx.restore();
        } else if (typeof n.displayAngle === "number") {
          ctx.save();
          ctx.strokeStyle = "rgba(226, 184, 87, 0.28)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 8]);
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(n.x + Math.cos(n.displayAngle) * 210, n.y + Math.sin(n.displayAngle) * 210);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // Off-beat acoustic dampener rings
      for (const d of this.dampeners) {
        this._drawDampener(ctx, d);
      }

      // Detailed astrolabe nodes
      for (const n of this.nodes) {
        this._drawNode(ctx, n);
      }

      // Player
      this._drawPlayer(ctx);
    }

    // Particles
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  _drawMoon(ctx, x, y, r) {
    ctx.save();
    ctx.shadowColor = "#f7e3a1";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#f7e6b2";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#0b132b";
    ctx.beginPath();
    ctx.arc(x + 9, y - 5, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawAmphitheaterArchitecture(ctx) {
    const cx = this.width / 2;
    const cy = 365;

    // Stepped stone tiers
    const tiers = [
      { rx: 520, ry: 270, fill: "#0c1328", stroke: "rgba(182, 134, 72, 0.22)" },
      { rx: 460, ry: 238, fill: "#101a35", stroke: "rgba(226, 184, 87, 0.22)" },
      { rx: 405, ry: 208, fill: "#132040", stroke: "rgba(74, 215, 196, 0.14)" },
    ];
    for (const t of tiers) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, t.rx, t.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = t.fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = t.stroke;
      ctx.stroke();
      ctx.restore();
    }

    // Subtle astrolabe meridian engraving beneath the stage
    ctx.save();
    ctx.strokeStyle = "rgba(226, 184, 87, 0.08)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 75);
      ctx.lineTo(cx + Math.cos(a) * 440, cy + Math.sin(a) * 225);
      ctx.stroke();
    }
    ctx.restore();

    // Fluted classical pillars framing the amphitheater
    const pillars = [
      { x: 54, y: 155, w: 30, h: 360 },
      { x: 876, y: 155, w: 30, h: 360 },
      { x: 112, y: 120, w: 22, h: 170 },
      { x: 826, y: 120, w: 22, h: 170 },
    ];
    for (const pl of pillars) {
      this._drawPillar(ctx, pl.x, pl.y, pl.w, pl.h);
    }
  }

  _drawPillar(ctx, x, y, w, h) {
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, "#1d2642");
    grad.addColorStop(0.35, "#3a4668");
    grad.addColorStop(0.7, "#242f4f");
    grad.addColorStop(1, "#12182d");

    // Shaft
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Fluting lines
    ctx.strokeStyle = "rgba(7, 11, 24, 0.45)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const fx = x + (w * i) / 4;
      ctx.beginPath();
      ctx.moveTo(fx, y + 8);
      ctx.lineTo(fx, y + h - 8);
      ctx.stroke();
    }

    // Bronze/Gold Capital & Base
    ctx.fillStyle = "#b58545";
    ctx.fillRect(x - 6, y - 10, w + 12, 10);
    ctx.fillStyle = "#e2b857";
    ctx.fillRect(x - 8, y - 14, w + 16, 4);

    ctx.fillStyle = "#8c6535";
    ctx.fillRect(x - 6, y + h, w + 12, 10);
    ctx.restore();
  }

  _drawStarTarget(ctx, x, y, name = "", color = "#fff1b8") {
    ctx.save();
    ctx.translate(x, y);

    // Outer rotating celestial compass ring
    ctx.strokeStyle = "rgba(226, 184, 87, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 16 : 6;
      const a = (i * Math.PI) / 4 + this.elapsed * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    if (name) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(248, 229, 167, 0.9)";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(name.toUpperCase(), 0, 32);
    }
    ctx.restore();
  }

  _drawTile(ctx, tile) {
    if (tile.type === "void") return;
    if (tile.collapsed) {
      if (tile.collapseAnim > 0) {
        ctx.save();
        ctx.globalAlpha = tile.collapseAnim * 0.6;
        const cx = tile.x + TILE_SIZE / 2;
        const cy = tile.y + TILE_SIZE / 2;
        const sz = (TILE_SIZE - 8) * tile.collapseAnim;
        ctx.fillStyle = "#5c261f";
        ctx.beginPath();
        ctx.roundRect(cx - sz / 2, cy - sz / 2, sz, sz, 6);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    const pad = 4;
    const x = tile.x + pad;
    const y = tile.y + pad;
    const s = TILE_SIZE - pad * 2;

    ctx.save();

    if (tile.type === "solid") {
      // Carved stone plinth depth shadow
      ctx.fillStyle = "#0e152b";
      ctx.beginPath();
      ctx.roundRect(x, y + 5, s, s, 8);
      ctx.fill();

      // Midnight marble top
      const g = ctx.createLinearGradient(x, y, x, y + s);
      g.addColorStop(0, "#243056");
      g.addColorStop(1, "#182140");
      ctx.fillStyle = g;
      ctx.strokeStyle = "rgba(226, 184, 87, 0.32)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y, s, s, 8);
      ctx.fill();
      ctx.stroke();

      // Subtle inner gold corner inlay
      ctx.strokeStyle = "rgba(226, 184, 87, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 6, s - 12, s - 12, 4);
      ctx.stroke();
    } else {
      const ratio = tile.crumbleTimer / CRUMBLE_DURATION;
      if (tile.stepped) {
        const shake = (1 - ratio) * 2.8;
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // Bronze/terracotta plinth shadow
      ctx.fillStyle = "#2b1614";
      ctx.beginPath();
      ctx.roundRect(x, y + 5, s, s, 8);
      ctx.fill();

      const g = ctx.createLinearGradient(x, y, x, y + s);
      if (tile.stepped) {
        g.addColorStop(0, ratio > 0.4 ? "#9e5135" : "#c4453d");
        g.addColorStop(1, "#5c261f");
      } else {
        g.addColorStop(0, "#6e4231");
        g.addColorStop(1, "#45271d");
      }
      ctx.fillStyle = g;
      ctx.strokeStyle = tile.stepped ? "#ffd166" : "rgba(205, 138, 72, 0.45)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y, s, s, 8);
      ctx.fill();
      ctx.stroke();

      // Cracked motif for visual hierarchy
      ctx.strokeStyle = "rgba(255, 209, 102, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 10);
      ctx.lineTo(x + 28, y + 28);
      ctx.lineTo(x + 42, y + 22);
      ctx.stroke();

      // Countdown bar and warning timer when stepped on
      if (tile.stepped) {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(x + 6, y + s - 10, s - 12, 5);
        ctx.fillStyle = ratio > 0.35 ? "#ffd166" : "#ff5f6d";
        ctx.fillRect(x + 6, y + s - 10, (s - 12) * ratio, 5);
        ctx.fillStyle = "#fff1b8";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${tile.crumbleTimer.toFixed(1)}s`, x + s / 2, y + 18);
      }
    }

    ctx.restore();
  }

  _drawDampener(ctx, d) {
    const r = this.stage.dampenerRadius;
    ctx.save();
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    if (d.active) {
      ctx.fillStyle = "rgba(224, 79, 95, 0.24)";
      ctx.strokeStyle = "#ff5f6d";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#e04f5f";
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(224, 79, 95, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    // Bronze acoustic dampener drum
    ctx.fillStyle = d.active ? "#ff5f6d" : "#612c38";
    ctx.strokeStyle = "#b58545";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(d.x, d.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawNode(ctx, n) {
    ctx.save();
    ctx.translate(n.x, n.y);

    // Hover ring highlight for mouse interactivity
    if (this.hoveredNode === n && !n.locked) {
      ctx.beginPath();
      ctx.arc(0, 0, 35, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 241, 184, 0.7)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Bearing pointer needle showing current alignment vs star target
    if (typeof n.displayAngle === "number") {
      ctx.save();
      ctx.rotate(n.displayAngle);
      ctx.fillStyle = n.locked ? "#4ad7c4" : "#f8e5a7";
      ctx.beginPath();
      ctx.moveTo(36, 0);
      ctx.lineTo(24, -5);
      ctx.lineTo(24, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Outer rotating astrolabe armillary ring
    ctx.save();
    ctx.rotate(this.elapsed * (n.locked ? 0.9 : 0.25));
    ctx.beginPath();
    ctx.arc(0, 0, 29 + n.ringPulse * 14, 0, Math.PI * 2);
    ctx.strokeStyle = n.locked
      ? "rgba(74, 215, 196, 0.95)"
      : `rgba(226, 184, 87, ${0.48 + n.ringPulse * 0.5})`;
    ctx.lineWidth = n.locked ? 2.5 : 1.8;
    ctx.stroke();

    // Degree tick marks around outer ring
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 25, Math.sin(a) * 25);
      ctx.lineTo(Math.cos(a) * 31, Math.sin(a) * 31);
      ctx.strokeStyle = n.locked ? "#4ad7c4" : "#e2b857";
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.stroke();
    }
    ctx.restore();

    // Inner bronze astrolabe disc
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fillStyle = n.locked ? "#164d52" : "#2f2418";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = n.locked ? "#4ad7c4" : "#d4a33b";
    ctx.stroke();

    // Crossed celestial arcs inside disc
    ctx.strokeStyle = n.locked ? "rgba(74, 215, 196, 0.55)" : "rgba(226, 184, 87, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 8, 0.4, 0, Math.PI * 2);
    ctx.stroke();

    // Progress pips
    const pipR = 3.5;
    for (let i = 0; i < n.requiredHits; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / n.requiredHits;
      const px = Math.cos(a) * 14;
      const py = Math.sin(a) * 14;
      ctx.beginPath();
      ctx.arc(px, py, pipR, 0, Math.PI * 2);
      ctx.fillStyle = i < n.hits ? (n.locked ? "#4ad7c4" : "#f6d776") : "rgba(255,255,255,0.22)";
      ctx.fill();
    }

    // Pitch label
    ctx.fillStyle = "#f9f3e3";
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(n.label, 0, 0);
    ctx.restore();
  }

  _drawPlayer(ctx) {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(0, 12, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stabilizer shield aura when active (Phase 6)
    if (this.stabilizerTimer > 0) {
      ctx.strokeStyle = "#4ad7c4";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Mallet swing arc
    if (p.malletSwing > 0) {
      ctx.strokeStyle = "#f8e5a7";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, -0.8, 0.8);
      ctx.stroke();
    }

    // Character body
    ctx.fillStyle = p.hitFlash > 0 ? "#e04f5f" : "#4ad7c4";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden astrolabe emblem
    ctx.fillStyle = "#e2b857";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

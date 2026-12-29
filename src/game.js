import { STAGES } from "./levels.js";

const CRUMBLE_DURATION = 2.0; // seconds after being stepped on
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
        rowArr.push({
          row: r,
          col: c,
          x,
          y,
          type: ch === "#" ? "void" : ch === "U" ? "unstable" : "solid",
          stepped: false,
          crumbleTimer: CRUMBLE_DURATION,
          collapsed: false,
        });
      }
      this.tiles.push(rowArr);
    }

    this.player = { x: spawnX, y: spawnY, radius: 16, hitFlash: 0, malletSwing: 0 };

    // Build astrolabe nodes
    this.nodes = this.stage.nodes.map((n) => ({
      ...n,
      x: GRID_OFFSET_X + n.col * TILE_SIZE + TILE_SIZE / 2,
      y: GRID_OFFSET_Y + n.row * TILE_SIZE + TILE_SIZE / 2,
      hits: 0,
      locked: false,
      ringPulse: 0,
    }));

    // Build dampeners
    this.dampeners = this.stage.dampeners.map((d) => ({
      x: GRID_OFFSET_X + d.col * TILE_SIZE + TILE_SIZE / 2,
      y: GRID_OFFSET_Y + d.row * TILE_SIZE + TILE_SIZE / 2,
      phaseOffset: d.phaseOffset,
      active: false,
      pulse: 0,
    }));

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
    }
  }

  handleKeyUp(code) {
    this.keys.delete(code);
  }

  strikeMallet() {
    this.player.malletSwing = 0.25;

    // Check if struck during an active off-beat dampener pulse while inside its radius
    const dampened = this.dampeners.some((d) => {
      if (!d.active) return false;
      const dist = Math.hypot(this.player.x - d.x, this.player.y - d.y);
      return dist <= this.stage.dampenerRadius + this.player.radius;
    });

    if (dampened) {
      this.sound.playDampenerThud();
      this.player.hitFlash = 0.45;
      this.shake = 10;
      this._spawnParticles(this.player.x, this.player.y, "#e04f5f", 14);
      // Reset progress on nearest unlocked node
      const target = this._nearestNode(110);
      if (target && !target.locked) {
        target.hits = Math.max(0, target.hits - 1);
      }
      return;
    }

    // Otherwise tune the nearest astrolabe node
    const node = this._nearestNode(95);
    if (node && !node.locked) {
      node.hits += 1;
      node.ringPulse = 1.0;
      const pitchStep = 1 + (node.hits - 1) * 0.08;
      this.sound.playMarimba(node.pitchFreq * pitchStep, 0.24);
      this._spawnParticles(node.x, node.y, "#e2b857", 10);

      if (node.hits >= node.requiredHits) {
        node.locked = true;
        this.sound.playNodeLock();
        this._spawnParticles(node.x, node.y, "#4ad7c4", 24);
        this.shake = 5;

        if (this.nodes.every((n) => n.locked)) {
          this.sound.playStageClear();
          if (this.stageIndex + 1 < STAGES.length) {
            this.mode = "stage_clear";
            this.cb.onStageClear(this.stage);
          } else {
            this.mode = "victory";
            this.cb.onVictory();
          }
        }
      }
    } else {
      // Soft ambient wood tap
      this.sound.playMarimba(196, 0.08);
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

    // Node ring animations
    for (const n of this.nodes) {
      if (n.ringPulse > 0) n.ringPulse = Math.max(0, n.ringPulse - dt * 2.5);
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

    // Trigger unstable tile crumble timers
    const currentTile = this._tileAt(this.player.x, this.player.y);
    if (currentTile && currentTile.type === "unstable" && !currentTile.collapsed) {
      currentTile.stepped = true;
    }

    for (const row of this.tiles) {
      for (const tile of row) {
        if (tile.type === "unstable" && tile.stepped && !tile.collapsed) {
          tile.crumbleTimer -= dt;
          if (tile.crumbleTimer <= 0) {
            tile.crumbleTimer = 0;
            tile.collapsed = true;
            this.sound.playCrumble();
            this._spawnParticles(
              tile.x + TILE_SIZE / 2,
              tile.y + TILE_SIZE / 2,
              "#c96f4b",
              16
            );
          }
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

    // Sky gradient shifting warmer as dawn approaches
    const dawnProgress = this.stage
      ? 1 - Math.max(0, this.dawnRemaining) / this.stage.dawnSeconds
      : 0;
    const sky = ctx.createLinearGradient(0, 0, 0, this.height);
    sky.addColorStop(0, dawnProgress > 0.65 ? "#261d3a" : "#0b1024");
    sky.addColorStop(0.28, dawnProgress > 0.65 ? "#5a3245" : "#162044");
    sky.addColorStop(1, "#090c1a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);

    // Stars
    for (const s of this.stars) {
      const alpha = (0.35 + 0.5 * Math.sin(this.elapsed * 1.8 + s.twinkle)) * (1 - dawnProgress * 0.7);
      ctx.fillStyle = `rgba(255, 244, 214, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Amphitheater stone rings
    ctx.strokeStyle = "rgba(226, 184, 87, 0.1)";
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(this.width / 2, 355, 360 + i * 55, 210 + i * 32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.stage) {
      // Target star bearing marker
      const starX = GRID_OFFSET_X + this.stage.starPosition.col * TILE_SIZE;
      const starY = GRID_OFFSET_Y + this.stage.starPosition.row * TILE_SIZE;
      this._drawStarTarget(ctx, starX, starY);

      // Tiles
      for (const row of this.tiles) {
        for (const tile of row) {
          this._drawTile(ctx, tile);
        }
      }

      // Triangulation beams from locked nodes to star
      for (const n of this.nodes) {
        if (n.locked) {
          ctx.save();
          ctx.strokeStyle = "rgba(74, 215, 196, 0.78)";
          ctx.lineWidth = 3;
          ctx.shadowColor = "#4ad7c4";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(starX, starY);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Off-beat acoustic dampener rings
      for (const d of this.dampeners) {
        this._drawDampener(ctx, d);
      }

      // Astrolabe nodes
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

  _drawStarTarget(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#fff1b8";
    ctx.shadowColor = "#e2b857";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 18 : 7;
      const a = (i * Math.PI) / 4 + this.elapsed * 0.4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawTile(ctx, tile) {
    if (tile.type === "void" || tile.collapsed) return;

    const pad = 4;
    const x = tile.x + pad;
    const y = tile.y + pad;
    const s = TILE_SIZE - pad * 2;

    if (tile.type === "solid") {
      ctx.fillStyle = "#222b4d";
      ctx.strokeStyle = "rgba(226, 184, 87, 0.25)";
    } else {
      const ratio = tile.crumbleTimer / CRUMBLE_DURATION;
      if (tile.stepped) {
        const shake = (1 - ratio) * 2.5;
        ctx.save();
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        ctx.fillStyle = ratio > 0.4 ? "#8a4834" : "#b8443e";
        ctx.strokeStyle = "#f2a65a";
      } else {
        ctx.fillStyle = "#5c342b";
        ctx.strokeStyle = "rgba(242, 166, 90, 0.35)";
      }
    }

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, s, s, 8);
    ctx.fill();
    ctx.stroke();

    // Unstable tile countdown ring/bar
    if (tile.type === "unstable" && tile.stepped) {
      const ratio = tile.crumbleTimer / CRUMBLE_DURATION;
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x + 6, y + s - 10, (s - 12) * ratio, 5);
      ctx.restore();
    }
  }

  _drawDampener(ctx, d) {
    const r = this.stage.dampenerRadius;
    ctx.save();
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    if (d.active) {
      ctx.fillStyle = "rgba(224, 79, 95, 0.22)";
      ctx.strokeStyle = "#e04f5f";
      ctx.lineWidth = 3;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(224, 79, 95, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Center dampener drum icon
    ctx.fillStyle = d.active ? "#e04f5f" : "#5a2735";
    ctx.beginPath();
    ctx.arc(d.x, d.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawNode(ctx, n) {
    ctx.save();
    // Base pedestal ring
    ctx.beginPath();
    ctx.arc(n.x, n.y, 26 + n.ringPulse * 14, 0, Math.PI * 2);
    ctx.strokeStyle = n.locked ? "#4ad7c4" : `rgba(226, 184, 87, ${0.4 + n.ringPulse * 0.6})`;
    ctx.lineWidth = n.locked ? 3.5 : 2;
    ctx.stroke();

    // Inner brass disc
    ctx.beginPath();
    ctx.arc(n.x, n.y, 20, 0, Math.PI * 2);
    ctx.fillStyle = n.locked ? "#1f5a5c" : "#3a2e1e";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = n.locked ? "#4ad7c4" : "#e2b857";
    ctx.stroke();

    // Progress pips
    const pipR = 3.5;
    for (let i = 0; i < n.requiredHits; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / n.requiredHits;
      const px = n.x + Math.cos(a) * 13;
      const py = n.y + Math.sin(a) * 13;
      ctx.beginPath();
      ctx.arc(px, py, pipR, 0, Math.PI * 2);
      ctx.fillStyle = i < n.hits ? (n.locked ? "#4ad7c4" : "#f6d776") : "rgba(255,255,255,0.2)";
      ctx.fill();
    }

    // Pitch label
    ctx.fillStyle = "#f3efe4";
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(n.label, n.x, n.y);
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

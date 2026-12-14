import { CONFIG } from "./config.js";

const TAU = Math.PI * 2;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.elapsed = 0;
    this.particles = [];
  }

  draw(astroblade, deltaTime = 1 / 60, level, game) {
    const ctx = this.context;
    this.elapsed += deltaTime;
    this.clear();
    this.drawSky(ctx, level);
    this.drawAmphitheater(ctx, level);
    this.drawAstrolabe(ctx, astroblade);
    this.drawDampeners(ctx, game);
    this.drawFloorRoute(ctx, game);
    this.drawPlayer(ctx, game);
    this.updateParticles(deltaTime);
    this.drawParticles(ctx);
    astroblade.update(deltaTime);
  }

  clear() {
    this.context.clearRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
  }

  drawSky(ctx, level) {
    const environment = level.environment;
    const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.LOGICAL_HEIGHT);
    gradient.addColorStop(0, environment.skyTop);
    gradient.addColorStop(0.55, "#0b2035");
    gradient.addColorStop(1, environment.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);

    for (let index = 0; index < 150; index++) {
      const x = (index * 193.17 + 27) % CONFIG.LOGICAL_WIDTH;
      const y = (index * 89.31 + 13) % 575;
      const pulse = 0.48 + 0.34 * Math.sin(this.elapsed * (0.7 + index % 4 * 0.2) + index);
      ctx.fillStyle = `rgba(190, 229, 230, ${pulse * (index % 7 === 0 ? 0.8 : 0.35)})`;
      ctx.beginPath();
      ctx.arc(x, y, index % 17 === 0 ? 1.8 : 0.8, 0, TAU);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(1030, 127);
    ctx.strokeStyle = "rgba(114, 214, 208, 0.22)";
    ctx.lineWidth = 1;
    for (const radius of [25, 45, 70]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = "#ebcf8d";
    ctx.shadowColor = "#72d6d0";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawAmphitheater(ctx, level) {
    const environment = level.environment;
    const floor = ctx.createLinearGradient(0, 520, 0, 720);
    floor.addColorStop(0, environment.stone);
    floor.addColorStop(1, "#111b24");
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(1280, 520);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.fill();

    ctx.fillStyle = "rgba(12, 24, 34, 0.82)";
    ctx.fillRect(0, 102, 1280, 22);
    ctx.fillStyle = "#947345";
    ctx.fillRect(0, 122, 1280, 4);
    ctx.fillStyle = "rgba(229, 188, 112, 0.15)";
    ctx.fillRect(0, 126, 1280, 2);

    this.drawPillar(ctx, 126, 180, 90, 365, environment.stone);
    this.drawPillar(ctx, 1064, 180, 90, 365, environment.stone);
    this.drawStage(ctx);

    ctx.save();
    ctx.strokeStyle = `${environment.accent}28`;
    ctx.lineWidth = 1;
    for (let y = 548; y < 720; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1280, y);
      ctx.stroke();
    }
    for (let x = -640; x < 2000; x += 95) {
      ctx.beginPath();
      ctx.moveTo(640, 522);
      ctx.lineTo(x, 720);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPillar(ctx, x, y, width, height, stoneColor) {
    ctx.save();
    const stone = ctx.createLinearGradient(x, 0, x + width, 0);
    stone.addColorStop(0, "#293541");
    stone.addColorStop(0.25, stoneColor);
    stone.addColorStop(0.55, "#35404a");
    stone.addColorStop(1, "#202b35");
    ctx.fillStyle = "#99794d";
    ctx.fillRect(x - 15, y - 15, width + 30, 25);
    ctx.fillRect(x - 10, y + height - 12, width + 20, 20);
    ctx.fillStyle = stone;
    ctx.fillRect(x, y + 10, width, height - 20);
    ctx.fillStyle = "rgba(221, 185, 118, 0.4)";
    ctx.fillRect(x + 9, y + 12, 3, height - 24);
    ctx.fillRect(x + width - 12, y + 12, 3, height - 24);
    for (let trimY = y + 40; trimY < y + height - 25; trimY += 66) {
      ctx.fillStyle = "rgba(13, 30, 43, 0.62)";
      ctx.fillRect(x + 17, trimY, width - 34, 3);
    }
    ctx.strokeStyle = "rgba(242, 213, 138, 0.46)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 14, y - 14, width + 28, 22);
    ctx.restore();
  }

  drawStage(ctx) {
    ctx.save();
    const center = CONFIG.ASTROLABE_CENTER;
    ctx.fillStyle = "rgba(113, 84, 48, 0.65)";
    ctx.beginPath();
    ctx.ellipse(center.x, 665, 420, 42, 0, Math.PI, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(225, 187, 113, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(center.x, 663, 427, 40, 0, Math.PI, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(118, 199, 193, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(center.x, 654, 315, 21, 0, Math.PI, TAU);
    ctx.stroke();
    ctx.restore();
  }

  drawAstrolabe(ctx, astroblade) {
    const { x, y } = astroblade.center;
    ctx.save();
    ctx.translate(x, y);
    this.drawMount(ctx);
    this.drawBearingRoute(ctx, astroblade);
    this.drawRing(ctx, astroblade, "outer");
    this.drawRing(ctx, astroblade, "inner");
    this.drawCore(ctx, astroblade);
    ctx.restore();
    this.drawBearingSight(ctx, astroblade);
    this.drawBearingMarkers(ctx, astroblade);
    this.drawVictoryAura(ctx, astroblade);
  }

  drawBearingSight(ctx, astroblade) {
    const bearing = astroblade.getBearingPoints()[astroblade.bearingIndex];
    if (!bearing) return;
    const aligned = astroblade.bearingAligned(bearing.index);
    ctx.save();
    ctx.strokeStyle = aligned ? "rgba(141, 225, 199, 0.9)" : "rgba(232, 127, 108, 0.82)";
    ctx.fillStyle = aligned ? "#9ae8cc" : "#ef8f7a";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(astroblade.center.x, astroblade.center.y);
    ctx.lineTo(bearing.actualX, bearing.actualY);
    ctx.stroke();
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(bearing.actualX, bearing.actualY);
    ctx.lineTo(bearing.x, bearing.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(bearing.actualX, bearing.actualY, 4.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawVictoryAura(ctx, astroblade) {
    if (astroblade.winPulse <= 0) return;
    const progress = 1 - astroblade.winPulse / 1.8;
    ctx.save();
    ctx.translate(astroblade.center.x, astroblade.center.y);
    ctx.strokeStyle = `rgba(128, 241, 208, ${1 - progress})`;
    ctx.shadowColor = "#72d6d0";
    ctx.shadowBlur = 20;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, CONFIG.OUTER_RING_RADIUS + 26 + progress * 115, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  drawDampeners(ctx, game) {
    if (!game || !game.level.dampeners) return;
    const center = CONFIG.ASTROLABE_CENTER;
    const radius = CONFIG.OUTER_RING_RADIUS + 31;
    game.getDampenerStates().forEach(({ angle, index, state }) => {
      const x = center.x + Math.cos(angle) * radius;
      const y = center.y + Math.sin(angle) * radius;
      const active = state === "active";
      const warning = state === "warning";
      const color = active ? "#ef806b" : warning ? "#f0c77e" : "#71d9d4";
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + Math.PI / 2);
      ctx.shadowColor = color;
      ctx.shadowBlur = active ? 19 : warning ? 14 : 8;
      ctx.fillStyle = "rgba(7, 20, 38, 0.94)";
      ctx.strokeStyle = color;
      ctx.lineWidth = active ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#e9cf95";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(0, 7);
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, TAU);
      ctx.fill();
      ctx.font = "700 7px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f4e7bd";
      ctx.fillText("D", 0, -13);
      ctx.restore();
    });
  }

  drawFloorRoute(ctx, game) {
    if (!game?.floor || !game.level.floorRoute) return;
    const route = game.level.floorRoute;
    ctx.save();
    ctx.fillStyle = "rgba(28, 39, 43, 0.9)";
    ctx.fillRect(22, 636, route.exitX + 28, 82);
    ctx.strokeStyle = "rgba(220, 184, 116, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 636);
    ctx.lineTo(route.exitX + 28, 636);
    ctx.stroke();

    for (const tile of game.floor.tiles) {
      if (tile.state === "collapsed") {
        ctx.fillStyle = "#050b12";
        ctx.fillRect(tile.x, tile.y, tile.width, tile.height);
        ctx.strokeStyle = "rgba(214, 173, 99, 0.38)";
        ctx.lineWidth = 2;
        ctx.strokeRect(tile.x, tile.y, tile.width, tile.height);
        continue;
      }

      ctx.fillStyle = tile.state === "warning" ? "#604537" : "#51483c";
      ctx.fillRect(tile.x, tile.y, tile.width, tile.height);
      ctx.strokeStyle = tile.state === "warning" ? "#ed987b" : "#b99a61";
      ctx.lineWidth = tile.state === "warning" ? 2 : 1;
      ctx.strokeRect(tile.x, tile.y, tile.width, tile.height);
      if (tile.state === "warning") {
        const progress = 1 - tile.remaining / (route.collapseSeconds ?? 2);
        const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 16);
        ctx.fillStyle = `rgba(216, 102, 79, ${0.08 + pulse * 0.16})`;
        ctx.fillRect(tile.x, tile.y, tile.width, tile.height);
        ctx.strokeStyle = `rgba(255, 190, 151, ${0.55 + pulse * 0.35})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tile.x + tile.width * 0.5, tile.y + 2);
        ctx.lineTo(tile.x + tile.width * 0.42, tile.y + tile.height * 0.38);
        if (progress > 0.2) {
          ctx.lineTo(tile.x + tile.width * 0.58, tile.y + tile.height * 0.58);
          ctx.lineTo(tile.x + tile.width * 0.35, tile.y + tile.height * 0.9);
        }
        ctx.moveTo(tile.x + tile.width * 0.42, tile.y + tile.height * 0.38);
        if (progress > 0.45) {
          ctx.lineTo(tile.x + tile.width * 0.2, tile.y + tile.height * 0.52);
          ctx.moveTo(tile.x + tile.width * 0.58, tile.y + tile.height * 0.58);
          ctx.lineTo(tile.x + tile.width * 0.82, tile.y + tile.height * 0.42);
        }
        ctx.stroke();
        ctx.font = "700 10px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff0c1";
        ctx.fillText(`${tile.remaining.toFixed(1)}s`, tile.x + tile.width / 2, tile.y + tile.height / 2 + 4);
      }
    }

    const exitX = route.exitX;
    ctx.strokeStyle = "#8de1c7";
    ctx.fillStyle = "rgba(114, 214, 208, 0.16)";
    ctx.beginPath();
    ctx.arc(exitX, 676, 19, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#c8fff0";
    ctx.font = "700 9px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SAFE", exitX, 647);
    ctx.fillText("MOVE · WASD / ARROWS", 220, 630);
    ctx.restore();
  }

  drawPlayer(ctx, game) {
    if (!game?.player || game.state !== "traverse") return;
    const player = game.player;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.shadowColor = "#72d6d0";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#72d6d0";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#0a1b31";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius - 4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#f2d58a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(7, -7);
    ctx.stroke();
    ctx.fillStyle = "#f2d58a";
    ctx.beginPath();
    ctx.arc(8, -8, 4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  emitBurst(x, y, color, count = 16) {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * TAU;
      const speed = 34 + (index % 4) * 17;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        remaining: 0.55 + (index % 3) * 0.12,
        radius: 1.5 + (index % 3) * 0.6,
      });
    }
  }

  updateParticles(deltaTime) {
    for (const particle of this.particles) {
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      particle.vy += 24 * deltaTime;
      particle.remaining -= deltaTime;
    }
    this.particles = this.particles.filter((particle) => particle.remaining > 0);
  }

  drawParticles(ctx) {
    for (const particle of this.particles) {
      ctx.globalAlpha = Math.min(1, particle.remaining * 2);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawMount(ctx) {
    const outer = CONFIG.OUTER_RING_RADIUS + 54;
    ctx.save();
    ctx.strokeStyle = "rgba(201, 168, 105, 0.42)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, outer, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([2, 8]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(114, 214, 208, 0.38)";
    ctx.beginPath();
    ctx.arc(0, 0, outer - 10, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let index = 0; index < 36; index++) {
      const angle = (index / 36) * TAU - Math.PI / 2;
      const long = index % 3 === 0;
      const innerRadius = outer - (long ? 15 : 8);
      ctx.strokeStyle = long ? "rgba(231, 195, 123, 0.85)" : "rgba(174, 151, 105, 0.5)";
      ctx.lineWidth = long ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * innerRadius, Math.sin(angle) * innerRadius);
      ctx.lineTo(Math.cos(angle) * (outer - 1), Math.sin(angle) * (outer - 1));
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBearingRoute(ctx, astroblade) {
    const points = astroblade.getBearingPoints();
    const completed = astroblade.bearingIndex;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = "rgba(114, 214, 208, 0.68)";
    const localPoints = points.map((point) => ({
      x: point.x - astroblade.center.x,
      y: point.y - astroblade.center.y,
    }));
    if (completed >= 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(localPoints[0].x, localPoints[0].y);
      ctx.stroke();
    }
    if (completed >= 2) {
      ctx.beginPath();
      ctx.moveTo(localPoints[0].x, localPoints[0].y);
      ctx.lineTo(localPoints[1].x, localPoints[1].y);
      ctx.stroke();
    }
    if (completed >= 3) {
      ctx.beginPath();
      ctx.moveTo(localPoints[1].x, localPoints[1].y);
      ctx.lineTo(localPoints[2].x, localPoints[2].y);
      ctx.lineTo(localPoints[0].x, localPoints[0].y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawRing(ctx, astroblade, name) {
    const ring = astroblade.rings[name];
    const selected = astroblade.selectedRing === name;
    const aligned = astroblade.ringAligned(name);
    const radius = ring.radius;
    const edgeColor = aligned ? "#8de1c7" : name === "outer" ? "#d9ad62" : "#b57f49";
    const fillColor = name === "outer" ? "#5d4528" : "#3e332b";

    ctx.save();
    if (selected) {
      ctx.shadowColor = aligned ? "rgba(114, 226, 189, 0.82)" : "rgba(241, 197, 112, 0.62)";
      ctx.shadowBlur = 20;
    }
    ctx.strokeStyle = "rgba(18, 19, 21, 0.78)";
    ctx.lineWidth = 23;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;

    const metal = ctx.createLinearGradient(-radius, -radius, radius, radius);
    metal.addColorStop(0, name === "outer" ? "#eccd86" : "#d59b5b");
    metal.addColorStop(0.45, fillColor);
    metal.addColorStop(1, name === "outer" ? "#9a7138" : "#745032");
    ctx.strokeStyle = metal;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = aligned ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 7, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 234, 176, 0.72)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 7, 0, TAU);
    ctx.stroke();
    if (ring.alignmentPulse > 0) {
      ctx.strokeStyle = `rgba(141, 225, 199, ${ring.alignmentPulse})`;
      ctx.lineWidth = 2 + ring.alignmentPulse * 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 16 + (1 - ring.alignmentPulse) * 9, 0, TAU);
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(ring.renderAngle);
    for (let index = 0; index < 60; index++) {
      const angle = (index / 60) * TAU - Math.PI / 2;
      const major = index % 5 === 0;
      const inner = radius - (major ? 15 : 10);
      const outer = radius + (major ? 14 : 9);
      ctx.strokeStyle = major ? "#f0d18a" : "rgba(232, 210, 161, 0.64)";
      ctx.lineWidth = major ? 1.7 : 0.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.stroke();
    }

    for (let index = 0; index < 12; index++) {
      const angle = (index / 12) * TAU - Math.PI / 2;
      const markerRadius = radius;
      ctx.fillStyle = index % 3 === 0 ? "#f4d98f" : "#b78b52";
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * markerRadius, Math.sin(angle) * markerRadius, index % 3 === 0 ? 3.2 : 1.7, 0, TAU);
      ctx.fill();
    }

    const zeroAngle = -Math.PI / 2;
    this.drawIndexNeedle(ctx, radius, zeroAngle, selected ? "#f6e5ad" : "#c8aa70");
    ctx.restore();
    this.drawTargetMarker(ctx, ring.target, radius, aligned);
    ctx.restore();

    this.drawRingLabel(ctx, radius, name, aligned, selected);
  }

  drawIndexNeedle(ctx, radius, angle, color) {
    ctx.save();
    ctx.translate(Math.cos(angle) * (radius + 12), Math.sin(angle) * (radius + 12));
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawTargetMarker(ctx, angle, radius, aligned) {
    ctx.save();
    ctx.translate(Math.cos(angle) * (radius + 12), Math.sin(angle) * (radius + 12));
    ctx.rotate(angle + Math.PI / 4);
    ctx.strokeStyle = aligned ? "#8de1c7" : "#72d6d0";
    ctx.fillStyle = aligned ? "rgba(141, 225, 199, 0.48)" : "rgba(114, 214, 208, 0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(-5, -5, 10, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawRingLabel(ctx, radius, name, aligned, selected) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "600 10px Inter, sans-serif";
    ctx.fillStyle = selected ? "#fff0c1" : "#d1b879";
    ctx.fillText(name === "outer" ? "OUTER ALTITUDE" : "INNER ALTITUDE", 0, -radius + 27);
    ctx.font = "9px Inter, sans-serif";
    ctx.fillStyle = aligned ? "#9ee6ce" : "rgba(229, 203, 147, 0.72)";
    ctx.fillText(aligned ? "ALIGNED" : "TARGET MARK", 0, -radius + 39);
    ctx.font = "8px Inter, sans-serif";
    ctx.fillStyle = selected ? "rgba(141, 225, 199, 0.9)" : "rgba(190, 185, 157, 0.65)";
    ctx.fillText("A / ← CCW    D / → CW", 0, -radius + 51);
    ctx.restore();
  }

  drawCore(ctx, astroblade) {
    ctx.save();
    const pulse = 1 + 0.035 * Math.sin(this.elapsed * 2.2);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = "rgba(114, 214, 208, 0.68)";
    ctx.shadowBlur = 24;
    const core = ctx.createRadialGradient(-7, -9, 2, 0, 0, 33);
    core.addColorStop(0, "#f7e6ac");
    core.addColorStop(0.3, "#77d9d2");
    core.addColorStop(1, "#1c6270");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#e2c47e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 37, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(242, 220, 163, 0.68)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(20, 0);
    ctx.moveTo(0, -20);
    ctx.lineTo(0, 20);
    ctx.stroke();
    ctx.fillStyle = "#fff1bd";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.font = "9px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e8d39e";
    ctx.fillText(astroblade.getAllRingsAligned() ? "BEARINGS READY" : "POLAR AXIS", 0, 55);
    ctx.restore();
  }

  drawBearingMarkers(ctx, astroblade) {
    const points = astroblade.getBearingPoints();
    points.forEach((point, index) => {
      const complete = index < astroblade.bearingIndex;
      const current = index === astroblade.bearingIndex;
      const x = point.x;
      const y = point.y;
      const pulse = current ? 1 + Math.sin(this.elapsed * 4) * 0.12 : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pulse, pulse);
      ctx.shadowColor = complete || current ? "#72d6d0" : "rgba(214, 173, 99, 0.6)";
      ctx.shadowBlur = current ? 16 : 8;
      const bearingAligned = astroblade.bearingAligned(index);
      const feedback = astroblade.bearingFeedback?.index === index
        ? astroblade.bearingFeedback : null;
      ctx.fillStyle = feedback?.kind === "success" ? "#8de1c7"
        : feedback?.kind === "error" ? "#ef806b"
          : complete ? "#8de1c7" : current && !bearingAligned ? "#e98570" : current ? "#f1d58f" : "#aa8a52";
      ctx.beginPath();
      for (let vertex = 0; vertex < 8; vertex++) {
        const angle = vertex * Math.PI / 4 - Math.PI / 2;
        const radius = vertex % 2 === 0 ? 9 : 3.5;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (vertex === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = feedback?.kind === "success" ? "#aaffdf"
        : feedback?.kind === "error" ? "#ffc09e"
          : current ? "#fff0bd" : "rgba(226, 192, 125, 0.82)";
      ctx.lineWidth = feedback ? 2 + Math.sin(this.elapsed * 20) : 1;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, TAU);
      ctx.stroke();
      ctx.font = "600 10px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = complete || current ? "#f4e4b7" : "#c9c4ad";
      ctx.fillText(point.name, 0, 28);
      ctx.restore();
    });
  }
}

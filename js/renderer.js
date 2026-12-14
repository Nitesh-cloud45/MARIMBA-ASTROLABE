import { CONFIG } from "./config.js";
import { Astroblade } from "./astroblade.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.astroblade = new Astroblade();
  }

  clear() {
    this.context.clearRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
  }

  draw(level, player, input) {
    const ctx = this.context;
    this.clear();

    const sky = ctx.createLinearGradient(0, 0, 0, CONFIG.LOGICAL_HEIGHT);
    sky.addColorStop(0, "#061021");
    sky.addColorStop(0.58, "#0a1d34");
    sky.addColorStop(1, "#1a2630");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);

    this.drawStars(ctx);
    this.drawCelestialDetails(ctx);
    this.drawArchitecture(ctx);
    this.drawLevel(ctx, level);
    this.drawPlayer(ctx, player);
    this.astroblade.update(1 / 60);
    if (input.mouse.down) {
      this.astroblade.press(input.mouse);
    }
    this.astroblade.draw(ctx, input.mouse);
  }

  drawStars(ctx) {
    ctx.save();
    for (let i = 0; i < 95; i++) {
      const x = (i * 137.41 + 31) % CONFIG.LOGICAL_WIDTH;
      const y = (i * 83.17 + 17) % 330;
      const alpha = 0.25 + (i % 5) * 0.12;
      ctx.fillStyle = `rgba(190, 236, 232, ${alpha})`;
      ctx.fillRect(x, y, i % 13 === 0 ? 2.5 : 1.2, i % 13 === 0 ? 2.5 : 1.2);
    }
    ctx.restore();
  }

  drawCelestialDetails(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(114, 214, 208, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(640, 205, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, 205, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(640, 98);
    ctx.lineTo(640, 312);
    ctx.moveTo(533, 205);
    ctx.lineTo(747, 205);
    ctx.stroke();

    ctx.fillStyle = "#f1cc75";
    ctx.beginPath();
    ctx.arc(640, 205, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawArchitecture(ctx) {
    ctx.save();

    const floor = ctx.createLinearGradient(0, 470, 0, 720);
    floor.addColorStop(0, "#273744");
    floor.addColorStop(1, "#101923");
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(1280, 520);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(214, 173, 99, 0.24)";
    ctx.lineWidth = 2;
    for (let y = 540; y < 720; y += 45) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1280, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 1280; x += 80) {
      ctx.beginPath();
      ctx.moveTo(640, 520);
      ctx.lineTo(x, 720);
      ctx.stroke();
    }

    ctx.fillStyle = "#182333";
    ctx.fillRect(0, 104, 1280, 18);
    ctx.fillStyle = "#b08a4d";
    ctx.fillRect(0, 122, 1280, 4);

    ctx.restore();
  }

  drawLevel(ctx, level) {
    ctx.save();
    for (const pillar of level.pillars) {
      ctx.fillStyle = "#7d6542";
      ctx.fillRect(pillar.x - 10, pillar.y - 24, pillar.width + 20, 26);
      ctx.fillStyle = "#263846";
      ctx.fillRect(pillar.x, pillar.y, pillar.width, pillar.height);
      ctx.fillStyle = "rgba(214, 173, 99, 0.42)";
      ctx.fillRect(pillar.x + 10, pillar.y, 5, pillar.height);
      ctx.fillRect(pillar.x + pillar.width - 15, pillar.y, 5, pillar.height);
      ctx.fillStyle = "#b08a4d";
      ctx.fillRect(pillar.x - 6, pillar.y + pillar.height - 18, pillar.width + 12, 18);
    }

    for (const platform of level.platforms) {
      ctx.fillStyle = "#4a3d2d";
      ctx.fillRect(platform.x - 12, platform.y - 8, platform.width + 24, platform.height + 16);
      ctx.fillStyle = "#b3935b";
      ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
      ctx.fillStyle = "#d8bf82";
      ctx.fillRect(platform.x, platform.y, platform.width, 4);

      for (let x = platform.x + 18; x < platform.x + platform.width; x += 34) {
        ctx.fillStyle = "rgba(20, 31, 42, 0.45)";
        ctx.beginPath();
        ctx.arc(x, platform.y + platform.height / 2, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawPlayer(ctx, player) {
    ctx.save();
    ctx.translate(player.x, player.y);

    ctx.shadowColor = "rgba(114, 214, 208, 0.8)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#72d6d0";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#082032";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius - 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#f2d58a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.lineTo(7, -4);
    ctx.stroke();

    ctx.restore();
  }
}
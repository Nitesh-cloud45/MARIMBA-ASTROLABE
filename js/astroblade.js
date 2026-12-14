export class Astroblade {
  constructor() {
    this.pulse = 0;
  }

  press(mouse) {
    this.pulse = 1;
  }

  update(deltaTime) {
    this.pulse = Math.max(0, this.pulse - deltaTime * 1.8);
  }

  draw(context, mouse) {
    context.save();
    context.translate(mouse.x, mouse.y);
    context.strokeStyle = "rgba(114, 214, 208, 0.72)";
    context.lineWidth = 1.5;
    context.setLineDash([5, 7]);
    context.beginPath();
    context.arc(0, 0, 38 + this.pulse * 26, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.rotate(Math.PI / 4);
    context.beginPath();
    context.moveTo(-48, 0);
    context.lineTo(48, 0);
    context.moveTo(0, -48);
    context.lineTo(0, 48);
    context.stroke();
    context.restore();
  }
}
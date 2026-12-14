import { CONFIG } from "./config.js";

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: CONFIG.LOGICAL_WIDTH / 2, y: CONFIG.LOGICAL_HEIGHT / 2, down: false };
    this.justPressed = new Set();
    this.pointerPressed = false;
    this.onBlur = () => {
      this.keys.clear();
      this.mouse.down = false;
      this.pointerPressed = false;
    };

    this.onKeyDown = (event) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
        event.preventDefault();
      }
      if (!this.keys.has(event.code)) {
        this.justPressed.add(event.code);
      }
      this.keys.add(event.code);
    };

    this.onKeyUp = (event) => {
      this.keys.delete(event.code);
    };

    this.onPointerMove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * CONFIG.LOGICAL_WIDTH;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * CONFIG.LOGICAL_HEIGHT;
    };

    this.onPointerDown = (event) => {
      this.onPointerMove(event);
      this.mouse.down = true;
      this.pointerPressed = true;
      this.canvas.setPointerCapture(event.pointerId);
    };
    this.onPointerUp = (event) => {
      this.mouse.down = false;
      if (this.canvas.hasPointerCapture(event.pointerId)) {
        this.canvas.releasePointerCapture(event.pointerId);
      }
    };
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    this.canvas.addEventListener("pointermove", this.onPointerMove);
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    this.canvas.addEventListener("pointerup", this.onPointerUp);
    this.canvas.addEventListener("pointercancel", this.onPointerUp);
  }

  isDown(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  consume(code) {
    if (!this.justPressed.has(code)) {
      return false;
    }
    this.justPressed.delete(code);
    return true;
  }

  consumePointerPress() {
    const pressed = this.pointerPressed;
    this.pointerPressed = false;
    return pressed;
  }

  endFrame() {
    this.justPressed.clear();
    this.pointerPressed = false;
  }

  destroy() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("pointercancel", this.onPointerUp);
  }
}
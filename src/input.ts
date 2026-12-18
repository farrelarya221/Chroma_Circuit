import { action } from "./bindings";
import { input } from "./actor";
import { clamp } from "./math";
// Standard gamepad axes are sampled at the simulation rate. Scale away stick drift.
export function stick(axis: number) {
  const magnitude = Math.max(0, (Math.abs(axis) - 0.16) / 0.84);
  return Math.sign(axis) * magnitude;
}
export class Controls {
  padButtons = 0;
  padMap = false;
  get map() {
    return this.keys.has("Tab") || this.padMap;
  }
  gamepad() {
    if (!navigator.getGamepads) return;
    try {
      return Array.from(navigator.getGamepads()).find(
        (p) => p?.mapping === "standard" && p.connected && p.axes.length >= 4,
      );
    } catch {
      return;
    }
  }
  sensitivity = 1;
  invert = false;
  keys = new Set<string>();
  edges = new Set<string>();
  c = input();
  active = false;
  lock(canvas: HTMLCanvasElement) {
    this.active = true;
    try {
      canvas.requestPointerLock()?.catch(() => {});
    } catch {}
  }
  clear() {
    this.active = false;
    this.padMap = false;
    this.keys.clear();
    this.edges.clear();
    this.c.fire = this.c.aim = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  constructor(
    canvas: HTMLCanvasElement,
    private pause: () => void,
  ) {
    window.onkeydown = (e) => {
      if (!this.active) return;
      if (e.code === "Escape") {
        pause();
        return;
      }
      if (e.code === "Space" || e.code === "Tab") e.preventDefault();
      const k = action(e.code);
      if (k) {
        e.preventDefault();
        this.keys.add(k);
        if (!e.repeat) this.edges.add(k);
      }
    };
    window.onkeyup = (e) => this.keys.delete(action(e.code));
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onmousedown = (e) => {
      if (!this.active) return;
      if (e.button === 0) this.c.fire = true;
      if (e.button === 2) this.c.aim = true;
    };
    window.onmouseup = (e) => {
      if (e.button === 0) this.c.fire = false;
      if (e.button === 2) this.c.aim = false;
    };
    window.onmousemove = (e) => {
      if (this.active && (document.pointerLockElement || e.buttons)) {
        this.c.yaw += e.movementX * 0.0024 * this.sensitivity;
        this.c.pitch = clamp(
          this.c.pitch -
            e.movementY * 0.0024 * this.sensitivity * (this.invert ? -1 : 1),
          -0.96,
          1.134,
        );
      }
    };
    document.onpointerlockchange = () => {
      if (this.active && !document.pointerLockElement) pause();
    };
    window.onblur = pause;
    document.onvisibilitychange = () => {
      if (document.hidden) pause();
    };
  }
  read() {
    const held = (s: string) => this.keys.has(s);
    const c = this.c;
    c.x = +held("KeyW") - +held("KeyS");
    c.z = +held("KeyD") - +held("KeyA");
    c.slide = held("ShiftLeft");
    c.jump = this.edges.has("Space");
    c.pod = this.edges.has("KeyQ");
    c.boost = this.edges.has("KeyE");
    c.lift = this.edges.has("KeyF");
    this.edges.clear();
    const pad = this.gamepad();
    const buttons =
      pad?.buttons.reduce(
        (bits, b, i) => (b.pressed ? bits | (1 << i) : bits),
        0,
      ) ?? 0;
    const edge = buttons & ~this.padButtons;
    this.padButtons = buttons;
    this.padMap = !!(buttons & 256);
    if (edge & 512) this.pause();
    if (!this.active || this.map)
      return { ...input(), yaw: c.yaw, pitch: c.pitch };
    if (!pad) return c;
    const [x, y, rx, ry] = pad.axes.map(stick);
    const scale = this.sensitivity * (buttons & 64 ? 0.034 : 0.056);
    c.yaw += rx * Math.abs(rx) * scale;
    c.pitch = clamp(
      c.pitch - ry * Math.abs(ry) * scale * 0.8 * (this.invert ? -1 : 1),
      -0.96,
      1.134,
    );
    return {
      ...c,
      x: c.x || -y,
      z: c.z || x,
      fire: c.fire || !!(buttons & 128),
      aim: c.aim || !!(buttons & 64),
      jump: c.jump || !!(edge & 1),
      slide: c.slide || !!(buttons & 16),
      pod: c.pod || !!(edge & 32),
      lift: c.lift || !!(edge & 4),
      boost: c.boost || !!(edge & 8),
    };
  }
}

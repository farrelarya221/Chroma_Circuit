import type { Ride } from "./relay";
import { v, add, dir, clamp, sub, len, type Vec } from "./math";
import type { Surface } from "./paint";
export function input() {
  return {
    x: 0,
    z: 0,
    yaw: 0,
    pitch: -0.27,
    fire: false,
    aim: false,
    jump: false,
    slide: false,
    pod: false,
    boost: false,
    lift: false,
  };
}
export type Command = ReturnType<typeof input>;
export class Actor {
  ride?: Ride;
  cooldown = 0;
  ledger: { id: number; t: number; hp: number }[] = [];
  team: number;
  previous: Vec;
  spawned = -100;
  speed = v();
  yaw: number;
  pitch = -0.27;
  ground = true;
  surface?: Surface;
  gel = 100;
  hp = 100;
  charge = 0;
  sprint = false;
  refilling = false;
  glide = false;
  ads = false;
  firing = false;
  lastShot = -100;
  lastHit = -300;
  reboot = 0;
  shield = 120;
  next = 0;
  pod = 0;
  boost = 0;
  chip = 0;
  buffer = 0;
  coyote = 0;
  area = 0;
  kills = 0;
  deaths = 0;
  assists = 0;
  captures = 0;
  weapon = 0;
  marker = 0;
  constructor(
    public id: number,
    public p: Vec,
  ) {
    this.previous = p;
    this.team = id < 4 ? 1 : 2;
    this.yaw = id < 4 ? 0 : Math.PI;
  }
  get credit() {
    return (
      this.area * 4 + this.kills * 50 + this.assists * 25 + this.captures * 75
    );
  }
  get owner() {
    return this.ground && this.surface
      ? this.surface.cells[this.surface.index(this.p)] || 0
      : 0;
  }
  reward(n: number) {
    if (!this.boost) this.charge = clamp(this.charge + n);
  }
  motion(c: Command, t: number) {
    this.yaw = c.yaw;
    this.pitch = c.pitch;
    this.ads = c.aim;
    this.firing = c.fire;
    const own = this.owner === this.team,
      bad = this.owner && !own;
    this.chip = bad ? this.chip + 1 : 0;
    if (this.chip > 48 && this.hp > 25 && !this.shield)
      this.hp = Math.max(25, this.hp - 5 / 60);
    this.coyote = this.ground ? 5 : this.coyote - 1;
    this.buffer = c.jump ? 6 : this.buffer - 1;
    if (this.buffer > 0 && this.coyote > 0) {
      this.speed.y = 7.2;
      this.ground = false;
      this.buffer = this.coyote = 0;
    }
    // Sprinting along a narrow painted trail can put the centre of the
    // capsule on a grid seam. Check contact under the outside of either shoe.
    this.glide = c.slide && own && this.ground;
    if (c.slide && this.ground && !this.owner && this.surface) {
      const side = dir(c.yaw + Math.atan2(c.z, c.x) + Math.PI / 2);
      const under = (x: number) =>
        this.surface!.cells[this.surface!.index(add(this.p, side, x))];
      this.glide = under(-0.22) === this.team || under(0.22) === this.team;
    }
    if (this.glide) this.gel = clamp(this.gel + 35 / 60);
    else if (t - this.lastShot > 60) this.gel = clamp(this.gel + 8 / 60);
    if (own && t - this.lastHit > 180 && !c.fire)
      this.hp = clamp(this.hp + 0.25);
    const target = dir(c.yaw);
    const move = add(add(v(), target, c.x), dir(c.yaw + Math.PI / 2), c.z);
    this.sprint =
      c.slide && !this.glide && !bad && !c.aim && !c.fire && len(move) > 0.01;
    const speed =
      (this.glide ? 9.6 : bad ? 3.8 : this.sprint ? 8.3 : 6.2) *
      (c.aim ? 0.75 : 1);
    const delta = sub(
      add(v(), move, speed / Math.max(1, len(move))),
      v(this.speed.x, 0, this.speed.z),
    );
    // Braking a reversal is quicker than accelerating from rest. Preserve momentum in flight.
    const active = len(move) > 0.01;
    const facing = this.speed.x * move.x + this.speed.z * move.z;
    const accel = !this.ground
      ? active
        ? 15
        : 3
      : !active
        ? this.glide
          ? 32
          : 46
        : this.glide
          ? 38
          : facing < 0
            ? 54
            : this.sprint
              ? 36
              : 39;
    this.speed = add(
      this.speed,
      delta,
      Math.min(1, accel / 60 / (len(delta) || 1)),
    );
    this.speed.y = (this.ground ? 0 : this.speed.y) - 21 / 60;
    return add(v(), this.speed, 1 / 60);
  }
}

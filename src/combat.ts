import { weapons } from "./weapons";
import {
  v,
  dir,
  len,
  unit,
  sub,
  add,
  dot,
  dist,
  clamp,
  type Vec,
} from "./math";
import type { Physics } from "./physics";
import type { Actor, Command } from "./actor";
import type { Surface } from "./paint";
export function view(a: Actor, phy: Physics) {
  const forward = dir(a.yaw, a.pitch),
    head = add(a.p, v(0, 1.45)),
    offset = add(
      add(v(), dir(a.yaw + Math.PI / 2), 0.65),
      forward,
      a.ads ? -3.3 : -4.55,
    );
  const hit = phy.cast(head, offset, 0, false, true);
  return {
    eye: add(head, offset, hit ? Math.max(0, hit.t - 0.015) : 1),
    forward,
  };
}
export type Shot = {
  a: Actor;
  p: Vec;
  previous: Vec;
  vel: Vec;
  reach: number;
  id: number;
  pod: boolean;
  age: number;
};
export type Cue = { kind: string; a: Actor; p: Vec };
export class Combat {
  shots: Shot[] = [];
  free: Shot[] = [];
  serial = 0;
  events: Cue[] = [];
  t = 0;
  players: Actor[];
  constructor(
    public phy: Physics,
    public rand: () => number,
    public surfaces: Surface[] = [],
  ) {
    this.players = [...phy.actors.values()];
  }
  cue(kind: string, a: Actor, p = a.p) {
    if (this.events.length < 256) this.events.push({ kind, a, p });
  }
  paint(a: Actor, s: Surface, p: Vec, r: number, seed: number, blast = false) {
    let area = s.stamp(
      p,
      r,
      a.team,
      seed,
      blast || r > 1
        ? (q) => this.phy.clear(add(p, s.n, 0.03), add(q, s.n, 0.03), a.team)
        : undefined,
      a.id + 1,
    );
    // Shared-level bridge seams can receive the same splash, never another elevation.
    if (!blast && !s.slope && s.p.y > 0) {
      for (const adjacent of this.surfaces) {
        if (s === adjacent || adjacent.slope || s.p.y !== adjacent.p.y)
          continue;
        area += adjacent.stamp(
          p,
          r,
          a.team,
          seed,
          (q) => this.phy.clear(add(p, s.n, 0.03), add(q, s.n, 0.03), a.team),
          a.id + 1,
        );
      }
    }
    a.area += area;
    a.reward(area * 1.2);
  }
  damage(a: Actor, b: Actor, hp: number) {
    if (a.team === b.team || b.shield || b.reboot || hp <= 0) return;
    b.hp = clamp(b.hp - hp);
    b.lastHit = this.t;
    a.marker = 10;
    b.ledger = b.ledger.filter((h) => this.t - h.t <= 300);
    b.ledger.push({ id: a.id, t: this.t, hp });
    this.cue("hit", a, b.p);
    if (!b.hp) this.down(b, a);
  }
  down(b: Actor, a?: Actor) {
    if (b.reboot) return;
    b.ride = undefined;
    b.hp = 0;
    b.reboot = 240;
    b.deaths++;
    b.glide = false;
    b.boost = 0;
    b.charge = 0;
    this.phy.bodies[b.id].collider(0).setEnabled(false);
    this.cue("down", b);
    if (!a) return;
    a.kills++;
    a.reward(20);
    const totals = this.players.map((o) => ({
      o,
      d: b.ledger.reduce(
        (n, h) =>
          n + (h.id === o.id && o !== a && this.t - h.t <= 300 ? h.hp : 0),
        0,
      ),
    }));
    const best = totals.sort((x, y) => y.d - x.d)[0];
    if (best.d >= 20) {
      best.o.assists++;
      best.o.reward(10);
    }
    if (b.surface) this.paint(a, b.surface, b.p, 0.8, ++this.serial);
  }
  shoot(a: Actor, c: Command, t: number) {
    if (a.glide || a.reboot || a.ride) return;
    if (c.boost && a.charge >= 100 && !a.boost) {
      a.boost = 360;
      a.charge = 0;
      a.shield = 0;
      a.gel = clamp(a.gel + 25);
      this.cue("boost", a);
    }
    const w = weapons[a.weapon],
      pod = c.pod && !a.pod && a.gel >= 35,
      cost = pod ? 35 : w.cost * (a.boost ? 0.8 : 1);
    if (c.fire && !pod && a.gel < cost && t % 25 === 0) this.cue("dry", a);
    if (
      (!pod && (!c.fire || t + 1e-6 < a.next || a.gel < cost)) ||
      this.shots.length >= 256
    )
      return;
    const { eye, forward } = view(a, this.phy),
      head = add(a.p, v(0, 1.08)),
      muzzle = add(add(head, dir(a.yaw + Math.PI / 2), 0.34), forward, 0.58);
    const reach = add(v(), forward, Math.max(40, w.range + 2)),
      // Start the reticle ray at the shoulder plane. The camera can sit outside the rails.
      rayStart = add(
        eye,
        forward,
        Math.max(0, dot(sub(head, eye), forward) - 0.25),
      ),
      aim = this.phy.cast(rayStart, reach, a.team, true);
    const target = add(rayStart, reach, aim?.t ?? 1);
    const spread = (w.spread * (a.ads ? 0.5 : 1) * Math.PI) / 180;
    const vector = pod
      ? dir(a.yaw, clamp(a.pitch + 0.65, 0.12, 1.3))
      : unit(
          add(
            unit(sub(target, muzzle)),
            v(this.rand() - 0.5, this.rand() - 0.5, this.rand() - 0.5),
            spread * 2,
          ),
        );
    const blocked = this.phy.cast(head, sub(muzzle, head), a.team, true);
    if (pod) a.pod = 360;
    else
      a.next =
        (a.next > t - 1 ? a.next : t) + 60 / (w.rate * (a.boost ? 1.25 : 1));
    a.gel -= cost;
    a.lastShot = t;
    a.shield = 0;
    const shot = this.free.pop() || ({} as Shot);
    Object.assign(shot, {
      a,
      p: blocked ? head : muzzle,
      previous: blocked ? head : muzzle,
      vel: add(
        v(),
        blocked ? unit(sub(muzzle, head)) : vector,
        pod ? 12 : w.speed,
      ),
      reach: pod ? 100 : w.range,
      id: ++this.serial,
      pod,
      age: 0,
    });
    this.shots.push(shot);
    this.cue(pod ? "pod" : "shot", a, muzzle);
  }
  blast(s: Shot) {
    const { a, p } = s;
    this.cue("blast", a, p);
    for (const f of this.surfaces) this.paint(a, f, p, 2.4, s.id, true);
    for (const b of this.players) {
      const q = add(b.p, v(0, 0.7)),
        d = dist(p, q);
      if (d < 2.4 && this.phy.clear(p, q, a.team))
        this.damage(a, b, 45 * (1 - d / 2.4));
    }
  }
  step() {
    for (let i = 0; i < this.shots.length;) {
      const s = this.shots[i],
        w = weapons[s.a.weapon];
      s.previous = s.p;
      s.vel.y -= (s.pod ? 18 : w.gravity) / 60;
      s.age++;
      const d = add(v(), s.vel, Math.min(1 / 60, s.reach / len(s.vel)));
      const h = this.phy.cast(s.p, d, s.a.team, !s.pod || s.age >= 9);
      s.p = add(s.p, d, h?.t ?? 1);
      s.reach -= len(d);
      if (s.pod && h && s.age < 9) {
        s.vel = v();
        i++;
        continue;
      }
      if (h || s.reach < 0.00001 || (s.pod && s.age >= 69)) {
        const surface = h?.block?.s;
        if (s.pod) this.blast(s);
        else if (h) {
          if (h.actor) this.damage(s.a, h.actor, w.damage);
          if (surface && dot(surface.n, h.n) > 0.95)
            this.paint(s.a, surface, h.p, w.radius, s.id);
          if (s.a.weapon === 1)
            for (const b of this.players) {
              const q = add(b.p, v(0, 0.66)),
                r = dist(q, s.p);
              if (b !== h.actor && r < 1.5 && this.phy.clear(s.p, q, s.a.team))
                this.damage(s.a, b, 12 * (1 - r / 1.5));
            }
          this.cue("splash", s.a, s.p);
        }
        this.free.push(s);
        this.shots.splice(i, 1);
      } else i++;
    }
  }
}

import { Session } from "./session";
import { input } from "./actor";
import { v, flat, blend, add, damp, mix, ease } from "./math";
import { Spring } from "./motion";

const empty = input();
export function exhibition(weapon: number) {
  // All eight command streams belong to bots. No input, reward or audio hooks.
  const g = new Session(807, 1, 0, true, false, weapon);
  g.ready = 0;
  const lanes = [
    [-6, 1],
    [-9, -5],
    [-5, 4.6],
    [-11, 5.3],
  ];
  for (const a of g.players) {
    const [x, z] = lanes[a.id % 4],
      k = a.team === 1 ? 1 : -1;
    const p = v(k * x, 0.02, k * z);
    g.phy.warp(a, p);
    a.previous = p;
    a.surface = g.map.ground;
    a.shield = 0;
    for (let j = 0; j < 35; j++) {
      g.map.ground.stamp(
        v(
          k * (x - 0.63 * j),
          0,
          k * (z * (1 + j * 0.042) + Math.sin(j * 0.46)),
        ),
        1.2 + 0.55 * Math.cos(j * 2.1),
        a.team,
        523 + a.id * 41 + j,
      );
    }
  }
  // The exhibition opens mid-round, with trails left by both teams on the ramps.
  for (const slab of g.map.surfaces.slice(1)) {
    const team = slab.p.x < 0 || (!slab.p.x && slab.p.z > 0) ? 1 : 2;
    for (let i = -5; i <= 5; i++) {
      const dx = i * slab.width * 0.074;
      slab.stamp(
        v(
          slab.p.x + dx * Math.cos(slab.slope),
          slab.p.y + dx * Math.sin(slab.slope),
          slab.p.z + 0.53 * Math.sin(i * 0.74),
        ),
        0.82 + 0.39 * Math.sin(i * 2),
        team,
        340 + i,
      );
    }
  }
  g.phy.world.step();
  for (let i = 0; i < 48; i++) g.step(empty);
  g.gun.events.length = 0;
  return g;
}

export class Director {
  private center = v();
  private dolly = new Spring();
  private subject = -1;
  private next = 0;
  shot(g: Session, t: number, dt: number, title: boolean, reduced: boolean) {
    // Stay on a duel for several seconds even if another bot starts shooting.
    if (t >= this.next || g.players[this.subject]?.reboot) {
      let best = Infinity;
      this.subject = -1;
      for (const a of g.players) {
        if (a.reboot) continue;
        for (const b of g.players) {
          if (b.team === a.team || b.reboot) continue;
          const score =
            flat(a.p, b.p) +
            0.36 * flat(a.p, this.center) +
            Math.min(9, (t - a.lastShot) * 0.1);
          if (score < best) {
            best = score;
            this.subject = a.id;
          }
        }
      }
      this.next = t + 232;
    }
    const hero = g.players[this.subject];
    let target = v();
    if (hero && !hero.reboot) {
      let closest = Infinity;
      for (const other of g.players) {
        if (other.reboot || other.team === hero.team) continue;
        const gap = flat(hero.p, other.p);
        if (gap < closest) {
          closest = gap;
          target = blend(hero.p, other.p, 0.4);
        }
      }
    }
    target.x = Math.max(-18, Math.min(18, target.x));
    target.z = Math.max(-12, Math.min(12, target.z));
    if (!reduced) this.center = blend(this.center, target, damp(1.28, dt));
    const s = reduced ? 0 : t / 60;
    const zoom = this.dolly.step(title || reduced ? 0 : 1, 3.5, dt);
    // Track down the centre lane while low. Climb above the two decks before
    // swinging out over them, so a ramp cannot fill the foreground.
    const angle = 2.71 + s * 0.154 + 0.2 * Math.sin(s * 0.5);
    const side = Math.sin(angle);
    const crane = ease((Math.abs(side) - 0.48) / 0.44);
    const radius = 11.6 + 1.5 * Math.sin(0.49 * s) - zoom * 1.45;
    const height = 5.35 + 0.97 * Math.sin(0.61 * s) + crane * 5.2;
    const eye = add(
      this.center,
      v(radius * Math.cos(angle), height, radius * side),
    );
    eye.z = mix(5.55 * Math.tanh(eye.z / 5.55), eye.z, crane);
    return {
      eye,
      focus: add(this.center, v(0, 1.56 + zoom * 0.35)),
      fov: 49 - zoom * 3,
    };
  }
}

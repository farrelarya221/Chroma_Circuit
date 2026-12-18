import { add, sub, flat, dist, v, clamp, ease, type Vec } from "./math";
import type { Session } from "./session";
import type { Actor } from "./actor";
import type { Surface } from "./paint";
export class Relay {
  owner = 0;
  candidate = 0;
  progress = 0;
  weak = 0;
  seconds = 0;
  cells: number[] = [];
  ratios = [1, 0, 0];
  upper: Vec;
  constructor(
    public i: number,
    public p: Vec,
    public ground: Surface,
    upper?: Vec,
  ) {
    this.upper = upper || v(p.x, 3.4, p.z - Math.sign(p.z) * 2);
    for (let x = -1.875; x < 2; x += 0.25)
      for (let z = -1.875; z < 2; z += 0.25) {
        const j = ground.index(add(p, v(x, 0, z)));
        if (ground.weights[j]) this.cells.push(j);
      }
    if (this.cells.length !== 256)
      throw Error("Relay mask " + i + " has " + this.cells.length + " cells");
  }
  update(points: number[]) {
    const counts = [0, 0, 0];
    for (const j of this.cells) counts[this.ground.cells[j]]++;
    this.ratios = counts.map((n) => n / this.cells.length);
    const team = this.ratios[1] > 0.65 ? 1 : this.ratios[2] > 0.65 ? 2 : 0;
    this.weak = this.owner && this.ratios[this.owner] < 0.5 ? this.weak + 1 : 0;
    if (this.weak >= 90) {
      this.owner = this.seconds = this.weak = 0;
    }
    const next = team === this.owner ? 0 : team;
    if (next !== this.candidate) this.progress = 0;
    this.candidate = next;
    if (next && ++this.progress >= 150) {
      this.owner = next;
      this.candidate = this.weak = this.progress = this.seconds = 0;
      return next;
    }
    if (this.owner && ++this.seconds === 60) {
      points[this.owner]++;
      this.seconds = 0;
    }
    return 0;
  }
  access(a: Actor, g: Session) {
    if (
      !this.i ||
      !a.ground ||
      a.reboot ||
      this.owner !== a.team ||
      a.cooldown ||
      a.ride
    )
      return;
    const up = dist(a.p, this.p) <= 1.2,
      entry = up ? this.p : this.upper;
    if (
      dist(a.p, entry) > 1.2 ||
      !g.phy.clear(add(a.p, v(0, 0.5)), add(entry, v(0, 0.5)), a.team)
    )
      return;
    return { up, relay: this, step: 0, from: a.p };
  }
}
export type Ride = { up: boolean; relay: Relay; step: number; from: Vec };
function mix(a: Vec, b: Vec, t: number) {
  return add(a, sub(b, a), ease(t));
}
export function transport(a: Actor, g: Session, wants: boolean) {
  if (a.cooldown) a.cooldown--;
  if (wants && !a.ride)
    for (const r of g.relays) {
      const trip = r.access(a, g);
      if (trip) {
        a.ride = trip;
        break;
      }
    }
  const ride = a.ride;
  if (!ride) return false;
  a.ground = false;
  a.glide = false;
  const { up, relay, from } = ride;
  const low = add(relay.p, v(0, 0.025)),
    high = add(relay.upper, v(0, 0.025)),
    apex = v(low.x, high.y + 0.35, low.z);
  const t = ++ride.step / 72;
  // Move clear of the edge before descending, or ascend before crossing.
  const q = up
    ? t < 0.2
      ? mix(from, low, t * 5)
      : t < 0.67
        ? mix(low, apex, (t - 0.2) / 0.47)
        : mix(apex, high, (t - 0.67) / 0.33)
    : t < 0.4
      ? mix(from, apex, t / 0.4)
      : mix(apex, low, (t - 0.4) / 0.6);
  g.phy.warp(a, q);
  if (ride.step === 72) {
    a.ride = undefined;
    a.cooldown = 240;
  }
  return true;
}
export function relays(g: Session) {
  for (const r of g.relays) {
    const won = r.update(g.points);
    if (won) {
      const credits = g.players.map(() => 0);
      for (const j of r.cells) {
        const painter = r.ground.authors[j] - 1;
        if (r.ground.cells[j] === won && painter >= 0) credits[painter]++;
      }
      const captor = g.players
        .filter((a) => a.team === won)
        .sort(
          (a, b) =>
            credits[b.id] - credits[a.id] || dist(a.p, r.p) - dist(b.p, r.p),
        )[0];
      captor.captures++;
      g.gun.cue("relay", captor, r.p);
    }
    if (!r.i && r.owner)
      for (const a of g.players)
        if (
          !a.reboot &&
          a.team === r.owner &&
          a.surface === r.ground &&
          a.owner === r.owner &&
          flat(a.p, r.p) <= 6
        )
          a.gel = clamp(a.gel + 10 / 60);
  }
}

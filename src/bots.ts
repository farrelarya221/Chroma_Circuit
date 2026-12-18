import { input, type Actor } from "./actor";
import {
  add,
  arc,
  rng,
  clamp,
  dir,
  dist,
  dot,
  flat,
  sub,
  unit,
  v,
  type Vec,
} from "./math";
import type { Node } from "./nav";
import type { Session } from "./session";
import { weapons } from "./weapons";

// Read the deck under the sample, even when another route shares its XZ footprint.
function deck(g: Session, p: Vec) {
  return p.y < 0.08
    ? g.map.ground
    : g.map.surfaces.find(
        (s) => Math.abs(s.uv(p)[2]) < 0.23 && s.index(p) >= 0,
      );
}
function paintAt(g: Session, p: Vec) {
  const s = deck(g, p);
  if (!s) return -1;
  const cell = s.index(p);
  return s.weights[cell] ? s.cells[cell] : -1;
}
function pressure(g: Session, p: Vec, team: number) {
  let score = 0;
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const owner = paintAt(g, add(p, v(i * 1.6, 0, j * 1.6)));
      score += owner < 0 ? -1 : owner === team ? -0.8 : owner ? 1.8 : 1;
    }
  return score;
}
export class Bot {
  c = input();
  route: Node[] = [];
  goal?: Vec;
  plan = 0;
  last = v();
  stuck = 0;
  target?: Actor;
  sighting?: Vec;
  react = 0;
  recover = false;
  replans = 0;
  role = 0;
  state = "spawn";
  wantYaw: number;
  wantPitch = -0.27;
  trigger = false;
  throwPod = false;
  avoid?: Vec;
  avoidUntil = 0;
  sidestep = 1;
  private rand;
  constructor(
    public a: Actor,
    seed = 42,
  ) {
    // Isolate decisions from the order in which other pilots shoot or plan.
    this.rand = rng(
      (Math.imul(seed, 0x9e3779b1) ^ Math.imul(a.id + 1, 0x85ebca6b)) >>> 0,
    );
    this.wantYaw = this.c.yaw = a.yaw;
    this.sidestep = a.id % 2 ? 1 : -1;
  }
  choose(g: Session) {
    const a = this.a,
      { t, nav, map } = g,
      rand = this.rand,
      p = a.p;
    this.role = ((a.id % 4) + Math.floor(t / 480)) % 4;
    const allies = g.players.filter(
      (b) => b !== a && b.team === a.team && !b.reboot,
    );
    let goal: Vec | undefined,
      score = -Infinity;
    if (this.recover) {
      const foe = this.sighting;
      const supply = g.stations.find(
        (q) => a.gel < 20 && flat(p, q) < 7 && (!foe || flat(q, foe) > 6),
      );
      goal =
        supply ??
        nav.nearest(
          p,
          (n) =>
            Math.abs(n.x) < map.base &&
            paintAt(g, n) === a.team &&
            (!foe ||
              flat(foe, n) > 7 ||
              !g.phy.clear(add(foe, v(0, 1)), add(n, v(0, 0.8)))),
        );
    }
    if (!goal)
      for (let i = 0; i < 38; i++) {
        // The near flank must be considered first from both mirrored spawns.
        const relay = g.relays[a.team === 2 && i > 0 && i < 3 ? 3 - i : i];
        const n = relay?.p ?? nav.nodes[Math.floor(rand() * nav.nodes.length)];
        const range = flat(n, p);
        if (
          Math.abs(n.x) > map.base - 1 ||
          range < 2 ||
          !Number.isFinite(range)
        )
          continue;
        const reserved = g.bots.some(
          (b) =>
            b !== this && b.a.team === a.team && b.goal && flat(n, b.goal) < 5,
        );
        const crowd = allies.filter((b) => flat(n, b.p) < 4).length;
        const padBonus =
          relay && relay.owner !== a.team
            ? (g.circuit ? 21 : 6) + (this.role === 2 ? 8 : 0)
            : 0;
        const defense =
          relay?.owner === a.team && relay.ratios[a.team] < 0.55 ? 10 : 0;
        const value = pressure(g, n, a.team) * (this.role === 0 ? 1.1 : 0.7);
        const risk =
          this.avoid && t < this.avoidUntil && flat(n, this.avoid) < 5 ? 25 : 0;
        // Split around Reservoir's tanks instead of crossing into allied traffic.
        const flank = map.id === 1 && Math.abs(p.x) > 21 ? Math.sign(p.z) : 0;
        const lane = flank
          ? flank * Math.sign(n.z) * 3.2 -
            Math.abs(Math.abs(n.z) - (a.id % 2 ? 15 : 6)) * 0.27
          : 0;
        const utility =
          lane +
          value +
          padBonus +
          defense +
          rand() * 3.2 -
          range * 0.32 -
          crowd * 4 -
          (reserved ? 10 : 0) -
          risk -
          (this.role === 1 ? Math.abs(n.x) * 0.37 : 0);
        if (utility > score) {
          goal = n;
          score = utility;
        }
      }
    const access = a.cooldown
      ? 0
      : g.relays.reduce(
          (bits, r) => (r.owner === a.team ? bits | (1 << r.i) : bits),
          0,
        );
    this.goal = goal || map.pads[0];
    this.route = nav.path(p, this.goal, access);
    this.plan = t + (this.recover ? 55 : 200 + Math.floor(rand() * 85));
  }
  perceive(g: Session, heading: number) {
    const a = this.a,
      { players, t, difficulty: d } = g,
      rand = this.rand,
      p = a.p,
      eye = add(p, v(0, 1.22)),
      w = weapons[a.weapon];
    const enemies = players.filter(
      (b) =>
        b.team !== a.team &&
        !b.reboot &&
        !b.shield &&
        dist(b.p, p) < Math.min(22, w.range - 0.3) &&
        dot(unit(sub(b.p, p)), dir(this.c.yaw)) > -0.32 &&
        g.phy.clear(eye, add(b.p, v(0, 1)), a.team),
    );
    const rank = (b: Actor) =>
      dist(b.p, p) + b.hp * 0.025 - (b === this.target ? 4 : 0);
    const next = enemies.sort((x, y) => rank(x) - rank(y))[0];
    if (next !== this.target)
      this.react =
        t + 60 * ([0.55, 0.25, 0.16][d] + rand() * [0.3, 0.2, 0.14][d]);
    this.target = next;
    this.sighting = next?.p;
    const fight = !!next && t >= this.react && !this.recover;
    const relay = g.relays.find(
      (r) =>
        this.goal &&
        flat(this.goal, r.p) < 1 &&
        r.owner !== a.team &&
        r.ratios[a.team] < 0.8 &&
        flat(p, r.p) < 10 &&
        p.y < 0.8,
    );
    this.state = this.recover
      ? a.owner === a.team
        ? "recharge"
        : "retreat"
      : fight
        ? "engage"
        : relay
          ? "capture"
          : "paint";
    let point: Vec | undefined;
    if (fight) {
      const flight = dist(next.p, p) / w.speed;
      point = add(add(next.p, v(0, 0.9)), next.speed, flight * 0.78);
    } else if (relay && !this.recover) {
      // Prefer an unclaimed part of the pad over repainting the same patch.
      for (let i = 0; i < 10; i++) {
        const cell = relay.cells[Math.floor(rand() * relay.cells.length)];
        if (relay.ground.cells[cell] !== a.team) {
          point = relay.ground.point(cell);
          break;
        }
      }
    }
    if (!point) {
      let best = -Infinity;
      for (let j = 0; j < 5; j++) {
        const travel = this.recover ? 1.7 : 2.6 + rand() * 4.8;
        const lateral = this.recover ? 0 : (rand() - 0.5) * 3.6;
        const q = add(
          add(p, dir(heading), travel),
          dir(heading + Math.PI / 2),
          lateral,
        );
        const ownership = paintAt(g, q);
        const value =
          (ownership === a.team ? -1 : ownership < 0 ? -3 : ownership ? 3 : 2) -
          Math.abs(lateral) * 0.35;
        if (value > best) {
          best = value;
          point = q;
        }
      }
    }
    const aim = sub(point!, p),
      range = Math.max(1, flat(p, point!)),
      err = ([5, 2.5, 1.3][d] * Math.PI) / 180;
    this.wantYaw =
      Math.atan2(aim.z, aim.x) -
      Math.asin(0.65 / range) +
      (fight ? (rand() - 0.5) * err * 2 : 0);
    this.wantPitch = clamp(
      Math.atan2(aim.y - 1.44, range) +
        (w.gravity * range) / (2 * w.speed * w.speed) +
        (fight ? (rand() - 0.5) * err : 0),
      -0.96,
      1.134,
    );
    this.trigger =
      fight ||
      (this.recover
        ? !this.route.length && a.gel > 24
        : paintAt(g, point!) !== a.team);
    this.throwPod =
      (fight || !!relay) &&
      range < 11 &&
      range > 4 &&
      a.gel > 60 &&
      rand() < 0.35;
    if (fight && rand() < 0.22) this.sidestep *= -1;
  }
  tick(g: Session) {
    const { a, c } = this,
      { t, nav, difficulty: d } = g,
      p = a.p;
    if (a.reboot) {
      this.route = [];
      this.plan = 0;
      this.target = undefined;
      this.sighting = undefined;
      this.recover = false;
      this.state = "reboot";
      this.trigger = this.throwPod = false;
      return input();
    }
    if (a.ride) {
      this.state = "lift";
      this.plan = 0;
      return { ...input(), yaw: c.yaw, pitch: c.pitch };
    }
    c.jump = c.lift = false;
    if (t % 30 === a.id % 4) {
      this.stuck = flat(this.last, p) < 0.2 && !a.glide ? this.stuck + 30 : 0;
      this.last = p;
      if (this.stuck >= 90) {
        this.state = "escape";
        this.stuck = 0;
        this.replans++;
        this.avoid = this.goal;
        this.avoidUntil = t + 360;
        const escape = nav.nearest(
          p,
          (n) =>
            Math.abs(n.y - p.y) < 0.55 &&
            n.edges.length > 0 &&
            flat(n, p) > 1.35 &&
            g.phy.clear(add(p, v(0, 0.5)), add(n, v(0, 0.5))),
        );
        this.route = escape ? [escape] : [];
        this.plan = t + 45;
        c.jump = true;
      }
    }
    if (!this.recover && (a.gel < 20 || a.hp < 35)) {
      this.recover = true;
      this.plan = 0;
    }
    if (this.recover && a.gel >= 68 && (a.hp >= 70 || t - a.lastHit < 40)) {
      this.recover = false;
      this.plan = 0;
    }
    if (t >= this.plan) this.choose(g);
    while (
      this.route.length &&
      dist(p, this.route[0]) <
        (this.recover && this.route.length === 1 ? 0.11 : 0.76)
    )
      this.route.shift();
    const n = this.route[0];
    if (n?.lift && Math.abs(n.y - p.y) > 2) {
      const relay = g.relays[n.lift];
      if (relay.access(a, g)) {
        c.lift = true;
        return { ...input(), yaw: c.yaw, pitch: c.pitch, lift: true };
      }
      if (relay.owner !== a.team || a.cooldown) {
        this.route = [];
        this.plan = t + 1;
      }
    }
    if (!this.route.length && !this.recover)
      this.plan = Math.min(this.plan, t + 22);
    // Waypoints lie on cell boundaries. Steer into the painted cell itself.
    const surface =
      this.recover && n && this.route.length === 1 && flat(p, n) < 0.9
        ? deck(g, n)
        : undefined;
    const destination =
      surface && n && surface.cells[surface.index(n)] === a.team
        ? surface.point(surface.index(n))
        : n;
    const delta = sub(destination || p, p),
      heading = n ? Math.atan2(delta.z, delta.x) : c.yaw;
    if ((t + (a.id % 4)) % [18, 12, 9][d] === 0 || t === 1)
      this.perceive(g, heading);
    const rate = [0.085, 0.122, 0.17][d];
    c.yaw += clamp(arc(this.wantYaw - c.yaw), -rate, rate);
    c.pitch += clamp(this.wantPitch - c.pitch, -rate, rate);
    const locked =
      Math.abs(arc(this.wantYaw - c.yaw)) < 0.15 &&
      Math.abs(this.wantPitch - c.pitch) < 0.14;
    c.aim = this.state === "engage" && a.weapon === 2;
    c.slide =
      (this.recover && a.owner === a.team) ||
      (!this.recover &&
        this.state === "paint" &&
        !this.trigger &&
        !!n &&
        a.gel < 90 &&
        a.owner === a.team &&
        a.ground &&
        flat(p, n) > 1);
    c.fire = locked && this.trigger && !c.slide;
    c.pod = locked && this.throwPod && !c.slide;
    if (c.pod) this.throwPod = false;
    c.boost = a.charge === 100 && !c.slide;
    let move = n ? unit(v(delta.x, 0, delta.z)) : v();
    if (
      !this.recover &&
      this.state === "capture" &&
      this.goal &&
      Math.abs(flat(p, this.goal) - 4) < 1
    )
      move = v();
    if (
      this.state === "engage" &&
      this.sighting &&
      !this.recover &&
      a.ground &&
      p.y < 0.2
    ) {
      const range = flat(p, this.sighting);
      const offset = add(
        add(
          v(),
          dir(c.yaw),
          clamp((range - (a.weapon === 2 ? 12 : 7)) * 0.26, -0.85, 0.75),
        ),
        dir(c.yaw + Math.PI / 2),
        this.sidestep * 0.65,
      );
      const test = add(p, offset, 2);
      if (
        !g.map.solid(test, 0.65) &&
        !g.map.hole(test) &&
        Math.abs(test.x) < g.map.base &&
        Math.abs(test.z) < g.map.Z - 1 &&
        g.phy.clear(add(p, v(0, 0.6)), add(test, v(0, 0.6)))
      )
        move = add(offset, move, 0.27);
    }
    if (this.recover && n && this.route.length === 1)
      move = add(v(), move, clamp(flat(p, destination!) * 2.4, 0.12, 1));
    if (!this.recover && !c.slide && n && !n.lift)
      for (const b of g.players) {
        if (
          b === a ||
          b.reboot ||
          b.team !== a.team ||
          Math.abs(p.y - b.p.y) > 1
        )
          continue;
        const gap = flat(p, b.p);
        if (gap < 1.45)
          move = add(move, unit(sub(p, b.p)), (1.45 - gap) * 0.68);
      }
    const hold =
      this.recover && (a.owner === a.team || (a.refilling && a.gel < 70));
    c.x = hold ? 0 : dot(move, dir(c.yaw));
    c.z = hold ? 0 : dot(move, dir(c.yaw + Math.PI / 2));
    return c;
  }
}

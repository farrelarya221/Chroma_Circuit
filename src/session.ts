import { Relay, relays, transport } from "./relay";
import { arena } from "./map";
import { dist, rng, v, flat } from "./math";
import { Actor, type Command } from "./actor";
import { Physics } from "./physics";
import { Combat } from "./combat";
import { Bot } from "./bots";
import { Nav } from "./nav";
import { areas, percentages } from "./paint";
export function winner(score: number[]) {
  return Math.abs(score[1] - score[2]) < 1e-6 ? 0 : score[1] > score[2] ? 1 : 2;
}
export class Session {
  relays: Relay[] = [];
  points = [0, 0, 0];
  map;
  stations;
  players;
  hero;
  bots;
  rand;
  phy;
  nav;
  gun;
  t = 0;
  ready = 180;
  end = 0;
  paused = false;
  constructor(
    public seed = 42,
    public difficulty = 1,
    id = 0,
    auto = false,
    public circuit = false,
    weapon = 0,
  ) {
    this.map = arena(id);
    // On the playable side of the two spawn barriers, clear of the cut-out corners.
    const { base, Z } = this.map;
    this.stations = [-1, 1].flatMap((x) =>
      [-1, 1].map((z) => v(x * (base - (id === 0 ? 1.8 : 2)), 0, z * (Z - 2))),
    );
    this.rand = rng(seed);
    this.players = Array.from(
      { length: id === 2 ? 2 : 8 },
      (_, i) => new Actor(i, this.map.spawn(i)),
    );
    this.hero = this.players[0];
    if (id === 2) {
      this.ready = 0;
      this.players[1].team = 2;
      this.players[1].shield = 0;
    }
    this.bots =
      id === 2
        ? []
        : this.players.slice(auto ? 0 : 1).map((a) => new Bot(a, seed));
    this.nav = new Nav(this.map);
    if (id !== 2)
      this.relays = this.map.pads.map(
        (p, i) =>
          new Relay(
            i,
            p,
            this.map.ground,
            id === 1 ? v(p.x, 3, p.x) : undefined,
          ),
      );
    for (const r of this.relays)
      if (r.i) this.nav.connectLift(r.i, r.p, r.upper);
    for (const a of this.players)
      a.weapon = a.id && id !== 2 ? [0, 0, 1, 2][a.id % 4] : weapon;
    this.phy = new Physics(this.map, this.players);
    this.gun = new Combat(this.phy, this.rand, this.map.surfaces);
  }
  get score() {
    return areas(this.map.surfaces);
  }
  get result() {
    return {
      seed: this.seed,
      ticks: this.t,
      score: this.score,
      percent: percentages(this.score),
      points: [...this.points],
      winner: (this.circuit && winner(this.points)) || winner(this.score),
      stats: this.players.map(
        ({ area, kills, deaths, assists, captures, credit }) => ({
          area,
          kills,
          deaths,
          assists,
          captures,
          credit,
        }),
      ),
    };
  }
  respawn(a: Actor) {
    const slots = [0, 1, 2, 3].map((i) =>
      this.map.spawn((a.team - 1) * 4 + ((a.id + i) % 4)),
    );
    const p =
      slots.find(
        (q) =>
          !this.players.some((b) => a !== b && !b.reboot && dist(q, b.p) < 0.8),
      ) || slots[0];
    this.phy.warp(a, p);
    this.phy.bodies[a.id].collider(0).setEnabled(true);
    Object.assign(a, {
      previous: p,
      spawned: this.t,
      buffer: 0,
      coyote: 0,
      glide: false,
      sprint: false,
      refilling: false,
      marker: 0,
      ride: undefined,
      cooldown: 0,
      hp: 100,
      gel: 100,
      shield: 120,
      pod: 0,
      reboot: 0,
      ledger: [],
      ground: true,
      surface: this.map.ground,
      chip: 0,
    });
    this.gun.cue("spawn", a);
  }
  step(c: Command) {
    if (this.paused) return;
    if (this.end) {
      this.end = Math.min(109, this.end + 1);
      return;
    }
    if (this.ready) {
      this.ready--;
      this.hero.yaw = c.yaw;
      this.hero.pitch = c.pitch;
      return;
    }
    this.gun.t = ++this.t;
    const cmds = [
      c,
      {
        ...c,
        x: 0,
        z: 0,
        yaw: Math.PI,
        pitch: 0,
        fire: false,
        pod: false,
        jump: false,
        boost: false,
      },
    ];
    for (const b of this.bots) cmds[b.a.id] = b.tick(this);
    for (const a of this.players) {
      a.previous = a.p;
      a.refilling = false;
      if (a.reboot) {
        if (!--a.reboot) this.respawn(a);
        continue;
      }
      if (a.shield) a.shield--;
      if (a.boost) a.boost--;
      if (a.pod) a.pod--;
      if (a.marker) a.marker--;
      if (transport(a, this, cmds[a.id].lift)) continue;
      this.phy.move(a, a.motion(cmds[a.id], this.t));
      if (
        a.ground &&
        a.p.y < 0.2 &&
        this.stations.some((q) => flat(q, a.p) <= 1.65)
      ) {
        a.refilling = true;
        a.gel = Math.min(100, a.gel + 90 / 60);
      }
      if (a.p.y < -5) this.gun.down(a);
    }
    this.phy.world.step();
    for (const a of this.players)
      if (a.spawned !== this.t) this.gun.shoot(a, cmds[a.id], this.t);
    this.gun.step();
    relays(this);
    if (
      this.map.id !== 2 &&
      (this.t >= 10800 || (this.circuit && Math.max(...this.points) >= 200))
    ) {
      this.end = 1;
      this.gun.shots.length = 0;
    }
  }
  dispose() {
    this.phy.dispose();
  }
}

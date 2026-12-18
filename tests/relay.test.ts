import { beforeAll, test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Session } from "../src/session";
import { input } from "../src/actor";
import { transport } from "../src/relay";
beforeAll(async () => {
  await R.init();
});
test("capture, reset, loss, points, tie", () => {
  const g = new Session(1, 1, 0, false, true),
    r = g.relays[0];
  const ticks = (n: number) => {
    for (let i = 0; i < n; i++) r.update(g.points);
  };
  const paint = (n: number, team: number) =>
    r.cells.slice(0, n).forEach((j) => r.ground.set(j, team));
  paint(166, 1);
  ticks(155);
  expect(r.progress).toBe(0);
  paint(167, 1);
  ticks(149);
  expect(r.owner).toBe(0);
  paint(1, 2);
  ticks(1);
  expect(r.progress).toBe(0);
  paint(167, 1);
  ticks(150);
  expect(r.owner).toBe(1);
  ticks(59);
  expect(g.points[1]).toBe(0);
  ticks(1);
  expect(g.points[1]).toBe(1);
  paint(200, 2);
  ticks(89);
  expect(r.owner).toBe(1);
  ticks(1);
  expect(r.owner).toBe(0);
  ticks(60);
  expect(r.owner).toBe(2);
  g.points = [0, 200, 200];
  g.ready = 0;
  g.step(input());
  expect(g.end).toBe(1);
  expect(g.result.winner).toBe(2);
  g.dispose();
});
for (const id of [0, 1]) {
  test("lift and all routes " + id, () => {
    const g = new Session(42, 2, id),
      r = g.relays[1],
      a = g.hero;
    for (const pad of g.relays)
      for (const i of [0, 4])
        expect(g.nav.path(g.map.spawn(i), pad.p).length).toBeGreaterThan(1);
    g.phy.warp(a, r.p);
    expect(transport(a, g, true)).toBe(false);
    r.owner = 1;
    expect(transport(a, g, true)).toBe(true);
    r.owner = 2;
    for (let i = 1; i < 72; i++) transport(a, g, false);
    expect(a.p.y).toBeCloseTo(r.upper.y + 0.025);
    expect(a.cooldown).toBe(240);
    g.dispose();
  });
  test("full Circuit Control " + id, () => {
    const g = new Session(654, 2, id, true, true),
      c = input();
    for (let i = 0; i < 10980 && !g.end; i++) g.step(c);
    console.log(
      "control",
      id,
      g.points,
      g.result.percent,
      g.bots.map((b) => b.replans),
    );
    expect(g.end).toBe(1);
    expect(Math.max(...g.points)).toBeGreaterThan(0);
    expect(g.players.every((a) => a.area > 0)).toBe(true);
    g.dispose();
  });
  for (const weapon of [0, 1, 2])
    test("weapon " + weapon + " map " + id, () => {
      const g = new Session(1, 0, id, false, false, weapon),
        a = g.hero,
        c = input();
      c.fire = true;
      g.gun.shoot(a, c, 1);
      expect(a.gel).toBeCloseTo([96.8, 91, 92][weapon]);
      expect(g.gun.shots[0].reach).toBe([30, 22, 45][weapon]);
      g.dispose();
    });
}
test("neighboring decks receive paint without touching the hub underneath", () => {
  const g = new Session(1, 1, 1);
  const [, hub] = g.map.surfaces;
  g.gun.paint(g.hero, hub, { x: 1.76, y: 3, z: 1.76 }, 1, 7);
  expect(hub.counts[1]).toBeGreaterThan(0);
  expect(g.hero.area).toBeGreaterThan(hub.counts[1]);
  expect(g.map.ground.counts[1]).toBe(0);
  g.dispose();
});
test("credit belongs to the painter and regen only affects owner on team gel", () => {
  const g = new Session(1),
    r = g.relays[0];
  g.bots = [];
  g.players = g.players.slice(0, 2);
  const [a, b] = g.players;
  g.phy.warp(a, { x: 0, y: 0.02, z: 0 });
  a.gel = 5;
  r.cells.forEach((j) => r.ground.set(j, 1, b.id + 1));
  g.ready = 0;
  for (let i = 0; i < 150; i++) g.step(input());
  expect(b.captures).toBe(1);
  expect(a.captures).toBe(0);
  expect(a.gel).toBeCloseTo(25 + 10 / 60);
  g.dispose();
});

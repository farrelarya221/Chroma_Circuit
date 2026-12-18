import { beforeAll, test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Session } from "../src/session";
import { input } from "../src/actor";
import { v } from "../src/math";
beforeAll(async () => {
  await R.init();
});
test("enemy pigment slows and cannot kill", () => {
  const g = new Session(),
    a = g.hero,
    c = input();
  a.shield = 0;
  a.surface = g.map.ground;
  a.p = v();
  a.surface.stamp(a.p, 2, 2);
  c.x = c.z = 1;
  c.slide = true;
  for (let i = 0; i < 1300; i++) a.motion(c, i);
  expect(a.hp).toBe(25);
  expect(a.glide).toBe(false);
  expect(Math.hypot(a.speed.x, a.speed.z)).toBeCloseTo(3.8);
  g.dispose();
});
test("shield, allied fire, barrier, cover, dry fire", () => {
  const g = new Session(),
    [a, b, , , e] = g.players,
    c = input();
  g.gun.damage(a, e, 60);
  expect(e.hp).toBe(100);
  b.shield = 0;
  g.gun.damage(a, b, 60);
  expect(b.hp).toBe(100);
  expect(g.phy.clear(v(-33, 1, -5), v(-27, 1, -5), 1)).toBe(true);
  expect(g.phy.clear(v(-27, 1, -5), v(-33, 1, -5), 2)).toBe(false);
  expect(g.phy.clear(v(15, 1, 1), v(22, 1, 1))).toBe(false);
  a.gel = 1;
  c.fire = true;
  g.gun.shoot(a, c, 1);
  expect(g.gun.shots.length).toBe(0);
  g.dispose();
});
test("training target takes projectile damage", () => {
  const g = new Session(1, 1, 2),
    c = input();
  c.yaw = -0.072;
  c.pitch = -0.05;
  for (let i = 0; i < 130; i++) g.step(c);
  c.fire = true;
  for (let i = 0; i < 100; i++) g.step(c);
  expect(g.hero.kills).toBe(1);
  g.dispose();
});
test("walkable routes to every pad", () => {
  const g = new Session();
  for (const i of [0, 4])
    for (const p of g.map.pads)
      expect(g.nav.path(g.map.spawn(i), p).length).toBeGreaterThan(1);
  g.dispose();
});

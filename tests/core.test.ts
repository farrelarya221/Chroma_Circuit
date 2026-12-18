import { beforeAll, test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Surface, areas, percentages } from "../src/paint";
import { rng, v } from "../src/math";
import { arena } from "../src/map";
import { Physics } from "../src/physics";
import { Actor, input } from "../src/actor";
import { Combat } from "../src/combat";
beforeAll(async () => {
  await R.init();
});
test("ownership and overwrite", () => {
  const s = new Surface(v(), 5, 2);
  for (let i = 0; i < 80; i++) s.set(i, i < 48 ? 1 : 2);
  expect(percentages(s.counts)).toEqual([50, 30, 20]);
  for (let i = 0; i < 16; i++) {
    expect(s.set(i, 2)).toBe(0.0625);
    expect(s.set(i, 2)).toBe(0);
  }
  expect(percentages(s.counts)).toEqual([50, 20, 30]);
});
test("layers masks and 10000 stamps", () => {
  const m = arena(),
    r = rng(123),
    a = areas(m.surfaces);
  expect(m.ground.stamp(v(33), 2, 1)).toBe(0);
  m.surfaces[1].stamp(v(0, 3.4, -10), 1, 2);
  expect(m.ground.counts[2]).toBe(0);
  expect(m.surfaces[2].counts[0]).toBeCloseTo(Math.hypot(8, 3.4) * 3.2);
  for (let i = 0; i < 10000; i++) {
    const s = m.surfaces[i % 7];
    s.stamp(s.point(Math.floor(r() * s.cells.length)), r() * 2, 1 + (i % 2), i);
  }
  let sums = [0, 0, 0];
  for (const s of m.surfaces)
    s.cells.forEach((o, i) => (sums[o] += s.weights[i]));
  sums.forEach((n, i) => expect(areas(m.surfaces)[i]).toBeCloseTo(n, 6));
  expect(sums.reduce((a, b) => a + b)).toBeCloseTo(a[0], 6);
});
test("controller pulse glide jump cover", () => {
  const m = arena(),
    a = new Actor(0, v(-26, 0.02, 1)),
    p = new Physics(m, [a]),
    gun = new Combat(p, rng(12)),
    c = input();
  function run(n: number) {
    for (let i = 0; i < n; i++) {
      p.move(a, a.motion(c, ++tick));
      p.world.step();
      gun.shoot(a, c, tick);
      gun.step();
    }
  }
  let tick = 0;
  c.fire = true;
  run(60);
  expect(gun.serial).toBe(7);
  expect(a.area).toBeGreaterThan(0);
  c.fire = false;
  m.ground.stamp(a.p, 2, 1);
  run(3);
  c.slide = true;
  run(30);
  expect(a.glide).toBe(true);
  expect(a.gel).toBeGreaterThan(90);
  c.jump = true;
  run(1);
  c.jump = false;
  run(20);
  expect(a.p.y).toBeGreaterThan(1);
  c.x = 1;
  run(150);
  expect(a.p.x).toBeLessThan(-20);
  p.dispose();
});
test("ramp", () => {
  const m = arena(),
    a = new Actor(0, v(-17, 0.02, -10)),
    p = new Physics(m, [a]),
    c = input();
  c.x = 1;
  for (let i = 0; i < 160; i++) {
    p.move(a, a.motion(c, i));
    p.world.step();
  }
  expect(a.p.y).toBeCloseTo(3.4, 1);
  p.dispose();
});

import { beforeAll, test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Session, winner } from "../src/session";
import { input } from "../src/actor";
import { v } from "../src/math";
beforeAll(async () => {
  await R.init();
});
test("match and invariant", () => {
  const g = new Session(891, 1, 0, true),
    c = input();
  const total = g.score[0];
  for (let i = 0; i < 10980; i++) {
    g.step(c);
    if (i % 60 === 0)
      for (const a of g.players)
        expect(
          Math.abs(a.p.x) <= 36 &&
            Math.abs(a.p.z) <= 24 &&
            Number.isFinite(a.p.y),
        ).toBe(true);
  }
  console.log(
    g.result.percent,
    g.players.map((a) => [a.area | 0, a.kills, a.deaths]),
    g.bots.map((b) => b.replans),
  );
  expect(g.end).toBe(1);
  expect(g.t).toBe(10800);
  expect(g.score.reduce((a, b) => a + b)).toBeCloseTo(total, 6);
  expect(g.players.every((a) => a.area > 15)).toBe(true);
  expect(g.players.some((a) => a.kills)).toBe(true);
  const result = g.result;
  for (let i = 0; i < 200; i++) g.step(c);
  expect(g.result).toEqual(result);
  g.dispose();
});
test("shutdown assist and reboot", () => {
  const g = new Session(),
    [a, b, , , enemy] = g.players;
  g.ready = 0;
  enemy.shield = 0;
  g.gun.damage(b, enemy, 20);
  g.gun.damage(a, enemy, 80);
  g.gun.damage(a, enemy, 80);
  expect(a.kills).toBe(1);
  expect(b.assists).toBe(1);
  expect(enemy.reboot).toBe(240);
  for (let i = 0; i < 240; i++) g.step(input());
  expect(enemy.hp).toBe(100);
  expect(enemy.shield).toBe(120);
  g.dispose();
});
test("pod and ability", () => {
  const g = new Session(),
    c = input();
  g.ready = 0;
  g.hero.charge = 100;
  g.phy.warp(g.hero, v(-24, 0.03, 5));
  c.boost = c.pod = true;
  g.step(c);
  expect(g.hero.boost).toBe(360);
  expect(g.hero.pod).toBe(360);
  expect(g.hero.gel).toBe(65);
  for (let i = 0; i < 80; i++) g.step(c);
  expect(g.hero.area).toBeGreaterThan(1);
  expect(g.hero.charge).toBe(0);
  g.dispose();
  expect(winner([10, 1, 1])).toBe(0);
});

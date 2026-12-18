import { beforeAll, test, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Session } from "../src/session";
import { Actor, input } from "../src/actor";
import { v, add, flat, rng as seeded } from "../src/math";
import { weapons } from "../src/weapons";
beforeAll(async () => {
  await R.init();
});
test("sprint continues with zero ammunition and never spends gel", () => {
  const a = new Actor(0, v()),
    c = input();
  a.gel = 0;
  c.x = 1;
  c.slide = true;
  for (let t = 1; t <= 10800; t++) {
    a.lastShot = t;
    a.motion(c, t);
    if (t >= 16) expect(a.speed.x).toBeCloseTo(8.3);
  }
  expect(a.sprint).toBe(true);
  expect(a.gel).toBe(0);
});
test.each([0, 1, 2])(
  "four safe, functional corner refills on arena %i",
  (id) => {
    const g = new Session(130, 1, id);
    g.ready = 0;
    expect(g.stations).toHaveLength(4);
    for (const p of g.stations) {
      expect(g.map.hole(p) || g.map.solid(p, 0.45)).toBe(false);
      expect(Math.abs(p.x)).toBeLessThan(g.map.base);
      for (const a of [g.hero, g.players.at(-1)!]) {
        g.phy.warp(a, add(p, v(0, 0.02)));
        a.gel = 0;
        a.lastShot = g.t;
        a.shield = 9999;
        const cmd = input();
        g.step(cmd);
        expect(a.refilling).toBe(true);
        expect(a.gel).toBeCloseTo(1.5);
        if (a === g.hero) {
          for (let t = 0; t < 70; t++) g.step(cmd);
          expect(a.gel).toBe(100);
          g.phy.warp(a, v(0, 0.02, 0));
          g.step(cmd);
          expect(a.refilling).toBe(false);
        }
      }
    }
    g.dispose();
  },
);
test.each([0, 1, 2])(
  "shot travels past old limit up to new range %i",
  (weapon) => {
    const g = new Session(77, 1, 0, false, false, weapon),
      a = g.hero;
    g.phy.warp(a, v(-24, 0.02, 21.6));
    g.phy.world.step();
    const c = input();
    a.pitch = weapon === 1 ? 0.158 : 0.032;
    a.ads = true;
    c.fire = true;
    g.gun.shoot(a, c, 1);
    const shot = g.gun.shots[0],
      origin = shot.p;
    for (let i = 0; i < 100 && g.gun.shots.length; i++) g.gun.step();
    expect(flat(origin, shot.p)).toBeGreaterThan(weapons[weapon].range - 0.45);
    expect(shot.reach).toBeCloseTo(0);
    g.dispose();
  },
);
test("Reservoir mirrored spawns and routes have symmetric first steps", () => {
  const g = new Session(2, 1, 1);
  for (let slot = 0; slot < 4; slot++) {
    const a = g.nav.path(g.map.spawn(slot), g.relays[1].p);
    const b = g.nav.path(g.map.spawn(slot + 4), g.relays[2].p);
    expect(a.length).toEqual(b.length);
    for (let i = 0; i < a.length; i++) {
      expect(a[i].x + b[i].x).toBeCloseTo(0);
      expect(a[i].z + b[i].z).toBeCloseTo(0);
    }
  }
  g.dispose();
});
test("a runner can glide over a narrow trail under one shoe but not on hostile paint", () => {
  const g = new Session(188, 1, 2),
    a = g.hero,
    s = g.map.ground;
  const c = { ...input(), x: 1, slide: true };
  a.surface = s;
  a.p = v(-4.91, 0, 0.1);
  s.set(s.index(add(a.p, v(0, 0, 0.22))), 1);
  expect(a.owner).toBe(0);
  a.motion(c, 1);
  expect(a.glide).toBe(true);
  s.set(s.index(a.p), 2);
  a.motion(c, 2);
  expect(a.glide).toBe(false);
  g.dispose();
});
test("pulse trail supports straight sprint to glide across 100 seeds", () => {
  const g = new Session(1, 1, 2),
    a = g.hero;
  for (let i = 1; i <= 100; i++) {
    for (const j of g.map.ground.dirty) g.map.ground.set(j, 0);
    g.gun.events.length = 0;
    g.phy.warp(a, g.map.spawn(0));
    a.gel = 100;
    a.next = 0;
    a.speed = v();
    a.ground = true;
    g.gun.rand = seeded(i);
    for (let t = 0; t < 54; t++) g.step({ ...input(), fire: true });
    let touched = false;
    for (let t = 0; t < 70; t++) {
      g.step({ ...input(), slide: true, x: 1 });
      touched ||= a.glide;
    }
    expect(touched, "seed " + i).toBe(true);
  }
  g.dispose();
});

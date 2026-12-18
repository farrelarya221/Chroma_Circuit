import { beforeAll, expect, test } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Actor, input } from "../src/actor";
import { v } from "../src/math";
import {
  footPath,
  allyFade,
  Spring,
  sample,
  FollowCamera,
} from "../src/motion";
import { Session } from "../src/session";
beforeAll(async () => {
  await R.init();
});
test("zoom curve matches across frame rates and has no overshoot", () => {
  const state = [30, 60, 144].map((fps) => {
    const s = new Spring(4.55);
    for (let i = 0; i < fps / 6; i++) {
      const old = s.value;
      expect(s.step(3.3, 32, 1 / fps)).toBeLessThan(old);
      expect(s.value).toBeGreaterThanOrEqual(3.3);
    }
    return s.value;
  });
  expect(state[0]).toBeCloseTo(state[2], 10);
  expect(state[1]).toBeCloseTo(state[2], 10);
});
test("subtick samples interpolate position but never span a teleport", () => {
  const a = new Actor(0, v());
  a.p = v(0.1, 0.1, 0);
  expect(sample(a, 0.5)).toEqual(v(0.05, 0.05, 0));
  a.p = v(12, 3, 0);
  expect(sample(a, 0.5)).toEqual(a.p);
});
test("mouse look is immediate, zoom eases in and reboot clears the spring", () => {
  const g = new Session(7, 1, 2),
    rig = new FollowCamera(),
    c = input();
  const draw = () => rig.update(g, c, 80, 1 / 60, 0.5, false);
  draw();
  c.yaw = 1.7;
  g.hero.ads = true;
  const start = draw();
  expect(rig.yaw).toBeCloseTo(c.yaw);
  expect(start.lens).toBeGreaterThan(58);
  expect(start.lens).toBeLessThan(80);
  for (let i = 0; i < 30; i++) draw();
  expect(draw().lens).toBeCloseTo(58, 1);
  g.hero.ads = false;
  g.respawn(g.hero);
  expect(draw().lens).toBe(80);
  g.dispose();
});
test.each([0, 1])("only unlocked routes can skip the ramp on map %i", (id) => {
  const g = new Session(81, 1, id);
  for (const r of g.relays.slice(1)) {
    const walk = g.nav.path(r.p, r.upper),
      fast = g.nav.path(r.p, r.upper, 1 << r.i);
    expect(walk.length).toBeGreaterThan(fast.length);
    expect(walk.some((n, i) => n.exit && n.exit === walk[i + 1])).toBe(false);
    expect(fast.some((n, i) => n.exit && n.exit === fast[i + 1])).toBe(true);
  }
  g.dispose();
});
test("close allies fade over the reticle, distant and flankers remain visible", () => {
  expect(allyFade(v(2, 0, 0), v(0, 1.4), v(1))).toBeLessThan(0.1);
  expect(allyFade(v(2, 0, 2), v(0, 1.4), v(1))).toBe(1);
  expect(allyFade(v(8), v(0, 1.4), v(1))).toBe(1);
});
test.each([3.8, 6.2, 8.3])(
  "stance cancels floor travel and swing joins cleanly at %f m/s",
  (speed) => {
    const length = 1.65 + speed * 0.215;
    const dt = 1 / 60;
    const a = footPath(0, speed),
      b = footPath((speed * dt) / length, speed);
    expect(a.travel - b.travel).toBeCloseTo(speed * dt, 8);
    expect(b.lift).toBe(0);
    expect(footPath(0.63, speed).lift).toBeGreaterThan(0.15);
    const end = footPath(0.999999, speed);
    expect(end.travel).toBeCloseTo(a.travel, 4);
    expect(end.lift).toBeCloseTo(a.lift, 5);
  },
);

import { test, expect } from "vitest";
import { writeFileSync } from "node:fs";
import R from "@dimforge/rapier3d-compat";
import { Session } from "../src/session";
import { input } from "../src/actor";
if (process.env.BALANCE === "1")
  test("seeded match balance", async () => {
    await R.init();
    const results = [];
    const extra = process.env.RESERVOIR === "1";
    for (const id of extra ? [1] : [0, 1]) {
      const wins = [0, 0, 0];
      for (let seed = extra ? 31 : 1; seed <= (extra ? 90 : 30); seed++) {
        const g = new Session(seed, 1, id, true, false),
          c = input();
        let maxStill = 0,
          maxIdle = 0;
        let lifts = 0;
        const idle = g.players.map(() => 0);
        const last = g.players.map((a) => a.p),
          still = g.players.map(() => 0);
        while (!g.end) {
          g.step(c);
          if (!g.ready && g.t % 30 === 0)
            for (const b of g.bots) {
              const { a } = b,
                i = a.id;
              if (a.ride && a.ride.step <= 30) lifts++;
              still[i] =
                !a.reboot &&
                !a.ride &&
                (b.c.x || b.c.z) &&
                Math.hypot(last[i].x - a.p.x, last[i].z - a.p.z) < 0.15
                  ? still[i] + 0.5
                  : 0;
              maxStill = Math.max(maxStill, still[i]);
              idle[i] =
                !a.reboot &&
                !a.ride &&
                !a.glide &&
                Math.hypot(last[i].x - a.p.x, last[i].z - a.p.z) < 0.15
                  ? idle[i] + 0.5
                  : 0;
              maxIdle = Math.max(maxIdle, idle[i]);
              last[i] = a.p;
            }
        }
        const result = g.result;
        wins[result.winner]++;
        results.push({
          id,
          seed,
          winner: result.winner,
          coverage: result.percent,
          maxStill,
          maxIdle,
          lifts,
          paint: g.players.map((a) => Math.floor(a.area)),
          replans: g.bots.map((b) => b.replans),
          kills: g.players.map((a) => a.kills),
        });
        expect(maxStill).toBeLessThanOrEqual(5);
        expect(maxIdle).toBeLessThanOrEqual(5);
        expect(result.ticks).toBe(10800);
        g.dispose();
      }
      console.log(id, wins);
      writeFileSync(
        extra
          ? "evidence/paired-reservoir.json"
          : "evidence/paired-arenas.json",
        JSON.stringify(results, null, 2),
      );
    }
  }, 450000);
else
  test("seeded commands repeat", async () => {
    await R.init();
    const run = () => {
      const g = new Session(198, 1, 1, true, true);
      for (let i = 0; i < 420; i++) g.step(input());
      const result = g.result;
      g.dispose();
      return result;
    };
    expect(run()).toEqual(run());
  });

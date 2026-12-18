import { Surface } from "./paint";
import { v, add, type Vec } from "./math";
export type Block = {
  p: Vec;
  size: Vec;
  kind: string;
  team?: number;
  s?: Surface;
};
export function arena(id = 0) {
  if (id === 2) {
    const ground = new Surface(v(), 16, 16);
    const blocks: Block[] = [
      { p: v(0, -0.12), size: v(16, 0.24, 16), s: ground, kind: "ground" },
    ];
    for (const k of [-1, 1])
      for (const x of [true, false])
        blocks.push({
          kind: "rail",
          p: x ? v(8 * k, 2, 0) : v(0, 2, 8 * k),
          size: x ? v(0.2, 5, 16) : v(16, 5, 0.2),
        });
    return {
      X: 8,
      Z: 8,
      id,
      base: 8,
      blocks,
      ground,
      surfaces: [ground],
      pads: [v(2, 0, 3)],
      spawn: (i: number) => (i ? v(4, 0.02, 0) : v(-5, 0.02, 0)),
      solid: () => false,
      hole: () => false,
    };
  }
  if (id === 1) return reservoir();
  const X = 36,
    Z = 24,
    base = 29,
    blocks: Block[] = [],
    surfaces: Surface[] = [],
    pads = [v(), v(-3, 0, -14), v(3, 0, 14)];
  function block(p: Vec, size: Vec, kind: string, team?: number) {
    blocks.push({ p, size, kind, team });
  }
  function slab(s: Surface) {
    surfaces.push(s);
    blocks.push({
      p: add(s.p, s.n, -0.12),
      size: v(s.width, 0.24, s.depth),
      kind: "floor",
      s,
    });
  }
  const hole = (p: Vec) => Math.abs(p.x) > 30 && Math.abs(p.z) > 18;
  for (const k of [-1, 1]) {
    block(v(k * (X + 0.15), 2, 0), v(0.3, 6, Z * 2), "rail");
    block(v(0, 2, k * (Z + 0.15)), v(2 * X, 6, 0.3), "rail");
    block(v(k * base, 2, 0), v(0.08, 6, 2 * Z), "base", k < 0 ? 1 : 2);
    for (const [x, z, w, d, h] of [
      [8, -3, 3, 2, 1.35],
      [4, 4, 2, 2, 2.4],
      [19, 1, 2, 4, 1.65],
      [24, -8, 3, 3, 2.4],
      [22, 13, 4, 2, 1.2],
      [13, -17, 3, 3, 1.8],
      [6, 19, 5, 2, 1.3],
      [26, -19, 2, 3, 2.2],
    ]) {
      block(
        v(k * x, h / 2, k * z),
        v(w, h, d),
        Math.abs(z) > 5 ? "plant" : "cover",
      );
    }
  }
  for (const z of [-10, 10])
    for (const k of [-1, 1])
      for (const j of [-1, 1])
        block(v(k * 6, 1.59, z + j * 2), v(0.26, 3.18, 0.26), "post");
  const solid = (p: Vec, margin = 0) =>
    blocks.some(
      (b) =>
        ["plant", "cover", "post"].includes(b.kind) &&
        Math.abs(b.p.x - p.x) < b.size.x / 2 + margin &&
        Math.abs(b.p.z - p.z) < b.size.z / 2 + margin,
    );
  const ground = new Surface(
    v(),
    2 * X,
    2 * Z,
    0,
    0,
    (p) =>
      Math.abs(p.x) < base &&
      !solid(p) &&
      !(
        Math.abs(p.x) > 7 &&
        Math.abs(p.x) < 15 &&
        Math.abs(Math.abs(p.z) - 10) < 1.6
      ),
  );
  surfaces.push(ground);
  for (const [x, w, d] of [
    [0, 60, 48],
    [-33, 6, 36],
    [33, 6, 36],
  ])
    blocks.push({
      p: v(x, -0.12),
      size: v(w, 0.24, d),
      kind: "ground",
      s: ground,
    });
  for (const z of [-10, 10]) {
    slab(new Surface(v(0, 3.4, z), 14, 7));
    for (const k of [-1, 1])
      slab(
        new Surface(
          v(11 * k, 1.7, z),
          Math.hypot(8, 3.4),
          3.2,
          -k * Math.atan2(3.4, 8),
        ),
      );
  }

  const spawn = (i: number) =>
    v(
      (i < 4 ? -1 : 1) * (X - 3),
      0.025,
      [-2, -5, 2, 5][i % 4] * (i < 4 ? 1 : -1),
    );
  return { id, X, Z, base, hole, solid, blocks, surfaces, ground, pads, spawn };
}
function reservoir() {
  const X = 32,
    Z = 32,
    base = 26,
    blocks: Block[] = [],
    surfaces: Surface[] = [],
    pads = [v(), v(-7, 0, -15), v(7, 0, 15)];
  const hole = () => false;
  const a = Math.PI / 4;
  for (const k of [-1, 1]) {
    blocks.push(
      { kind: "rail", p: v(k * 32.15, 2, 0), size: v(0.3, 6, 64) },
      { kind: "rail", p: v(0, 2, k * 32.15), size: v(64, 6, 0.3) },
      {
        kind: "base",
        team: k < 0 ? 1 : 2,
        p: v(k * base, 2, 0),
        size: v(0.08, 6, 64),
      },
      { kind: "tank", p: v(k * 18, 3, 0), size: v(6.5, 6, 6.5) },
    );
    for (const [x, z, w, d] of [
      [3, 17, 3, 3],
      [21, -12, 2, 6],
      [3, -8, 3, 2],
      [14, -23, 5, 2],
      [23, 20, 4, 3],
      [0, 25, 2, 5],
    ])
      blocks.push({
        kind: "cover",
        p: v(k * x, 0.85, k * z),
        size: v(w, 1.7, d),
      });
  }
  const solid = (p: Vec, margin = 0) =>
    blocks.some((b) =>
      b.kind === "tank"
        ? Math.hypot(b.p.x - p.x, b.p.z - p.z) < 3.25 + margin
        : b.kind === "cover" &&
          Math.abs(b.p.x - p.x) < b.size.x / 2 + margin &&
          Math.abs(b.p.z - p.z) < b.size.z / 2 + margin,
    );
  const ground = new Surface(v(), 64, 64, 0, 0, (p) => {
    const x = Math.abs(p.x + p.z) * Math.SQRT1_2,
      z = Math.abs(p.x - p.z) * Math.SQRT1_2;
    return (
      Math.abs(p.x) < base &&
      !solid(p) &&
      !(Math.min(x, z) < 2.5 && Math.max(x, z) > 14.5 && Math.max(x, z) < 22.5)
    );
  });
  surfaces.push(ground);
  blocks.push({
    kind: "ground",
    s: ground,
    p: v(0, -0.12),
    size: v(64, 0.24, 64),
  });
  function deck(s: Surface) {
    surfaces.push(s);
    blocks.push({
      p: add(s.p, s.n, -0.12),
      size: v(s.width, 0.24, s.depth),
      kind: "floor",
      s,
    });
  }
  deck(new Surface(v(0, 3), 5, 5, 0, a));
  for (const yaw of [a, -a])
    for (const k of [-1, 1]) {
      const pos = (l: number, h: number) =>
        v(k * l * Math.cos(yaw), h, k * l * Math.sin(yaw));
      deck(new Surface(pos(8.5, 3), 12, 5, 0, yaw));
      deck(
        new Surface(
          pos(18.5, 1.5),
          Math.hypot(8, 3),
          5,
          -k * Math.atan2(3, 8),
          yaw,
        ),
      );
    }
  const spawn = (i: number) =>
    v((i < 4 ? -1 : 1) * 29, 0.025, [-2, -5, 2, 5][i % 4] * (i < 4 ? 1 : -1));
  return {
    id: 1,
    X,
    Z,
    base,
    hole,
    solid,
    blocks,
    surfaces,
    ground,
    pads,
    spawn,
  };
}
export type Arena = ReturnType<typeof arena>;
export function rampVertices(s: Surface) {
  const out: number[] = [];
  for (const k of [-1, 1])
    for (const end of [-1, 1]) {
      const x = end * s.width * 0.5 * Math.cos(s.slope),
        z = k * s.depth * 0.5;
      out.push(
        x,
        -s.p.y - 0.1,
        z,
        x,
        Math.sin(s.slope) * end * s.width * 0.5,
        z,
      );
    }
  return out;
}

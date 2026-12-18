import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "./math";
import type { Arena } from "./map";
const navy = 0x132038,
  slate = 0x38506a,
  white = 0xfff9e7,
  teal = 0x00d5bc,
  yellow = 0xffb419;
export const colors = ["#e6e1d3", "#10cfc0", "#f9a62b"];
export class Batch {
  constructor(private low = false) {}
  parts: T.BufferGeometry[] = [];
  put(
    source: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    c: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = source.index ? source.toNonIndexed() : source;
    g.deleteAttribute("uv");
    g.rotateZ(rz);
    g.rotateX(rx);
    g.rotateY(ry);
    g.translate(x, y, z);
    const count = g.attributes.position.count,
      arr = new Float32Array(count * 3),
      color = new T.Color(c);
    for (let i = 0; i < count; i++) color.toArray(arr, i * 3);
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    this.parts.push(g);
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    r = 0,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    this.put(
      r && (!this.low || r > 0.1)
        ? new RoundedBoxGeometry(w, h, d, 1, r)
        : new T.BoxGeometry(w, h, d),
      x,
      y,
      z,
      c,
      rx,
      ry,
      rz,
    );
  }
  tube(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
    axis = "y",
    n = 12,
    top = r,
  ) {
    this.put(
      new T.CylinderGeometry(top, r, h, this.low ? Math.min(8, n) : n),
      x,
      y,
      z,
      c,
      axis === "z" ? Math.PI / 2 : 0,
      0,
      axis === "x" ? Math.PI / 2 : 0,
    );
  }
  mesh(material?: T.MeshStandardMaterial) {
    const mesh = new T.Mesh(
      mergeGeometries(this.parts),
      material ??
        new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.51,
          metalness: 0.09,
        }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    this.parts = [];
    return mesh;
  }
}
export function garden(m: Arena, low = false) {
  const b = new Batch(low),
    rand = rng(19),
    { X, Z } = m;
  function shrub(x: number, y: number, z: number, size: number) {
    for (let i = 0; i < 13; i++) {
      const a = rand() * 6.28,
        h = (0.38 + rand() * 0.62) * size;
      b.put(
        new T.OctahedronGeometry(1).scale(0.185 * size, h, 0.115 * size),
        x + Math.sin(a) * size * 0.3,
        y + h * 0.35,
        z + Math.cos(a) * size * 0.3,
        [0x146963, 0x2b9d79, 0x87c84d, 0xc3e76b][i % 4],
        rand() * 1.17,
        a,
      );
    }
  }
  for (const {
    p: { x, y, z },
    size: { x: w, y: h, z: d },
    kind,
    team,
  } of m.blocks) {
    if (kind === "rail" || kind === "ground" || kind === "floor") continue;
    if (kind === "tank") {
      b.tube(x, y, z, 3.22, h, 0x008ec7, "y", 32);
      for (const height of [0.25, 1, 4.8, 5.7])
        b.tube(x, height, z, 3.28, 0.38, height > 5 ? yellow : navy, "y", 32);
      for (let i = 0; i < 10; i++)
        b.tube(
          x + 3.2 * Math.cos(i * 0.628),
          3,
          z + 3.2 * Math.sin(i * 0.628),
          0.155,
          6,
          white,
        );
      continue;
    }
    if (kind === "base") {
      for (let i = -16; i <= 16; i += 4)
        b.box(x, 0.018, i, 0.18, 0.032, 3.5, team === 1 ? teal : yellow);
      continue;
    }
    b.box(x, y, z, w, h, d, slate, 0.095);
    b.box(x, 0.17, z, w + 0.04, 0.3, d + 0.04, navy);
    b.box(
      x,
      h * 0.56,
      z,
      w + 0.045,
      h * 0.61,
      d + 0.045,
      kind === "plant" ? 0x84aca7 : white,
      0.06,
    );
    b.box(
      x,
      h - 0.104,
      z,
      w + 0.067,
      0.068,
      d + 0.067,
      kind === "plant" ? teal : yellow,
    );
    for (const k of [-1, 1])
      for (const l of [-1, 1])
        b.box(
          x + k * (w / 2 - 0.12),
          y,
          z + l * (d / 2 - 0.12),
          0.29,
          h + 0.046,
          0.29,
          navy,
          0.04,
        );
    if (kind === "cover") {
      // Recessed vents, clasp and caution corners on the two broad faces.
      for (const side of [-1, 1]) {
        const front = z + side * (d / 2 + 0.035);
        b.box(x, y, front, w * 0.54, 0.27, 0.035, slate);
        b.box(x, y, front + side * 0.022, w * 0.47, 0.17, 0.018, navy);
        for (let i = -2; i <= 2; i++)
          b.box(
            x + i * w * 0.075,
            y,
            front + side * 0.037,
            0.06,
            0.16,
            0.014,
            white,
            0,
            0.31,
          );
        for (const j of [-1, 1])
          b.box(x + w * 0.36 * j, h * 0.875, front, 0.15, 0.18, 0.05, yellow);
      }
    }
    if (kind === "plant") {
      for (let i = -1; i < 2; i++) shrub(x + i * w * 0.28, h, z, 0.72);
      for (let i = 0; i < (low ? 3 : 9); i++) {
        const a = i * 2.4;
        b.put(
          new T.IcosahedronGeometry(0.127),
          x + Math.cos(a) * w * 0.32,
          h + 0.49 + 0.12 * Math.sin(4 * a),
          z + Math.sin(a) * 0.43,
          i % 2 ? 0xff524d : 0xffbf31,
        );
      }
    } else
      for (const k of [-1, 1])
        for (let i = -1; i < 2; i++)
          b.box(
            x + k * (w / 2 + 0.04),
            y,
            z + i * 0.245,
            0.05,
            0.38,
            0.116,
            slate,
            0,
            0,
            -0.42,
          );
  }
  for (const k of [-1, 1]) {
    for (let i = -X; i <= X; i += 4)
      b.box(i, 0.59, k * Z, 0.155, 1.18, 0.155, slate);
    for (let i = -Z; i <= Z; i += 4)
      b.box(k * X, 0.59, i, 0.155, 1.18, 0.155, slate);
    for (const y of [0.14, 1.13]) {
      b.box(0, y, k * Z, 2 * X, 0.116, 0.15, white);
      b.box(k * X, y, 0, 0.15, 0.116, 2 * Z, white);
    }
    if (m.id === 0)
      for (const x of [-6, 6])
        for (const z of [8, 12]) {
          b.tube(x, 1.59, k * z, 0.13, 3.2, slate);
          b.tube(x, 0.24, k * z, 0.31, 0.48, navy);
        }
    if (m.id === 0)
      for (const z of [6.5, 13.5]) {
        b.box(0, 3.31, z * k, 14, 0.18, 0.09, navy);
        b.box(0, 3.35, z * k, 13.6, 0.055, 0.1, yellow);
      }
  }
  return b.mesh();
}
export function skyline(m: Arena, low = false) {
  const b = new Batch(low),
    rand = rng(100);
  for (let i = 0; i < (low ? 32 : 64); i++) {
    const a = (6.28 * i) / (low ? 32 : 64),
      r = 51 + rand() * 34,
      x = r * Math.sin(a),
      z = r * Math.cos(a),
      h = rand() * 26;
    b.tube(x, -24 + h / 2, z, 2 + rand() * 4, 48 + h, 0x80b4c6, "y", 8);
    b.tube(x, h, z, 3.3, 2, white, "y", 8);
    b.tube(x, h + 3, z, 0.27, 7, white);
    if (!low)
      for (let j = 2; j < h; j += 3.2)
        b.tube(x, h - j, z, 3.82, 0.39, j > 5 ? 0x376987 : 0x27d8d3, "y", 8);
  }
  for (const k of [-1, 1]) {
    if (m.id === 1) {
      for (let j = -3; j <= 3; j++) {
        b.tube(13 * j, -2, 40 * k, 5, 15, 0x366ca0, "y", 18);
        b.tube(13 * j, 5.6, 40 * k, 5.3, 0.7, yellow, "y", 18);
        b.tube(13 * j, 6.5, 40 * k, 4.2, 1, navy, "y", 18);
        b.tube(38 * k, 1, j * 12, 1.35, 12, slate, "z");
      }
      continue;
    }
    const x = k * (m.X + 10);
    b.tube(x, -13, 0, 9, 39, 0xc0d7d3, "y", 24);
    b.tube(x, 6, 0, 11, 1, navy, "y", 24);
    b.tube(x, 7, 0, 11.2, 0.66, white, "y", 24);
    b.put(
      new T.SphereGeometry(9, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      x,
      7,
      0,
      0x35cbd0,
    );
    for (let i = 0; i < 6; i++)
      b.put(
        new T.TorusGeometry(9.06, 0.14, 5, 24),
        x,
        7,
        0,
        white,
        0,
        (i * Math.PI) / 6,
      );
    b.tube(x, 16, 0, 2, 0.7, white);
    for (let j = -2; j <= 2; j++) {
      const z = k * (m.Z + 6),
        w = j * 14;
      b.tube(w, -14, z, 4, 28, 0xc3dbd9);
      b.tube(w, 0, z, 5, 1, slate);
      b.put(new T.IcosahedronGeometry(3.4, 1), w, 0.9, z, 0x459d7b);
      if (j % 2 === 0) {
        // Fan palms on the islands outside the playable rails.
        for (let n = 0; n < 9; n++)
          b.tube(
            w + 0.011 * n * n,
            2.5 + n * 0.65,
            z,
            0.37 - 0.014 * n,
            0.73,
            n % 2 ? 0x955433 : 0xb26f42,
            "y",
            8,
            0.34 - 0.014 * n,
          );
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4;
          for (let n = 0; n < 3; n++) {
            const r = 0.64 + n * 1.09;
            b.put(
              new T.OctahedronGeometry(1).scale(0.63 - n * 0.12, 0.19, 1.01),
              w + 0.8 + Math.sin(a) * r,
              7.86 + 0.36 * Math.sin(i * 1.2) + 0.6 * n - 0.42 * n * n,
              z + Math.cos(a) * r,
              [0x2ab48b, 0x60bf55, 0x1f9768][i % 3],
              n * 0.52 - 0.43,
              a,
            );
          }
        }
        continue;
      }
      b.box(w, 3.4, z, 0.38, 7, 0.38, white);
      b.box(w, 6.8, z, 9, 0.25, 4, white, 0, 0, 0.32 * k);
      for (let l = -2; l <= 2; l++)
        b.box(w + l * 1.75, 6.96, z, 1.63, 0.05, 3.8, 0x235381, 0, 0, 0.32 * k);
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4;
    b.put(
      new T.IcosahedronGeometry(1, 1).scale(21, 10 + rand() * 20, 23),
      94 * Math.cos(a),
      -6,
      94 * Math.sin(a),
      i % 2 ? 0x1a7774 : 0x295d83,
    );
  }
  const mesh = b.mesh();
  mesh.castShadow = false;
  return mesh;
}

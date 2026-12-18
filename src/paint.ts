import { add, sub, dot, dir, clamp, type Vec } from "./math";
export class Surface {
  cols: number;
  rows: number;
  cells: Uint8Array;
  authors: Uint8Array;
  weights: Float64Array;
  counts = [0, 0, 0];
  dirty = new Set<number>();
  u: Vec;
  w: Vec;
  n: Vec;
  constructor(
    public p: Vec,
    public width: number,
    public depth: number,
    public slope = 0,
    public yaw = 0,
    valid: (p: Vec) => boolean = () => true,
  ) {
    this.u = dir(yaw, slope);
    this.w = dir(yaw + Math.PI / 2);
    this.n = dir(yaw, slope + Math.PI / 2);
    this.cols = Math.ceil(width * 4);
    this.rows = Math.ceil(depth * 4);
    this.cells = new Uint8Array(this.cols * this.rows);
    this.authors = new Uint8Array(this.cells.length);
    this.weights = new Float64Array(this.cells.length);
    for (let i = 0; i < this.cells.length; i++) {
      if (!valid(this.point(i))) continue;
      this.counts[0] += this.weights[i] =
        Math.min(0.25, width - (i % this.cols) * 0.25) *
        Math.min(0.25, depth - Math.floor(i / this.cols) * 0.25);
    }
  }
  point(i: number) {
    const x = (i % this.cols) / 4,
      z = Math.floor(i / this.cols) / 4;
    return add(
      add(
        this.p,
        this.u,
        x + Math.min(0.25, this.width - x) / 2 - this.width / 2,
      ),
      this.w,
      z + Math.min(0.25, this.depth - z) / 2 - this.depth / 2,
    );
  }
  uv(p: Vec) {
    const d = sub(p, this.p);
    return [
      dot(d, this.u) + this.width / 2,
      dot(d, this.w) + this.depth / 2,
      dot(d, this.n),
    ];
  }
  index(p: Vec) {
    let [x, z] = this.uv(p);
    if (
      x < -1e-5 ||
      z < -1e-5 ||
      x > this.width + 0.00001 ||
      z > this.depth + 0.00001
    )
      return -1;
    return (
      clamp(Math.floor(x * 4), 0, this.cols - 1) +
      this.cols * clamp(Math.floor(z * 4), 0, this.rows - 1)
    );
  }
  set(i: number, team: number, author = 0) {
    const old = this.cells[i],
      a = this.weights[i];
    if (!a || team === old) return 0;
    this.cells[i] = team;
    this.authors[i] = author;
    this.counts[old] -= a;
    this.counts[team] += a;
    this.dirty.add(i);
    return a;
  }
  stamp(
    p: Vec,
    r: number,
    team: number,
    seed = 0,
    clear?: (q: Vec) => boolean,
    author = 0,
  ) {
    let [u, w, h] = this.uv(p),
      total = 0;
    if (Math.abs(h) > r) return 0;
    for (
      let z = Math.max(0, Math.floor(4 * (w - r)));
      z < Math.min(this.rows, 4 * (w + r));
      z++
    )
      for (
        let x = Math.max(0, Math.floor(4 * (u - r)));
        x < Math.min(this.cols, 4 * (u + r));
        x++
      ) {
        const i = z * this.cols + x;
        if (!this.weights[i] || this.cells[i] === team) continue;
        const q = this.point(i),
          d = sub(p, q),
          noise = seed
            ? 1 - 0.22 * ((Math.imul(i ^ seed, 1597334677) >>> 16) / 65536)
            : 1;
        if (dot(d, d) <= r * r * noise && (!clear || clear(q)))
          total += this.set(i, team, author);
      }
    return total;
  }
}
export function areas(surfaces: Surface[]) {
  return [0, 1, 2].map((i) => surfaces.reduce((n, s) => n + s.counts[i], 0));
}
export function percentages(a: number[]) {
  const total = a.reduce((x, y) => x + y),
    raw = a.map((x) => Math.round((x / total) * 1000));
  raw[raw.indexOf(Math.max(...raw))] += 1000 - raw[0] - raw[1] - raw[2];
  return raw.map((x) => x / 10);
}

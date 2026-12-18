import { v, flat, dist, add, type Vec } from "./math";
import type { Arena } from "./map";
export type Node = Vec & { edges: Node[]; lift?: number; exit?: Node };
export class Nav {
  nodes: Node[] = [];
  constructor(public m: Arena) {
    for (let x = 2 - m.X; x < m.X; x += 2)
      for (let z = 2 - m.Z; z < m.Z; z += 2) {
        const p = v(x, 0, z);
        if (m.solid(p, 0.7) || m.hole(p)) continue;
        if (m.id === 1) {
          const side = Math.abs(Math.abs(x) - Math.abs(z)) * Math.SQRT1_2,
            axis = (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2;
          if (side > 2 && side < 3.15 && axis > 14 && axis < 23) continue;
          if (side < 2 && axis > 3)
            p.y = Math.max(0, Math.min(3, (22.5 - axis) * 0.375));
        } else if (
          Math.abs(Math.abs(z) - 10) < 2 &&
          Math.abs(x) <= 16 &&
          Math.abs(x) >= 6
        )
          p.y = Math.min(3.4, Math.max(0, (15 - Math.abs(x)) * 0.425));
        if (m.id === 0 && Math.abs(z) === 10 && Math.abs(x) < 6)
          this.nodes.push({ ...p, y: 3.4, edges: [] });
        if (m.id === 1 && p.y === 3) this.nodes.push({ ...p, y: 0, edges: [] });
        this.nodes.push({ ...p, edges: [] });
      }
    for (const n of this.nodes)
      for (const b of this.nodes) {
        if (
          n === b ||
          Math.abs(n.x - b.x) > 2 ||
          Math.abs(n.z - b.z) > 2 ||
          Math.abs(n.y - b.y) > 1.12
        )
          continue;
        if (!!n.y !== !!b.y) {
          const low = n.y ? b : n;
          if (m.id === 0 && (n.z !== b.z || Math.abs(low.x) < 16)) continue;
          if (
            m.id === 1 &&
            ((Math.abs(low.x) + Math.abs(low.z)) * Math.SQRT1_2 < 22.5 ||
              Math.abs(Math.abs(low.x) - Math.abs(low.z)) > 2)
          )
            continue;
        }
        if (!m.solid(add(add(v(), n, 0.5), b, 0.5), 0.59)) n.edges.push(b);
      }
  }
  connectLift(id: number, low: Vec, high: Vec) {
    const endpoints = [low, high].map((p) => {
      const edges = this.nodes.filter(
        (n) =>
          !n.lift &&
          Math.abs(n.y - p.y) < 0.15 &&
          flat(n, p) < 2.9 &&
          !this.m.solid(add(add(v(), p, 0.5), n, 0.5), 0.5),
      );
      const n: Node = { ...p, edges, lift: id };
      if (!edges.length) throw Error("Unreachable lift " + id);
      for (const b of edges) b.edges.push(n);
      this.nodes.push(n);
      return n;
    });
    endpoints[0].exit = endpoints[1];
    endpoints[1].exit = endpoints[0];
  }
  nearest(p: Vec, valid?: (n: Node) => boolean) {
    let best: Node | undefined,
      d = Infinity;
    for (const n of this.nodes) {
      const r = (p.x - n.x) ** 2 + (p.z - n.z) ** 2 + (p.y - n.y) ** 2;
      // At a half-grid spawn, choose the tie toward the centre on either side.
      const tied = best && Math.abs(r - d) < 1e-8 && this.m.id === 1;
      const closer =
        tied && best && (n.x - best.x) * p.x + (n.z - best.z) * p.z < 0;
      if ((r < d - 1e-8 || closer) && (!valid || valid(n))) {
        best = n;
        d = r;
      }
    }
    return best;
  }
  path(a: Vec, b: Vec, lifts = 0) {
    const start =
        this.nearest(
          a,
          (n) => Math.abs(n.y - a.y) < 0.85 && n.edges.length > 0,
        ) ?? this.nearest(a)!,
      end =
        this.nearest(
          b,
          (n) => Math.abs(n.y - b.y) < 0.85 && n.edges.length > 0,
        ) ?? this.nearest(b)!;
    // Use local forward order for equal-cost A* alternatives. World array
    // order otherwise sends both teams toward the negative X/Z branches.
    const direction =
      this.m.id === 1 && (a.x > 0 || (a.x === 0 && a.z > 0)) ? -1 : 1;
    const open = [start],
      cost = new Map([[start, 0]]),
      prior = new Map<Node, Node>();
    while (open.length) {
      let index = 0,
        min = Infinity;
      for (let i = 0; i < open.length; i++) {
        const n = open[i],
          f = cost.get(n)! + flat(n, end) * (lifts ? 0.7 : 1);
        const earlier =
          direction * ((n.x - open[index].x) * 100 + n.z - open[index].z) < 0;
        if (
          f < min - 1e-8 ||
          (this.m.id === 1 && Math.abs(f - min) < 1e-8 && earlier)
        ) {
          min = f;
          index = i;
        }
      }
      const cur = open.splice(index, 1)[0];
      if (cur === end) {
        const route = [cur];
        while (prior.has(route[0])) route.unshift(prior.get(route[0])!);
        return route;
      }
      const canLift = cur.exit && cur.lift && lifts & (1 << cur.lift);
      for (const n of canLift ? [...cur.edges, cur.exit!] : cur.edges) {
        const d = cost.get(cur)! + (n === cur.exit ? 1.2 * 6.2 : dist(cur, n));
        if (d < (cost.get(n) ?? Infinity)) {
          cost.set(n, d);
          prior.set(n, cur);
          if (!open.includes(n)) open.push(n);
        }
      }
    }
    return [];
  }
}

export type Vec = { x: number; y: number; z: number };
export const v = (x = 0, y = 0, z = 0) => ({ x, y, z }),
  add = (a: Vec, b: Vec, t = 1) =>
    v(a.x + b.x * t, a.y + b.y * t, a.z + b.z * t),
  sub = (a: Vec, b: Vec) => add(a, b, -1),
  dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z,
  len = (a: Vec) => Math.sqrt(dot(a, a)),
  dist = (a: Vec, b: Vec) => len(sub(a, b)),
  flat = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z),
  unit = (a: Vec) => add(v(), a, 1 / (len(a) || 1)),
  clamp = (x: number, l = 0, h = 100) => Math.max(l, Math.min(h, x)),
  dir = (yaw: number, pitch = 0) =>
    v(
      Math.cos(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.sin(yaw) * Math.cos(pitch),
    );
export function rng(seed: number) {
  let s = seed || 12345;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const blend = (a: Vec, b: Vec, f: number) =>
  v(mix(a.x, b.x, f), mix(a.y, b.y, f), mix(a.z, b.z, f));
export const arc = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
export const ease = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

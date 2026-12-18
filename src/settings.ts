export const defaults = {
  version: 1,
  master: 70,
  music: 35,
  sfx: 70,
  sensitivity: 100,
  invert: false,
  fov: 72,
  quality: 1,
  reduced: false,
  patterns: false,
  en: false,
};
export let saved = true;
export function save(key: string, data: unknown) {
  try {
    localStorage.setItem("chroma." + key + ".v1", JSON.stringify(data));
  } catch {
    saved = false;
  }
}
export function load<T extends object>(key: string, fallback: T): T {
  try {
    const raw = JSON.parse(
      localStorage.getItem("chroma." + key + ".v1") || "{}",
    );
    const data = { ...fallback };
    for (const k in data)
      if (
        typeof raw[k] === typeof data[k] &&
        (typeof raw[k] !== "number" || Number.isFinite(raw[k]))
      )
        data[k] = raw[k];
    return data;
  } catch {
    saved = false;
    return fallback;
  }
}
export const opt = load("settings", defaults);
for (const k of [
  "master",
  "sfx",
  "music",
  "sensitivity",
  "fov",
  "quality",
] as const) {
  const [min, max] =
    k === "fov"
      ? [60, 100]
      : k === "sensitivity"
        ? [20, 220]
        : k === "quality"
          ? [0, 2]
          : [0, 100];
  if (opt[k] < min || opt[k] > max) opt[k] = defaults[k];
}
export const tr = (id: string, en: string) => (opt.en ? en : id);

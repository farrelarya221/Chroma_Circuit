import { load, save, tr } from "./settings";
const initial = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "Space",
  "ShiftLeft",
  "KeyQ",
  "KeyE",
  "KeyF",
  "KeyR",
  "Tab",
];
const options = [
  ...Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (x) => "Key" + x),
  "Space",
  "Tab",
  "ShiftLeft",
  "ControlLeft",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
];
export const bindings: Record<string, string> = load(
  "keys",
  Object.fromEntries(initial.map((k) => [k, k])),
);
if (
  initial.some((k) => !options.includes(bindings[k])) ||
  new Set(Object.values(bindings)).size !== initial.length
)
  for (const k of initial) bindings[k] = k;
export function action(code: string) {
  return (
    initial.find((k) => bindings[k] === code) ??
    (code === "ShiftRight" ? "ShiftLeft" : "")
  );
}
export function key(code: string) {
  return bindings[code].replace("Key", "").replace("Left", "L");
}
export function assign(k: string, code: string) {
  if (!initial.includes(k) || !options.includes(code)) return;
  const other = action(code);
  if (other) bindings[other] = bindings[k];
  bindings[k] = code;
  save("keys", bindings);
}
export function keyboard() {
  const labels = tr(
    "Maju,Kiri,Mundur,Kanan,Lompat,Glide,Gel Pod,Overdrive,Lift,Reboot,Peta",
    "Forward,Left,Back,Right,Jump,Glide,Gel Pod,Overdrive,Lift,Reboot,Map",
  ).split(",");
  return initial
    .map(
      (k, i) =>
        `<label>${labels[i]}<select data-bind="${k}">${options.map((c) => `<option ${bindings[k] === c ? "selected" : ""} value="${c}">${c.replace("Key", "")}</option>`).join("")}</select></label>`,
    )
    .join("");
}

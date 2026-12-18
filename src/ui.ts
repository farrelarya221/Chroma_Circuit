import { profile } from "./profile";
import { weapons } from "./weapons";
import { key } from "./bindings";
import type { Session } from "./session";
import type { Render } from "./render";
import type { Controls } from "./input";
import { percentages } from "./paint";
import { opt, tr, saved } from "./settings";
const paths: Record<string, string> = {
  star: "M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z",
  gun: "M2 8H20V14H11L9 20H5L6 14H2ZM9 8V5H15V8M22 9V13",
  info: "M12 16V16.5M9 9Q10 5 14 7Q18 10 12 12V13M22 12A10 10 0 1 0 2 12A10 10 0 1 0 22 12",
  play: "M6 3L20 12 6 21Z",
  arrow: "M3 12H21M14 5L21 12 14 19",
  target:
    "M12 2V7M12 17V22M2 12H7M17 12H22M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M12 12H12.1",
  settings:
    "M3 6H8M13 6H21M3 18H13M18 18H21M3 12H4M9 12H21M10 4V8M6 10V14M15 16V20",
  book: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  sound: "M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19",
  mute: "M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15",
  pin: "M12 22Q4 14 4 9A8 8 0 1 1 20 9Q20 14 12 22M15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9",
  back: "M4 12H21M11 5L4 12 11 19",
  bolt: "M14 2L4 14H11L10 22L20 9H13Z",
  pod: "M5 16L4 11 8 6H16L20 11 19 16 16 20H8ZM9 3H15M9 12H15M12 9V15",
  trophy:
    "M6 3H18V10A6 6 0 0 1 6 10ZM6 5H2Q2 13 6 13M18 5H22Q22 13 18 13M12 16V21M7 21H17",
};
export const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}" /></svg>`;
export const button = (id: string, label: string, symbol = "", cls = "") =>
  `<button class="${cls}" id="${id}" aria-label="${label}">${symbol ? icon(symbol) : ""}${cls === "square" ? "" : "<span>" + label + "</span>"}${cls === "primary" ? icon("arrow") : ""}</button>`;
export const names = [
  "Nova",
  "Piko",
  "Bolt",
  "Atlas",
  "Axel",
  "Helix",
  "Echo",
  "Ion",
];
const creator = "Muhammad Farrel Arya Anindya";
const credit = () =>
  `<span class="byline">${tr("Game buatan", "A game by")} <b>${creator}</b></span>`;
export function creditsUI() {
  return `<div class="tag">CHROMA CIRCUIT</div><h2>${tr("Kredit", "Credits")}</h2><p>${credit()}</p><p>${tr("Karakter, arena, dan efek suara dibuat secara prosedural.", "Procedural characters, arenas and sound effects.")}<br>Three.js · Rapier · Barlow · Space Grotesk</p>${button("home", tr("Kembali", "Back"), "back")}`;
}
export function titleUI() {
  return `<div class="splash">
 <div class="wordmark"><div class="orbit"></div><h1>CHROMA<br><em>CIRCUIT</em></h1></div>
 <button id="enter">${icon("play")}${tr("Tekan tombol apa saja", "Press any key")}</button>
 <p>${tr("atau klik untuk mulai", "or click to start")}</p></div>
 <footer><span><i></i> SPIRE GARDENS</span>${credit()}</footer>`;
}
const avatar = `<svg class="avatar" viewBox="0 0 80 80" aria-hidden="true">
<path fill="#10e2db" d="M9 20Q10 8 28 17T55 7Q71 4 66 26T78 50Q78 62 64 59T55 74L21 72Q9 73 15 62T4 48Q0 44 8 37T9 20"/><g stroke="#130f28" stroke-width="3" fill="#382242"><circle cx="25" cy="16" r="13"/><path d="M15 69Q38 40 65 69L59 75H20Z" fill="#01bdcb"/><rect x="17" y="12" width="46" height="46" rx="22"/><path fill="#e49363" d="M21 33L53 27L60 40Q58 59 40 62Q21 57 21 33Z"/><path fill="#ffb834" d="M18 24L61 22L64 32L16 35Z"/><path stroke="#fff" d="M35 28L41 28"/><path d="M26 39L34 41M54 38L46 41M31 42V46M49 41V45M37 53L44 52"/></g></svg>`;
function blaster(id: number) {
  const tip = [76, 63, 95][id];
  return `<svg class="blaster" viewBox="0 0 112 64" aria-hidden="true"><g fill="#36395a" stroke="#0a0e20" stroke-width="4" stroke-linejoin="round">
 <path d="M20 31L14 56L28 58L36 36M49 35L43 48H54L61 35"/><rect x="22" y="6" width="24" height="22" rx="8" fill="#eefaff"/><rect x="46" y="24" width="${tip - 40}" height="12" fill="#ffc453"/><rect x="9" y="17" width="51" height="24" rx="6" fill="${["#13d9e3", "#ffa440", "#b59fff"][id]}"/><rect x="${tip}" y="19" width="11" height="22" rx="2"/><path stroke="white" stroke-width="3" d="M17 24H38"/></g></svg>`;
}
export function homeUI(weapon: number) {
  const w = weapons[weapon],
    lv = 1 + Math.floor(profile.xp / 100),
    xp = profile.xp % 100;
  const item = (
    id: string,
    label: string,
    symbol: string,
    hint: string,
    sub = "",
  ) =>
    `<button id="${id}" data-hint="${hint}">${icon(symbol)}<span>${label}${sub ? `<strong>${sub}</strong>` : ""}</span></button>`;
  const playHint = tr(
    "Pilih mode, arena, dan tingkat kesulitan",
    "Choose a mode, arena and difficulty",
  );
  return `<div class="lobbyLogo"><div class="orbit"></div><h1>CHROMA<br><em>CIRCUIT</em></h1></div>
 <nav class="choices">
 ${item("start", tr("Main", "Quick match"), "play", playHint, "4 v 4  ·  " + tr("Lawan bot", "Vs bots"))}
 ${item("loadout", tr("Senjata", "Loadout"), "gun", tr("Pilih senjata dan lihat jangkauan", "Choose a weapon and check its range"), w.range + " m")}
 ${item("settings", tr("Pengaturan", "Settings"), "settings", tr("Atur grafis, audio, dan kontrol", "Adjust graphics, sound and controls"))}
 ${item("help", tr("Cara bermain", "How to play"), "info", tr("Pelajari gerakan dan tujuan pertandingan", "Learn the controls and objectives"))}
 ${item("credits", tr("Kredit", "Credits"), "star", tr("Kenali pembuat game", "Meet the creator"))}
 <div class="tip"><i></i><span>${playHint}</span></div></nav>
 <button id="profile" class="slate" aria-label="${tr("Rekor lokal", "Local record")}">
 <span class="identity">${avatar}<span>Nova<strong>${icon("trophy")}Team Flux</strong></span></span>
 <span class="xpRow"><b>LV ${lv}</b><span><span style="width:${xp}%"></span></span>${xp} / 100 XP</span>
 <span class="numbers"><b>${profile.wins} <span>${tr("Menang", "Wins")}</span></b><b>${profile.matches} <span>${tr("Laga", "Matches")}</span></b><b>${profile.kills} <span>KO</span></b></span>
 </button>
 ${button("mute", tr("Suara", "Sound"), opt.master ? "sound" : "mute", "square")}
 <div class="slate kit"><strong>${tr("Senjata aktif", "Current loadout")}</strong><div>${blaster(weapon)}<span>${w.name}<strong>${w.damage} DMG · ${w.range} m</strong></span></div>
 <div class="chips"><span>${icon("pod")}Gel Pod</span><span>${icon("bolt")}Overdrive</span></div></div>
 ${button("train", tr("Latihan", "Training"), "target")}
 <footer>${credit()}<span class="shortcuts"><kbd>Enter</kbd> ${tr("Pilih", "Select")} <kbd>Esc</kbd> ${tr("Judul", "Title")}</span></footer>
 ${saved ? "" : "<small>" + tr("Progres tidak tersimpan", "Progress not saved") + "</small>"}`;
}
export function select(
  id: string,
  title: string,
  values: string[],
  value: number,
) {
  return `<label>${title}<select id="${id}">${values.map((x, i) => `<option value="${i}" ${i === value ? "selected" : ""}>${x}</option>`).join("")}</select></label>`;
}
export function settingsUI() {
  const range = (
    k: "master" | "music" | "sfx" | "sensitivity" | "fov",
    name: string,
    min = 0,
    max = 100,
  ) =>
    `<label>${name}<input data-key="${k}" type="range" min="${min}" max="${max}" value="${opt[k]}"></label>`;
  const check = (k: "invert" | "patterns" | "reduced", name: string) =>
    `<label>${name}<input data-key="${k}" type="checkbox" ${opt[k] ? "checked" : ""}></label>`;
  return `<h2>${tr("Pengaturan", "Settings")}</h2>${select("language", "Bahasa / Language", ["Indonesia", "English"], +opt.en)}${select("quality", tr("Grafis", "Graphics"), tr("Rendah,Sedang,Tinggi", "Low,Medium,High").split(","), opt.quality)}${range("master", "Master")}${range("music", tr("Musik", "Music"))}${range("sfx", "SFX")}${range("sensitivity", tr("Sensitivitas", "Sensitivity"), 20, 220)}${range("fov", "FOV", 60, 100)}${check("invert", tr("Balik sumbu Y", "Invert Y"))}${check("patterns", tr("Pola tim", "Team patterns"))}${check("reduced", tr("Kurangi gerakan", "Reduced motion"))}${button("keys", tr("Atur tombol", "Keyboard"), "settings")}${button("back", tr("Simpan", "Save"), "settings", "primary")}`;
}
export const hud = `<header></header><canvas width="216" height="144"></canvas><div id="aim"></div><section></section><aside></aside><article></article><div id="hint"></div>`;
export function table(g: Session) {
  return (
    "<table><tr><th>Pilot</th><th>m²</th><th>KO</th><th>+</th><th>R</th><th>Pts</th></tr>" +
    g.players
      .map(
        (a) =>
          `<tr class="t${a.team}"><td>${names[a.id]}</td><td>${a.area.toFixed(1)}</td><td>${a.kills}</td><td>${a.assists}</td><td>${a.captures}</td><td>${a.credit | 0}</td></tr>`,
      )
      .join("") +
    "</table>"
  );
}
export function update(g: Session, r: Render, ctrl: Controls, task: number) {
  const a = g.hero,
    s = percentages(g.score),
    time = Math.ceil((10800 - g.t) / 60),
    training = g.map.id === 2,
    tab = ctrl.map;
  document.querySelector("header")!.innerHTML =
    `<div class="score"><b class="t1">FLUX &nbsp; ${s[1].toFixed(1)}%</b><strong>${training ? "∞" : Math.floor(time / 60) + ":" + String(time % 60).padStart(2, "0")}</strong><b class="t2">${s[2].toFixed(1)}% &nbsp; EMBER</b></div><div class="bar" style="background:linear-gradient(to right,var(--mint) ${s[1]}%,#647183 ${s[1]}% ${100 - s[2]}%,var(--gold) ${100 - s[2]}%)"></div>`;
  if (!training)
    document
      .querySelector("header")!
      .insertAdjacentHTML(
        "beforeend",
        `<div class="relays">${g.circuit ? '<b class="t1">' + g.points[1] + " PTS</b>" : ""}${g.relays.map((r) => `<span class="t${r.owner || r.candidate}">${["◇", "//", "●"][r.owner || r.candidate]} R${r.i + 1} ${r.progress ? Math.floor((r.progress * 100) / 150) + "%" : ""}</span>`).join("")}${g.circuit ? '<b class="t2">' + g.points[2] + " PTS</b>" : ""}</div>`,
      );
  const meter = (name: string, n: number) =>
    `<div>${name} <b>${Math.ceil(n)}</b><div class="bar"><div class="bar" style="width:${n}%;background:${n < 22 ? "#ff695a" : "var(--mint)"}"></div></div></div>`;
  document.querySelector("section")!.innerHTML =
    `<div class="meter">${meter("HP", a.hp)}${meter("GEL", a.gel)}</div><div class="abilities"><div><kbd>${key("KeyQ")}</kbd> ${icon("pod")} ${a.pod ? Math.ceil(a.pod / 60) + "s" : "Gel Pod"}</div><div class="${a.charge >= 100 ? "t2" : ""}"><kbd>${key("KeyE")}</kbd> ${icon("bolt")} ${a.boost ? Math.ceil(a.boost / 60) + "s" : Math.floor(a.charge) + "%"}</div></div>`;
  document.querySelector("aside")!.textContent = g.ready
    ? String(Math.ceil(g.ready / 60))
    : g.end
      ? tr("Selesai", "Finish")
      : a.reboot
        ? "Reboot " + Math.ceil(a.reboot / 60)
        : "";
  document.querySelector("article")!.innerHTML = tab ? table(g) : "";
  const map = document.querySelector<HTMLCanvasElement>("main canvas")!;
  map.className = tab ? "big" : "";
  if (
    map.width !== (tab ? 540 : 216) ||
    map.height !== (map.width * g.map.Z) / g.map.X
  ) {
    map.width = tab ? 540 : 216;
    map.height = (map.width * g.map.Z) / g.map.X;
  }
  r.map(map.getContext("2d")!);
  document
    .querySelector("main")!
    .classList.toggle("hurt", a.hp < 25 || g.t - a.lastHit < 12);
  document.querySelector("#aim")!.className = a.marker ? "hit" : "";
  const prompts = [
    tr("Bergerak dengan WASD", "Move with WASD"),
    tr("Arahkan mouse", "Aim with your mouse"),
    tr("Klik kiri untuk mengecat lantai", "Left click to paint the floor"),
    tr("Tahan Shift di gel Flux", "Hold Shift on Flux gel"),
    tr("Lempar Gel Pod dengan Q", "Press Q to throw a Gel Pod"),
    tr("Cat lingkaran relay", "Paint the relay circle"),
    tr("Latihan selesai · Esc untuk menu", "Training complete · Esc for menu"),
  ];
  const watching = r.cameraRig.focus;
  document.querySelector<HTMLElement>("#aim")!.hidden = !!a.reboot || tab;
  document.querySelector("#hint")!.textContent = a.reboot
    ? watching > 0
      ? tr("Mengikuti ", "Following ") + names[watching]
      : tr("Kembali ke arena", "Returning to arena")
    : a.refilling
      ? a.gel >= 100
        ? tr("Gel penuh", "Gel full")
        : tr("Mengisi gel +", "Refilling gel +")
      : training
        ? prompts[task]
            .replace(
              "WASD",
              ["KeyW", "KeyA", "KeyS", "KeyD"].map(key).join(" "),
            )
            .replace("Shift", key("ShiftLeft"))
            .replace("Q", key("KeyQ"))
        : a.ride
          ? "↑ LIFT"
          : g.relays.some((o) => o.access(a, g))
            ? key("KeyF") + " · LIFT"
            : a.glide
              ? "GLIDE +"
              : a.gel < 10
                ? tr(
                    "Gel rendah · Shift di gel tim atau cari tanda +",
                    "Low gel · Shift on team gel or find a +",
                  ).replace("Shift", key("ShiftLeft"))
                : a.sprint
                  ? tr("LARI", "SPRINT")
                  : !document.pointerLockElement
                    ? tr("Seret mouse untuk membidik", "Drag mouse to aim")
                    : "";
}

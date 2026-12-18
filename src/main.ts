import { profile, stats, record, daySeed } from "./profile";
import { assign, keyboard, key } from "./bindings";
import * as T from "three";
import { Session } from "./session";
import R from "@dimforge/rapier3d-compat";
import { Render } from "./render";
import { Controls } from "./input";
import { input } from "./actor";
import {
  hud,
  update,
  table,
  creditsUI,
  titleUI,
  homeUI,
  button,
  select,
  settingsUI,
} from "./ui";
import { opt, tr, save, load } from "./settings";
import { weapons } from "./weapons";
import { Synth } from "./audio";
import "./style.css";
import "./lobby.css";
import { exhibition } from "./showcase";
const main = document.querySelector("main")!,
  canvas = document.querySelector("canvas")!;
let daily = false,
  matchId = 0;
let gl: T.WebGLRenderer,
  r: Render,
  g: Session,
  screen = "boot",
  prev = 0,
  acc = 0,
  stamp = 0,
  lastReboot = false,
  difficulty = 1,
  mode = 0,
  mapId = 0,
  weapon = 0,
  task = 0,
  muted = 70;
const ctrl = new Controls(canvas, pause),
  audio = new Synth();
function show(name: string, body: string) {
  screen = name;
  document.body.classList.toggle("reduced", opt.reduced);
  main.className = name;
  main.innerHTML = ["home", "title", "play", "boot"].includes(name)
    ? body
    : '<div class="panel">' + body + "</div>";
  document.documentElement.lang = opt.en ? "en" : "id";
  if (name !== "play")
    (name === "home"
      ? document.getElementById("start")
      : main.querySelector<HTMLElement>("select,button")
    )?.focus({ preventScroll: true });
}
function failure(e?: unknown) {
  if (e instanceof Event) e.preventDefault();
  else if (e) console.error(e);
  ctrl.clear();
  audio.pause();
  gl?.setAnimationLoop(null);
  show(
    "error",
    `<h1>Chroma Circuit</h1><p role="alert">${tr("WebGL 2 gagal. Aktifkan akselerasi grafis atau perbarui browser.", "WebGL 2 failed. Enable hardware acceleration or update your browser.")}</p>${button("retry", tr("Coba lagi", "Retry"))}${button("help", tr("Cara bermain", "How to play"))}`,
  );
}
function resize() {
  gl.setPixelRatio(Math.min(devicePixelRatio, [1, 1.25, 1.75][opt.quality]));
  gl.setSize(innerWidth, innerHeight);
}
function reset(id = 0, menu = false) {
  r?.dispose();
  g?.dispose();
  matchId = Date.now();
  acc = 0;
  g = menu
    ? exhibition(weapon)
    : new Session(
        daily ? daySeed() : matchId | 0,
        difficulty,
        id,
        false,
        !!mode && id !== 2,
        weapon,
      );
  r = new Render(gl, g, opt.quality, opt.patterns, profile.shell);
  ctrl.c = input();
  task = load("tutorial", { skip: false }).skip ? 6 : 0;
}
function enterLobby() {
  if (screen !== "title") return;
  audio.selectMusic(false);
  show("home", homeUI(weapon));
}
function title() {
  show("title", titleUI());
}
function home() {
  daily = false;
  ctrl.clear();
  audio.selectMusic(false);
  if (!["help", "credits", "loadout", "setup", "profile"].includes(screen))
    reset(0, true);
  show("home", homeUI(weapon));
}
function resume() {
  g.paused = false;
  show("play", hud);
  ctrl.sensitivity = opt.sensitivity / 100;
  ctrl.invert = opt.invert;
  audio.selectMusic(true);
  ctrl.lock(canvas);
  prev = performance.now();
  stamp = -100;
  acc = 0;
}
function pause() {
  if (screen !== "play" || g.end) return;
  ctrl.clear();
  audio.pause();
  g.paused = true;
  pausedMenu();
}
function pausedMenu() {
  show(
    "pause",
    "<h2>" +
      tr("Jeda", "Paused") +
      "</h2>" +
      button("resume", tr("Lanjut", "Resume"), "play", "primary") +
      button("settings", tr("Pengaturan", "Settings"), "settings") +
      button("restart", tr("Mulai ulang", "Restart")) +
      (g.map.id === 2
        ? button(
            "resetpaint",
            tr("Reset cat dan panduan", "Reset paint and tutorial"),
          ) + button("skip", tr("Lewati panduan", "Skip tutorial"))
        : "") +
      button("home", tr("Menu utama", "Home"), "back"),
  );
}
function results() {
  ctrl.clear();
  const result = g.result,
    xp = record(g, matchId);
  audio.start();
  audio.result(result.winner);
  layer = 0;
  show(
    "result",
    `<h2>${tr("Seri,Menang,Kalah", "Draw,Victory,Defeat").split(",")[result.winner]}<span class="xp"> +${xp} XP</span></h2><p>${g.circuit ? g.points[1] + " – " + g.points[2] + " PTS · " : ""}<b class="t1">Flux ${result.percent[1]}%</b> · <b class="t2">Ember ${result.percent[2]}%</b> · ${tr("Netral", "Neutral")} ${result.percent[0]}%</p><div class="row"><div><canvas width="360" height="${(360 * g.map.Z) / g.map.X}"></canvas>${button("layer", tr("Ganti lapisan", "Switch layer"))}</div>${table(g)}</div><div class="row">${button("again", tr("Main lagi", "Rematch"), "play", "primary")}${button("home", tr("Menu utama", "Home"), "back")}</div>`,
  );
  if (!opt.reduced && result.winner === 1) {
    const party = document.createElement("div");
    party.className = "confetti";
    party.ariaHidden = "true";
    for (let i = 0; i < 48; i++) {
      const chip = document.createElement("b");
      chip.style.cssText =
        "left:" +
        ((i * 37) % 100) +
        "%;animation-delay:" +
        (i % 9) * 0.067 +
        "s;animation-duration:" +
        (1.9 + (i % 7) * 0.15) +
        "s";
      party.append(chip);
    }
    main.prepend(party);
  }
  r.map(main.querySelector("canvas")!.getContext("2d")!);
}
let layer = 0;
function setup() {
  const w = weapons[weapon];
  show(
    "setup",
    `<div class="tag">4V4 &nbsp; / &nbsp; OFFLINE</div><h2>${tr("Main cepat", "Quick match")}</h2>
 ${select("mode", "Mode", ["Coverage Clash", "Circuit Control"], mode)}
 ${select("mapId", "Arena", ["Spire Gardens", "Reservoir Array"], mapId)}
 ${select("difficulty", tr("Kesulitan bot", "Bot difficulty"), ["Casual", "Standard", "Expert"], difficulty)}
 ${select(
   "weapon",
   tr("Senjata", "Weapon"),
   weapons.map((w) => w.name),
   weapon,
 )}
 <p>${w.damage} DMG &nbsp; · &nbsp; ${w.rate}/s &nbsp; · &nbsp; ${w.range} m &nbsp; · &nbsp; ${w.cost} gel</p>
 <p>${mode ? tr("Pertahankan relay. Setiap relay memberi 1 poin/detik. Raih 200 poin atau unggul saat waktu habis.", "Hold relays for 1 point per second each. Reach 200 or lead at timeout.") : tr("Kuasai lantai terluas dalam 3 menit.", "Cover the most ground in 3 minutes.")}</p>${button("go", tr("Mulai", "Start"), "play", "primary")}${button("daily", tr("Tantangan harian", "Daily challenge"), "bolt")}${button("home", tr("Kembali", "Back"), "back")}`,
  );
}
main.onkeydown = (e) => {
  if (
    screen === "title" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !e.repeat
  ) {
    e.preventDefault();
    enterLobby();
    return;
  }
  if (screen === "home" && e.key === "Escape") {
    e.preventDefault();
    title();
    return;
  }
  if (screen === "play") return;
  if (e.key === "Escape") {
    const back: Record<string, string> = {
      confirm: "cancel",
      settings: "back",
      keys: "settings",
      daily: "start",
      credits: "home",
      profile: "home",
      help: "home",
      setup: "home",
      loadout: "home",
    };
    if (back[screen]) {
      e.preventDefault();
      document.getElementById(back[screen])?.click();
    }
  }
  if (!(e.target instanceof HTMLButtonElement)) return;
  const direction = ["ArrowDown", "ArrowRight"].includes(e.key)
    ? 1
    : ["ArrowUp", "ArrowLeft"].includes(e.key)
      ? -1
      : 0;
  if (!direction) return;
  e.preventDefault();
  const items = Array.from(
    main.querySelectorAll<HTMLElement>("button,select,input"),
  );
  items[
    (items.indexOf(e.target) + direction + items.length) % items.length
  ]?.focus();
};
main.onchange = (e) => {
  const el = e.target as HTMLInputElement,
    k = el.dataset.key;
  if (k)
    Object.assign(opt, {
      [k]: el.type === "checkbox" ? el.checked : +el.value,
    });
  if (el.dataset.bind) {
    assign(el.dataset.bind, el.value);
    showKeys();
  }
  if (el.id === "shell") {
    profile.shell = +el.value;
    save("stats", profile);
  }
  if (el.id === "quality") opt.quality = +el.value;
  if (el.id === "language") {
    opt.en = !!+el.value;
    show("settings", settingsUI());
  }
  if (el.id === "mode") {
    mode = +el.value;
    setup();
  }
  if (el.id === "weapon") {
    weapon = +el.value;
    if (screen === "loadout") loadout();
    else setup();
  }
  if (el.id === "mapId") mapId = +el.value;
  if (el.id === "difficulty") difficulty = +el.value;
  if (!el.isConnected) {
    const next = el.dataset.bind
      ? main.querySelector<HTMLElement>('[data-bind="' + el.dataset.bind + '"]')
      : document.getElementById(el.id);
    next?.focus();
  }
};
function showKeys() {
  show("keys", keyboard() + button("settings", tr("Kembali", "Back"), "back"));
}
function loadout() {
  const w = weapons[weapon];
  show(
    "loadout",
    `<h2>${tr("Perlengkapan", "Loadout")}</h2>${select(
      "weapon",
      tr("Senjata", "Weapon"),
      weapons.map((w) => w.name),
      weapon,
    )}<p>${w.damage} DMG &nbsp; · &nbsp; ${w.rate}/s &nbsp; · &nbsp; ${w.range} m &nbsp; · &nbsp; ${w.cost} gel</p><p>Gel Pod &nbsp; / &nbsp; Overdrive</p>${button("home", tr("Pakai", "Equip"), "bolt", "primary")}`,
  );
}
function menuHint(e: Event) {
  const line = main.querySelector(".tip span");
  const message = (e.target as Element).closest("button")?.dataset.hint;
  if (line && message) line.textContent = message;
}
main.addEventListener("focusin", menuHint);
main.addEventListener("mouseover", menuHint);
main.onclick = (e) => {
  if (screen === "title") {
    enterLobby();
    return;
  }
  const id = (e.target as Element).closest("button")?.id;
  if (id === "retry") location.reload();
  if (id === "home") home();
  if (id === "start") setup();
  if (id === "loadout") loadout();
  if (id === "credits") show("credits", creditsUI());
  if (id === "profile")
    show(
      "profile",
      stats() +
        (profile.xp >= 100
          ? select(
              "shell",
              tr("Ikat kepala", "Headband"),
              ["Flux", "Solar"],
              profile.shell,
            )
          : "") +
        button("home", tr("Kembali", "Back"), "back"),
    );
  if (id === "keys") showKeys();
  if (id === "daily") {
    const n = daySeed();
    show(
      "daily",
      `<div class="tag">${n}</div><h2>${tr("Tantangan harian", "Daily challenge")}</h2><p>${tr("Menangkan satu ronde dengan perlengkapan hari ini.", "Win a round using today’s loadout.")}</p><p>${n % 2 ? "Reservoir Array" : "Spire Gardens"} · ${n % 4 < 2 ? "Coverage Clash" : "Circuit Control"}<br>${weapons[n % 3].name} · Standard</p>${button("launch", tr("Mulai", "Start"), "play", "primary")}${button("start", tr("Kembali", "Back"), "back")}`,
    );
  }
  if (id === "launch") {
    daily = true;
    const n = daySeed();
    mode = +(n % 4 >= 2);
    mapId = n % 2;
    difficulty = 1;
    weapon = n % 3;
    reset(mapId);
    resume();
  }
  if (id === "again" || id === "go" || id === "train" || id === "confirm") {
    reset(id === "train" ? 2 : id === "confirm" ? g.map.id : mapId);
    resume();
  }
  if (id === "restart")
    show(
      "confirm",
      "<h2>" +
        tr("Hapus progres ronde ini?", "Discard this round?") +
        "</h2>" +
        button("confirm", tr("Mulai ulang", "Restart")) +
        button("cancel", tr("Batal", "Cancel")),
    );
  if (id === "cancel") pausedMenu();
  if (id === "resetpaint") {
    reset(2);
    task = 0;
    resume();
  }
  if (id === "skip") {
    task = 6;
    save("tutorial", { skip: true });
    resume();
  }
  if (id === "resume") resume();
  if (id === "mute") {
    if (opt.master) {
      muted = opt.master;
      opt.master = 0;
    } else opt.master = muted;
    save("settings", opt);
    show("home", homeUI(weapon));
  }
  if (id === "settings") show("settings", settingsUI());
  if (id === "back") {
    save("settings", opt);
    resize();
    if (g.paused) {
      r.dispose();
      for (const s of g.map.surfaces)
        s.cells.forEach((v, i) => {
          if (v) s.dirty.add(i);
        });
      r = new Render(gl, g, opt.quality, opt.patterns, profile.shell);
      pausedMenu();
    } else home();
  }
  if (id === "help")
    show(
      "help",
      `<h2>${tr("Cara bermain", "How to play")}</h2><p>${tr("Semprot lantai dan timpa gel Ember. Luas warna tim saat waktu habis menentukan pemenang.", "Spray the floor and overwrite Ember gel. Final territory determines the winner.")}</p><p>${["KeyW", "KeyA", "KeyS", "KeyD"].map(key).join(" ")} · ${tr("Gerak", "Move")} &nbsp; ${key("Space")} · ${tr("Lompat", "Jump")}<br>${tr("Klik kiri · Semprot &nbsp; Klik kanan · Fokus", "Left click · Spray &nbsp; Right click · Focus")}<br>${key("ShiftLeft")} · ${tr("Lari tanpa batas · Glide di gel tim", "Unlimited sprint · Glide on team gel")}<br>${key("KeyQ")} · Gel Pod &nbsp; ${key("KeyE")} · Overdrive<br>${key("KeyF")} · Lift R2 / R3<br>${key("KeyR")} · Reboot (${tr("Latihan", "Training")})<br>${key("Tab")} · ${tr("Peta", "Map")} &nbsp; Esc · ${tr("Jeda", "Pause")}</p><p>${tr("Berdiri di lingkaran ungu bertanda + di sudut arena untuk mengisi gel otomatis.", "Stand in the purple + circles at arena corners to refill gel automatically.")}</p><p>Gamepad · A ${tr("lompat", "jump")} · LT / RT ${tr("fokus / tembak", "aim / shoot")}<br>LB Glide · RB Pod · Y Overdrive · X Lift</p><p>${tr("Cat lebih dari 65% pad selama 2,5 detik. R1 mempercepat isi ulang di gel tim, R2 dan R3 membuka lift.", "Paint over 65% of a pad for 2.5 seconds. R1 boosts recharge on team gel. R2 and R3 unlock lifts.")}</p>${button(gl && !gl.getContext().isContextLost() ? "home" : "retry", tr("Kembali", "Back"), "back")}`,
    );
  if (id === "layer") {
    layer = 1 - layer;
    r.map(main.querySelector("canvas")!.getContext("2d")!, layer);
  }
};
function frame(now: number) {
  if (!document.hidden && !g.paused && !g.end && screen !== "error")
    audio.updateMusic();
  const menu = screen === "title" || screen === "home";
  if (menu && (document.hidden || now - prev < 32)) return;
  if (screen !== "play" && !menu) return;
  const dt = Math.min(0.1, Math.max(0, now - prev) / 1000);
  acc = Math.min(acc + dt * 60, 5);
  prev = now;
  if (menu) {
    if (g.end) reset(0, true);
    if (opt.reduced) acc = 0;
    while (acc >= 1) {
      g.step(ctrl.c);
      acc--;
    }
  }
  if (screen === "play") {
    while (acc >= 1) {
      if (g.map.id === 2 && ctrl.edges.has("KeyR")) g.gun.down(g.hero);
      const c = ctrl.read();
      if (g.paused) return;
      g.step(c);
      acc--;
      if (g.map.id === 2 && task < 6) {
        const a = g.hero,
          pad = g.map.pads[0];
        if (
          [
            c.x || c.z,
            c.yaw || c.pitch !== -0.27,
            a.area > 0,
            a.glide,
            a.pod,
            g.map.ground.cells[g.map.ground.index(pad)] === 1,
          ][task]
        )
          task++;
      }
    }
    audio.play(g);
    if (g.end === 109) {
      r.planes.forEach((p) => p.flush());
      results();
      return;
    }
    if (now - stamp > 99 || lastReboot !== !!g.hero.reboot) {
      lastReboot = !!g.hero.reboot;
      update(g, r, ctrl, task);
      stamp = now;
    }
  }
  r.draw(opt.fov, menu, opt.reduced, acc, dt, ctrl.c, screen === "title");
  g.gun.events.length = 0;
}
async function boot() {
  const stage = async (step: number, label: string) => {
    show(
      "boot",
      `<div><div class="brand"><img src="./mark.svg" alt=""> CHROMA <strong>CIRCUIT</strong></div>
    <progress max="3" value="${step}"></progress><p>${label} &nbsp; ${step}/3</p></div>`,
    );
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );
  };
  await stage(0, tr("Menyiapkan simulasi", "Preparing simulation"));
  await R.init();
  await stage(1, tr("Menyalakan grafis", "Starting graphics"));
  if (!canvas.getContext("webgl2", { antialias: true })) return failure();
  gl = new T.WebGLRenderer({ canvas, antialias: true });
  resize();
  await stage(2, tr("Membangun arena", "Building arena"));
  reset(0, true);
  r.draw(opt.fov, true, opt.reduced, 0, 0, ctrl.c, true);
  await stage(3, tr("Arena siap", "Arena ready"));
  title();
  window.onresize = resize;
  gl.setAnimationLoop((now) => {
    try {
      frame(now);
    } catch (e) {
      failure(e);
    }
  });
  canvas.addEventListener("webglcontextlost", failure);
  window.onpagehide = () => {
    screen = "closed";
    ctrl.clear();
    r.dispose();
    gl.dispose();
    g.dispose();
    void audio.context?.close().catch(() => {});
  };
}
boot().catch(failure);
if (import.meta.env.DEV)
  Object.assign(window, {
    probe: () => ({
      shots: g.players.map((a) => a.lastShot),
      bots: g.bots.length,
      pos: g.hero.p,
      renderPos: r.crew[0].group.position.toArray(),
      eye: r.cam.position.toArray(),
      zoom: r.cam.fov,
      pose: r.poses[0],
      reboots: g.hero.reboot,
      spawn: g.hero.spawned,
      opacity: r.crew[0].torso.material.opacity,
      t: g.t,
      score: g.score,
      hp: g.hero.hp,
      gel: g.hero.gel,
      glide: g.hero.glide,
      sprint: g.hero.sprint,
      refilling: g.hero.refilling,
      kills: g.hero.kills,
      area: g.hero.area,
      actors: g.players.length,
      resources: { ...gl.info.memory },
      triangles: gl.info.render.triangles,
      calls: gl.info.render.calls,
    }),
    finishRound: () => {
      g.ready = 0;
      g.t = 10799;
    },
  });

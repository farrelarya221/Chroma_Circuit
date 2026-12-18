import type { Session } from "./session";
import { load, save, tr } from "./settings";
type Entry = {
  id: number;
  arena: number;
  circuit: boolean;
  outcome: number;
  area: number;
  xp: number;
};
export const profile = load("stats", {
  version: 1,
  matches: 0,
  wins: 0,
  xp: 0,
  area: 0,
  kills: 0,
  captures: 0,
  shell: 0,
  history: [] as Entry[],
});
if (!Array.isArray(profile.history)) profile.history = [];
profile.history = profile.history
  .filter(
    (e) =>
      e &&
      [0, 1, 2].includes(e.outcome) &&
      [0, 1].includes(e.arena) &&
      Number.isFinite(e.area) &&
      Number.isFinite(e.xp),
  )
  .slice(0, 10);
export function daySeed(d = new Date()) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
export function record(g: Session, id: number) {
  const prior = profile.history.find((e) => e.id === id);
  if (prior) return prior.xp;
  const { winner } = g.result,
    a = g.hero;
  const xp =
    30 +
    Number(winner === 1) * 10 +
    Math.min(40, Math.floor(a.area / 5) + 5 * a.captures);
  profile.matches++;
  profile.wins += Number(winner === 1);
  profile.area += a.area;
  profile.kills += a.kills;
  profile.captures += a.captures;
  profile.xp += xp;
  profile.history.unshift({
    id,
    arena: g.map.id,
    circuit: g.circuit,
    outcome: winner,
    area: a.area,
    xp,
  });
  profile.history.length = Math.min(10, profile.history.length);
  save("stats", profile);
  return xp;
}
export function stats() {
  return `<div class="tag">LV ${1 + Math.floor(profile.xp / 100)} · ${profile.xp % 100} / 100 XP</div>
 <h2>${tr("Rekor lokal", "Local record")}</h2><p>${profile.wins} / ${profile.matches} ${tr("kemenangan", "wins")} · ${profile.area.toFixed(1)} m²<br>${profile.kills} KO · ${profile.captures} relay</p>
 ${profile.xp >= 100 ? "" : "<p>" + tr("Ikat kepala Solar terbuka di level 2.", "Solar headband unlocks at level 2.") + "</p>"}
 <table>${profile.history.map((e) => `<tr><td>${e.arena ? "Reservoir" : "Spire"} · ${e.circuit ? "CC" : "CL"}</td><td>${tr("Seri,Menang,Kalah", "Draw,Victory,Defeat").split(",")[e.outcome]}</td><td>${Math.floor(e.area)} m²</td><td>+${e.xp} XP</td></tr>`).join("")}</table>`;
}

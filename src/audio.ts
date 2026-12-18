import { opt } from "./settings";
import type { Session } from "./session";
import { flat, dir, dot, sub, clamp } from "./math";
// Night Bloom, eight bars in A minor at 120 BPM. Zero indicates a rest.
const melody = [
  [76, 0, 72, 74, 76, 0, 79, 76],
  [77, 0, 76, 72, 0, 69, 72, 0],
  [74, 76, 79, 0, 0, 76, 74, 72],
  [71, 0, 74, 0, 79, 0, 74, 0],
  [76, 0, 81, 79, 76, 0, 72, 74],
  [77, 0, 81, 0, 79, 77, 76, 72],
  [74, 0, 77, 81, 0, 77, 74, 0],
  [71, 74, 0, 68, 71, 0, 0, 0],
];
const chords = [
  [45, 60, 64],
  [41, 57, 64],
  [48, 59, 64],
  [43, 59, 62],
  [45, 60, 67],
  [41, 57, 60],
  [38, 53, 57],
  [40, 56, 62],
];
const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);
export class Synth {
  context?: AudioContext;
  beat = -1;
  private musicStep = -1;
  private nextNote = 0;
  private mix = 0;
  private arena = false;
  private menuLevel = 1;
  private arenaLevel = 1;

  selectMusic(arena: boolean) {
    this.arena = arena;
    this.start();
  }

  updateMusic() {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running" || ctx.currentTime < this.nextNote)
      return;
    this.nextNote = Math.max(ctx.currentTime, this.nextNote + 0.25);
    if (this.nextNote <= ctx.currentTime)
      this.nextNote = ctx.currentTime + 0.25;
    const beat = ++this.musicStep;
    this.mix += clamp(Number(this.arena) - this.mix, -0.125, 0.125);
    if (!opt.music || !opt.master) return;
    const bar = (beat >> 3) % chords.length,
      step = beat % 8;
    this.menuLevel = Math.cos((this.mix * Math.PI) / 2);
    this.arenaLevel = Math.sin((this.mix * Math.PI) / 2);
    if (this.mix < 1 && step % 2 === 0) {
      const [root, middle, top] = chords[bar];
      const notes = [middle, top, root + 24, top + 12];
      const hz = frequency(notes[step / 2]);
      this.tone(hz, hz, 0.76, 0.23 * this.menuLevel, -0.14, true);
      if (step === 0 || step === 4) {
        const bass = frequency(root);
        this.tone(bass, bass, 1.05, 0.21 * this.menuLevel, 0, true);
      }
    }
    if (this.mix > 0) this.nightBloom(beat);
  }
  active = 0;
  start() {
    try {
      this.context ??= new AudioContext();
      void this.context.resume().catch(() => {});
    } catch {}
  }
  pause() {
    if (this.context?.state === "running")
      void this.context.suspend().catch(() => {});
  }
  tone(
    hz: number,
    end: number,
    duration: number,
    amp = 0.1,
    pan = 0,
    music = false,
    delay = 0,
  ) {
    const ctx = this.context;
    if (!ctx || ctx.state === "closed" || this.active >= 24) return;
    const o = ctx.createOscillator(),
      gain = ctx.createGain(),
      p = ctx.createStereoPanner(),
      now = ctx.currentTime + delay;
    o.type = music ? "triangle" : "sine";
    o.frequency.setValueAtTime(hz, now);
    o.frequency.exponentialRampToValueAtTime(end, now + duration);
    p.pan.value = clamp(pan, -1, 1);
    gain.gain.setValueAtTime(
      (amp * opt.master * (music ? opt.music : opt.sfx)) / 10000,
      now,
    );
    gain.gain.linearRampToValueAtTime(0, now + duration);
    o.connect(gain).connect(p).connect(ctx.destination);
    this.active++;
    o.onended = () => {
      this.active--;
      o.disconnect();
      gain.disconnect();
      p.disconnect();
    };
    o.start(now);
    o.stop(now + duration);
  }
  private nightBloom(beat: number) {
    const note = (
      hz: number,
      end: number,
      duration: number,
      amp: number,
      pan: number,
      music: boolean,
    ) => this.tone(hz, end, duration, amp * this.arenaLevel, pan, music);
    const bar = (beat >> 3) % melody.length,
      step = beat % 8;
    const [bass, third, fifth] = chords[bar];
    const lead = melody[bar][step];
    if (lead) {
      const hz = frequency(lead);
      note(hz, hz, melody[bar][step + 1] ? 0.19 : 0.38, 0.105, 0.13, true);
    }
    if (step === 0 || step === 4) note(138, 43, 0.13, 0.18, 0, true);
    if ([0, 3, 4, 6].includes(step)) {
      const hz = frequency(bass + (step === 6 ? 12 : 0));
      note(hz, hz, step === 0 ? 0.36 : 0.17, 0.16, 0, true);
    }
    if (step === 1 || step === 5) {
      note(frequency(third), frequency(third), 0.39, 0.055, -0.45, true);
      note(frequency(fifth), frequency(fifth), 0.42, 0.05, 0.4, true);
    }
    if (step === 2 || step === 6) note(305, 95, 0.077, 0.095, -0.1, true);
    if (step % 2) note(2400, 1450, 0.034, 0.029, 0.35, true);
  }
  stepDistance = 0;
  lastTick = -1;
  wasGrounded = true;
  result(outcome: number) {
    const notes =
      outcome === 1
        ? [392, 494, 587, 784, 988, 1175]
        : outcome === 2
          ? [440, 392, 330, 294]
          : [330, 392, 440, 392];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.44, 0.22, 0, true, i * 0.13);
      this.tone(n / 2, n / 2, 0.36, 0.14, 0, true, i * 0.13);
    });
  }
  play(g: Session) {
    const a = g.hero,
      beat = Math.floor(g.t / 15);
    if (g.t !== this.lastTick) {
      const dt = clamp(g.t - this.lastTick, 0, 5);
      this.lastTick = g.t;
      if (a.ground && !this.wasGrounded && !a.reboot)
        this.tone(140, 48, 0.14, 0.21);
      if (!a.ground && this.wasGrounded && a.speed.y > 3)
        this.tone(180, 430, 0.13, 0.12);
      this.wasGrounded = a.ground;
      if (a.ground && !a.reboot) {
        this.stepDistance += flat(a.p, a.previous) * dt;
        if (this.stepDistance > 1.16) {
          this.stepDistance %= 1.16;
          this.tone(
            a.glide ? 350 : a.owner ? 151 : 105,
            a.glide ? 185 : 68,
            a.glide ? 0.17 : 0.073,
            a.glide ? 0.043 : 0.095,
          );
        }
      }
    }
    if (beat !== this.beat && !g.end) {
      this.beat = beat;
      if (g.t >= 10200 && beat % 4 === 0 && g.map.id !== 2)
        this.tone(880, 740, 0.17);
    }
    for (const e of g.gun.events) {
      const d = flat(a.p, e.p);
      if (d > 18 && e.a !== a) continue;
      const [from, to, t] = (
        {
          dry: [125, 90, 0.075],
          shot: [450, 80, 0.105],
          splash: [550, 240, 0.066],
          pod: [256, 650, 0.18],
          blast: [182, 31, 0.33],
          hit: [970, 1280, 0.1],
          boost: [340, 1560, 0.48],
          down: [560, 46, 0.52],
          spawn: [328, 660, 0.24],
          relay: [493, 988, 0.41],
        } as Record<string, number[]>
      )[e.kind];
      this.tone(
        from,
        to,
        t,
        0.22 / (1 + d * 0.52),
        dot(sub(e.p, a.p), dir(a.yaw + Math.PI / 2)) / 10,
      );
    }
  }
}

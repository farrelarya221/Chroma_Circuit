import {
  add,
  arc,
  blend,
  clamp,
  damp,
  dir,
  dist,
  dot,
  type Vec,
  ease,
  flat,
  mix,
  sub,
  v,
} from "./math";
import type { Actor, Command } from "./actor";
import type { Session } from "./session";
import type { athlete } from "./athlete";

// Closed form critically damped spring, independent of render frequency.
export class Spring {
  velocity = 0;
  constructor(public value = 0) {}
  reset(value: number) {
    this.value = value;
    this.velocity = 0;
  }
  step(target: number, omega: number, dt: number) {
    const offset = this.value - target,
      k = this.velocity + omega * offset,
      decay = Math.exp(-omega * dt);
    this.velocity = (this.velocity - k * omega * dt) * decay;
    this.value = target + (offset + k * dt) * decay;
    return this.value;
  }
}
export function sample(a: Actor, alpha: number) {
  return dist(a.previous, a.p) > 1
    ? a.p
    : blend(a.previous, a.p, clamp(alpha, 0, 1));
}
// Fade only friendly silhouettes crossing the line of fire near the lens.
export function allyFade(p: Vec, eye: Vec, forward: Vec) {
  const head = sub(add(p, v(0, 1.18)), eye);
  const depth = dot(head, forward);
  if (depth <= -0.6 || depth >= 6) return 1;
  const side = Math.hypot(
    head.x - forward.x * depth,
    head.z - forward.z * depth,
  );
  const height = Math.abs(head.y - forward.y * depth + 0.25);
  const offAxis = Math.max(
    ease((side - 0.48) / 0.48),
    ease((height - 0.65) / 0.55),
  );
  return Math.max(ease((depth - 3.3) / 2.7), offAxis, 0.075);
}
export class FollowCamera {
  focus = -1;
  zoom = new Spring();
  height = new Spring();
  travel = new Spring();
  slip = new Spring();
  boom = new Spring(1);
  lens = new Spring(72);
  yaw = 0;
  pitch = 0;
  roll = 0;
  lastGround = true;
  landing = new Spring();
  turnLag = new Spring();
  crouch = new Spring();
  fallSpeed = 0;
  kick = new Spring();
  lastFire = -100;
  update(
    g: Session,
    look: Command,
    fov: number,
    dt: number,
    alpha: number,
    reduced: boolean,
  ) {
    const hero = g.hero;
    const a =
      hero.reboot && hero.reboot < 215
        ? (g.players.find((b) => !b.reboot && b.team === hero.team) ?? hero)
        : hero;
    const p = sample(a, alpha),
      reset =
        a.id !== this.focus ||
        a.spawned === g.t ||
        Math.abs(this.height.value - p.y) > 2;
    const spectator = a !== hero;
    const yaw = spectator ? a.yaw : look.yaw,
      pitch = spectator ? clamp(a.pitch, -0.6, 0.3) : look.pitch;
    if (reset) {
      this.height.reset(p.y);
      this.travel.reset(0);
      this.slip.reset(0);
      this.boom.reset(1);
      this.focus = a.id;
      this.zoom.reset(+a.ads);
      this.lens.reset(fov);
      this.yaw = yaw;
      this.pitch = pitch;
      this.roll = 0;
      this.landing.reset(0);
      this.fallSpeed = 0;
      this.crouch.reset(0);
      this.kick.reset(0);
      this.lastFire = a.lastShot;
      this.turnLag.reset(0);
      this.lastGround = a.ground;
    }
    const turn = spectator ? damp(10, dt) : 1;
    const turnRate = clamp(arc(yaw - this.yaw) / Math.max(dt, 1 / 180), -4, 4);
    this.yaw += arc(yaw - this.yaw) * turn;
    this.pitch = mix(this.pitch, pitch, turn);
    const ads = this.zoom.step(+a.ads, 32, dt);
    const glide = +a.glide,
      run = Math.min(1, flat(a.p, a.previous) * 9.6);
    const lens = this.lens.step(
      mix(fov + (reduced ? 0 : run * (glide ? 7 : a.sprint ? 5 : 2)), 58, ads),
      24,
      dt,
    );
    const side = dir(this.yaw + Math.PI / 2),
      forward = dir(this.yaw, this.pitch);
    if (a.ground && !this.lastGround)
      this.landing.velocity += Math.min(3.6, this.fallSpeed * 0.44);
    this.fallSpeed = Math.max(0, -a.speed.y);
    this.lastGround = a.ground;
    const compression = this.landing.step(0, 18, dt);
    const smooth = this.height.step(p.y, a.ground ? 32 : 23, dt);
    const vertical = reduced
      ? 0
      : (clamp(smooth - p.y, -0.29, 0.22) - compression) * (1 - ads);
    const lowering = this.crouch.step(reduced ? 0 : glide * 0.105, 17, dt);
    const head = add(p, v(0, 1.45 + vertical - lowering));
    const strafe = (side.x * a.speed.x + side.z * a.speed.z) / 9.6;
    const pan = this.turnLag.step(reduced ? 0 : turnRate, 18, dt) * (1 - ads);
    this.roll = mix(
      this.roll,
      reduced ? 0 : strafe * (glide ? 0.027 : 0.011) * (1 - ads) - pan * 0.0026,
      damp(11, dt),
    );
    const intro = reduced ? 0 : ease((g.ready - 50 + 1 - alpha) / 130);
    // Let the boom trail the runner, while direction and the shoulder sight stay responsive.
    const free = reduced || g.t - a.lastShot < 9 ? 0 : 1 - ads;
    const lag = this.travel.step(
      (a.speed.x * forward.x + a.speed.z * forward.z) * 0.046 * free,
      14,
      dt,
    );
    const drift = this.slip.step((-0.13 * strafe + pan * 0.032) * free, 15, dt);
    const reach = mix(4.55, 3.3, ads) + intro * 3.4 + lag;
    const arm = add(
      add(v(0, intro * 2.4), side, 0.65 + drift),
      forward,
      -reach,
    );
    const hit = g.phy.cast(head, arm, 0, false, true);
    const limit = hit ? Math.max(0, hit.t - 0.018) : 1;
    if (limit < this.boom.value) this.boom.reset(limit);
    const extension = Math.min(limit, this.boom.step(limit, 16, dt));
    const eye = add(head, arm, extension);
    if (a.lastShot !== this.lastFire) {
      this.lastFire = a.lastShot;
      if (!reduced) this.kick.velocity += [0.17, 0.33, 0.27][a.weapon];
    }
    const recoil = this.kick.step(0, 27, dt) * (1 - 0.46 * ads);
    return {
      eye,
      forward: dir(
        this.yaw - Math.atan2(drift, reach + 9),
        this.pitch -
          intro * 0.23 +
          recoil -
          Math.atan2(vertical - lowering, reach + 9),
      ),
      follow: a,
      lens,
      fade: ease((dist(head, eye) - 0.58) / 0.93),
    };
  }
}

// One cycle per stride. During stance the sole travels backwards one metre
// for each metre covered by the runner. The swing uses a cubic Hermite curve
// with matching velocities at both ends so the foot never snaps into contact.
export function footPath(cycles: number, speed: number) {
  const length = 1.65 + Math.min(8.3, speed) * 0.215;
  const contact = Math.min(0.39, 0.56 / length);
  const u = cycles - Math.floor(cycles);
  if (u < contact)
    return { travel: length * (0.5 * contact - u), lift: 0, roll: 0 };
  const s = (u - contact) / (1 - contact),
    arc = Math.sin(Math.PI * s);
  const travel =
    length * (s * s * (3 - 2 * s) - (1 - contact) * s - contact * 0.5);
  const effort = clamp(speed / 8.3, 0, 1);
  return {
    travel,
    lift:
      arc * arc * (0.13 + 0.15 * effort) * (1 + 0.45 * Math.cos(Math.PI * s)),
    roll: arc * (0.49 + 0.4 * effort) * Math.cos(s * 2.3),
  };
}
type Rig = ReturnType<typeof athlete>;
export class Pose {
  heading = 0;
  stride = 0;
  weight = 0;
  slide = 0;
  flight = 0;
  aim = 0;
  pitch = 0;
  bank = 0;
  push = 0;
  grounded = true;
  impact = 0;
  seen = false;
  acceleration = new Spring();
  turn = new Spring();
  landing = new Spring();
  recoil = new Spring();
  hair = new Spring();
  sprint = 0;
  vertical = 0;
  lead = 1;
  lastShot = -100;
  update(
    rig: Rig,
    b: Actor,
    t: number,
    dt: number,
    alpha: number,
    reduced: boolean,
    fade: number,
  ) {
    const { group, legs, head, torso, gun } = rig;
    const p = sample(b, alpha),
      delta = sub(b.p, b.previous),
      speed = Math.min(10, Math.hypot(delta.x, delta.z) * 60);
    const air = !b.ground && !b.ride,
      age = t - b.spawned,
      death = b.reboot ? 240 - b.reboot + alpha : 0;
    const rebuilding = reduced ? 0 : 1 - ease(age / 34);
    const breakup = b.reboot ? (reduced ? 1 : ease(death / 23)) : 0;
    const loose = Math.max(rebuilding, breakup);
    if (!this.seen || age <= 0) {
      this.aim = 0;
      this.heading = b.yaw;
      this.pitch = b.pitch;
      this.seen = true;
      this.stride = b.id * 0.71;
      this.turn.reset(0);
      this.acceleration.reset(speed);
      this.landing.reset(0);
      this.recoil.reset(0);
      this.hair.reset(0);
      this.sprint = 0;
      this.vertical = 0;
      this.lastShot = b.lastShot;
      this.bank =
        this.push =
        this.impact =
        this.weight =
        this.slide =
        this.flight =
          0;
      this.grounded = b.ground;
    }
    const moving = speed > 0.32 && !b.ride && !b.reboot;
    const shoot =
      !b.glide && !b.reboot && (b.ads || b.firing || t - b.lastShot < 14);
    const intent = moving ? Math.atan2(delta.z, delta.x) : this.heading;
    this.aim = mix(this.aim, +shoot, damp(shoot ? 30 : 10, dt));
    const goal =
      shoot || (!moving && Math.abs(arc(b.yaw - this.heading)) > 1.32)
        ? b.yaw
        : intent;
    let error = arc(goal - this.heading);
    if (Math.abs(error) > 3 && this.turn.velocity * error < 0)
      error -= Math.sign(error) * 2 * Math.PI;
    // Pelvis pivots into the new line of travel. Shoulders can lead it.
    this.turn.value = -error;
    const change = error + this.turn.step(0, shoot ? 46 : 26, dt);
    this.heading += change;
    this.pitch = mix(this.pitch, b.pitch, damp(20, dt));
    this.weight = mix(
      this.weight,
      moving ? clamp(speed / 6.2, 0, 1) : 0,
      damp(19, dt),
    );
    this.slide = mix(this.slide, +b.glide, damp(20, dt));
    this.flight = mix(this.flight, +air, damp(22, dt));
    if (this.grounded && air)
      this.lead = Math.cos(this.stride + 0.95) > 0 ? -1 : 1;
    if (!this.grounded && b.ground)
      this.landing.velocity += clamp(-this.vertical * 6.8, 0, 55);
    this.impact = this.landing.step(0, 20, dt);
    this.vertical = b.speed.y;
    const ascent = clamp(this.vertical / 7, -1, 1);
    const apex = 1 - ascent * ascent;
    this.grounded = b.ground;
    this.acceleration.step(speed, 20, dt);
    this.push = clamp(this.acceleration.velocity / 32, -1, 1);
    this.sprint = mix(this.sprint, +b.sprint, damp(12, dt));
    const side = Math.sin(this.heading - intent);
    this.bank = mix(
      this.bank,
      clamp(this.turn.velocity * 0.024, -0.28, 0.28) - side * 0.16 * this.aim,
      damp(11, dt),
    );
    if (moving && b.ground && !b.glide)
      this.stride +=
        (speed * dt * 2 * Math.PI) / (1.65 + Math.min(8.3, speed) * 0.215);
    const wave = Math.cos(this.stride + 0.95),
      lift = Math.sin(this.stride);
    const run = this.weight * (1 - this.slide) * (1 - this.flight);
    const sway = reduced ? 0 : 1;
    const bounce =
      ((-0.036 * Math.cos(2 * this.stride - 1.2) - 0.033) * run -
        0.12 * this.impact) *
      sway;
    const idle = reduced
      ? 0
      : 0.011 * Math.sin(t * 0.065 + b.id) * (1 - this.weight);
    if (this.lastShot !== b.lastShot) {
      this.lastShot = b.lastShot;
      this.recoil.velocity += [48, 78, 62][b.weapon];
    }
    const kick = this.recoil.step(0, 26, dt) * sway;
    rig.gauge.scale.y = Math.max(0.001, b.gel / 100);
    rig.flash.scale.setScalar(
      reduced ? 0.001 : Math.max(0.001, 1 - Math.max(0, t - b.lastShot) / 3.6),
    );
    const forward = Math.cos(this.heading - intent);
    const bank = this.bank * this.weight * sway;
    group.visible = breakup < 1 && fade > 0.01;
    if (!group.visible) return;
    group.position.copy(p);
    group.rotation.y = Math.PI / 2 - this.heading;
    group.scale.setScalar(1);
    const material = torso.material;
    const opacity = fade * (1 - breakup) * (0.38 + 0.62 * (1 - rebuilding));
    material.opacity = opacity;
    const translucent = opacity < 0.995;
    if (material.transparent !== translucent) {
      material.transparent = translucent;
      material.depthWrite = !material.transparent;
      material.needsUpdate = true;
    }
    material.emissive.set(b.team === 1 ? 0x1effda : 0xff9628);
    material.emissiveIntensity =
      loose * 1.8 +
      (t - b.lastHit < 5 && !b.reboot ? 0.95 : 0) +
      (b.boost ? 0.14 : 0);

    // Solve the two segments of each leg from the ground contact, with a
    // shorter stance as the stride length increases. The support foot rolls
    // backwards relative to the pelvis and clears the ground during swing.
    const hip =
      0.852 + bounce - 0.176 * this.slide - 0.045 * this.flight + idle * 0.5;
    const lean =
      sway *
      ((0.145 + 0.105 * this.sprint) * run * (1 - 0.56 * this.aim) +
        0.43 * this.slide +
        this.push * 0.118 +
        0.14 * this.impact +
        (0.105 + 0.085 * ascent) * this.flight -
        0.047 * kick);
    const twist =
      clamp(arc(this.heading - b.yaw), -0.66, 0.66) * this.aim +
      (wave * run * 0.18 + this.flight * this.lead * 0.13) * (1 - this.aim) -
      kick * 0.036;
    torso.position.set(0.017 * wave * run, hip, 0.014 * this.slide);
    torso.rotation.set(lean, twist, bank * 0.81);
    head.position.set(0, 0.677 + idle, 0.006);
    head.rotation.set(
      -lean * 0.8 - this.pitch * 0.6,
      clamp(arc(this.heading - b.yaw) - twist, -0.93, 0.93),
      -bank * 0.7,
    );
    const swing = this.hair.step(
      lean +
        0.36 * run * lift +
        0.41 * this.flight -
        0.72 * this.impact -
        0.18 * kick,
      26,
      dt,
    );
    const pony = head.children[0];
    if (pony?.type === "Mesh")
      pony.rotation.set(0.14 + swing, bank * 1.5, bank);

    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1,
        leg = legs[i],
        shin = leg.children[0],
        shoe = shin.children[0];
      const foot = footPath(this.stride / (2 * Math.PI) + i * 0.5, speed);
      const drive = foot.travel * run;
      const lead = sign === this.lead;
      const jump =
        this.flight *
        (lead ? 0.18 + 0.13 * apex : -0.16 - 0.18 * Math.max(0, ascent));
      const dz =
        drive * forward +
        jump +
        this.slide * (i ? 0.34 : -0.29) +
        sign * 0.048 * (1 - this.weight);
      const dx =
        drive * side + sign * (0.035 + 0.095 * this.slide + 0.05 * this.flight);
      const tuck =
        this.flight *
        (lead
          ? 0.085 + 0.24 * apex
          : 0.08 + 0.16 * Math.max(0, ascent) + 0.07 * apex);
      const rise = hip - 0.094 - foot.lift * run - tuck;
      const length = Math.hypot(rise, dz, dx);
      const bend = 2 * Math.acos(clamp(length / 0.79, 0.1, 1));
      const pitch = -Math.atan2(dz, rise) - bend * 0.5;
      const roll = Math.atan2(dx, rise);
      leg.position.set(sign * 0.098, hip, 0);
      leg.rotation.set(pitch, 0, roll, "ZXY");
      shin.position.y = -0.395;
      shin.rotation.x = bend;
      shoe.position.y = -0.395;
      shoe.rotation.set(
        -pitch - bend + foot.roll * run + (lead ? 0.15 : 0.5) * this.flight,
        sign * 0.08,
        -roll,
      );
    }
    // The grip and fore-end are the wrist targets. Keep both elbows attached
    // while rotating the weapon from low carry to shoulder aim.
    const ready = this.aim;
    const tilt =
      mix(0.66 + 0.24 * run, -this.pitch - lean, ready) - kick * 0.14;
    const yaw =
      0.062 + (0.5 + 0.14 * wave * run - 0.09 * this.sprint) * (1 - ready);
    gun.rotation.set(tilt, yaw, 0, "YXZ");

    gun.scale.z = [1, 0.86, 1.39][b.weapon];
    gun.scale.x = gun.scale.y = [1, 1.2, 0.82][b.weapon];
    const gx = -0.2 - 0.068 * (1 - ready),
      gy =
        mix(0.154, 0.41, ready) +
        0.048 * wave * run * (1 - ready) +
        0.03 * kick;
    const gz =
      0.264 -
      kick * 0.062 +
      (1 - ready) * (-0.085 * wave * run - 0.034 * this.sprint);
    gun.position.set(gx, gy, gz);
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1,
        arm = torso.children[2 + i],
        lower = arm.children[0];
      const shoulder = sign * 0.215;
      arm.position.set(shoulder, 0.412, 0);
      const offset = (i ? 0.22 : 0.023) * gun.scale.z;
      const support = i ? ready : 1;
      const z = offset * Math.cos(tilt) - 0.076 * Math.sin(tilt);
      const dx = mix(0.07, gx + z * Math.sin(yaw) - shoulder, support);
      const down = mix(
        0.445 - 0.17 * run - 0.12 * this.flight,
        0.412 - gy + offset * Math.sin(tilt) + 0.076 * Math.cos(tilt),
        support,
      );
      const reach = mix(
        0.128 +
          wave * run * (0.32 + 0.055 * this.sprint) -
          0.208 * this.slide +
          -0.235 * this.flight * this.lead,
        gz + z * Math.cos(yaw),
        support,
      );
      const distance = clamp(Math.hypot(down, reach, dx), 0.06, 0.5159);
      const elbow = Math.acos(
        clamp(
          (distance ** 2 - 0.276 ** 2 - 0.24 ** 2) / (2 * 0.276 * 0.24),
          -1,
          1,
        ),
      );
      const upper = Math.atan2(
        0.24 * Math.sin(elbow),
        0.276 + 0.24 * Math.cos(elbow),
      );
      arm.rotation.set(
        upper - Math.atan2(reach, Math.hypot(dx, down)),
        0,
        Math.atan2(dx, down),
        "ZXY",
      );
      lower.rotation.x = -elbow;
    }
  }
}

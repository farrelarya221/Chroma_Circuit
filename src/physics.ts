import { rampVertices } from "./map";
import R from "@dimforge/rapier3d-compat";
import { v, add, sub, type Vec } from "./math";
import type { Actor } from "./actor";
import type { Arena, Block } from "./map";
const up = v(0, 0.825),
  identity = { x: 0, y: 0, z: 0, w: 1 };
const mask = (team: number, actors = false) =>
  0xffff0000 +
  32 +
  1 +
  (team === 1 ? 4 : team === 2 ? 2 : 0) +
  (actors ? (team === 1 ? 16 : 8) : 0);
export class Physics {
  world = new R.World(v(0, -21));
  cc = this.world.createCharacterController(0.018);
  blocks = new Map<number, Block>();
  actors = new Map<number, Actor>();
  bodies: R.RigidBody[] = [];
  ball = new R.Ball(0.1);
  camera = new R.Ball(0.2);
  constructor(map: Arena, players: Actor[]) {
    this.cc.enableSnapToGround(0.18);
    this.cc.setMaxSlopeClimbAngle(0.61);
    this.cc.setMinSlopeSlideAngle(0.72);
    for (const b of map.blocks) {
      const { size, s } = b,
        p = s?.slope ? s.p : b.p,
        yaw = -(s?.yaw || 0) / 2;
      const shape = s?.slope
        ? R.ColliderDesc.convexHull(new Float32Array(rampVertices(s)))!
        : b.kind === "tank"
          ? R.ColliderDesc.cylinder(size.y / 2, size.x / 2)
          : R.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2);
      shape
        .setTranslation(p.x, p.y, p.z)
        .setRotation({ x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) })
        .setCollisionGroups(
          (b.kind === "rail" ? 32 : 1 << (b.team || 0)) * 65536 + 65535,
        );
      this.blocks.set(this.world.createCollider(shape).handle, b);
    }
    for (const a of players) {
      const p = add(a.p, up);
      const body = this.world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, p.z),
      );
      this.bodies.push(body);
      this.actors.set(
        this.world.createCollider(
          R.ColliderDesc.capsule(0.465, 0.36).setCollisionGroups(
            (a.team === 1 ? 8 : 16) * 65536 + 65535,
          ),
          body,
        ).handle,
        a,
      );
    }
    this.world.step();
  }
  move(a: Actor, d: Vec) {
    const b = this.bodies[a.id];
    this.cc.computeColliderMovement(b.collider(0), d, undefined, mask(a.team));
    const delta = this.cc.computedMovement();
    // Don't build up fictitious speed against walls.
    if (Math.abs(delta.y) < 0.004) {
      if (Math.abs(delta.x) < Math.abs(d.x) * 0.4) a.speed.x = delta.x * 60;
      if (Math.abs(delta.z) < Math.abs(d.z) * 0.4) a.speed.z = delta.z * 60;
    }
    a.p = add(a.p, delta);
    b.setNextKinematicTranslation(add(a.p, up));
    a.ground = this.cc.computedGrounded() && d.y <= 0;
    if (a.ground || (d.y > 0 && delta.y < d.y - 0.001)) a.speed.y = 0;
    const ray = new R.Ray(add(a.p, v(0, 0.22)), v(0, -1));
    const hit = this.world.castRay(ray, 0.44, true, undefined, mask(a.team));
    a.surface = hit ? this.blocks.get(hit.collider.handle)?.s : undefined;
  }
  warp(a: Actor, p: Vec) {
    a.p = p;
    a.speed = v();
    const b = this.bodies[a.id];
    b.setTranslation(add(p, up), true);
    b.setNextKinematicTranslation(add(p, up));
  }
  clear(p: Vec, q: Vec, team = 0) {
    return !this.world.castRay(
      new R.Ray(p, sub(q, p)),
      0.998,
      true,
      undefined,
      mask(team),
    );
  }
  cast(p: Vec, d: Vec, team = 0, actors = false, cam = false) {
    const h = this.world.castShape(
      p,
      identity,
      d,
      cam ? this.camera : this.ball,
      0,
      1,
      true,
      undefined,
      mask(team, actors) - (cam ? 32 : 0),
    );
    return h
      ? {
          t: h.time_of_impact,
          p: h.witness1,
          n: h.normal1,
          block: this.blocks.get(h.collider.handle),
          actor: this.actors.get(h.collider.handle),
        }
      : null;
  }
  dispose() {
    this.world.free();
  }
}

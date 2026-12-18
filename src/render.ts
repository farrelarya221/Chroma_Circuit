import { Coast } from "./coast";
import { Director } from "./showcase";
import { rampVertices } from "./map";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";
import * as T from "three";
import { add, blend, dist, v, sub, unit, type Vec } from "./math";
import type { Session } from "./session";
import { FollowCamera, Pose, allyFade, sample } from "./motion";
import type { Command } from "./actor";
import type { Surface } from "./paint";
import { athlete, skinRig } from "./athlete";
import { garden, Batch, skyline, colors } from "./art";
function paintPlane(s: Surface, patterns: boolean, voids: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = s.cols;
  canvas.height = s.rows;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, s.cols, s.rows);
  if (voids)
    for (const x of [0, 264])
      for (const y of [0, 168]) ctx.clearRect(x, y, 24, 24);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  const mat = new T.MeshStandardMaterial({ map: texture, roughness: 0.52 });
  mat.customProgramCacheKey = () =>
    (patterns ? "pattern" : "plain") + (s.slope ? "Ramp" : "Floor");
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
 if(texture2D(map,vMapUv).a<.5)discard;
 vec2 uv = vMapUv * vec2(textureSize(map,0))*.25;
 vec2 grid = abs(fract(uv*.5)-.5);
 vec2 offset=vec2(sin(uv.y*21.+sin(uv.x*12.)),cos(uv.x*18.+sin(uv.y*12.)))*.042;
 offset+=vec2(sin(uv.y*67.+uv.x*31.),cos(uv.x*58.-uv.y*33.))*.012;
 vec3 ink = texture2D(map,vMapUv+offset*4./vec2(textureSize(map,0))).rgb;
 float f=step(.24,ink.g-ink.r),e=step(.45,ink.r-ink.b)*(1.-f);
 float gap = smoothstep(.49,.498,max(grid.x,grid.y));
 float bolt = 1.-smoothstep(.022,.043,length(grid-.448));
 vec3 panel=mix(vec3(.74,.74,.69),vec3(.43,.49,.53),max(gap,bolt));
 ${
   s.slope
     ? `float edge=min(vMapUv.y,1.-vMapUv.y);
 float stripe=step(.42,fract(uv.x*1.42+uv.y*.75));
 panel=mix(panel,mix(vec3(.06,.09,.13),vec3(1.,.62,.037),stripe),1.-smoothstep(.043,.049,edge));`
     : ""
 }
 float bars=step(.69,fract((uv.x+uv.y)*2.));
 float dots=step(length(fract(uv*2.)-.5),.205);
 vec3 gel = mix(vec3(.003,.58,.52),vec3(1.,.29,.012),e);
 gel*=1.-${patterns ? ".42" : ".09"}*mix(bars,dots,e);
 float wet=min(1.,f+e);
 float fringe=max(ink.g-ink.r,ink.r-ink.b-.21);
 float rim=1.-smoothstep(.24,.40,fringe);
 float ripple=sin(uv.x*4.+1.2*sin(uv.y*3.))+cos(uv.y*7.+uv.x*3.);
 gel*=1.-.30*rim;
 gel+=vec3(.35,.56,.54)*smoothstep(.4,.9,rim)*(.5+.4*sin(uv.x*8.+uv.y*7.));
 gel+=.055*smoothstep(1.27,2.,ripple);
 diffuseColor.rgb *= mix(panel,gel,wet);
 `,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `
    #include <roughnessmap_fragment>
    roughnessFactor=mix(.81,.235+.045*ripple,wet);
    `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `
    #include <normal_fragment_maps>
    vec3 sheen=vec3(.36,.65,1.)*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
    diffuseColor.rgb+=wet*sheen*.27;
    normal=normalize(normal+wet*vec3(.043*sin(uv.x*7.+ripple),.036*cos(uv.y*8.),.016*ripple));
    `,
      );
  };
  const mesh = new T.Mesh(new T.PlaneGeometry(s.width, s.depth), mat);
  mesh.receiveShadow = true;
  mesh.position.copy(add(s.p, s.n, 0.004));
  mesh.rotation.order = "YZX";
  mesh.rotation.set(-Math.PI / 2, -s.yaw, s.slope);
  return {
    mesh,
    canvas,
    s,
    flush() {
      if (!s.dirty.size) return;
      for (const i of s.dirty) {
        ctx.fillStyle = colors[s.cells[i]];
        ctx.fillRect(i % s.cols, Math.floor(i / s.cols), 1, 1);
      }
      s.dirty.clear();
      texture.needsUpdate = true;
    },
  };
}
export class Render {
  cameraRig = new FollowCamera();
  poses: Pose[] = [];
  scene = new T.Scene();
  coast = new Coast();
  director = new Director();
  cam = new T.PerspectiveCamera(50, 1, 0.045, 250);
  planes: ReturnType<typeof paintPlane>[] = [];
  balls = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshStandardMaterial({ roughness: 0.17, emissive: 0x171717 }),
    256,
  );
  sparks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.23 }),
    600,
  );
  wake = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
    768,
  );
  dust = new T.InstancedMesh(
    new T.OctahedronGeometry(0.025),
    new T.MeshBasicMaterial({
      color: 0xfff6b5,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
    }),
    100,
  );
  trailTick = -1;
  particles: { p: Vec; d: Vec; t: number; team: number }[] = [];
  crew: ReturnType<typeof athlete>[] = [];
  refills: T.Mesh[] = [];
  rings: T.Mesh[] = [];
  badges: T.Mesh[] = [];
  shades: T.Mesh[] = [];
  beacons: T.Mesh[] = [];
  pads: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>[] = [];
  last = -10;
  mat = new T.Matrix4();
  color = new T.Color();
  target = new T.Vector3();
  constructor(
    public gl: T.WebGLRenderer,
    public g: Session,
    quality = 1,
    patterns = false,
    variant = 0,
  ) {
    this.scene.background = new T.Color(0x86dfff);
    this.scene.fog = new T.FogExp2(0xc4ebff, 0.013);
    const sky = new T.Mesh(
      new T.SphereGeometry(160, 20, 12),
      new T.ShaderMaterial({
        side: T.BackSide,
        vertexShader:
          "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 d;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
void main(){
 vec3 ray=normalize(d);
 vec3 sky=mix(vec3(.83,.96,1.),vec3(.07,.51,.92),smoothstep(-.12,.58,ray.y));
 vec2 uv=ray.xz*3./max(ray.y,.06);
 float cloud=noise(uv)*.57+noise(uv*2.2)*.28+noise(uv*5.)*.15;
 sky=mix(sky,vec3(.99,.995,1.),smoothstep(.51,.71,cloud)*smoothstep(.06,.3,ray.y)*.9);
 gl_FragColor=vec4(sky,1.);
}`,
      }),
    );
    const sun = new T.DirectionalLight(0xffedd0, 2.12);
    sun.position.set(18, 40, 19);
    gl.shadowMap.enabled = quality > 0;
    gl.shadowMap.type = T.PCFShadowMap;
    sun.castShadow = quality > 0;
    const res = quality === 2 ? 2048 : 1024;
    sun.shadow.mapSize.set(res, res);
    Object.assign(sun.shadow.camera, {
      left: -46,
      right: 46,
      top: 40,
      bottom: -40,
      near: 0.5,
      far: 110,
    });
    sun.shadow.normalBias = 0.035;
    sun.shadow.bias = -0.00052;
    this.scene.add(
      sky,
      this.coast,
      sun,
      new T.HemisphereLight(0xfffaff, 0x94acce, 1.83),
      this.balls,
      this.sparks,
      this.wake,
      this.dust,
      garden(g.map, !quality),
      skyline(g.map, !quality),
    );
    this.balls.frustumCulled =
      this.sparks.frustumCulled =
      this.wake.frustumCulled =
      this.dust.frustumCulled =
        false;
    for (const a of g.players) {
      const rig = athlete(
        a.team,
        a.id ? 0 : variant,
        !!a.id && quality < 2,
        a.id % 4,
      );
      const { group } = rig;
      skinRig(rig);
      this.poses.push(new Pose());
      this.crew.push(rig);
      const ring = new T.Mesh(
        new T.TorusGeometry(0.57, 0.023, 6, 32),
        new T.MeshBasicMaterial({ color: colors[a.team] }),
      );
      ring.rotation.x = Math.PI / 2;
      this.rings.push(ring);
      const badge = new T.Mesh(
        new T.OctahedronGeometry(0.13),
        new T.MeshBasicMaterial({ color: a.team === 1 ? 0x008f86 : 0xff6200 }),
      );
      this.badges.push(badge);
      this.scene.add(group, ring, badge);
      const shade = new T.Mesh(
        new T.CircleGeometry(0.39, 18),
        new T.MeshBasicMaterial({
          transparent: true,
          opacity: 0.23,
          color: 0x001125,
          depthWrite: false,
        }),
      );
      shade.rotation.x = -Math.PI / 2;
      this.shades.push(shade);
      this.scene.add(shade);
    }
    for (const b of g.map.blocks) {
      if (!b.s || b.kind === "ground") continue;
      const vertices = rampVertices(b.s);
      const geometry = b.s.slope
        ? new ConvexGeometry(
            Array.from({ length: 8 }, (_, i) =>
              new T.Vector3().fromArray(vertices, i * 3),
            ),
          )
        : new T.BoxGeometry(b.size.x, b.size.y, b.size.z);
      const m = new T.Mesh(
        geometry,
        new T.MeshStandardMaterial({ color: 0x447477 }),
      );
      m.position.copy(b.s.slope ? b.s.p : b.p);
      m.rotation.y = -b.s.yaw;
      m.castShadow = true;
      this.scene.add(m);
    }
    this.planes = g.map.surfaces.map((s) =>
      paintPlane(s, patterns, g.map.id === 0 && s === g.map.ground),
    );
    this.scene.add(...this.planes.map((x) => x.mesh));
    const station = new Batch(true);
    for (const p of g.stations) {
      station.put(
        new T.RingGeometry(1.48, 1.65, 36),
        p.x,
        0.026,
        p.z,
        0x4e368a,
        -Math.PI / 2,
      );
      station.put(
        new T.RingGeometry(1.39, 1.47, 36),
        p.x,
        0.027,
        p.z,
        0xc5aaff,
        -Math.PI / 2,
      );
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        station.box(
          p.x + 1.54 * Math.cos(a),
          0.044,
          p.z + 1.54 * Math.sin(a),
          0.22,
          0.066,
          0.31,
          0xfff0ca,
          0,
          0,
          0,
          -a,
        );
      }
      station.box(p.x, 0.016, p.z, 0.72, 0.03, 0.32, 0x7645d5);
      station.box(p.x, 0.017, p.z, 0.32, 0.03, 0.72, 0x7645d5);
      const pack = new Batch();
      pack.box(0, 0, 0, 0.64, 0.85, 0.42, 0x492582, 0.1);
      pack.box(0, 0, 0, 0.67, 0.54, 0.45, 0x9a6bff, 0.08);
      pack.tube(0, 0.46, 0, 0.15, 0.12, 0xffde85);
      for (const k of [-1, 1]) {
        pack.box(0, 0, 0.23 * k, 0.37, 0.085, 0.025, 0xfffddd);
        pack.box(0, 0, 0.23 * k, 0.085, 0.37, 0.025, 0xfffddd);
      }
      const icon = pack.mesh();
      icon.material.emissive.setHex(0x241043);
      icon.position.copy(p);
      this.refills.push(icon);
      this.scene.add(icon);
    }
    this.scene.add(station.mesh());
    for (const p of g.map.pads) {
      const rim = new T.Mesh(
        new T.RingGeometry(1.79, 1.9, 40, 1, 0, Math.PI * 1.8),
        new T.MeshBasicMaterial({ color: 0x344856, side: T.DoubleSide }),
      );
      this.pads.push(rim);
      const relay = g.relays[this.pads.length - 1];
      if (relay) {
        // A square outline matches the exact 4 m capture mask.
        const boundary = new T.Mesh(
          new T.RingGeometry(
            1.94 * Math.SQRT2,
            2 * Math.SQRT2,
            4,
            1,
            Math.PI / 4,
          ),
          rim.material,
        );
        boundary.rotation.x = -Math.PI / 2;
        boundary.position.copy(add(p, v(0, 0.014)));
        this.scene.add(boundary);
      }
      if (relay?.i) {
        const beacon = new T.Mesh(
          new T.RingGeometry(0.86, 0.91, 36, 1, 0, Math.PI * 1.77),
          rim.material,
        );
        beacon.rotation.x = -Math.PI / 2;
        this.beacons[relay.i] = beacon;
        this.scene.add(beacon);
        const lift = rim.clone();
        lift.scale.setScalar(0.63);
        lift.rotation.x = -Math.PI / 2;
        lift.position.copy(add(relay.upper, v(0, 0.016)));
        this.scene.add(lift);
      }
      rim.rotation.x = -Math.PI / 2;
      rim.position.copy(add(p, v(0, 0.018)));
      this.scene.add(rim);
    }
  }
  draw(
    fov: number,
    menu: boolean,
    reduced: boolean,
    alpha: number,
    dt: number,
    look: Command,
    title = false,
  ) {
    const { g, cam, gl } = this;
    if (g.end) {
      alpha = 1;
      dt = 0;
    }
    const t = g.t + alpha - 1;
    const { eye, forward, follow, fade, lens } = this.cameraRig.update(
      g,
      look,
      fov,
      dt,
      alpha,
      reduced,
    );
    cam.position.copy(eye);
    cam.lookAt(this.target.copy(add(eye, forward)));
    cam.rotateZ(this.cameraRig.roll);
    cam.aspect = innerWidth / innerHeight;
    cam.fov =
      (360 / Math.PI) *
      Math.atan(Math.tan((lens * Math.PI) / 360) / cam.aspect);
    const phase = reduced ? 0 : t / 30;
    this.coast.animate(phase * 0.5);
    if (menu) {
      const shot = this.director.shot(g, t, dt, title, reduced);
      cam.position.copy(shot.eye);
      cam.lookAt(this.target.copy(shot.focus));
      cam.fov = shot.fov;
    }
    cam.updateProjectionMatrix();
    this.refills.forEach((m, i) => {
      m.position.y = 1.1 + 0.12 * Math.sin(phase * 1.6 + i);
      m.rotation.y = phase * 0.53;
      m.visible = !g.players.some(
        (a) => !a.reboot && a.refilling && dist(a.p, g.stations[i]) < 1.8,
      );
    });
    g.relays.forEach((pad, i) => {
      const rim = this.pads[i];
      rim.material.color.set(
        pad.owner
          ? colors[pad.owner]
          : pad.candidate
            ? colors[pad.candidate]
            : 0x344856,
      );
      rim.rotation.z = phase * (pad.owner ? 1 : 0.3);
      const pulse = this.beacons[i];
      if (pulse) {
        pulse.visible = !!pad.owner;
        const step = reduced ? 0.04 : (t / 95 + i * 0.5) % 1;
        pulse.position.copy(add(pad.p, v(0, 0.06 + step * pad.upper.y)));
        pulse.scale.setScalar(0.96 - 0.45 * step);
        pulse.rotation.z = -phase;
      }
    });
    g.players.forEach((b, i) => {
      const rig = this.crew[i],
        ring = this.rings[i],
        badge = this.badges[i],
        shadow = this.shades[i];
      const visibility = menu
        ? 1
        : b === follow
          ? fade
          : b.team === follow.team
            ? allyFade(sample(b, alpha), eye, forward)
            : 1;
      this.poses[i].update(rig, b, t, dt, alpha, reduced, visibility);

      const { visible, position } = rig.group;
      shadow.visible = visible && b.ground && !b.surface?.slope;
      shadow.position.copy(position);
      shadow.position.y += 0.011;
      const age = t - b.spawned;
      ring.visible =
        visible &&
        visibility > 0.45 &&
        !!(b.boost || b.shield || b.glide || b.ride);
      ring.position.copy(position);
      ring.position.y +=
        !reduced && age < 34
          ? age * 0.052 + 0.1
          : b.boost
            ? 0.75 + 0.49 * Math.sin(phase * 6)
            : 0.08;
      ring.scale.setScalar(b.ride ? 1.5 : b.glide ? 0.76 : 1);
      badge.visible =
        !menu && visible && !b.reboot && b !== follow && visibility > 0.45;
      badge.scale.setScalar(Math.min(1, dist(eye, position) / 6));
      badge.position.copy(position);
      badge.position.y += 2.03;
      badge.rotation.y = phase;
    });
    if (!reduced && g.t !== this.trailTick) {
      this.trailTick = g.t;
      for (const a of g.players)
        if (
          a.glide &&
          Math.hypot(a.speed.x, a.speed.z) > 1 &&
          this.particles.length < 190
        ) {
          this.particles.push({
            p: add(a.p, v(0, 0.12, 0)),
            d: v(
              -a.speed.x * 0.09 + Math.random() * 0.4 - 0.2,
              0.35 + Math.random() * 0.42,
              -a.speed.z * 0.09 + Math.random() * 0.4 - 0.2,
            ),
            team: a.team,
            t,
          });
        }
    }
    this.dust.count = reduced || !gl.shadowMap.enabled ? 0 : 100;
    for (let i = 0; i < this.dust.count; i++) {
      this.dust.setMatrixAt(
        i,
        this.mat.makeTranslation(
          26 * Math.sin(i * 7.71) + Math.sin(phase * 0.3 + i),
          (0.32 * phase + i * 3.74) % 10,
          21 * Math.sin(i * 34.1) + Math.cos(phase * 0.43 + i),
        ),
      );
    }
    this.dust.instanceMatrix.needsUpdate = true;
    if (g.t - this.last >= 3 || g.end || (menu && this.last < 0)) {
      this.planes.forEach((o) => o.flush());
      this.last = g.t;
    }
    const inst = (
      mesh: T.InstancedMesh,
      i: number,
      p: Vec,
      size: number,
      team: number,
    ) => {
      mesh.setMatrixAt(
        i,
        this.mat.makeScale(size, size, size).setPosition(p.x, p.y, p.z),
      );
      mesh.setColorAt(i, this.color.set(colors[team]));
    };
    this.balls.count = g.gun.shots.length;
    g.gun.shots.forEach((s, i) =>
      inst(
        this.balls,
        i,
        blend(s.previous, s.p, alpha),
        (s.pod ? 0.205 : s.a.weapon === 1 ? 0.177 : 0.115) * (menu ? 1.23 : 1),
        s.a.team,
      ),
    );
    this.wake.count = 0;
    if (!reduced)
      for (const s of g.gun.shots) {
        const center = blend(s.previous, s.p, alpha);
        for (let j = 1; j <= Math.min(s.age, 3); j++)
          inst(
            this.wake,
            this.wake.count++,
            add(center, s.vel, -0.005 * j),
            (menu ? 0.145 : 0.091) - j * 0.019,
            s.a.team,
          );
      }
    if (!reduced)
      for (const e of g.gun.events)
        if (
          [
            "blast",
            "down",
            "splash",
            "hit",
            "spawn",
            "boost",
            "relay",
          ].includes(e.kind)
        ) {
          for (
            let j = 0;
            j < (e.kind === "splash" ? 9 : 26) &&
            this.particles.length < (this.gl.shadowMap.enabled ? 600 : 250);
            j++
          )
            this.particles.push({
              p: e.p,
              d: unit(
                sub(
                  v(Math.random(), Math.random(), Math.random()),
                  v(0.5, -0.12, 0.5),
                ),
              ),
              t,
              team: e.a.team,
            });
        }
    this.sparks.count = 0;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i],
        dt = (t - q.t) / 24;
      if (dt >= 1) {
        this.particles.splice(i, 1);
        continue;
      }
      inst(
        this.sparks,
        this.sparks.count++,
        add(add(q.p, q.d, dt * 2), v(0, -dt * dt * 2)),
        0.09 * (1 - dt),
        q.team,
      );
    }
    for (const m of [this.balls, this.sparks, this.wake]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    gl.render(this.scene, cam);
  }
  map(ctx: CanvasRenderingContext2D, layer = 0) {
    const { X, Z } = this.g.map;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.save();
    ctx.scale(ctx.canvas.width / (2 * X), ctx.canvas.height / (2 * Z));
    ctx.translate(X, Z);
    this.planes.forEach(({ s, canvas }, i) => {
      if (layer === 1 && i) return;
      ctx.save();
      ctx.translate(s.p.x, s.p.z);
      ctx.rotate(s.yaw);
      ctx.scale(Math.cos(s.slope), 1);
      ctx.drawImage(canvas, -s.width / 2, -s.depth / 2, s.width, s.depth);
      if (i) {
        ctx.strokeStyle = "#273952";
        ctx.lineWidth = 0.3;
        ctx.strokeRect(-s.width / 2, -s.depth / 2, s.width, s.depth);
      }
      ctx.restore();
    });
    ctx.fillStyle = "#42546a";
    for (const { p, size, kind } of this.g.map.blocks)
      if (kind === "plant" || kind === "cover")
        ctx.fillRect(p.x - size.x / 2, p.z - size.z / 2, size.x, size.z);
    for (const b of this.g.map.blocks)
      if (b.kind === "tank") {
        ctx.beginPath();
        ctx.arc(b.p.x, b.p.z, 3.25, 0, 7);
        ctx.fill();
      }
    for (const p of this.g.stations) {
      const d = this.g.map.id === 2 ? 0.55 : 1.65;
      ctx.fillStyle = "#7139ba";
      ctx.fillRect(p.x - d, p.z - d, 2 * d, 2 * d);
      ctx.fillStyle = "#fff";
      ctx.fillRect(p.x - 0.7 * d, p.z - 0.18 * d, d * 1.4, d * 0.36);
      ctx.fillRect(p.x - 0.18 * d, p.z - 0.7 * d, d * 0.36, d * 1.4);
    }
    this.g.map.pads.forEach((p, i) => {
      const owner = this.g.relays[i]?.owner;
      ctx.fillStyle = owner ? colors[owner] : "#192438";
      ctx.fillRect(p.x - 2, p.z - 2, 4, 4);
      ctx.font = "bold 3.6px sans-serif";
      ctx.fillStyle = owner ? "#091831" : "white";
      ctx.fillText(String(i + 1), p.x - 1, p.z + 1.2);
    });
    for (const a of this.g.players) {
      if (a.reboot || this.g.end) continue;
      const me = this.g.hero;
      if (
        a.team === 2 &&
        (me.reboot ||
          dist(me.p, a.p) > 12 ||
          !this.g.phy.clear(add(me.p, v(0, 1.25)), add(a.p, v(0, 1)), me.team))
      )
        continue;
      ctx.save();
      ctx.translate(a.p.x, a.p.z);
      ctx.rotate(a.yaw);
      ctx.beginPath();
      if (a.id) ctx.arc(0, 0, 0.95, 0, 7);
      else {
        ctx.moveTo(2, 0);
        ctx.lineTo(-1.5, -1.45);
        ctx.lineTo(-1.5, 1.45);
        ctx.closePath();
      }
      ctx.fillStyle = a.id ? colors[a.team] : "#fff";
      ctx.fill();
      ctx.strokeStyle = "#081a31";
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  dispose() {
    this.scene.traverse((m) => {
      if (m instanceof T.DirectionalLight) m.shadow.dispose();
      if (m instanceof T.SkinnedMesh) m.skeleton.dispose();
      if (m instanceof T.Mesh) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
        if (m instanceof T.InstancedMesh) m.dispose();
      }
    });
  }
}

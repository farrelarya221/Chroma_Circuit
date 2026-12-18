import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch } from "./art";
const ink = 0x11203b,
  shoe = 0xf5f5e9,
  coal = 0x131326,
  navy = 0x262845,
  sky = 0x486282;

// Cross-sections from hem to shoulder or jaw to crown. Local +Z points forward.
type Slice = [number, number, number, number?];
function form(rows: Slice[], sides: number) {
  const points: number[] = [],
    index: number[] = [];
  rows.forEach(([y, w, d, z = 0], i) => {
    for (let j = 0; j < sides; j++) {
      const a = (j * Math.PI * 2) / sides;
      points.push(w * Math.sin(a), y, z + d * Math.cos(a));
      const k = i * sides + j,
        l = i * sides + ((j + 1) % sides);
      if (i) index.push(k - sides, l - sides, k, l - sides, l, k);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
export function athlete(team: number, variant = 0, low = false, style = 0) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.65,
    metalness: 0.025,
  });
  const b = new Batch(low),
    group = new T.Group();
  const skin = [0xbd6849, 0x834637, 0xe39966, 0xb65d3b][style];
  const hair = [0x281936, 0x231728, 0x692b27, 0x202030][style];
  const mid = [0x512f54, 0x36203b, 0xa94b2e, 0x35334d][style];
  const color = team === 1 ? 0x00cbbb : 0xff9324;
  const deep = team === 1 ? 0x126877 : 0xc74420;
  const light = team === 1 ? 0x64ffe8 : 0xffe682;
  const trim = team === 1 ? 0xffb927 : 0xf15548;
  const band = variant ? 0xffaf16 : color;
  const oval = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    rz = 0,
    rx = 0,
  ) =>
    b.put(
      new T.SphereGeometry(1, low ? 8 : 14, low ? 5 : 10).scale(w, h, d),
      x,
      y,
      z,
      c,
      rx,
      0,
      rz,
    );
  const shape = (c: number, rows: Slice[], x = 0, y = 0, z = 0) =>
    b.put(form(rows, low ? 8 : 16), x, y, z, c);
  const build = () => {
    const m = b.mesh(material);
    return m;
  };
  const legs = [-1, 1].map((k) => {
    shape(navy, [
      [-0.417, 0.035, 0.038, 0.008],
      [-0.39, 0.066, 0.071],
      [-0.27, 0.078, 0.083],
      [-0.146, 0.094, 0.1],
      [-0.04, 0.106, 0.11],
      [0.033, 0.085, 0.085],
      [0.06, 0.01, 0.01],
    ]);
    b.box(k * 0.086, -0.144, -0.006, 0.048, 0.127, 0.13, ink, 0.018);
    b.box(k * 0.111, -0.11, -0.007, 0.011, 0.026, 0.094, color);
    b.tube(0, -0.195, 0, 0.102, 0.034, coal);
    const thigh = build();
    shape(ink, [
      [-0.401, 0.05, 0.055],
      [-0.31, 0.048, 0.053],
      [-0.155, 0.067, 0.071, -0.014],
      [-0.052, 0.065, 0.069],
      [0.01, 0.064, 0.063],
      [0.055, 0.012, 0.01],
    ]);
    oval(0, 0, 0.04, 0.07, 0.078, 0.054, sky);
    b.tube(0, -0.257, 0, 0.058, 0.044, deep);
    b.tube(0, -0.288, 0, 0.058, 0.018, light);
    b.tube(0, -0.329, 0, 0.065, 0.045, shoe);
    const shin = build();
    b.box(0, -0.061, 0.046, 0.153, 0.055, 0.277, shoe, 0.024);
    b.box(0, -0.086, 0.048, 0.154, 0.016, 0.263, coal, 0.007);
    oval(0, -0.018, 0.045, 0.077, 0.056, 0.136, color);
    b.box(0, 0.007, -0.022, 0.147, 0.104, 0.147, ink, 0.026);
    for (const z of [0.044, 0.079, 0.114])
      b.box(0, 0.028 - 0.13 * z, z, 0.086, 0.012, 0.014, shoe, 0, 0, 0.2);
    b.box(0, 0.026, -0.095, 0.065, 0.055, 0.018, trim);
    b.box(0, -0.017, -0.1, 0.124, 0.021, 0.012, color);
    if (!low) {
      for (const z of [-0.055, 0.01, 0.075, 0.14])
        b.box(0, -0.097, z, 0.124, 0.011, 0.022, deep);
      b.box(0.075 * k, -0.011, 0.021, 0.01, 0.033, 0.139, shoe, 0, 0, -0.28);
    }
    const foot = build();
    shin.add(foot);
    thigh.add(shin);
    group.add(thigh);
    return thigh;
  });
  // Tailored windbreaker, shoulder yoke, tactical belt, compact gel pack.
  oval(0, 0.007, 0, 0.196, 0.117, 0.123, navy);
  shape(color, [
    [0.042, 0.158, 0.106],
    [0.12, 0.169, 0.104],
    [0.205, 0.148, 0.099],
    [0.32, 0.186, 0.139, 0.009],
    [0.401, 0.222, 0.143, 0.018],
    [0.465, 0.222, 0.119],
    [0.505, 0.134, 0.095],
    [0.508, 0.01, 0.01],
  ]);
  b.tube(0, 0.535, 0, 0.074, 0.16, skin);
  shape(ink, [
    [0.019, 0.192, 0.123],
    [0.085, 0.182, 0.122],
    [0.102, 0.168, 0.109],
  ]);
  b.box(0, 0.06, 0.126, 0.106, 0.068, 0.018, trim, 0.009);
  b.box(0, 0.272, 0.131, 0.026, 0.36, 0.016, ink, 0, 0, -0.144);
  for (const k of [-1, 1]) {
    b.box(k * 0.115, 0.385, 0.133, 0.099, 0.029, 0.023, shoe, 0, k * 0.38);
    b.box(k * 0.151, 0.065, 0.082, 0.074, 0.098, 0.07, sky, 0.012);
    b.box(k * 0.09, 0.315, -0.14, 0.04, 0.316, 0.037, coal, 0.01, -0.19 * k);
  }
  oval(0, 0.473, -0.056, 0.239, 0.107, 0.157, deep);
  oval(0, 0.508, -0.042, 0.216, 0.066, 0.147, color);
  b.box(0, 0.289, -0.162, 0.259, 0.32, 0.109, ink, 0.046);
  b.tube(0, 0.279, -0.218, 0.085, 0.295, deep);
  b.tube(0, 0.28, -0.218, 0.087, 0.2, light);
  for (const y of [0.157, 0.398]) b.tube(0, y, -0.218, 0.097, 0.045, coal);
  for (const y of [0.235, 0.279, 0.323])
    b.box(0, y, -0.306, 0.064, 0.016, 0.012, deep);
  for (const k of [-1, 1]) {
    // Reinforced shoulder seams and reflective chevrons on the pack.
    b.box(0.134 * k, 0.325, -0.115, 0.028, 0.309, 0.028, deep, 0, 0.16 * k);
    b.box(0.112 * k, 0.347, -0.222, 0.041, 0.064, 0.018, trim);
    b.box(0.112 * k, 0.218, -0.222, 0.034, 0.124, 0.018, sky);
    b.box(0.144 * k, 0.435, 0.119, 0.036, 0.13, 0.024, ink, 0, -k * 0.25);
    if (!low) {
      b.box(0.144 * k, 0.465, 0.133, 0.024, 0.045, 0.012, light);
      for (const y of [0.211, 0.247, 0.283])
        b.box(0.114 * k, y, -0.235, 0.023, 0.011, 0.009, coal);
      b.box(0.155 * k, 0.071, -0.085, 0.083, 0.086, 0.092, deep, 0.012);
      b.box(0.155 * k, 0.093, -0.132, 0.048, 0.017, 0.009, trim);
    }
  }
  b.box(0, 0.28, -0.311, 0.062, 0.185, 0.01, coal);
  const torso = build();
  group.add(torso);
  // Human face with tapered jaw, painted brows, ears, cheek marks and hairline.
  shape(skin, [
    [-0.156, 0.027, 0.046, 0.062],
    [-0.131, 0.076, 0.081, 0.044],
    [-0.084, 0.119, 0.122, 0.025],
    [-0.024, 0.147, 0.144, 0.012],
    [0.045, 0.15, 0.149, 0.006],
    [0.114, 0.128, 0.128],
    [0.155, 0.086, 0.098],
    [0.174, 0.01, 0.015],
  ]);
  oval(0, -0.047, 0.15, 0.021, 0.026, 0.019, skin);
  oval(0, -0.087, 0.146, 0.032, 0.005, 0.005, 0x652a32, -0.095);
  for (const k of [-1, 1]) {
    oval(k * 0.142, -0.025, 0, 0.03, 0.047, 0.025, skin);
    oval(k * 0.061, -0.002, 0.141, 0.034, 0.023, 0.013, 0xfff4df, k * 0.12);
    oval(k * 0.058, -0.003, 0.152, 0.017, 0.021, 0.008, 0x352337);
    oval(k * 0.057, 0.002, 0.159, 0.008, 0.011, 0.004, coal);
    if (!low) oval(k * 0.053, 0.005, 0.164, 0.0045, 0.0045, 0.003, shoe);
    oval(k * 0.063, 0.018, 0.15, 0.037, 0.005, 0.006, coal, k * 0.14);
    oval(k * 0.061, 0.043, 0.148, 0.042, 0.008, 0.008, hair, k * 0.12);
    oval(k * 0.095, -0.045, 0.126, 0.023, 0.007, 0.006, light, k * 0.32);
    if (!low)
      oval(k * 0.092, -0.061, 0.124, 0.016, 0.004, 0.005, trim, k * 0.32);
    b.tube(k * 0.16, -0.039, 0, 0.036, 0.02, trim, "x", 10);
  }
  oval(0, 0.061, -0.042, 0.169, 0.174, 0.165, hair);
  oval(0, 0.136, 0.019, 0.174, 0.107, 0.151, hair);
  for (const k of [-1, 1]) {
    oval(k * 0.139, 0.049, 0.047, 0.034, 0.104, 0.054, hair, k * 0.06);
    oval(k * 0.153, 0.002, -0.023, 0.034, 0.065, 0.061, ink);
    b.tube(k * 0.181, 0.004, -0.022, 0.047, 0.022, color, "x", 12);
    b.tube(k * 0.195, 0.004, -0.022, 0.024, 0.008, shoe, "x", 10);
  }
  shape(band, [
    [0.065, 0.156, 0.163, -0.001],
    [0.104, 0.166, 0.172, -0.009],
    [0.118, 0.164, 0.171, -0.01],
  ]);
  b.box(0, 0.093, 0.165, 0.029, 0.029, 0.006, shoe, 0, 0.78);
  for (let i = -2; i <= 2; i++)
    oval(
      i * 0.052,
      0.179 - 0.012 * Math.abs(i),
      0.092,
      0.067,
      0.063,
      0.089,
      i === 1 ? mid : hair,
      -0.52,
      -0.51,
    );
  if (style === 0 || style === 2) {
    oval(0, 0.223, -0.102, 0.085, 0.064, 0.088, trim);
    oval(0, 0.265, -0.174, 0.105, 0.108, 0.118, hair, 0, 0.65);
    oval(0, 0.291, -0.182, 0.083, 0.093, 0.094, mid);
  } else {
    for (let i = -2; i <= 2; i++)
      oval(
        0.056 * i,
        0.202 - 0.021 * Math.abs(i),
        -0.054,
        0.066,
        0.08,
        0.086,
        hair,
      );
  }
  const head = build();
  torso.add(head);
  if (style === 0 || style === 2) {
    oval(0, -0.028, -0.075, 0.088, 0.091, 0.118, hair, 0, -0.52);
    oval(0, -0.119, -0.151, 0.069, 0.135, 0.084, mid, 0, 0.38);
    oval(0.005, -0.181, -0.167, 0.055, 0.127, 0.057, hair, 0, -0.22);
    if (!low) {
      oval(-0.036, -0.116, -0.211, 0.016, 0.091, 0.016, hair, 0.08, 0.36);
      oval(0.037, -0.12, -0.214, 0.012, 0.078, 0.014, hair, -0.1, 0.35);
      oval(-0.012, -0.207, -0.207, 0.02, 0.089, 0.021, mid, 0.1, -0.17);
    }
    const tail = build();
    tail.position.set(0, 0.276, -0.185);
    head.add(tail);
  }
  const arms = [-1, 1].map((k) => {
    oval(0, -0.062, 0, 0.087, 0.133, 0.091, color);
    b.tube(0, -0.13, 0, 0.084, 0.033, shoe);
    b.box(k * 0.085, -0.053, 0, 0.012, 0.063, 0.063, trim, 0, 0, 0.78);
    b.tube(0, -0.18, 0, 0.078, 0.069, deep);
    b.tube(0, -0.211, 0, 0.075, 0.025, ink);
    b.tube(0, -0.249, 0, 0.054, 0.089, skin);
    b.box(0, -0.095, -0.084, 0.071, 0.026, 0.012, shoe, 0, k * 0.25);
    b.box(0, -0.058, -0.087, 0.071, 0.02, 0.012, deep, 0, k * 0.25);
    const arm = build();
    oval(0, -0.063, 0, 0.058, 0.127, 0.062, skin);
    b.tube(0, -0.148, 0, 0.051, 0.119, ink, "y", 12, 0.061);
    b.tube(0, -0.184, 0, 0.055, 0.026, trim);
    oval(0, -0.24, 0, 0.052, 0.076, 0.062, coal);
    oval(-k * 0.032, -0.229, 0.03, 0.027, 0.043, 0.031, skin);
    const lower = build();
    lower.position.y = -0.276;
    arm.add(lower);
    return arm;
  });
  b.box(0, 0, 0.081, 0.155, 0.144, 0.31, shoe, 0.026);
  b.box(0, -0.09, 0.027, 0.07, 0.14, 0.08, ink, 0.015, 0, -0.16);
  b.box(0, 0.074, 0.11, 0.103, 0.024, 0.271, color);
  b.box(0, 0.108, 0.027, 0.055, 0.057, 0.084, ink, 0.01);
  for (const [z, r, d, col] of [
    [-0.088, 0.078, 0.072, navy],
    [0.24, 0.084, 0.064, ink],
    [0.31, 0.077, 0.119, color],
    [0.394, 0.098, 0.068, navy],
    [0.429, 0.08, 0.02, trim],
    [0.443, 0.055, 0.014, coal],
    [0.452, 0.031, 0.008, light],
  ])
    b.tube(0, 0, z, r, d, col, "z");
  for (const k of [-1, 1])
    for (let i = 0; i < 3; i++)
      b.box(
        k * 0.078,
        0,
        0.055 + i * 0.04,
        0.01,
        0.048,
        0.018,
        ink,
        0,
        0,
        -0.3,
      );
  if (!low) {
    b.box(0, 0.112, -0.017, 0.037, 0.031, 0.009, light);
    for (let i = 0; i < 4; i++)
      b.box(0, 0.092, 0.1 + i * 0.029, 0.089, 0.02, 0.011, navy);
    b.box(0, 0, -0.128, 0.093, 0.034, 0.022, trim);
  }
  const gun = build();
  torso.add(gun, ...arms);
  // Rigid accessory joints share the skinned draw with the body.
  b.box(0, 0.082, 0, 0.042, 0.164, 0.011, light);
  const gauge = build();
  gauge.position.set(0, 0.198, -0.322);
  torso.add(gauge);
  b.put(
    new T.OctahedronGeometry(1).scale(0.125, 0.125, 0.208),
    0,
    0,
    0.112,
    0xfff3a1,
  );
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    b.put(
      new T.OctahedronGeometry(1).scale(0.048, 0.043, 0.089),
      Math.sin(a) * 0.108,
      Math.cos(a) * 0.108,
      0.13,
      light,
    );
  }
  const flash = build();
  flash.position.z = 0.456;
  gun.add(flash);
  return { group, legs, torso, gun, head, gauge, flash };
}
// One draw per athlete. The procedural joints keep their local pivots and
// feed a shared palette of rigid transforms (one bone weight per vertex).
export function skinRig(rig: ReturnType<typeof athlete>) {
  const bones: T.Bone[] = [],
    pieces: T.BufferGeometry[] = [];
  rig.group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.layers.disableAll();
    const joint = new T.Bone();
    const g = o.geometry;
    const count = g.attributes.position.count;
    const ids = new Uint16Array(count * 4),
      weights = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      ids[i * 4] = bones.length;
      weights[i * 4] = 1;
    }
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
    bones.push(joint);
    pieces.push(g);
    o.add(joint);
  });
  const mesh = new T.SkinnedMesh(mergeGeometries(pieces), rig.torso.material);
  const skeleton = new T.Skeleton(
    bones,
    bones.map(() => new T.Matrix4()),
  );
  mesh.bind(skeleton, new T.Matrix4());
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.93, 0), 1.42);
  mesh.castShadow = mesh.receiveShadow = true;
  rig.group.add(mesh);
  return mesh;
}

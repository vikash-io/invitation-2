import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// A miniature of folded paper, gilded board and backlit glass, in book coordinates.
const brass = 0xdca148,
  ivory = 0xffedcb,
  stone = 0xd5b586,
  teal = 0x164b44;
const axis = new T.Vector3(0, 1, 0);
const half = Math.PI / 2;

// Bake static ornament into a handful of batches instead of drawing every leaf separately.
export function workshop(parent: T.Group) {
  const parts: T.BufferGeometry[][] = [[], [], []];
  function cast(
    geometry: T.BufferGeometry,
    colour: number,
    x: number,
    y: number,
    z: number,
    material = 0,
    rot?: T.Euler | T.Quaternion,
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute("uv");
    const color = new T.Color(colour);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    if (rot instanceof T.Euler)
      g.applyQuaternion(new T.Quaternion().setFromEuler(rot));
    else if (rot) g.applyQuaternion(rot);
    g.translate(x, y, z);
    parts[material].push(g);
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    rot?: T.Euler,
    m = 0,
  ) => cast(new T.BoxGeometry(w, h, d), c, x, y, z, m, rot);
  function rod(a: number[], b: number[], radius: number, c: number, m = 1) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      dir = to.clone().sub(from);
    const mid = from.lerp(to, 0.5);
    cast(
      new T.CylinderGeometry(radius, radius, dir.length(), 7),
      c,
      mid.x,
      mid.y,
      mid.z,
      m,
      new T.Quaternion().setFromUnitVectors(axis, dir.normalize()),
    );
  }
  const ball = (x: number, y: number, z: number, r: number, c: number, m = 1) =>
    cast(new T.IcosahedronGeometry(r, 0), c, x, y, z, m);
  const finish = () => {
    const materials = [
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.8,
        side: T.DoubleSide,
      }),
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.46,
        roughness: 0.32,
        side: T.DoubleSide,
      }),
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ];
    parts.forEach((group, i) => {
      if (!group.length) return;
      const geometry = mergeGeometries(group);
      group.forEach((g) => g.dispose());
      parent.add(new T.Mesh(geometry, materials[i]));
    });
  };
  return { cast, box, rod, ball, finish };
}

function makeBook(root: T.Group) {
  const { box, rod, ball, cast, finish } = workshop(root);
  const leaves: T.Group[] = [];
  for (const side of [-1, 1]) {
    const x = side * 2.54;
    box(x, -0.41, 0, 5.08, 0.14, 5.88, 0x163b31);
    box(x, -0.35, 0, 5.06, 0.038, 5.85, brass);
    box(x, -0.285, 0, 4.97, 0.115, 5.72, 0x9a6229);
    // Curved stacks of pages. Each outer edge follows an arched page profile.
    for (let i = 0; i < 7; i++) {
      const w = 4.99 - 0.011 * i;
      const z = 2.845 - 0.009 * i;
      const shape = new T.Shape();
      shape.moveTo(0, -0.24);
      shape.lineTo(w, -0.24);
      shape.lineTo(w, -0.219 + i * 0.038);
      shape.bezierCurveTo(
        w * 0.72,
        -0.2 + i * 0.063,
        w * 0.22,
        -0.223 + i * 0.075,
        0,
        -0.22 + i * 0.032,
      );
      shape.closePath();
      const geo = new T.ExtrudeGeometry(shape, {
        depth: z * 2,
        bevelEnabled: false,
        curveSegments: 20,
      });
      if (side < 0) geo.rotateY(Math.PI);
      cast(
        geo,
        i === 6 ? 0xffedc2 : i % 2 ? 0xc38a42 : 0xffce72,
        0,
        0,
        -z * side,
      );
    }
    // Fine illuminated rules, gold corner tips, ink on the page margins.
    for (const end of [-1, 1]) {
      box(4.94 * side, -0.39, end * 2.68, 0.28, 0.18, 0.55, brass);
      for (let i = 0; i < 2; i++) {
        const z = end * (2.57 - i * 0.067);
        const edge = new T.CubicBezierCurve3(
          new T.Vector3(0, -0.015, z),
          new T.Vector3(1.08 * side, 0.246, z),
          new T.Vector3(3.49 * side, 0.195, z),
          new T.Vector3(4.72 * side, 0.025, z),
        );
        cast(new T.TubeGeometry(edge, 26, 0.012, 5), brass, 0, 0, 0, 1);
      }
    }
    for (let i = 0; i < 2; i++)
      rod(
        [side * (4.72 - 0.075 * i), 0.062, -2.58],
        [side * (4.72 - 0.075 * i), 0.062, 2.58],
        0.013,
        brass,
      );
    for (let i = 0; i < 9; i++) {
      const gap = ((i * 11) % 7) * 0.07;
      rod(
        [3.5 * side, 0.16, 0.69 + i * 0.15],
        [(4.48 - gap) * side, 0.1, 0.69 + i * 0.15],
        0.01,
        0xb08547,
        0,
      );
    }
    const leaf = new T.Group();
    const plane = new T.Mesh(
      new T.PlaneGeometry(4.86, 5.46),
      new T.MeshStandardMaterial({ color: ivory, side: T.DoubleSide }),
    );
    plane.rotation.x = -half;
    plane.position.x = side * 2.43;
    leaf.add(plane);
    leaf.position.y = 0.14;
    root.add(leaf);
    leaves.push(leaf);
    ball(x, -0.35, 2.91, 0.07, brass);
  }
  cast(
    new T.CylinderGeometry(0.245, 0.245, 5.88, 22),
    0x13362e,
    0,
    -0.31,
    0,
    0,
    new T.Euler(half, 0, 0),
  );
  for (const z of [-2.86, -2.68, 2.68, 2.86])
    cast(
      new T.CylinderGeometry(0.255, 0.255, 0.055, 22),
      brass,
      0,
      -0.31,
      z,
      1,
      new T.Euler(half, 0, 0),
    );
  finish();
  return leaves;
}

export function buildChapel() {
  const root = new T.Group(),
    building = new T.Group(),
    garden = new T.Group();
  root.add(building, garden);
  const leaves = makeBook(root);
  const { cast, box, rod, ball, finish } = workshop(building);
  const lights: T.Vector3[] = [];
  const doors: T.Group[] = [];
  const arch = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c: number,
    m = 0,
    yaw = 0,
  ) => {
    const shape = new T.Shape(),
      r = w / 2;
    shape.moveTo(-r, 0);
    shape.lineTo(r, 0);
    shape.lineTo(r, h - r * 1.5);
    shape.quadraticCurveTo(r, h - r * 0.62, 0, h);
    shape.quadraticCurveTo(-r, h - r * 0.62, -r, h - r * 1.5);
    shape.closePath();
    cast(new T.ShapeGeometry(shape), c, x, y, z, m, new T.Euler(0, yaw, 0));
  };
  function windowPane(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw = 0,
  ) {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    const point = (u: number, v: number, n: number) => [
      x + u * cos + n * sin,
      y + v,
      z - u * sin + n * cos,
    ];
    for (const [i, c] of [stone, brass, 0x704021, 0xffcf67].entries()) {
      const p = point(0, i * 0.022, 0.006 + i * 0.014);
      arch(
        p[0],
        p[1],
        p[2],
        w - i * 0.048,
        h - i * 0.065,
        c,
        i === 3 ? 2 : 0,
        yaw,
      );
    }
    for (let j = 0; j < 3; j++) {
      const v = 0.12 + j * h * 0.178;
      rod(point(-w * 0.3, v, 0.055), point(w * 0.3, v, 0.055), 0.012, 0x804b1e);
    }
    rod(point(0, 0.02, 0.06), point(0, h - 0.18, 0.06), 0.016, 0x714523);
    for (const k of [-1, 1])
      rod(
        point(0, h * 0.58, 0.06),
        point(k * w * 0.26, h * 0.68, 0.06),
        0.012,
        0x8d5524,
      );
  }

  // The central nave, gables, eaves and rear apse.
  box(0, 1.53, -0.64, 2.62, 2.65, 2.98, ivory);
  for (const z of [0.86, -2.14]) {
    const gable = new T.Shape();
    gable.moveTo(-1.36, 0);
    gable.lineTo(0, 1.14);
    gable.lineTo(1.36, 0);
    gable.closePath();
    cast(
      new T.ExtrudeGeometry(gable, { depth: 0.055, bevelEnabled: false }),
      ivory,
      0,
      2.83,
      z,
    );
    for (const s of [-1, 1]) {
      rod([0, 4.02, z + 0.06], [1.45 * s, 2.82, z + 0.06], 0.062, brass);
      rod([0, 3.86, z + 0.062], [1.38 * s, 2.7, z + 0.062], 0.026, stone);
    }
  }
  for (const s of [-1, 1]) {
    box(
      0.72 * s,
      3.42,
      -0.59,
      1.91,
      0.1,
      3.22,
      teal,
      new T.Euler(0, 0, -s * 0.693),
    );
    for (let i = 0; i < 8; i++)
      rod(
        [0, 4.055, 0.9 - i * 0.41],
        [1.446 * s, 2.85, 0.9 - i * 0.41],
        0.017,
        brass,
      );
    for (let i = 0; i < 4; i++) {
      const z = 0.43 - i * 0.696;
      windowPane(s * 1.312, 0.87, z, 0.46, 1.66, s * half);
      box(s * 1.36, 1.46, z - 0.33, 0.16, 2.47, 0.107, stone);
      box(s * 1.4, 0.52, z - 0.33, 0.22, 0.62, 0.2, ivory);
    }
    windowPane(s * 0.93, 0.84, 0.87, 0.4, 1.41);
    windowPane(s * 0.73, 0.83, -2.151, 0.55, 1.75, Math.PI);
    // Bell towers, lancets, corner buttresses and gilded spires.
    const x = 1.796 * s;
    box(x, 1.89, 0.24, 1.03, 3.32, 1.24, ivory);
    for (const dx of [-0.466, 0.466]) {
      box(x + dx, 1.68, 0.918, 0.104, 2.89, 0.126, stone);
      box(x + dx, 1.63, 0.985, 0.055, 2.7, 0.021, ivory);
      box(x + dx, 0.54, 0.935, 0.19, 0.55, 0.18, stone);
    }
    for (const y of [0.4, 0.78, 2.36, 2.49, 3.52, 3.66]) {
      box(x, y, 0.24, 1.135, 0.08, 1.355, stone);
      box(x, y + 0.049, 0.24, 1.15, 0.023, 1.37, brass);
    }
    for (const dx of [-0.178, 0.178]) {
      windowPane(x + dx, 2.626, 0.87, 0.315, 0.779);
      windowPane(x + dx, 0.93, 0.87, 0.32, 1.248);
      windowPane(x + s * 0.52, 2.63, 0.24 + dx, 0.33, 0.776, s * half);
    }
    windowPane(x + s * 0.522, 0.9, 0.28, 0.49, 1.32, s * half);
    windowPane(x, 1, -0.394, 0.54, 1.26, Math.PI);
    const tip = [x, 5.08, 0.24];
    cast(
      new T.ConeGeometry(0.82, 1.44, 4),
      teal,
      x,
      4.39,
      0.24,
      0,
      new T.Euler(0, Math.PI / 4, 0),
    );
    for (const dx of [-0.57, 0.57])
      for (const dz of [-0.57, 0.57]) {
        rod([x + dx, 3.69, 0.24 + dz], tip, 0.028, brass);
        cast(
          new T.ConeGeometry(0.103, 0.454, 4),
          brass,
          x + dx,
          3.9,
          0.24 + dz,
          1,
        );
        ball(x + dx, 4.13, 0.24 + dz, 0.039, brass);
      }
    ball(x, 5.09, 0.24, 0.081, brass);
    rod([x, 5.08, 0.24], [x, 5.58, 0.24], 0.035, brass);
    rod([x - 0.154, 5.412, 0.24], [x + 0.154, 5.412, 0.24], 0.033, brass);
    lights.push(new T.Vector3(x, 5.408, 0.24));
  }
  rod([0, 4.05, 0.98], [0, 4.65, 0.98], 0.045, brass);
  rod([-0.203, 4.46, 0.98], [0.203, 4.46, 0.98], 0.04, brass);
  // A jewel-like rose window with individual radial panes and leading.
  for (const [i, r] of [0.533, 0.445, 0.126].entries())
    cast(new T.TorusGeometry(r, 0.033, 8, 42), brass, 0, 2.87, 1, 1);
  cast(new T.CircleGeometry(0.508, 40), 0x703823, 0, 2.87, 0.95);
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6;
    const pane = new T.CircleGeometry(1, 16);
    pane.scale(0.081, 0.15, 1);
    cast(
      pane,
      [0xffca59, 0xb0dfcf, 0xff9662][i % 3],
      0.284 * Math.sin(a),
      2.87 + 0.284 * Math.cos(a),
      0.974,
      2,
      new T.Euler(0, 0, -a),
    );
    ball(
      0.478 * Math.sin(a),
      2.87 + 0.478 * Math.cos(a),
      0.982,
      0.039,
      0xffedaa,
      2,
    );
  }
  cast(new T.CircleGeometry(0.118, 20), 0xffefa4, 0, 2.87, 1, 2);
  lights.push(new T.Vector3(0, 2.87, 1.09));
  for (const [i, c] of [stone, ivory, brass, 0x6d4726, 0xfff4ae].entries())
    arch(
      0,
      0.355,
      0.93 + i * 0.02,
      1.44 - i * 0.097,
      1.939 - i * 0.068,
      c,
      i === 4 ? 2 : 0,
    );
  for (let j = 0; j < 4; j++)
    box(
      0,
      0.151 + j * 0.08,
      1.254 - j * 0.099,
      1.9 - j * 0.136,
      0.09,
      0.38,
      ivory,
    );
  for (const s of [-1, 1]) {
    const door = new T.Group();
    doors.push(door);
    building.add(door);
    door.position.set(s * 0.514, 0.36, 1.033);
    const panel = workshop(door);
    panel.box(-s * 0.255, 0.628, 0, 0.51, 1.256, 0.065, 0x235146);
    for (const y of [0.307, 0.935]) {
      panel.box(-s * 0.252, y, 0.04, 0.398, 0.524, 0.019, brass);
      panel.box(-s * 0.252, y, 0.054, 0.357, 0.485, 0.018, teal);
    }
    panel.ball(-s * 0.445, 0.58, 0.094, 0.049, brass);
    panel.finish();
    box(s * 0.681, 1.029, 1, 0.088, 1.34, 0.17, ivory);
    for (const y of [0.461, 1.637])
      box(s * 0.681, y, 1, 0.178, 0.08, 0.22, brass);
  }
  finish();
  plantGarden(garden, lights);
  return { root, building, garden, leaves, doors, lights };
}

function plantGarden(garden: T.Group, lights: T.Vector3[]) {
  const { cast, box, ball, rod, finish } = workshop(garden);
  let seed = 643;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const greens = [0x2f593b, 0x426947, 0x88955b, 0x537a4b];
  const leaf = () => greens[Math.floor(random() * greens.length)];
  function candle(x: number, z: number, h: number) {
    const base = 0.195;
    cast(new T.CylinderGeometry(0.105, 0.137, 0.062, 10), brass, x, base, z, 1);
    cast(
      new T.CylinderGeometry(0.066, 0.077, h, 12),
      0xffedb2,
      x,
      base + h / 2,
      z,
    );
    const flame = new T.SphereGeometry(0.05, 7, 5);
    flame.scale(0.8, 1.86, 0.8);
    cast(flame, 0xfff3b2, x, base + h + 0.058, z, 2);
    lights.push(new T.Vector3(x, base + h + 0.058, z));
  }
  for (const s of [-1, 1]) {
    // A velvet runner and gold edge, flanked with bouquets and candles.
    box(0.451 * s, 0.125, 1.965, 0.031, 0.016, 1.12, brass);
    for (let i = 0; i < 4; i++) {
      const z = 1.276 + i * 0.35;
      candle(s * (0.75 + i * 0.043), z, 0.22 + i * 0.056);
      for (let j = 0; j < 8; j++) {
        const x = s * (1.075 + random() * 0.52),
          y = 0.183 + random() * 0.199;
        ball(x, y, z, 0.164, leaf(), 0);
        ball(
          x,
          y + 0.124,
          z + 0.023,
          0.105,
          random() > 0.5 ? ivory : 0xffcd91,
          0,
        );
      }
    }
    for (let i = 0; i < 3; i++)
      candle(s * (2.08 + i * 0.19), 1.3 + i * 0.16, 0.45 - i * 0.09);
    for (const [cx, z, h] of [
      [2.85, 0.01, 1.84],
      [3.37, -1.28, 2.61],
      [4.07, -0.42, 1.34],
      [2.24, -1.84, 1.76],
    ]) {
      const x = cx * s;
      rod([x, 0.1, z], [x, h * 0.9, z], 0.065, 0x79512c, 0);
      for (let i = 0; i < 4; i++) {
        const r = h * (0.21 - i * 0.027);
        cast(
          new T.ConeGeometry(r, h * 0.435, 9),
          greens[i],
          x,
          (0.475 + 0.137 * i) * h,
          z,
          0,
          new T.Euler(0, i * 0.74, 0),
        );
      }
      for (let i = 0; i < 47; i++) {
        const a = i * 2.4,
          height = 0.356 + random() * 0.68,
          r = h * (1.15 - height) * 0.25;
        const px = x + Math.cos(a) * r,
          pz = z + Math.sin(a) * r;
        ball(px, h * height, pz, h * 0.064, leaf(), 0);
        if (i % 4 === 0) ball(px, h * height, pz + 0.073, 0.036, 0xffde86, 2);
      }
    }
    for (let i = 0; i < 56; i++) {
      const x = s * (2.44 + random() * 1.93),
        z = random() * 0.68 - 0.05,
        y = 0.16 + random() * 0.25;
      ball(x, y, z, 0.158, leaf(), 0);
      if (i % 2) ball(x, y + 0.133, z, 0.084, ivory, 0);
    }
    // A string of small bulbs over the topiary.
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      const path = (u: number) => [
        s * (2.35 + 1.76 * u),
        2.895 - 1.62 * u - 0.62 * Math.sin(Math.PI * u),
        0.5 - 0.79 * u,
      ];
      if (i) rod(path(t - 1 / 14), path(t), 0.01, 0x92652c);
      const [x, y, z] = path(t);
      ball(x, y, z, 0.042, 0xffde73, 2);
      if (i % 2 === 0) lights.push(new T.Vector3(x, y, z));
    }
  }
  box(0, 0.11, 1.968, 0.9, 0.02, 1.188, 0x8c3333);
  finish();
}

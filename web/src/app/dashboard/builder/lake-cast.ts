import * as T from "three";
import { people } from "./lake-people";

// Sew the hem, lap and waist together as rings, with folds that taper at
// the waist. The bride's skirt pools on the dais, the coat ends at the knees.
function layers(lady: boolean, lead: boolean) {
  const rings = lady
    ? [
        [-0.429, 0.397, 0.448, 0.257],
        [-0.414, 0.393, 0.443, 0.257],
        [-0.408, 0.39, 0.44, 0.257],
        [-0.366, 0.372, 0.423, 0.25],
        [-0.358, 0.37, 0.421, 0.25],
        [-0.343, 0.36, 0.42, 0.25],
        [-0.24, 0.324, 0.38, 0.247],
        [-0.085, 0.289, 0.338, 0.231],
        [0.064, 0.254, 0.322, 0.209],
        [0.135, 0.229, 0.299, 0.19],
        [0.17, 0.203, 0.257, 0.148],
        [0.182, 0.18, 0.197, 0.095],
        [0.205, 0.164, 0.132, 0.013],
        [0.243, 0.143, 0.113, 0],
        [0.254, 0.14, 0.11, 0],
      ]
    : [
        [-0.135, 0.264, 0.33, 0.218],
        [-0.123, 0.266, 0.331, 0.217],
        [-0.09, 0.267, 0.334, 0.215],
        [0.055, 0.253, 0.334, 0.2],
        [0.135, 0.242, 0.318, 0.183],
        [0.165, 0.211, 0.284, 0.164],
        [0.178, 0.202, 0.23, 0.1],
        [0.18, 0.199, 0.154, 0.03],
        [0.221, 0.174, 0.137, 0.004],
        [0.248, 0.165, 0.121, 0.002],
      ];
  const pos = [],
    col = [],
    tri = [];
  const segments = lead ? 112 : 44;
  for (const [i, [y, w, d, z]] of rings.entries()) {
    for (let j = 0; j < segments; j++) {
      const theta = (2 * Math.PI * j) / segments;
      const fold = Math.cos(theta * (lady ? 16 : 9) + 0.17 * i);
      const r = 1 + (lady ? 0.044 : 0.024) * (1 - i / rings.length) * fold;
      pos.push(w * r * Math.sin(theta), y, z + d * r * Math.cos(theta));
      const hem = i < 2 || (lady && [4, 5, 13, 14].includes(i));
      const light =
        (0.86 + 0.13 * fold) *
        (0.66 + 0.34 * T.MathUtils.smoothstep(y, -0.45, 0.07));
      col.push(hem ? 1 : 0, light, 0);
      const a = i * segments + j,
        b = i * segments + ((j + 1) % segments);
      if (i) tri.push(a - segments, b - segments, a, a, b - segments, b);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  return geo;
}

function garment(geo: T.BufferGeometry, silk: number) {
  const mat = new T.MeshPhongMaterial({
    color: silk,
    side: T.DoubleSide,
    vertexColors: true,
    shininess: 21,
    specular: 0x392416,
  });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader =
      "varying vec3 thread;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 thread=position;
 `,
      );
    sh.fragmentShader =
      "varying vec3 thread;\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        `
 vec2 uv=vec2(atan(thread.x,thread.z-.18)*6.,thread.y*17.);
 uv.x+=.5*mod(floor(uv.y),2.);
 vec2 d=fract(uv)-.5;
 float petal=abs(length(d)-.18-.04*cos(6.*atan(d.y,d.x)));
 float threadwork=(1.-smoothstep(.018,.069,petal))*(1.-smoothstep(.1,.44,fwidth(uv.y)));
 float gilt=max(vColor.r,.57*threadwork);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.51,.119),gilt)*vColor.g;
 `,
      );
  };
  return new T.Mesh(geo, mat);
}

// The veil curves around the crown and hangs behind the bride's shoulders.
function veil() {
  const g = new T.PlaneGeometry(1, 1, 48, 36),
    pos = g.getAttribute("position");
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) * 3.95,
      t = 0.5 - pos.getY(i);
    const w = 0.128 + t * 0.2 + 0.012 * t * Math.cos(10 * a);
    const back = Math.cos(a);
    const y = 0.121 - 0.086 * (1 - back) - 0.79 * t;
    pos.setXYZ(
      i,
      w * Math.sin(a),
      y,
      -0.024 - w * back + 0.015 * Math.cos(7 * a) * t,
    );
    const edge = Math.abs(a) > 1.86 || t > 0.956 || t < 0.018;
    colors.push(
      ...new T.Color(edge ? 0xf5bb60 : 0xad1131)
        .multiplyScalar(0.88 + 0.12 * Math.cos(10 * a))
        .toArray(),
    );
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return new T.Mesh(
    g,
    new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 28,
      specular: 0x573016,
    }),
  );
}
type Point = [number, number, number];
const gold = 0xeeb85f,
  crimson = 0x990d2f,
  jasmine = 0xffecd1,
  hair = 0x21141b;
export function weddingParty(scene: T.Scene, redraw: () => void) {
  const party = new T.Group();
  party.name = "Wedding party";
  scene.add(party);
  const sphere = new T.SphereGeometry(1, 14, 10),
    gem = new T.SphereGeometry(1, 7, 5),
    box = new T.BoxGeometry(),
    band = new T.CylinderGeometry(1, 1, 1, 18);
  const parts = new Map<
    T.BufferGeometry,
    { joint: T.Object3D; local: T.Matrix4; color: number }[]
  >();
  const motions: ((time: number) => void)[] = [];
  const models = people(redraw);
  // Soft contact shadows ground the feet and chair legs without shadow maps.
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
 varying vec2 ground;
 void main(){
 ground=uv*2.-1.;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
      fragmentShader: `
 varying vec2 ground;
 void main(){
 float r=dot(ground,ground);
 gl_FragColor=vec4(.032,.009,.016,.63*pow(max(0.,1.-r),2.));
 }`,
    }),
    26,
  );
  const patch = new T.Object3D();
  patch.rotation.x = -Math.PI * 0.5;
  function ground(
    index: number,
    x: number,
    y: number,
    z: number,
    angle: number,
  ) {
    patch.position.set(x, y, z);
    patch.rotation.set(-Math.PI * 0.5, angle, 0, "YXZ");
    patch.scale.set(1.13, 1.58, 1);
    patch.updateMatrix();
    shadows.setMatrixAt(index, patch.matrix);
  }
  party.add(shadows);

  function joint(parent: T.Object3D, x: number, y: number, z: number) {
    const node = new T.Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }
  function add(
    parent: T.Object3D,
    color: number,
    p: Point,
    size: Point,
    geometry: T.BufferGeometry = sphere,
    angle = 0,
  ) {
    const shape = new T.Object3D();
    shape.position.set(...p);
    shape.scale.set(...size);
    shape.rotation.z = angle;
    shape.updateMatrix();
    if (!parts.has(geometry)) parts.set(geometry, []);
    parts.get(geometry)!.push({ joint: parent, local: shape.matrix, color });
    return shape.matrix;
  }

  const forms = [layers(true, false), layers(false, false)];
  function outfit(seat: T.Group, lady: boolean, lead: boolean, silk: number) {
    const skirt = garment(
      lead ? layers(lady, true) : forms[lady ? 0 : 1],
      silk,
    );
    if (!lead && lady) skirt.scale.x = 0.75;
    seat.add(skirt);
    if (!lady)
      for (const s of [-1, 1]) {
        const x = s * 0.135;
        add(
          seat,
          0xd6b790,
          [x, -0.214, 0.421],
          [0.07, 0.229, 0.078],
          sphere,
          s * 0.036,
        );
        for (let j = 0; j < 4; j++)
          add(
            seat,
            0xe8cc9e,
            [x, -0.334 + j * 0.019, 0.421],
            [0.061 + 0.003 * j, 0.017, 0.07 + 0.002 * j],
            band,
            s * 0.045 * Math.sin(j * 2),
          );
        add(seat, 0x612e21, [x, -0.385, 0.49], [0.071, 0.055, 0.145]);
        add(seat, gold, [x, -0.372, 0.556], [0.068, 0.036, 0.078]);
      }
  }
  for (const side of [-1, 1]) {
    const bride = side < 0,
      silk = bride ? crimson : 0xf3d392;
    const seat = joint(party, 0.43 * side, 1.282, -14.48);
    seat.name = bride ? "Bride" : "Groom";
    seat.rotation.y = -side * 0.12;
    ground(bride ? 24 : 25, seat.position.x, 0.846, -14.16, seat.rotation.y);
    const chest = joint(seat, 0, 0, 0);
    const head = joint(chest, 0, bride ? 0.795 : 0.866, bride ? 0.026 : 0.064);
    const model = models.dress(chest, head, bride ? "nila" : "vikram", silk);
    outfit(chest, bride, true, silk);
    motions.push((time) => {
      const glance = T.MathUtils.smootherstep(
        Math.sin(time * 0.61 + side * 0.56),
        -0.44,
        0.84,
      );
      chest.rotation.x = 0.01 + 0.009 * Math.sin(time * 1.85 + side);
      head.rotation.y = -side * (0.055 + 0.41 * glance);
      head.rotation.x =
        0.029 +
        0.042 * Math.sin(time * 1.35 + side) +
        glance * (bride ? -0.095 : 0.112);
      head.rotation.z = side * (0.018 + 0.043 * glance);
      const blink = (time + (bride ? 1.3 : 0)) % (bride ? 4.13 : 5.11);
      const weights = model.face?.morphTargetInfluences;
      if (weights) weights[0] = Math.exp(-((blink - 0.47) ** 2) / 0.0036);
    });
    if (bride) {
      head.add(veil());
      add(head, crimson, [0, 0.035, -0.052], [0.12, 0.101, 0.121]);
      add(head, gold, [0, 0.056, 0.098], [0.003, 0.064, 0.004]);
      add(head, gold, [0, 0.016, 0.105], [0.01, 0.014, 0.006]);
      add(head, crimson, [0, -0.004, 0.105], [0.004, 0.004, 0.003]);
      for (const s of [-1, 1]) {
        add(head, gold, [s * 0.092, -0.062, 0.015], [0.012, 0.024, 0.012]);
        add(
          head,
          jasmine,
          [s * 0.092, -0.086, 0.015],
          [0.008, 0.008, 0.008],
          gem,
        );
        for (let k = 0; k < 12; k++) {
          const a = k * 0.116;
          add(
            head,
            gold,
            [
              s * 0.111 * Math.sin(a),
              0.053 - 0.047 * Math.sin(a),
              0.107 * Math.cos(a),
            ],
            [0.006, 0.006, 0.006],
            gem,
          );
        }
        for (let k = 0; k < 4; k++) {
          const cuff = joint(
            chest,
            s * (0.105 + 0.005 * k),
            0.256 + 0.007 * k,
            0.268 - 0.011 * k,
          );
          cuff.quaternion.setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            new T.Vector3(-s * 0.078, -0.109, 0.169).normalize(),
          );
          add(
            cuff,
            k % 2 ? gold : crimson,
            [0, 0, 0],
            [0.037 + k * 0.001, 0.009, 0.036 + k * 0.001],
            band,
          );
        }
      }
    } else {
      add(head, crimson, [0, 0.075, -0.01], [0.132, 0.105, 0.144]);
      for (let j = 0; j < 10; j++)
        add(
          head,
          j === 2 ? gold : j % 2 ? 0x9a1325 : 0xb72136,
          [0, 0.032 + 0.011 * j, 0.002],
          [0.136 - 0.002 * j, 0.022, 0.149 - 0.002 * j],
          sphere,
          j * 0.038 - 0.151,
        );
      add(head, gold, [0.057, 0.084, 0.137], [0.022, 0.029, 0.012]);
      add(head, crimson, [0.057, 0.084, 0.147], [0.012, 0.017, 0.008]);
      add(
        head,
        jasmine,
        [0.083, 0.168, 0.116],
        [0.012, 0.072, 0.009],
        sphere,
        -0.29,
      );
      for (let i = 0; i < 6; i++)
        add(
          chest,
          gold,
          [0, 0.521 - 0.045 * i, 0.147 - 0.005 * i],
          [0.006, 0.006, 0.006],
          gem,
        );
    }
    // Three close-set strands of pearls, with a central pendant.
    for (let i = -24; i <= 24; i++) {
      const u = i / 24;
      for (let k = 0; k < 3; k++) {
        const y = (bride ? 0.5 : 0.499) + 0.12 * u * u - k * 0.014;
        add(
          chest,
          i === 0 && k === 2 ? gold : jasmine,
          [0.11 * u, y, 0.155 - 0.106 * u * u],
          [0.005, 0.005, 0.005],
          gem,
        );
      }
    }
    add(chest, gold, [0, 0.445, 0.156], [0.02, 0.028, 0.008]);
    add(chest, 0x166254, [0, 0.445, 0.163], [0.012, 0.019, 0.006]);
    for (const s of [-1, 1])
      for (let k = 0; k < 33; k++) {
        const u = k / 32;
        const size = 0.018 + 0.003 * Math.sin(k * 1.23);
        add(
          chest,
          k % 10 < 3 ? 0xad1230 : k % 10 === 3 ? gold : jasmine,
          [
            s * 0.141 * Math.sqrt(1 - u) + 0.004 * Math.sin(k * 2),
            (bride ? 0.582 : 0.622) - 0.283 * u,
            0.078 + 0.082 * Math.sin(u * 2.05),
          ],
          [size, size, size],
          gem,
        );
      }
  }

  const guests = [
    "coral",
    "dune",
    "shell",
    "tide",
    "pearl",
    "drift",
    "mist",
    "reef",
  ] as const;
  const silks = [
    0x19635c, 0xa72852, 0xe39d38, 0x27577c, 0xb85031, 0x632857, 0xde6970,
    0x2c746d, 0xbca183, 0x314063, 0x9c6d32,
  ];
  for (const side of [-1, 1])
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 3; col++) {
        const id = row * 3 + col + (side < 0 ? 12 : 0);
        const variant = (id * 5) % guests.length;
        const lady = variant % 2 === 0 || guests[variant] === "tide";
        const silk = silks[(7 * id + row) % silks.length];
        const x = side * [1.64, 2.84, 3.55][col],
          z = -11.87 + row * 1.31;
        const chair = joint(party, x, 0.97, z);
        chair.rotation.y = Math.atan2(-x, -14.48 - z);
        ground(
          id,
          x + 0.17 * Math.sin(chair.rotation.y),
          0.544,
          z + 0.17 * Math.cos(chair.rotation.y),
          chair.rotation.y,
        );
        add(chair, 0x53203a, [0, -0.05, 0], [0.466, 0.088, 0.43], box);
        add(chair, 0x632338, [0, 0.163, -0.199], [0.443, 0.388, 0.04], box);
        add(chair, gold, [0, 0.36, -0.199], [0.477, 0.028, 0.046], box);
        for (const s of [-1, 1])
          for (const end of [-1, 1])
            add(
              chair,
              gold,
              [s * 0.198, -0.238, end * 0.171],
              [0.017, 0.378, 0.017],
              band,
            );
        const body = joint(chair, 0, 0, 0);
        body.name = "Wedding guest " + id;
        body.scale.set(0.922 + 0.063 * Math.sin(id * 3.21), 1, 0.94);
        const head = joint(body, 0, lady ? 0.795 : 0.866, lady ? 0.026 : 0.064);
        const model = models.dress(body, head, guests[variant], silk);
        outfit(body, lady, false, silk);
        if (lady) {
          if (id % 3 !== 1) {
            add(head, hair, [0, -0.026, -0.121], [0.069, 0.068, 0.062]);
            for (let i = 0; i < 14; i++) {
              const a = i * 0.29 - 0.43;
              add(
                head,
                jasmine,
                [0.072 * Math.cos(a), -0.031 + 0.066 * Math.sin(a), -0.144],
                [0.012, 0.012, 0.012],
                gem,
              );
            }
          }
          for (const s of [-1, 1])
            add(
              head,
              gold,
              [s * 0.095, -0.073, 0.011],
              [0.009, 0.022, 0.011],
              gem,
            );
          // The pallu crosses the back, following the shoulder to the waist.
          for (let k = 0; k < 4; k++)
            add(
              body,
              k === 3 ? gold : 0x9b3244,
              [0.044 + 0.013 * k, 0.425, -0.103],
              [0.035 - k * 0.009, 0.211, 0.015],
              sphere,
              0.524,
            );
        } else if (id % 3 === 0) {
          add(head, silk, [0, 0.077, -0.009], [0.126, 0.086, 0.137]);
          add(
            head,
            gold,
            [0, 0.052, -0.008],
            [0.125, 0.009, 0.132],
            band,
            -0.125,
          );
        }
        motions.push((t) => {
          const phase = t * (0.71 + 0.12 * Math.sin(id)) + id * 3.81;
          const look = T.MathUtils.smootherstep(
            Math.sin(phase * 0.58),
            0.19,
            0.93,
          );
          head.rotation.y =
            side * (0.085 * Math.sin(phase) + look * (col === 0 ? 0.89 : 0.49));
          head.rotation.x = 0.037 * Math.sin(phase * 2.8) - 0.034;
          head.rotation.z = 0.047 * Math.sin(phase * 1.4);
          body.rotation.y = 0.19 * side * look;
          body.rotation.x = 0.029 + 0.012 * Math.cos(t * 1.85 + id);
          const blend = model.body?.morphTargetInfluences;
          if (!blend) return;
          const applause = T.MathUtils.smootherstep(
            Math.sin(phase * 0.83),
            -0.05,
            0.55,
          );
          const open =
            Math.sin(t * (6.1 + 0.56 * Math.cos(id)) + id * 1.66) ** 2;
          blend[0] = applause * (1 - open);
          blend[1] = applause * open;
        });
      }
  // Batch the thousands of garment and jewellery details by primitive, even
  // when hands and heads move independently.
  const matrix = new T.Matrix4(),
    tint = new T.Color();
  const batches = Array.from(parts, ([geometry, list]) => {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.MeshPhongMaterial({ shininess: 24, specular: 0x281817 }),
      list.length,
    );
    mesh.frustumCulled = false;

    party.add(mesh);
    return { mesh, list };
  });
  return {
    update(z: number, time: number) {
      party.visible = z < 3;
      if (!party.visible) return;
      for (const animate of motions) animate(time);
      party.updateMatrixWorld();
      for (const { mesh, list } of batches) {
        let count = 0;
        for (const { joint, local, color } of list) {
          if (
            !joint.visible ||
            !joint.parent?.visible ||
            !joint.parent.parent?.visible
          )
            continue;
          mesh.setMatrixAt(
            count,
            matrix.multiplyMatrices(joint.matrixWorld, local),
          );
          mesh.setColorAt(count, tint.setHex(color));
          count++;
        }
        mesh.count = count;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      models.dispose();
    },
  };
}

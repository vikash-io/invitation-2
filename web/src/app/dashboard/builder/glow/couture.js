import {
  T,
  V,
  s,
  c,
  pi,
  tau,
  group,
  oval,
  tube,
  lathe,
  put,
  gold,
  fuse,
  clamp,
  fabric,
} from "./forms.js";
import { paint } from "./palette.js";
import { portrait } from "./heads.js";
export function guestColour(p, index) {
  return p.guest[[5, 2, 3, 1, 4, 0, 2, 4, 5, 0, 3, 1][index]];
}
const pearl = 0xffedc7;
function style(head, f, lead, variant) {
  const pieces = group(head);
  for (const d of [-1, 1]) {
    if (f) {
      const x = d * 0.842;
      oval(pieces, gold, x, -0.313, 0.195, 0.074);
      oval(pieces, 0x9b2539, x * 1.08, -0.309, 0.2, 0.04);
      tube(
        pieces,
        gold,
        0.012,
        [
          [x, -0.343, 0.195],
          [x * 1.04, -0.417, 0.209],
          [x * 1.049, -0.519, 0.209],
        ],
        5,
      );
      put(
        pieces,
        new T.SphereGeometry(0.127, 14, 9, 0, tau, 0, pi / 2),
        gold,
        x * 1.048,
        -0.605,
        0.209,
      );
      for (let k = 0; k < 8; k++)
        oval(
          pieces,
          pearl,
          x * 1.048 + 0.11 * c((k * pi) / 4),
          -0.637,
          0.209 + 0.11 * s((k * pi) / 4),
          0.025,
          0.046,
          0.025,
        );
    }
  }
  if (f && lead) {
    for (let k = 0; k < 44; k++) {
      const u = (k * tau) / 44;
      oval(
        pieces,
        k % 8 === 0 ? 0xbc3843 : pearl,
        0.589 * c(u),
        0.103 + 0.485 * s(u),
        -1.266,
        0.081,
        0.072,
        0.087,
      );
    }
    for (let i = 0; i < 19; i++)
      oval(pieces, gold, 0, 0.31 + 0.047 * i, 0.887 - 0.00157 * i * i, 0.032);
    for (const d of [-1, 1])
      for (let k = 0; k <= 20; k++) {
        const q = k / 20;
        oval(
          pieces,
          k % 3 === 1 ? pearl : gold,
          d * 0.697 * q,
          0.449 + 0.069 * s(q * pi),
          0.87 - 0.34 * q * q,
          0.024,
        );
      }
    oval(pieces, gold, 0, 0.294, 0.926, 0.079, 0.102, 0.038);
    oval(pieces, 0xc61c36, 0, 0.287, 0.953, 0.038, 0.062, 0.022);
    oval(pieces, 0x98132d, 0, 0.092, 0.924, 0.026);
  }
  fuse(pieces);
  for (const o of pieces.children) {
    if (o.material === gold) continue;
    o.material = o.material.clone();
    o.material.roughness = 0.85;
    o.material.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <opaque_fragment>",
        `if(diffuseColor.r<.058)outgoingLight=min(outgoingLight,vec3(.086,.049,.031));\n#include <opaque_fragment>`,
      );
    };
  }
}
function drape(rig, head) {
  const geo = new T.PlaneGeometry(1, 1, 24, 32),
    p = geo.attributes.position;
  const veil = new T.MeshPhysicalMaterial({
    transparent: true,
    opacity: 0.42,
    roughness: 0.61,
    side: T.DoubleSide,
    depthWrite: false,
    sheen: 0.5,
    sheenColor: 0xffdc9a,
  });
  paint((l) => veil.color.set(l.veil));
  const train = put(rig, geo, veil);
  train.frustumCulled = false;
  const edge = [
    ...Array.from({ length: 33 }, (_, i) => 25 * i),
    ...Array.from({ length: 24 }, (_, i) => 801 + i),
    ...Array.from({ length: 32 }, (_, i) => 799 - i * 25),
  ];
  // Two hems and the train share the same moving grid.

  const trim = new T.PlaneGeometry(1, 1, 1, edge.length - 1);
  put(rig, trim, gold).frustumCulled = false;
  return (t, spin) => {
    const anchor = rig.worldToLocal(head.localToWorld(V(0, 1.129, -0.375)));
    for (let j = 0; j <= 32; j++)
      for (let i = 0; i <= 24; i++) {
        const u = i / 12 - 1,
          v = j / 32;
        const width = 0.554 + v * (3.24 + 0.68 * spin);
        const fall = v * 14.93 + u * u * (0.138 + 0.76 * v);
        const back =
          1.77 * (1 - Math.exp(-v * 19)) + v * v * (2.25 + 1.21 * spin);
        p.setXYZ(
          j * 25 + i,
          anchor.x +
            u * width +
            0.35 * v * s(t * 1.1 + v * 6) +
            spin * v * 1.43,
          anchor.y - fall + 0.084 * s(t * 1.63 + u * 5) * v,
          anchor.z -
            back +
            0.52 * u * u +
            0.124 * s(u * 24 + v * 2 + t) +
            v * 0.36 * s(t * 1.4 + v * 6 + u),
        );
      }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    const pt = trim.attributes.position;
    edge.forEach((i, k) => {
      const n = i % 25 === 0 ? i + 1 : i % 25 === 24 ? i - 1 : i - 25;
      for (let m = 0; m < 2; m++) {
        const a = m * 0.5;
        pt.setXYZ(
          k * 2 + m,
          p.getX(i) * (1 - a) + a * p.getX(n),
          p.getY(i) * (1 - a) + a * p.getY(n),
          p.getZ(i) * (1 - a) + a * p.getZ(n) - 0.012,
        );
      }
    });
    pt.needsUpdate = true;
    trim.computeVertexNormals();
  };
}
export function adorn({ b, j, lead, style: variant, f, rig, face }) {
  const eye = j["l-eye"],
    head = group(b[2], 0, eye.y - j.head.y, eye.z - 0.632 - j.head.z);
  style(head, f, lead, variant);
  portrait(head, lead, f, variant, face);
  const upper = group(b[1], 0, -j.pelvis.y, 0);
  const base = group(b[0], 0, -j.pelvis.y, 0);
  const silk = fabric("#ffffff", f, lead);
  silk.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <map_fragment>",
        `
 vec4 motif=texture2D(map,vMapUv);
 float thread=clamp((1.-motif.b)*1.21,0.,1.);
 float facing=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));facing*=facing;
 vec3 silkTint=diffuseColor.rgb;
 diffuseColor.rgb=mix(silkTint,vec3(.93,.586,.195)*(.68+facing*.28),thread*.78);
 `,
      )
      .replace(
        "#include <opaque_fragment>",
        `outgoingLight+=.18*diffuseColor.rgb;
 #include <opaque_fragment>`,
      );
  };
  paint((p) =>
    silk.color.set(lead ? (f ? p.silk : p.suit) : guestColour(p, variant)),
  );
  let skirt, rest, veil, scarf;
  const jewellery = group(upper),
    neck = j.neck.y;
  if (f) {
    const rows = [
      [0.112, 3.27],
      [0.24, 3.28],
      [0.58, 3.24],
      [1.56, 3.1],
      [2.74, 2.89],
      [4.62, 2.57],
      [6.37, 2.21],
      [7.72, 1.986],
      [8.52, 1.829],
      [9.06, 1.56],
      [9.54, 1.451],
      [10.038, 1.365],
    ];
    skirt = lathe(
      base,
      silk,
      rows.map(([y, w]) => [y, w, w * 0.839, 0.216, 0.077 - y * 0.005]),
      lead ? 156 : 64,
      lead ? 26 : 12,
    );
    rest = skirt.geometry.attributes.position.array.slice();
    lathe(base, gold, [
      [9.758, 1.485, 1.279, 0.243],
      [10.12, 1.406, 1.25, 0.243],
    ]);
    if (!lead && [1, 5, 6, 8].includes(variant)) {
      const border = new T.MeshStandardMaterial({
        roughness: 0.54,
        side: T.DoubleSide,
      });
      paint((p) => border.color.set(p.guest[(variant + 3) % 6]));
      const curve = new T.CatmullRomCurve3(
        [
          [-0.86, 11, -0.96],
          [-1.03, 12.55, -0.792],
          [-1.07, 13.175, -0.17],
          [-0.94, 12.782, 0.939],
          [-0.675, 12.083, 1.339],
          [-0.452, 11.478, 1.456],
          [0.087, 10.876, 1.49],
          [0.658, 10.234, 1.374],
          [1.211, 9.904, 0.818],
          [1.421, 9.801, -0.122],
        ].map((p) => V(...p)),
      );
      const g = new T.PlaneGeometry(1, 1, 10, 36),
        pt = g.attributes.position;
      for (let i = 0; i <= 36; i++) {
        const u = i / 36,
          h = curve.getPoint(u);
        for (let col = 0; col <= 10; col++) {
          const v = col / 10 - 0.5;
          pt.setXYZ(
            i * 11 + col,
            h.x + v * 0.768 * (1 - u * u),
            h.y + v * 0.729 * u,
            h.z + 0.057 * c(27 * v) + 0.088 * s(pi * u),
          );
        }
      }
      pt.needsUpdate = true;
      g.computeVertexNormals();
      put(upper, g, border);
      for (let col of [0, 10])
        tube(
          upper,
          gold,
          0.03,
          Array.from({ length: 37 }, (_, i) =>
            V()
              .fromBufferAttribute(pt, i * 11 + col)
              .toArray(),
          ),
          36,
        );
    }
    if (lead) {
      veil = drape(rig, head);
      for (let k = 0; k < 52; k++) {
        const a = (k * tau) / 52;
        oval(
          base,
          k % 2 ? pearl : gold,
          1.477 * c(a),
          9.774,
          0.243 + 1.29 * s(a),
          0.038,
          0.072,
          0.041,
        );
      }
    }
    for (let k = 0; k < (lead ? 3 : 1); k++) {
      const y = neck - 0.66 - k * 0.245;
      tube(
        jewellery,
        gold,
        0.032,
        [
          [-0.555, neck + 0.02, -0.24],
          [-0.574, neck - 0.05, 0.354],
          [-0.408, y + 0.128, 0.86 + 0.132 * k],
          [0, y, 1.037 + 0.143 * k],
          [0.408, y + 0.128, 0.86 + 0.132 * k],
          [0.574, neck - 0.05, 0.354],
          [0.555, neck + 0.02, -0.24],
        ],
        24,
      );
    }
    oval(jewellery, gold, 0, neck - 1.29, 1.425, 0.202, 0.269, 0.086);
    oval(jewellery, 0x0a6955, 0, neck - 1.29, 1.493, 0.129, 0.16, 0.045);
  } else {
    if (lead) {
      lathe(
        upper,
        silk,
        [
          [14.21, 1.016, 0.91, 0.134],
          [14.51, 0.763, 0.751, 0.178],
          [14.793, 0.677, 0.636, 0.205],
          [14.982, 0.643, 0.614, 0.225],
          [14.985, 0.508, 0.46, 0.23],
        ],
        72,
      );
      for (const [height, w, depth, centre, span] of [
        [14.56, 0.762, 0.743, 0.18, 0.035],
        [14.875, 0.67, 0.641, 0.215, 0.023],
        [14.952, 0.659, 0.634, 0.223, 0.033],
      ]) {
        lathe(
          upper,
          gold,
          [
            [height, w, depth, centre],
            [height + span, w - 0.009, depth - 0.008, centre],
          ],
          72,
        );
      }
      for (let i = 0; i < 40; i++) {
        const a = (tau * i) / 40;
        const rose = oval(
          jewellery,
          gold,
          0.706 * c(a),
          14.736,
          0.198 + 0.682 * s(a),
          0.035,
          0.063,
          0.035,
        );
        rose.rotation.z = 0.5 * c(a);
      }
    } else
      lathe(upper, silk, [
        [14.23, 1.038, 0.931, 0.144],
        [14.71, 0.744, 0.743, 0.19],
        [14.957, 0.695, 0.705, 0.221],
        [14.96, 0.525, 0.519, 0.224],
      ]);
    lathe(upper, gold, [
      [14.882, 0.709, 0.717, 0.216],
      [14.965, 0.703, 0.716, 0.221],
    ]);
    lathe(
      base,
      silk,
      [
        [6.093, lead ? 2.15 : 2.28, lead ? 1.686 : 1.792, 0.252, 0.027],
        [6.37, lead ? 2.13 : 2.241, lead ? 1.68 : 1.787, 0.238, 0.021],
        [7.74, lead ? 2.048 : 2.113, lead ? 1.588 : 1.676, 0.236, 0.015],
        [8.96, 1.964, 1.386, 0.234],
        [9.73, 1.747, 1.256, 0.217],
        [10.61, 1.592, 1.279, 0.23],
        [10.98, 1.571, 1.274, 0.253],
      ],
      84,
      9,
    );
    if (lead) {
      for (const y of [6.136, 6.243]) {
        const w = 2.157 - (y - 6.136) * 0.074;
        lathe(
          base,
          gold,
          [
            [y, w, 1.695, 0.252, 0.027],
            [y + 0.026, w - 0.002, 1.694, 0.251, 0.027],
          ],
          84,
          9,
        );
      }
    }
    if (lead || [0, 7, 11].includes(variant))
      scarf = shawl(upper, lead, variant);
    lathe(base, gold, [
      [10.876, 1.595, 1.284, 0.247],
      [10.945, 1.591, 1.288, 0.246],
    ]);
    for (let k = 0; k < 8; k++)
      oval(
        jewellery,
        gold,
        0,
        14.28 - k * 0.47,
        [1.045, 1.23, 1.394, 1.503, 1.576, 1.501, 1.435, 1.427][k],
        0.074,
      );
  }
  if (lead) {
    for (const d of [-1, 1]) {
      const y = f ? 13.135 : 14.56;
      const line = new T.CatmullRomCurve3(
        [
          [d * 0.694, y - 0.392, f ? -0.708 : -0.785],
          [d * 0.872, y + (f ? 0.024 : 0.19), -0.309],
          [d * 0.911, y + (f ? 0.068 : 0.198), 0.233],
          [d * 0.886, y - (f ? 0.402 : 0.247), f ? 1.119 : 1.225],
          [d * 0.729, y - 1.36, f ? 1.529 : 1.6],
          [d * 0.43, y - 2.626, 1.671],
          [0, y - 3.12, 1.654],
        ].map((v) => V(...v)),
      );
      for (let k = 0; k < 32; k++) {
        const p = line.getPoint(k / 31);
        const red = k % 10 < 3;
        // Small jasmine clusters, with staggered rose petals around each bud.
        oval(
          jewellery,
          red ? 0x801128 : 0xdfb588,
          p.x,
          p.y,
          p.z,
          0.097,
          0.104,
          0.109,
        );
        for (let n = 0; n < 6; n++) {
          const a = k * 2.41 + (n * tau) / 6;
          const bud = oval(
            jewellery,
            red ? (n % 2 ? 0xde3144 : 0xa72031) : n % 2 ? 0xfff0dc : 0xffdbac,
            p.x + 0.077 * c(a),
            p.y + 0.077 * s(a),
            p.z + 0.06 + 0.02 * c(3 * a),
            0.057,
            0.08,
            0.067,
          );
          bud.rotation.set(0.22 * s(a), 0.2 * c(a), a - 1.1);
        }
      }
      if (!f) {
        const i = d === 1 ? 4 : 10;
        const fore = group(b[i]);
        const start = j[(d === 1 ? "l-" : "r-") + "elbow"],
          end = j[(d === 1 ? "l-" : "r-") + "hand"];
        fore.position.copy(end).sub(start);
        fore.quaternion.setFromUnitVectors(
          V(0, 1, 0),
          fore.position.clone().normalize(),
        );
        lathe(fore, silk, [
          [-0.45, 0.41],
          [-0.32, 0.392],
          [0.045, 0.362],
          [0.053, 0.204],
        ]);
        lathe(fore, gold, [
          [-0.093, 0.389],
          [-0.045, 0.383],
        ]);
        lathe(fore, gold, [
          [-0.344, 0.406],
          [-0.318, 0.403],
        ]);
        const trim = group(fore);
        for (let k = 0; k < 18; k++) {
          const a = (tau * k) / 18;
          const stitch = oval(
            trim,
            gold,
            0.395 * s(a),
            -0.215,
            0.395 * c(a),
            0.026,
            0.057,
            0.026,
          );
          stitch.rotation.z = 0.53 * c(a);
        }
        fuse(trim);
      }
      if (f)
        for (let k = 0; k < 8; k++) {
          const i = d === 1 ? 4 : 10;
          const arm = group(b[i]);
          const start = j[(d === 1 ? "l-" : "r-") + "elbow"],
            end = j[(d === 1 ? "l-" : "r-") + "hand"];
          arm.position
            .copy(end)
            .sub(start)
            .multiplyScalar(0.72 + k * 0.036);
          arm.quaternion.setFromUnitVectors(
            V(0, 0, 1),
            end.clone().sub(start).normalize(),
          );
          put(
            arm,
            new T.TorusGeometry(0.293 - k * 0.005, 0.038, 6, 22),
            k % 3 ? gold : 0x9d1627,
          );
        }
    }
  }
  fuse(jewellery);
  return (t, spin, phase, blink, focus, trail) => {
    if (scarf) scarf(t);
    if (veil) veil(t, trail);
    if (rest) {
      const p = skirt.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = rest[3 * i],
          y = rest[3 * i + 1],
          z = rest[3 * i + 2] - 0.216;
        const v = clamp(1 - y / 9.6),
          a = v * ((lead ? 0.096 : 0.061) * s(phase - 0.73 * v) + trail * 0.78),
          r = 1 + trail * v * v * 0.28;
        p.setXYZ(
          i,
          (x * c(a) + z * s(a)) * r,
          y + 0.062 * v + 0.36 * trail * v * v + 0.052 * s(7 * x + t) * v,
          (z * c(a) - x * s(a)) * r + 0.216,
        );
      }
      p.needsUpdate = true;
      skirt.geometry.computeVertexNormals();
    }
  };
}
// Two pleated silk lengths lie over the shoulders and move at the free ends.
function shawl(upper, lead, variant) {
  const m = fabric("#ffffff", true, true);
  paint((p) => m.color.set(lead ? p.silk : p.guest[(variant + 2) % 6]));
  if (lead) {
    m.roughness = 0.48;
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <map_fragment>",
        `
        vec2 st=vMapUv;
        vec4 pattern=texture2D(map,vec2(st.x*.18,st.y));
        float border=min(st.x,1.-st.x);
        float hem=min(st.y,1.-st.y);
        float threads=1.-smoothstep(.008,.016,abs(border-.055));
        threads+=1.-smoothstep(.005,.014,abs(border-.102));
        float chain=length(vec2((border-.17)*1.3,(fract(st.y*65.)-.5)*.25));
        threads+=1.-smoothstep(.011,.026,abs(chain-.045));
        threads+=1.-smoothstep(.003,.006,abs(hem-.026));
        float zari=clamp(threads+(1.-pattern.b)*.46,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb*.66,vec3(.905,.508,.16),zari*.9);
     `,
      );
    };
  }
  const strips = (lead ? [-1, 1] : [variant % 2 ? 1 : -1]).map((d) => {
    const g = new T.PlaneGeometry(1, 1, 12, 40);
    const path = new T.CatmullRomCurve3(
      [
        [1.14, 10.16, -0.981],
        [1.25, 13.42, lead ? -1.085 : -0.934],
        [1.18, lead ? 14.58 : 14.45, -0.491],
        [1.048, lead ? 14.72 : 14.599, 0.156],
        [1.109, lead ? 14.335 : 14.277, lead ? 1.129 : 1.091],
        [1.148, 13.357, 1.65],
        [1.08, 11.46, lead ? 1.566 : 1.698],
        [lead ? 0.98 : 1.184, 9.196, lead ? 1.719 : 2.013],
        [lead ? 1.11 : 1.37, 6.98 + d * 0.34, lead ? 2.114 : 2.394],
      ].map(([x, y, z]) => V(x * d, y, z)),
    );
    const paths = path.getPoints(40),
      frames = path.computeFrenetFrames(40, false);
    const pos = g.attributes.position;
    put(upper, g, m).frustumCulled = false;
    return (t) => {
      for (let i = 0; i <= 40; i++) {
        const f = i / 40,
          q = clamp((f - 0.62) / 0.38);
        const norm = V(1, 0, 0).cross(frames.tangents[i]).normalize();
        for (let j = 0; j <= 12; j++) {
          const u = j / 6 - 1;
          const p = paths[i]
            .clone()
            .addScaledVector(
              norm,
              0.054 * c(7 * u + f * 3) + 0.026 * s(u * 13 + f * 4),
            );
          pos.setXYZ(
            i * 13 + j,
            p.x +
              u * ((lead ? 0.391 : 0.319) + 0.147 * q) +
              q * q * 0.211 * s(2 * t + 5 * f),
            p.y + 0.073 * u * q,
            p.z -
              d * u * (lead ? 0.21 : 0.169) +
              q * q * 0.079 * c(t * 1.81 + f * 4),
          );
        }
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    };
  });
  return (t) => strips.forEach((fn) => fn(t));
}

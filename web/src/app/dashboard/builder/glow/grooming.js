import { T, V, pi, tau, s, c } from "./forms.js";
import { groomHair } from "./hair.js";
const smooth = (lo, hi, v) => T.MathUtils.smoothstep(v, lo, hi);

// Reshape the scanned locks in local head space, before smoothing the UV seams.
// The ears, cheekbones and jaw keep their original positions.
export function shapeHair(name, vertices) {
  for (let i = 0; i < vertices.length; i += 5) {
    const x = vertices[i],
      y = vertices[i + 1],
      z = vertices[i + 2],
      a = Math.abs(x);
    if (name === "vikram") {
      // Keep the scan underneath the groom's continuous hair surface.
      // The ear rim and the forehead below the hairline retain their shape.
      const front = smooth(0.32, 0.86, z);
      const top = smooth(0.18 + 0.12 * front, 0.67, y);
      const rear = smooth(0.29, 0.85, -z);
      const sides = smooth(0.62, 0.97, a) * smooth(-0.29, 0.17, y);
      const trim = Math.max(top, sides, rear * smooth(-0.89, -0.27, y));
      vertices[i] = x * (1 - 0.31 * trim);
      vertices[i + 1] = y * (1 - 0.256 * top);
      vertices[i + 2] = z * (1 - 0.23 * top - 0.39 * rear);
      vertices[i] *= 1 - 0.136 * rear;
    } else if (
      name === "nila" ||
      name === "coral" ||
      name === "shell" ||
      name === "pearl"
    ) {
      const style =
        name === "nila"
          ? 1
          : name === "coral"
            ? 0.71
            : name === "shell"
              ? 0.38
              : 0.15;
      const tail = Math.max(smooth(0.601, 0.832, a), smooth(0.28, 0.73, -z));
      const gather = tail * style * (1 - smooth(-1.28, 0.48, y));
      vertices[i] = x * (1 - 0.34 * gather);
      vertices[i + 1] = y + gather * (0.31 - 0.44 * y);
      vertices[i + 2] = z - (z + 0.88) * gather;
      if (name === "nila") {
        const nape =
          smooth(0.41, 1.18, -y) *
          Math.max(smooth(0.11, 0.49, -z), smooth(0.54, 0.78, a));
        vertices[i + 1] += nape * 0.32;
        vertices[i + 2] -= nape * 0.16;
        const loose =
          smooth(0.6, 0.805, a) *
          smooth(-1.05, -0.62, y) *
          (1 - smooth(-0.36, 0.04, y));
        vertices[i + 2] += loose * 0.12;
        // Pull the lower edge of the loose hair back up under the chignon.
        const fold = smooth(0.52, 0.82, a) * smooth(0.78, 1.28, -y);
        vertices[i + 1] += 0.22 * fold;
        vertices[i] *= 1 - 0.18 * fold;
        // Fold the cropped ends into the wrapped hair instead of hanging
        // beneath the jaw as the head pitches up toward the groom.
        const edge =
          smooth(0.42, 0.76, Math.hypot(x, z + 0.16)) *
          (1 - smooth(0.1, 0.48, z));
        const tuck = edge * smooth(0.49, 1.1, -y);
        vertices[i + 1] += (0.01 - vertices[i + 1]) * tuck * 0.76;
        vertices[i + 2] += (-0.82 - vertices[i + 2]) * tuck * 0.76;
      }
    } else if (name === "tide") {
      const puff = smooth(0.46, 0.91, a) * smooth(-1.45, 0.38, y);
      vertices[i] = x * (1 - 0.18 * puff);
      vertices[i + 1] = y + 0.21 * puff;
    } else if (name === "drift" || name === "dune" || name === "mist") {
      const top = smooth(0.42, 1.04, y);
      vertices[i] += top * (name === "drift" ? -0.045 : 0.052);
      vertices[i + 1] += top * (name === "mist" ? 0.175 : -0.041);
    }
  }
}

// Tapered bundles with finer flyaway strands. Build one indexed mesh per head.
export function dressHair(head, name, style, lead) {
  if (name === "vikram") return groomHair(head);
  let seed = 6489 + style;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pos = [],
    color = [],
    indices = [],
    fibres = [];
  const tint = new T.Color();
  function lock(controls, radius, shade, n = 18, steps = 5, flat = 1) {
    const curve = new T.CatmullRomCurve3(controls.map((p) => V(...p)));
    const track = curve.getPoints(n);
    const start = pos.length / 3,
      randSeed = (start * 0.92) % 31;
    let normal = V(0, 0, 1);
    tint.set(shade).multiplyScalar(0.64 + 0.68 * rand());
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        pt = track[j];
      const axis = track[Math.min(n, j + 1)]
        .clone()
        .sub(track[Math.max(0, j - 1)])
        .normalize();
      if (Math.abs(axis.dot(normal)) > 0.996) normal = V(1, 0, 0);
      const side = V().crossVectors(axis, normal).normalize();
      normal = V().crossVectors(side, axis).normalize();
      const w =
        radius *
        (0.025 + 0.975 * Math.pow(s(pi * t), 0.54)) *
        (1.14 - 0.31 * t);
      for (let k = 0; k < steps; k++) {
        const phi = (tau * k) / steps;
        const p = pt
          .clone()
          .addScaledVector(normal, c(phi) * w * flat)
          .addScaledVector(side, s(phi) * w);
        pos.push(p.x, p.y, p.z);
        fibres.push(k / steps + randSeed, t);
        const light = 0.84 + 0.12 * c(phi) + 0.08 * s(4 * t + k);
        color.push(tint.r * light, tint.g * light, tint.b * light);
        if (j) {
          const a = start + (j - 1) * steps + k,
            b = start + (j - 1) * steps + ((k + 1) % steps);
          indices.push(a, b, b + steps, a, b + steps, a + steps);
        }
      }
    }
  }
  const bride = name === "nila";
  if (name === "drift" || name === "dune") {
    // Short, forward-brushed layers following the crown. Vary the angle,
    // part and length for each guest, without raising the silhouette.

    const grey = name === "dune";
    const direction = style % 2 === 0 ? 1 : -1;
    const palette = grey
      ? [0x2d2624, 0x413937, 0x574d45, 0x655e56]
      : [0x151111, 0x201815, 0x251b18, 0x342721];
    const count = 100;
    const twist = style === 7 ? 0.55 : style === 0 ? 0.12 : -0.24;
    for (let k = 0; k < count; k++) {
      const lateral = (rand() * 2 - 1) * 0.98;
      const margin = 1 - lateral * lateral;
      const baseZ = rand() * 1.06 - 0.71;
      const length = (0.33 + rand() * 0.43) * Math.sqrt(margin);
      const wave = rand() * tau;
      const depth = 0.026 + rand() * 0.044;
      const path = Array.from({ length: 8 }, (_, j) => {
        const t = j / 7;
        const z = Math.min(
          baseZ + t * length,
          0.85 + 0.035 * s(wave) + 0.024 * t,
        );
        const x =
          lateral * 0.72 +
          direction * twist * (t - 0.5) * margin +
          0.022 * s(wave + 5 * t);
        const r = Math.max(
          0.01,
          1 - (x / 0.868) ** 2 - ((z + 0.061) / 1.15) ** 2,
        );
        const height = 1.08 * Math.sqrt(r);
        const y =
          height +
          depth * s(pi * t) +
          0.014 * s(6 * t + wave) -
          0.048 * (2 * t - 1) ** 2;
        return [x, Math.max(y, 0.355 + 0.07 * s(wave)), z];
      });
      const fine = k % 3 === 0;
      lock(
        path,
        fine ? 0.005 : 0.025 + rand() * 0.017,
        palette[k % 4],
        7,
        fine ? 3 : 5,
        0.61,
      );
    }
  } else if (bride || ["coral", "shell", "pearl", "tide"].includes(name)) {
    const palette = bride
      ? [0x492c1d, 0x55321e, 0x683d25, 0x482b1c]
      : name === "shell" || name === "tide"
        ? [0x291912, 0x443029, 0x40221c, 0x462d21]
        : [0x8a5630, 0xb98854, 0x633a20, 0xa97940];
    const up = bride || style === 1 || style === 8 || style === 3;
    if (up) {
      const high = bride ? 0.063 : style === 3 ? 0.74 : 0.32;
      for (let k = 0; k < (bride ? 113 : 33); k++) {
        const u = k / (bride ? 113 : 33),
          phi = tau * u;
        const path = Array.from({ length: 12 }, (_, j) => {
          const t = j / 11,
            a = phi + 1.96 * t;
          const r = (0.28 + 0.233 * s(t * pi)) * (1 + 0.08 * c(6 * a + 4 * t));
          return [
            1.13 * r * c(a),
            high + r * s(a),
            -0.74 - 0.79 * t + 0.05 * c(phi * 3 + t * 4),
          ];
        });
        lock(path, k % 4 === 0 ? 0.009 : 0.08, palette[k % 4], 16, 5);
      }
      for (let d of [-1, 1]) {
        const count = bride ? 117 : 18;
        for (let k = 0; k < count; k++) {
          const u = rand(),
            q = 0.07 * rand(),
            fine = k % 2 === 0;
          const path = [
            [d * 0.056, 1.06 - 0.48 * u, 0.54 + 0.37 * u],
            [d * 0.475, 1.038 - 0.56 * u + q, 0.396 + 0.404 * u],
            [d * (0.727 + q), 0.805 - 0.63 * u + q * 0.52, 0.143 + 0.337 * u],
            [d * (0.801 + q), 0.57 - 0.97 * u + q * 0.35, -0.31 + 0.378 * u],
            [d * 0.706, 0.36 - 0.842 * u, -0.751 + 0.19 * u],
            [d * 0.398, high - 0.404 * u, -1.064],
          ];
          lock(
            path,
            fine ? 0.006 : 0.052,
            palette[k % 4],
            17,
            fine ? 3 : 6,
            0.77,
          );
        }
      }
    }
    for (let d of [-1, 1])
      for (let k = 0; k < (bride ? 12 : 5); k++) {
        const off = 0.049 * rand(),
          length = bride ? 1.137 : 0.99 + 0.31 * s(style);
        lock(
          Array.from({ length: 12 }, (_, j) => {
            const t = j / 11;
            return [
              d * (0.73 + 0.056 * s(t * 7.3) + off),
              0.449 - t * length,
              0.51 + 0.163 * s(t * 8.4 + 0.21) + off,
            ];
          }),
          k % 3 === 0 ? 0.008 : 0.013,
          palette[k % 4],
          20,
          4,
        );
      }
  }
  if (!indices.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(fibres, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const hair = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.61,
      side: T.DoubleSide,
    }),
  );
  // Fine longitudinal highlights follow the curve of each lock.
  const m = hair.material;
  m.roughness = 0.76;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader =
      "varying vec2 lockUv;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n lockUv=uv;",
      );
    sh.fragmentShader =
      "varying vec2 lockUv;\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 float strand=lockUv.x*112.+sin(lockUv.y*14.)*.7;
 float fine=sin(strand)*.19+.16*sin(strand*2.46)+.1*cos(strand*.73);
 diffuseColor.rgb*=.94+fine;
 `,
      );
  };
  hair.castShadow = hair.receiveShadow = lead;
  head.add(hair);
}

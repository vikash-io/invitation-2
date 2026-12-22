import { T, s, c, pi, group, put } from "./forms.js";

// A single mesh per palm crown. The tips bend more than the midribs.
export function palmCrown(parent, x, y, z, branches) {
  const vertices = [],
    faces = [],
    colour = [],
    weight = [];
  const point = (p, amplitude, light) => {
    vertices.push(...p);
    weight.push(amplitude);
    colour.push(0.017 * light, 0.071 * light, 0.043 * light);
  };
  const strip = (path, width, strength, tone, count) => {
    const off = weight.length;
    for (let j = 0; j <= count; j++) {
      const t = j / count;
      for (const sign of [-1, 1]) {
        point(
          path(t, sign * width * (1 - 0.92 * t * t)),
          strength(t),
          tone * (1 + 0.12 * sign),
        );
      }
      const a = off + 2 * j;
      if (j) faces.push(a - 2, a - 1, a, a - 1, a + 1, a);
    }
  };
  for (const { a, r, h, drop } of branches) {
    const coord = (u, v, lift) => [
      c(a) * u * r + s(a) * v,
      u * (1 - u) * h * 3 - drop * u + lift,
      -s(a) * u * r + c(a) * v,
    ];
    strip(
      (u, v) => coord(u, v, 0),
      0.13,
      (u) => u,
      0.58,
      28,
    );
    for (let j = 0; j < 40; j++) {
      const u = 0.035 + j * 0.024;
      const span =
        Math.pow(s(u * pi), 0.64) * (0.94 + 0.18 * s(a * 4 + j * 12.21));
      for (const d of [-1, 1]) {
        const length = (1.6 + 0.38 * c(j * 45 + a)) * span;
        strip(
          (t, v) =>
            coord(
              u + (length * 0.101 * t + v / r),
              d * length * t,
              -span * (0.23 * t + 1.52 * t * t) + 0.14 * t * s(3 * j),
            ),
          0.015 * r,
          (t) => u + 0.74 * t * span,
          1.19 + 0.52 * s(4.6 * j + a),
          4,
        );
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colour, 3));
  geo.setAttribute("flex", new T.Float32BufferAttribute(weight, 1));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const clock = { value: 0 };
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.phase = clock;
    shader.vertexShader =
      "attribute float flex;uniform float phase;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 float gust=sin(phase+position.x*.29+position.z*.12);
 transformed.x+=flex*(.46*gust+.07*cos(phase*3.+position.y));
 transformed.y+=flex*.21*cos(phase*1.33+position.x*.52);
 transformed.z+=flex*.25*gust;`,
      );
  };
  const tree = put(parent, geo, material, x, y, z);
  tree.castShadow = false;
  return (t) => {
    clock.value = t * 1.13 + x * 0.12;
  };
}

// A second layer of warm voile hangs between the two sides of the mandap.
export function drape(parent) {
  const cloth = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    color: 0xffdbad,
    roughness: 0.66,
    emissive: 0x4f260f,
    transparent: true,
    opacity: 0.67,
    depthWrite: false,
  });
  const geo = new T.PlaneGeometry(1, 1, 80, 14);
  const panel = put(parent, geo, cloth);
  panel.frustumCulled = false;
  const p = geo.attributes.position;
  return (t) => {
    for (let i = 0; i < p.count; i++) {
      const u = (i % 81) / 80,
        v = Math.floor(i / 81) / 14;
      const scallop = Math.pow(Math.abs(s(u * pi * 2)), 0.8);
      const rise = 20.08 + 2.05 * s(pi * u);
      const w = 0.12 * s(12 * u - t * 0.93) + 0.13 * s(8 * u - t * 1.26);
      p.setXYZ(
        i,
        16.7 * u - 8.35,
        rise +
          0.2 -
          0.44 * v -
          (1.58 + 1.04 * v) * scallop +
          0.09 * c(v * 6 * pi) +
          w * scallop,
        -5.52 + 0.21 * c(19 * v) + scallop * (0.72 + w),
      );
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

export function petal() {
  const geo = new T.PlaneGeometry(1, 1, 6, 6),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      v = p.getY(i) * 2;
    p.setXYZ(
      i,
      u * Math.sqrt(1 - 0.9 * v * v) * (0.88 + 0.23 * v),
      0.35 * u * u + 0.21 * v * v + 0.17 * s(u * 4) * v,
      v - 0.11 * c(u * 5) * v * v,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

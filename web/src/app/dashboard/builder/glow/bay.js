import { T, V, s, c, pi, group, put, pole, tube, oval } from "./forms.js";

export function bay(scene) {
  // Irregular, layered granite headlands recede into the marine haze.
  let seed = 627;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const coast = [];
  for (let layer = 0; layer < 3; layer++)
    for (const sign of [-1, 1]) {
      const z = -156 + layer * 46;
      const far = new T.PlaneGeometry(1, 1, 220, 18),
        p = far.attributes.position;
      const base = sign < 0 ? 12 : 18;
      const material = new T.MeshBasicMaterial({
        side: T.DoubleSide,
        vertexColors: true,
      });
      const colors = [];
      const shade = new T.Color([0xd39882, 0x956b6b, 0x65545d][layer]);
      const tip = sign * (base + layer * 3 + (sign === 1 ? 4 : 0));
      const ridge = [];
      for (let i = 0; i <= 220; i++) {
        const a = i * 0.18;
        ridge.push(
          1.6 * s(a) + 1.4 * s(a * 2.7) + 0.7 * c(a * 4.41) + 2 * random(),
        );
      }
      for (let i = 0; i < p.count; i++) {
        const col = i % 221,
          u = col / 220,
          v = Math.floor(i / 221) / 18;
        const roll = Math.min(1, Math.pow(u * 5.5, 0.75));
        const h =
          (2 + roll * (14 - 3 * layer + 4 * s(9 * u + layer) + ridge[col])) *
          Math.min(1, u * 35);
        p.setXYZ(
          i,
          tip + sign * (u * 154 + v * 2 * s(31 * u)),
          h * 0.56 * (1 - v * v) - 0.9,
          z + v * 22 + 6 * c(7 * u + layer) + s(u * 40) * 1.25,
        );
        const tint = shade
          .clone()
          .multiplyScalar(0.75 + random() * 0.27 + 0.33 * v);
        colors.push(tint.r, tint.g, tint.b);
      }
      far.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      put(scene, far, material);
      coast.push(material);
    }
  // A small anchored sailing boat in the gap between the headlands.
  const boat = group(scene, -17, 0.52, -105);
  const wood = new T.MeshBasicMaterial({ color: 0x472d31 });
  const linen = new T.MeshBasicMaterial({
    color: 0xffbd7b,
    side: T.DoubleSide,
  });
  oval(boat, wood, 0, 0, 0, 2.52, 0.45, 0.62);
  pole(boat, wood, 0.048, [-0.29, 0, 0], [-0.29, 5.75, 0]);
  for (const d of [-1, 1]) {
    const sail = new T.PlaneGeometry(1, 1, 10, 12),
      v = sail.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const x = v.getX(j) + 0.5,
        y = v.getY(j) + 0.5;
      v.setXYZ(
        j,
        -0.29 + d * (0.1 + 2.27 * x * (1 - y)),
        0.66 + y * (d > 0 ? 4.95 : 4.23) + x * 0.29,
        0.75 * s(x * pi) * (1 - y),
      );
    }
    put(boat, sail, linen);
  }
  const birds = [];
  for (let j = 0; j < 5; j++) {
    const bird = group(scene),
      pair = [];
    const shade = new T.MeshBasicMaterial({
      color: 0x493239,
      side: T.DoubleSide,
    });
    for (const d of [-1, 1]) {
      const wing = new T.PlaneGeometry(1, 1, 9, 1);
      const v = wing.attributes.position;
      for (let k = 0; k < v.count; k++) {
        const u = (k % 10) / 9;
        v.setXYZ(
          k,
          u * d * 1.1,
          0.35 * s(u * pi) + 0.16 * u,
          0.37 * u * u + (k >= 10 ? 1 : -1) * (0.18 - 0.14 * u),
        );
      }
      pair.push(put(bird, wing, shade));
    }
    bird.rotation.x = 0.55;
    birds.push([bird, pair]);
  }
  return (t, night) => {
    boat.rotation.z = 0.036 * s(1.9 * t);
    boat.position.y = 0.45 + 0.16 * s(1.9 * t);
    linen.color.set(0xffca82).multiplyScalar(1 - night * 0.91);
    coast.forEach((m) =>
      m.color.setRGB(1 - 0.89 * night, 1 - 0.84 * night, 1 - 0.59 * night),
    );
    birds.forEach(([bird, pair], i) => {
      bird.visible = night < 0.8;
      bird.position.set(
        -74 + ((t * 3.45 + 53) % 155) - 3.03 * i,
        27 + s(t * 0.8 + i) + 0.84 * i,
        -71 - i * 2,
      );
      pair[0].rotation.z = -0.15 + 0.42 * s(3.48 * t + i * 2.15);
      pair[1].rotation.z = -pair[0].rotation.z;
    });
  };
}

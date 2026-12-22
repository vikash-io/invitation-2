import * as T from "three";

// A pair of climbing roses in front of the lake. Build each spray once,
// then move its root as the camera passes beneath the arch.
export function roseArch(camera: T.PerspectiveCamera, random: () => number) {
  const petal = new T.PlaneGeometry(1, 1, 7, 5);
  const leaf = new T.PlaneGeometry(1, 1, 4, 7);
  for (const shape of [petal, leaf]) {
    const p = shape.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * 2,
        y = p.getY(i) + 0.5;
      if (shape === petal) {
        const a = x * (0.62 + 0.22 * y),
          r = 0.13 + 0.79 * y;
        p.setXYZ(
          i,
          r * Math.sin(a),
          r * Math.cos(a),
          0.44 * Math.sin(y * 2.5) -
            0.18 * y ** 4 +
            0.08 * x * x +
            0.04 * Math.cos(6 * x) * y,
        );
      } else {
        p.setXYZ(
          i,
          x * 0.27 * Math.pow(Math.max(0, Math.sin(y * Math.PI)), 0.72),
          y,
          0.18 * Math.sin(y * 3.4) - 0.1 * Math.abs(x) + 0.13 * x * y,
        );
      }
    }
    shape.computeVertexNormals();
  }
  const pollen = new T.SphereGeometry(1, 6, 5);
  const stem = new T.CylinderGeometry(0.65, 1, 1, 6);
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    emissive: 0x160710,
  });
  const highlights = new T.MeshBasicMaterial();
  const sprays = [-1, 1].map((side) => {
    const group = new T.Group();
    camera.add(group);
    // The four kinds of geometry are instanced across the whole branch.
    function batch(shape: T.BufferGeometry, max: number) {
      const mesh = new T.InstancedMesh(
        shape,
        shape === pollen ? highlights : material,
        max,
      );
      mesh.count = 0;
      const form = new T.Object3D();
      group.add(mesh);
      return (
        pos: T.Vector3,
        color: number,
        angle: number,
        tilt: number,
        w: number,
        h = w,
      ) => {
        form.position.copy(pos);
        form.rotation.set(tilt, 0, angle, "ZXY");
        form.scale.set(w, h, w);
        form.updateMatrix();
        mesh.setMatrixAt(mesh.count, form.matrix);
        mesh.setColorAt(mesh.count++, new T.Color(color));
      };
    }
    const bloom = batch(petal, 480),
      foliage = batch(leaf, 164),
      bead = batch(pollen, 160),
      twig = batch(stem, 90);
    function flower(pos: T.Vector3, size: number) {
      const rose = random() < 0.64;
      const tones = rose
        ? [0x9c2149, 0xec5576, 0xff9295]
        : [0xe76853, 0xffab79, 0xffdad1];
      const start = random() * 6;
      for (let ring = 0; ring < 3; ring++) {
        const count = 7 - ring;
        for (let j = 0; j < count; j++) {
          const point = pos.clone();
          point.z += ring * size * 0.12;
          bloom(
            point,
            tones[ring],
            start + (6.283 * j) / count + ring * 0.59,
            0.08 + ring * 0.34 + random() * 0.21,
            size * (1 - ring * 0.23),
          );
        }
      }
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        bead(
          pos
            .clone()
            .add(
              new T.Vector3(
                Math.cos(a) * size * 0.09,
                Math.sin(a) * size * 0.09,
                size * 0.78,
              ),
            ),
          0xffdc89,
          0,
          0,
          size * 0.054,
        );
      }
    }
    for (let b = 0; b < 4; b++) {
      const along = b % 2 === 0;
      const length = [0.9, 1.08, 0.65, 0.72][b];
      const n = [18, 21, 12, 14][b];
      const spine = (t: number) => {
        const d = length * t;
        const arc =
          (0.08 + 0.17 * Math.sin(t * 3.5 + b * 0.6) + 0.04 * Math.sin(t * 7)) *
          (b < 2 ? 1 : 0.45);
        return new T.Vector3(
          along ? d : arc,
          along ? -arc : -d,
          0.05 * Math.sin(t * 5 + b) + b * 0.018,
        );
      };
      for (let i = 0; i < n; i++) {
        const start = spine(i / n),
          end = spine((i + 1) / n);
        const angle = Math.atan2(start.x - end.x, end.y - start.y);
        twig(
          start.clone().lerp(end, 0.5),
          0x513329,
          angle,
          0,
          0.009 - (0.006 * i) / n,
          start.distanceTo(end) * 1.1,
        );
        for (const s of [-1, 1]) {
          const size = (0.075 + 0.11 * random()) * (1 - (0.4 * i) / n);
          foliage(
            start,
            [0x274532, 0x536839, 0x153f39, 0x839457][i % 4],
            angle + s * (0.54 + random()),
            random() - 0.5,
            size,
          );
        }
        if (i % 3 === 1) {
          const point = end.clone();
          point.z += 0.063;
          point.y -= random() * 0.064;
          flower(point, (0.042 + 0.066 * random()) * (1 - (0.3 * i) / n));
        }
      }
    }
    return { side, group };
  });
  return (time: number, progress: number) => {
    const height = 2 * 3 * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const width = height * camera.aspect;
    const lift = T.MathUtils.smoothstep(progress, 0, 0.135);
    for (const { side, group } of sprays) {
      group.visible = lift < 1;
      const size = Math.min(width * 0.37, height * 0.51);
      group.scale.set(-side * size, size, size);
      group.position.set(
        side * (width * 0.5 + size * 0.63 * lift),
        height * 0.5 + size * 0.7 * lift,
        -3,
      );
      group.rotation.z =
        side * (0.016 * Math.sin(time * 0.89 + side) - 0.05 * lift);
    }
  };
}

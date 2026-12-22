import * as T from "three";

// A ridgeline has both a craggy silhouette and a sloping, faceted face.
// Offset the layers in depth so their parallax survives the camera move.
export function gardens(scene: T.Scene, random: () => number) {
  for (let layer = 0; layer < 4; layer++) {
    const ridge = new T.PlaneGeometry(168, 1, 320, 7);
    const points = ridge.attributes.position;
    const phase = layer * 7.3;
    const heights = Array.from({ length: 321 }, (_, i) => {
      const x = (i - 160) * 0.525;
      const crest =
        4.8 +
        1.4 * Math.sin(0.23 * x + phase) +
        1.7 * Math.sin(0.073 * x + 2 * phase) +
        0.42 * Math.cos(x * 1.4 + phase) +
        random() * 0.39;
      return (
        (crest + 1.3) *
        (0.26 + 0.74 * T.MathUtils.smoothstep(Math.abs(x), 2, 24)) *
        (1.7 - 0.38 * layer)
      );
    });
    for (let i = 0; i < points.count; i++) {
      const t = points.getY(i) + 0.5;
      points.setXYZ(
        i,
        points.getX(i),
        t * heights[i % 321] - 0.3,
        -62 + layer * 13 + (1 - t) * 9 + random() * 0.8,
      );
    }
    ridge.computeVertexNormals();
    scene.add(
      new T.Mesh(
        ridge,
        new T.MeshLambertMaterial({
          color: [0xcc8980, 0x9e6a73, 0x6b5065, 0x3d394d][layer],
          flatShading: true,
        }),
      ),
    );
  }
  const matrix = new T.Matrix4();
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 3),
    new T.MeshBasicMaterial(),
    460,
  );
  for (let i = 0; i < dots.count; i++) {
    const x = (random() - 0.5) * 83;
    const scale = 0.01 + random() * 0.038;
    dots.setMatrixAt(
      i,
      matrix
        .makeScale(scale, scale, scale)
        .setPosition(x, 0.24 + random() ** 2 * 1.7, -11 - random() * 5),
    );
    dots.setColorAt(i, new T.Color(i % 4 ? 0xffcc89 : 0xffebc1));
  }
  scene.add(dots);

  const bark = new T.MeshLambertMaterial({ color: 0x372532 });
  const branches = new T.Group();
  // A folded blade with a central vein catches side light as the camera
  // moves. Four faces per leaf keep both rendering passes inexpensive.
  const leaf = new T.BufferGeometry();
  leaf.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-1, 0, 0, -0.1, 0.36, -0.8, 1, 0.54, 0, -0.1, 0.36, 0.8, 0, -0.55, 0],
      3,
    ),
  );
  leaf.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]);
  leaf.computeVertexNormals();
  const foliage = new T.InstancedMesh(
    leaf,
    new T.MeshLambertMaterial({ flatShading: true, side: T.DoubleSide }),
    6500,
  );
  const pose = new T.Object3D();
  let count = 0;
  function tuft(x: number, y: number, z: number, size: number, pink: boolean) {
    const greens = ["#192f31", "#2c4b38", "#556639", "#71804e"];
    const flowers = ["#751e40", "#a42551", "#dc4960", "#f17a88"];
    for (let i = 0; i < 36; i++) {
      const a = random() * 2 * Math.PI,
        r = size * Math.sqrt(random()),
        e = random() * 2 - 1;
      const dx = r * Math.sqrt(1 - e * e);
      pose.position.set(
        x + dx * Math.cos(a),
        y + e * r * 0.81,
        z + dx * Math.sin(a),
      );
      pose.rotation.set(random() - 0.5, random() * 6, random() * 2 - 1);
      pose.scale.set(size * 0.51, size * 0.22, size * 0.4);
      pose.updateMatrix();
      foliage.setMatrixAt(count, pose.matrix);
      const shades = pink && random() < 0.78 ? flowers : greens;
      foliage.setColorAt(
        count++,
        new T.Color(
          shades[
            Math.floor(
              T.MathUtils.clamp((e + 1.2) * 1.48 + random() - 0.48, 0, 3.99),
            )
          ],
        ),
      );
    }
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = sign * (5.72 + i * 1.48),
        z = -3.1 - random() * 2;
      const height = 2.9 + random() * 2.2;
      for (let k = 0; k < 5; k++)
        tuft(
          x + random() * 1.95 - 1,
          height + random(),
          z + random(),
          0.7 + random() * 0.65,
          false,
        );
    }
    // Branches lean over the water from each bank.
    for (let i = 0; i < 5; i++) {
      const x = sign * (12 - i * 0.67),
        z = 6.1 + i * 0.49;
      const end = x - sign * (3.4 + random() * 1.28);
      const h = 6.4 + i * 0.67;
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(sign * 13, -1, z - 3),
        new T.Vector3(x, h * 0.71, z),
        new T.Vector3((end + x) / 2, h, z + 0.51),
        new T.Vector3(end, h - 0.3, z + 0.74),
      ]);
      branches.add(new T.Mesh(new T.TubeGeometry(curve, 15, 0.082, 6), bark));
      for (let k = 0; k < 8; k++) {
        const p = curve.getPoint(0.54 + k * 0.064);
        tuft(
          p.x,
          p.y + random() * 0.43,
          p.z + random() * 0.4,
          0.41 + random() * 0.49,
          k % 3 !== 1,
        );
      }
    }
  }
  foliage.count = count;
  scene.add(foliage, branches);

  // Floating lotus rosettes, made of two rings of tapered, cupped petals.
  const petal = new T.SphereGeometry(1, 7, 5);
  const v = petal.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const y = v.getY(i);
    v.setXYZ(i, v.getX(i) * (1 - 0.55 * y), y, v.getZ(i) + y * y * 0.71);
  }
  petal.computeVertexNormals();
  const petals = new T.InstancedMesh(
    petal,
    new T.MeshLambertMaterial(),
    24 * 18,
  );
  const pads = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 0.04, 21, 1, false, 0.09, 6.08),
    new T.MeshLambertMaterial({ color: 0x385047 }),
    24,
  );
  for (let i = 0; i < 24; i++) {
    const x = (i % 2 ? 1 : -1) * (1.65 + random() * 7.6),
      z = 6.9 + random() * 6.6;
    const size = 0.14 + random() * 0.17;
    pads.setMatrixAt(
      i,
      matrix
        .makeRotationY(i * 1.7)
        .scale(new T.Vector3(size * 1.24, 0.5, size))
        .setPosition(x, 0.01, z),
    );
    for (let j = 0; j < 18; j++) {
      const a = j * 0.698 + (j < 9 ? 0 : 0.35),
        tilt = j < 9 ? 1.14 : 0.51;
      const r = 0.31 * size * Math.sin(tilt);
      pose.position.set(
        x + r * Math.sin(a),
        0.046 + 0.31 * size * Math.cos(tilt),
        z + r * Math.cos(a),
      );
      pose.rotation.set(tilt, a, 0, "YXZ");
      pose.scale.set(size * 0.135, size * 0.4, size * 0.049);
      pose.updateMatrix();
      petals.setMatrixAt(i * 18 + j, pose.matrix);
      petals.setColorAt(i * 18 + j, new T.Color(j < 9 ? 0xdf6681 : 0xffc4ad));
    }
  }
  scene.add(pads, petals);
}

// Each side of the bird is a hinged, swept wing with a flexible tip.
export function birds(scene: T.Scene) {
  const wings = new T.BufferGeometry();
  wings.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, -0.12, 0.24, 0.082, -0.048, 0.54, 0.026, 0.12, 0.21, 0.03, 0.104,
        0, 0, 0.12,
      ],
      3,
    ),
  );
  wings.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 4]);
  const birds = new T.InstancedMesh(
    wings,
    new T.MeshBasicMaterial({ color: 0x352436, side: T.DoubleSide }),
    14,
  );
  birds.frustumCulled = false;
  scene.add(birds);
  const pose = new T.Object3D();
  return (time: number) => {
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? 1 : -1;
      const x = ((time * 1.21 + 35) % 78) - 39 - i * 1.13;
      const y = 9.3 + Math.sin(time * 0.4 + i * 0.9) * 0.24 + i * 0.33;
      for (let k = 0; k < 2; k++) {
        const sign = k ? 1 : -1;
        pose.position.set(x, y, -16 + side * i * 0.89);
        pose.rotation.set(
          0,
          -0.78,
          sign * (0.21 + Math.sin(time * 5.7 + i * 3.2) * 0.64),
          "YXZ",
        );
        pose.scale.set(sign * 0.81, 0.81, 0.81);
        pose.updateMatrix();
        birds.setMatrixAt(i * 2 + k, pose.matrix);
      }
    }
    birds.instanceMatrix.needsUpdate = true;
  };
}

import {
  AdditiveBlending,
  AmbientLight,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  DoubleSide,
  SphereGeometry,
  InstancedMesh,
  LatheGeometry,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  Vector2,
} from "three";

// All distances are in metres. The camera passes six pairs of candle stands.
export function aisle() {
  const world = new Scene();
  // A small flock crosses the sky as the viewer approaches the doors.
  const sky = new Scene();
  const skyLight = new DirectionalLight(0xfff3df, 2.3);
  skyLight.position.set(4, 6, 2);
  sky.add(skyLight, new AmbientLight(0xfff8ef, 1.35));
  const porcelain = new MeshBasicMaterial({
    color: 0xfff7df,
    side: DoubleSide,
  });
  const wing = new BufferGeometry();
  wing.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        0, 0, -0.035, 0.09, 0.018, -0.042, 0.2, -0.026, 0.047, 0.12, -0.002,
        0.048, 0, 0, 0.033,
      ],
      3,
    ),
  );
  wing.setIndex([0, 1, 4, 1, 3, 4, 1, 2, 3]);
  const body = new SphereGeometry(1, 10, 8);
  const flock = Array.from({ length: 6 }, (_, i) => {
    const bird = new Group();
    const breast = new Mesh(body, porcelain);
    breast.scale.set(0.022, 0.021, 0.084);
    const head = new Mesh(body, porcelain);
    head.position.set(0, 0.016, -0.073);
    head.scale.setScalar(0.018);
    const wings = [-1, 1].map((side) => {
      const feather = new Mesh(wing, porcelain);
      feather.scale.x = side;
      bird.add(feather);
      return feather;
    });
    bird.add(breast, head);
    bird.rotation.y = -0.6 - i * 0.09;
    sky.add(bird);
    return { bird, wings };
  });
  const eye = new PerspectiveCamera(50, 1, 0.05, 45);
  const key = new DirectionalLight(0xffdfaa, 3);
  key.position.set(1, 3, 2);
  world.add(key, new AmbientLight(0xffefdc, 1.4));
  const bronze = new MeshStandardMaterial({
    color: 0xa56b32,
    metalness: 0.6,
    roughness: 0.33,
  });
  const ivory = new MeshStandardMaterial({ color: 0xffe3b5 });
  const fire = new MeshBasicMaterial({ color: 0xffffdc });
  const light = document.createElement("canvas");
  light.width = light.height = 96;
  const ctx = light.getContext("2d")!;
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, "#fffbd3");
  gradient.addColorStop(0.1, "#ffae4c99");
  gradient.addColorStop(0.48, "#ff85261a");
  gradient.addColorStop(1, "#ff782000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  const halo = new CanvasTexture(light);
  const bloom = new MeshBasicMaterial({
    map: halo,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const profile = (points: number[][]) =>
    new LatheGeometry(
      points.map(([x, y]) => new Vector2(x, y)),
      32,
    );
  const stand = profile([
    [0, 0],
    [0.18, 0],
    [0.18, 0.04],
    [0.13, 0.06],
    [0.12, 0.09],
    [0.05, 0.13],
    [0.025, 0.21],
    [0.024, 0.63],
    [0.06, 0.67],
    [0.03, 0.71],
    [0.05, 0.76],
    [0.16, 0.81],
    [0.16, 0.83],
    [0, 0.83],
  ]);
  const candle = new CylinderGeometry(0.057, 0.058, 0.25, 24);
  const flame = profile([
    [0, 0],
    [0.015, 0.006],
    [0.018, 0.024],
    [0.003, 0.071],
    [0, 0.085],
  ]);
  const quad = new PlaneGeometry(0.88, 0.88);
  const pieces = [
    new InstancedMesh(stand, bronze, 12),
    new InstancedMesh(candle, ivory, 12),
    new InstancedMesh(flame, fire, 12),
    new InstancedMesh(quad, bloom, 12),
  ];
  for (let i = 0; i < 12; i++) {
    const x = (i % 2 ? 1 : -1) * 1.05,
      z = -3.2 - Math.floor(i / 2) * 2.5;
    pieces.forEach((mesh, j) =>
      mesh.setMatrixAt(
        i,
        new Matrix4().makeTranslation(
          x,
          [0, 0.955, 1.08, 1.11][j],
          z + (j === 3 ? 0.03 : 0),
        ),
      ),
    );
  }
  world.add(...pieces);
  const dust = new BufferGeometry();
  const xyz = Array.from({ length: 240 }, (_, i) => [
    (((i * 1.618) % 1) - 0.5) * 5,
    ((i * 0.4567) % 1) * 4,
    -((i * 0.7581) % 1) * 21,
  ]).flat();
  dust.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  const flecks = new Points(
    dust,
    new PointsMaterial({
      map: halo,
      color: 0xffde9d,
      size: 0.11,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  world.add(flecks);

  return {
    world,
    sky,
    eye,
    fly(p: number, aspect: number) {
      eye.aspect = aspect;
      eye.updateProjectionMatrix();
      eye.position.set(0, 0, 0);
      eye.rotation.set(0, 0, 0);
      flock.forEach(({ bird, wings }, i) => {
        const phase = p * 6;
        const distance = 5 + i * 0.56 - phase;
        bird.position.set(
          (phase * 1.47 - 0.76 - i * 0.061) * distance * aspect,
          (0.015 + i * 0.023 + phase * 0.17) * distance,
          -distance,
        );
        wings.forEach(
          (w, k) =>
            (w.rotation.z =
              (k ? 1 : -1) * (0.25 + 0.72 * Math.sin(phase * 17 + i))),
        );
      });
    },
    pose(p: number, aspect: number) {
      const walk = MathUtils.smootherstep(p, 0.39, 0.86);
      eye.aspect = aspect;
      eye.updateProjectionMatrix();
      eye.position.set(
        0.17 * Math.sin(walk * Math.PI * 2),
        1.54 - 0.14 * Math.sin(walk * Math.PI),
        -16 * walk,
      );
      eye.lookAt(0, 1.48, -20);
      flecks.position.y = p * 1.8;
    },
    dispose() {
      wing.dispose();
      body.dispose();
      porcelain.dispose();
      for (const mesh of pieces) mesh.dispose();
      for (const resource of [
        stand,
        candle,
        flame,
        quad,
        bronze,
        ivory,
        fire,
        halo,
        bloom,
        dust,
        flecks.material,
      ])
        resource.dispose();
    },
  };
}

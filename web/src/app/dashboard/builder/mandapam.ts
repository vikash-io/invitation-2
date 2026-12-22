import * as T from "three";

// The pillared hall shares the door renderer and camera.
export function mandapam() {
  const sky = new T.Scene(),
    world = new T.Scene(),
    eye = new T.PerspectiveCamera(50, 1, 0.045, 50);
  for (const room of [sky, world]) {
    const sun = new T.DirectionalLight(0xffdf9b, 3.1);
    sun.position.set(-3, 5, 1);
    room.add(sun, new T.HemisphereLight(0xfff4cf, 0x925133, 1.7));
  }
  const brass = new T.MeshPhongMaterial({
    color: 0xb87728,
    specular: 0xffe5b1,
    shininess: 20,
    side: T.DoubleSide,
  });
  const stone = new T.MeshStandardMaterial({
    color: 0x453932,
    roughness: 0.93,
  });
  const ember = new T.MeshBasicMaterial({ color: 0xfff7bb });
  const bead = new T.SphereGeometry(1, 8, 6),
    cord = new T.CylinderGeometry(0.007, 0.007, 1, 8);
  const profile = (pts: number[][], n = 24) =>
    new T.LatheGeometry(
      pts.map((v) => new T.Vector2(v[0], v[1])),
      n,
    );
  const bell = profile([
    [0.001, 0.04],
    [0.04, 0.04],
    [0.04, 0],
    [0.1, -0.03],
    [0.126, -0.09],
    [0.15, -0.22],
    [0.18, -0.255],
    [0.205, -0.26],
    [0.205, -0.29],
    [0.175, -0.29],
    [0.118, -0.18],
    [0.08, -0.06],
    [0, -0.06],
  ]);
  const column = profile(
    [
      [0.36, 0],
      [0.36, 0.26],
      [0.265, 0.32],
      [0.26, 0.4],
      [0.29, 0.43],
      [0.29, 0.51],
      [0.23, 0.54],
      [0.19, 2.54],
      [0.25, 2.56],
      [0.25, 2.67],
      [0.31, 2.72],
      [0.31, 2.89],
      [0.44, 2.94],
      [0.44, 3.3],
    ],
    8,
  );
  const lamp = profile([
    [0, 0],
    [0.17, 0],
    [0.17, 0.04],
    [0.08, 0.09],
    [0.08, 0.135],
    [0.04, 0.16],
    [0.025, 0.71],
    [0.065, 0.74],
    [0.026, 0.78],
    [0.06, 0.83],
    [0.175, 0.88],
    [0.175, 0.904],
    [0.037, 0.915],
    [0.02, 1.05],
    [0, 1.1],
  ]);
  const pillars = new T.InstancedMesh(column, stone, 10),
    lamps = new T.InstancedMesh(lamp, brass, 10),
    flames = new T.InstancedMesh(bead, ember, 50);
  const tmp = new T.Object3D();
  const bells: T.Group[] = [];
  function hang(
    room: T.Scene,
    x: number,
    y: number,
    z: number,
    length: number,
  ) {
    const swing = new T.Group();
    swing.position.set(x, y, z);
    const wire = new T.Mesh(cord, brass);
    wire.scale.y = length;
    wire.position.y = -length / 2;
    const shell = new T.Mesh(bell, brass);
    shell.position.y = -length;
    const clapper = new T.Mesh(bead, brass);
    clapper.position.y = -length - 0.32;
    clapper.scale.set(0.038, 0.052, 0.038);
    swing.add(wire, shell, clapper);
    room.add(swing);
    bells.push(swing);
  }
  for (let i = 0; i < 10; i++) {
    const side = i % 2 === 0 ? -1 : 1,
      z = -3.8 - 3.3 * Math.floor(i / 2);
    pillars.setMatrixAt(i, new T.Matrix4().makeTranslation(side * 1.92, 0, z));
    lamps.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(side * 1.28, 0, z + 0.2),
    );
    hang(world, side * 0.97, 3.5, z, 0.88 + (i % 3) * 0.075);
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * Math.PI) / 5;
      tmp.position.set(
        side * 1.28 + Math.sin(a) * 0.134,
        0.96,
        z + 0.2 + 0.134 * Math.cos(a),
      );
      tmp.scale.set(0.016, 0.055, 0.016);
      tmp.updateMatrix();
      flames.setMatrixAt(i * 5 + j, tmp.matrix);
    }
  }
  world.add(pillars, lamps, flames);
  // Painted petals: a soft cupped silhouette with a darker base and fine veins.
  const sheet = document.createElement("canvas");
  sheet.width = 64;
  sheet.height = 96;
  const pen = sheet.getContext("2d")!;
  const outline = new Path2D("M32 94C14 80 3 54 6 30C9 11 22 2 32 9C42 2 55 11 58 30C61 54 50 80 32 94Z");
  const shade = pen.createLinearGradient(0, 96, 0, 0);
  shade.addColorStop(0, "#a8a8a8");
  shade.addColorStop(0.45, "#f2f2f2");
  shade.addColorStop(1, "#ffffff");
  pen.fillStyle = shade;
  pen.fill(outline);
  pen.save();
  pen.clip(outline);
  pen.strokeStyle = "#0000001c";
  pen.lineWidth = 1;
  for (const bend of [-14, -7, 0, 7, 14]) {
    pen.beginPath();
    pen.moveTo(32, 92);
    pen.quadraticCurveTo(32 + bend * 0.6, 50, 32 + bend * 1.4, 8);
    pen.stroke();
  }
  const edge = pen.createRadialGradient(32, 48, 18, 32, 48, 48);
  edge.addColorStop(0, "#0000");
  edge.addColorStop(1, "#00000030");
  pen.fillStyle = edge;
  pen.fillRect(0, 0, 64, 96);
  pen.restore();
  const petalMap = new T.CanvasTexture(sheet);
  petalMap.colorSpace = T.SRGBColorSpace;
  const petalSkin = new T.MeshBasicMaterial({
    map: petalMap,
    transparent: true,
    alphaTest: 0.3,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const petal = new T.PlaneGeometry(1, 1.5, 1, 3);
  // Cup the petal slightly so it catches light as it turns.
  const surface = petal.attributes.position;
  for (let i = 0; i < surface.count; i++)
    surface.setZ(i, 0.28 * surface.getX(i) ** 2 - 0.12 * surface.getY(i));
  petal.computeVertexNormals();
  const petals = new T.InstancedMesh(petal, petalSkin, 90);
  petals.frustumCulled = false;
  // Marigold, deep marigold, rose and jasmine.
  for (let i = 0; i < petals.count; i++)
    petals.setColorAt(
      i,
      new T.Color([0xffa21f, 0xf07a12, 0xc8243a, 0xfff6e4][i % 4]),
    );
  world.add(petals);
  function resize(aspect: number) {
    eye.aspect = aspect;
    eye.updateProjectionMatrix();
  }
  return {
    world,
    sky,
    eye,
    fly(t: number, aspect: number) {
      resize(aspect);
      eye.position.set(0, 0, -t * 12);
      eye.rotation.set(0, 0, 0);
    },
    pose(t: number, aspect: number) {
      resize(aspect);
      const p = T.MathUtils.smootherstep(t, 0.39, 0.88);
      eye.position.set(
        0.13 * Math.sin(p * 6),
        1.46 - 0.12 * Math.sin(p * 3.14),
        -17 * p,
      );
      eye.lookAt(0, 1.58, -23);
      for (const [i, b] of bells.entries())
        b.rotation.z = 0.12 * Math.sin(40 * t + i * 1.5);
      const shower = T.MathUtils.smootherstep(t, 0.66, 0.98);
      petals.count = Math.floor(90 * shower);
      for (let i = 0; i < petals.count; i++) {
        const phase = (i * 0.618 + shower * 0.8) % 1,
          depth = 1.4 + (i % 17) * 0.19;
        // Keep a clear band through the middle of the frame for the date.
        const lane = 0.5 * Math.cos(i * 11);
        const across = Math.sign(lane || 1) * (0.2 + Math.abs(lane) * 0.62);
        tmp.position.set(
          (across + 0.05 * Math.sin(5 * phase + i)) * depth * aspect,
          1.5 + (0.6 - phase * 1.17) * depth,
          eye.position.z - depth,
        );
        tmp.rotation.set(i + phase * 3.2, i * 0.3 + phase * 4.4, phase * 3.6);
        tmp.scale.setScalar(0.034 + (i % 5) * 0.005);
        tmp.updateMatrix();
        petals.setMatrixAt(i, tmp.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const resource of [
        pillars,
        lamps,
        flames,
        petals,
        petal,
        petalSkin,
        petalMap,
        brass,
        stone,
        ember,
        bead,
        cord,
        bell,
        column,
        lamp,
      ])
        resource.dispose();
    },
  };
}

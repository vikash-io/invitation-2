import * as T from "three";

// Reuse a pierced, scalloped arch for both the lakeside arcade and
// the smaller openings around the octagonal rooftop pavilions.
function arcade() {
  const outline = new T.Shape();
  outline.moveTo(-0.5, 0);
  outline.lineTo(-0.5, 1);
  outline.lineTo(0.5, 1);
  outline.lineTo(0.5, 0);
  outline.lineTo(0.402, 0);
  outline.lineTo(0.402, 0.57);
  outline.quadraticCurveTo(0.36, 0.575, 0.36, 0.62);
  outline.bezierCurveTo(0.4, 0.68, 0.38, 0.745, 0.282, 0.746);
  outline.bezierCurveTo(0.29, 0.81, 0.207, 0.846, 0.132, 0.824);
  outline.quadraticCurveTo(0.14, 0.88, 0, 0.927);
  outline.quadraticCurveTo(-0.14, 0.88, -0.132, 0.824);
  outline.bezierCurveTo(-0.207, 0.846, -0.29, 0.81, -0.282, 0.746);
  outline.bezierCurveTo(-0.38, 0.745, -0.4, 0.68, -0.36, 0.62);
  outline.quadraticCurveTo(-0.36, 0.575, -0.402, 0.57);
  outline.lineTo(-0.402, 0);
  outline.closePath();
  return new T.ExtrudeGeometry(outline, {
    depth: 0.12,
    bevelEnabled: false,
    curveSegments: 4,
  });
}

function ribbedDome() {
  const profile = new T.SplineCurve(
    [
      [0.88, 0],
      [1, 0.28],
      [0.94, 0.55],
      [0.72, 0.75],
      [0.33, 0.96],
      [0.105, 1.12],
      [0, 1.19],
    ].map(([x, y]) => new T.Vector2(x, y)),
  );
  const dome = new T.LatheGeometry(profile.getPoints(20), 96);
  const v = dome.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const factor = 1 + 0.016 * Math.cos(24 * Math.atan2(v.getX(i), v.getZ(i)));
    v.setXYZ(i, v.getX(i) * factor, v.getY(i), v.getZ(i) * factor);
  }
  dome.computeVertexNormals();
  return dome;
}

// Marble catches the last side light. The warm spots near the base of
// each bay are baked into the material to avoid dozens of point lights.
function sandstone(grain: T.DataTexture) {
  return new T.ShaderMaterial({
    uniforms: { grain: { value: grain }, night: { value: 0 } },
    vertexColors: false,
    vertexShader: `
 varying vec3 point,face,tint;
 void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  point=p.xyz;
  mat3 m=mat3(instanceMatrix);
  face=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  tint=instanceColor;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 uniform sampler2D grain;
 uniform float night;
 varying vec3 point,face,tint;
 void main(){
  vec3 n=normalize(face);
  vec2 uv=vec2(point.x+.61*point.z,point.y+.32*point.z);
  float veins=texture2D(grain,uv*.056).r*.18+texture2D(grain,uv*.55).r*.11;
  float side=max(dot(n,normalize(vec3(1.,.44,-.36))),0.);
  float ambient=.24+.14*n.y;
  vec3 fill=vec3(.66,.68,.96)*ambient*(1.-night*.53);
  vec3 key=vec3(1.,.55,.24)*(side*1.45+.075)*(1.-night*.84);
  vec2 cell=vec2(fract(uv.x/.76)-.5,fract(point.y/1.35)-.28);
  float cone=.16+max(0.,cell.y)*.65;
  float spots=exp(-abs(cell.x)/cone-abs(cell.y)*3.2);
  vec3 bounced=vec3(1.,.49,.16)*(.22+spots*.68)*(.63+night);
  bounced*=1.-max(n.y,0.)*.72;
  float damp=mix(.47,1.,smoothstep(0.,.48,point.y));
  gl_FragColor=vec4(tint*(fill+key+bounced)*(.85+veins)*damp,1.);
  #include <colorspace_fragment>
 }`,
  });
}

export function makePalace(
  scene: T.Scene,
  grain: T.DataTexture,
  random: () => number,
) {
  const stone = sandstone(grain),
    lit = new T.MeshBasicMaterial();
  const cube = new T.BoxGeometry(),
    arch = arcade(),
    dome = ribbedDome();
  const pillar = new T.CylinderGeometry(0.83, 1, 1, 10);
  const drum = new T.CylinderGeometry(1, 1, 1, 8, 1, false, Math.PI / 8);
  const sphere = new T.SphereGeometry(1, 10, 6);
  const flame = new T.SphereGeometry(1, 6, 4);
  const pane = new T.BoxGeometry();
  const marble = "#f0d6b0",
    sand = "#cb9e7b",
    trim = "#bc8946",
    red = "#805044",
    deep = "#301e28";
  const batches = new Map<
    T.BufferGeometry,
    { matrix: T.Matrix4; color: string }[]
  >();
  function place(
    shape: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d = w,
    angle = 0,
  ) {
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape)!.push({ matrix, color });
  }
  function pavilion(x: number, z: number, s: number, base: number) {
    const layer = (
      shape: T.BufferGeometry,
      color: string,
      y: number,
      w: number,
      h: number,
    ) => place(shape, color, x, base + s * y, z, w * s, h * s);
    layer(drum, red, 0.07, 1.07, 0.14);
    layer(drum, marble, 0.175, 1.13, 0.07);
    layer(drum, trim, 0.235, 1, 0.055);
    layer(drum, deep, 0.89, 0.55, 1.26);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const radial = (
        shape: T.BufferGeometry,
        c: string,
        r: number,
        y: number,
        w: number,
        h: number,
        d: number,
      ) =>
        place(
          shape,
          c,
          x + Math.sin(a) * r * s,
          base + y * s,
          z + Math.cos(a) * r * s,
          w * s,
          h * s,
          d * s,
          a,
        );
      radial(arch, marble, 0.822, 0.26, 0.706, 1.23, 0.85);
      radial(pane, i % 3 ? "#ffba5c" : "#ffd996", 0.53, 0.81, 0.28, 1.08, 0.04);
      radial(cube, deep, 0.56, 0.82, 0.021, 1.1, 0.025);
      radial(cube, red, 0.58, 0.91, 0.4, 0.044, 0.025);
      const b = a + Math.PI / 8,
        px = x + Math.sin(b) * 0.954 * s,
        pz = z + Math.cos(b) * 0.954 * s;
      place(pillar, marble, px, base + 0.71 * s, pz, 0.046 * s, 0.94 * s);
      for (const y of [0.33, 1.02, 1.1])
        place(drum, trim, px, base + y * s, pz, 0.069 * s, 0.054 * s);
    }
    layer(drum, deep, 1.485, 1.08, 0.05);
    layer(drum, sand, 1.55, 1.25, 0.09);
    layer(drum, marble, 1.626, 1.24, 0.065);
    layer(drum, trim, 1.685, 1.02, 0.058);
    layer(drum, red, 1.77, 0.94, 0.12);
    layer(dome, marble, 1.79, 0.91, 0.99);
    layer(drum, trim, 2.83, 0.195, 0.083);
    layer(sphere, trim, 2.98, 0.089, 0.147);
    layer(sphere, marble, 3.13, 0.043, 0.06);
    layer(pillar, trim, 3.24, 0.017, 0.31);
    layer(flame, "#ffdd8d", 3.4, 0.022, 0.027);
  }
  function wing(x: number, z: number, w: number, h: number, base: number) {
    const count = Math.round(w / 0.76),
      step = w / count;
    const front = z + 1.25;
    place(cube, sand, x, base + h * 0.5, z - 0.145, w, h, 2.21);
    for (const [height, depth, color] of [
      [0, 0.1, red],
      [0.083, 0.14, marble],
      [0.14, 0.05, trim],
      [0.865, 0.09, deep],
      [0.91, 0.18, sand],
      [0.967, 0.25, marble],
      [1, 0.08, trim],
    ] as const)
      place(
        cube,
        color,
        x,
        base + height * h,
        z,
        w + depth,
        0.052 * h,
        2.5 + depth,
      );
    for (let i = 0; i < count; i++) {
      const u = x - w * 0.5 + (i + 0.5) * step;
      const lantern = random();
      place(cube, deep, u, base + h * 0.51, front - 0.254, step, 0.76 * h, 0.1);
      place(
        pane,
        lantern < 0.12 ? "#552f2d" : lantern < 0.5 ? "#ffac48" : "#ffda89",
        u,
        base + 0.48 * h,
        front - 0.18,
        0.54 * step,
        0.66 * h,
        0.018,
      );
      place(
        cube,
        deep,
        u,
        base + 0.48 * h,
        front - 0.15,
        0.023,
        0.66 * h,
        0.021,
      );
      place(cube, deep, u, base + 0.63 * h, front - 0.15, step, 0.025, 0.025);
      place(
        arch,
        marble,
        u,
        base + h * 0.148,
        front - 0.09,
        step,
        0.725 * h,
        0.8,
      );
      place(
        pillar,
        marble,
        u - step * 0.5,
        base + 0.47 * h,
        front + 0.017,
        0.038,
        0.65 * h,
      );
      for (const height of [0.217, 0.72])
        place(
          cube,
          trim,
          u - step * 0.5,
          base + height * h,
          front + 0.017,
          0.101,
          0.048,
          0.12,
        );
      place(
        cube,
        marble,
        u,
        base + h + 0.103,
        front - 0.055,
        0.081,
        0.221,
        0.118,
      );
      place(cube, sand, u, base + h + 0.221, front - 0.055, step, 0.04, 0.11);
      place(flame, "#ffcb78", u, base + h + 0.01, front + 0.134, 0.021, 0.025);
    }
  }
  // Receding wings and a raised central loggia break up the skyline.
  // Leave an actual three-bay opening through both levels. The entrance
  // continues through the vestibule, across the court to the far loggia.
  for (const side of [-1, 1]) {
    wing(side * 4.18, -1.4, 5.32, 1.38, 0.12);
    wing(side * 2.28, -2.12, 1.52, 1.02, 1.5);
  }
  wing(0, -19.75, 15.2, 2.65, 0.52);
  wing(0, -20.2, 9.12, 1.3, 3.17);
  pavilion(0, -20.24, 1.25, 4.47);
  for (const side of [-1, 1]) {
    pavilion(side * 3.64, -19.77, 0.65, 4.47);
    pavilion(side * 6.5, -19.56, 0.81, 3.17);
  }
  // Gold-edged cusped thresholds and a vaulted passage. The timber
  // doors swing into the clear space between the first two arches.
  place(cube, deep, 0, 2.48, -1.76, 3.07, 0.12, 3.74);
  for (const z of [0.04, -1.8, -3.55]) {
    for (const [width, height, dz, c] of [
      [3.04, 2.01, -0.23, marble],
      [3.1, 2.08, 0.018, trim],
      [3.19, 2.13, 0.046, sand],
      [3.28, 2.17, 0.076, trim],
    ] as const) {
      place(arch, c, 0, 0.54, z + dz, width, height, dz < 0 ? 2 : 0.24);
    }
    for (const side of [-1, 1]) {
      const px = 1.29 * side;
      place(pillar, marble, px, 1.13, z + 0.16, 0.091, 1.18);
      for (const y of [0.59, 0.69, 1.49, 1.59, 1.67])
        place(drum, trim, px, y, z + 0.16, 0.122, 0.059);
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI * 0.2;
        place(
          pillar,
          trim,
          px + 0.084 * Math.cos(a),
          1.085,
          z + 0.16 + 0.084 * Math.sin(a),
          0.009,
          0.76,
        );
      }
      for (let i = 0; i < 11; i++) {
        const a = ((i + 0.3) * Math.PI) / 23;
        place(
          flame,
          "#ffcc7b",
          side * 1.2 * Math.sin(a),
          1.65 + 0.81 * Math.cos(a),
          z + 0.17,
          0.014,
          0.017,
        );
      }
    }
  }
  for (const side of [-1, 1]) {
    place(cube, red, side * 1.52, 1.51, -1.84, 0.14, 1.94, 3.68);
    for (const z of [-0.98, -2.74]) {
      place(cube, deep, side * 1.44, 1.45, z, 0.04, 1.28, 1);
      for (let i = -4; i <= 4; i++) {
        place(
          pane,
          "#ffbd65",
          side * 1.406,
          1.45,
          z + i * 0.105,
          0.012,
          1.12 - 0.02 * i * i,
          0.034,
        );
      }
    }
    // Two-storey cloisters, open scalloped arches, lit recesses and balustrades.
    for (let i = 0; i < 7; i++) {
      const z = -4.6 - 2.12 * i;
      for (let level = 0; level < 2; level++) {
        const y = 0.54 + level * 2.18;
        place(
          arch,
          marble,
          side * 4.94,
          y,
          z,
          2.12,
          2.18,
          2.4,
          (-side * Math.PI) / 2,
        );
        place(
          arch,
          trim,
          side * 4.95,
          y,
          z,
          2.12,
          2.23,
          2.68,
          (-side * Math.PI) / 2,
        );
        place(cube, red, side * 6.18, y + 1.09, z, 0.26, 2.18, 2.12);
        place(
          pane,
          i % 3 ? "#f09942" : "#ffcb71",
          side * 6.03,
          y + 0.89,
          z,
          0.035,
          1.48,
          1.53,
        );
        for (let j = -3; j <= 3; j++)
          place(
            cube,
            deep,
            side * 6,
            y + 0.91,
            z + 0.18 * j,
            0.04,
            1.56,
            0.034,
          );
        place(cube, marble, side * 5.45, y + 2.16, z, 1.95, 0.08, 2.12);
        place(cube, trim, side * 4.45, y + 2.075, z, 0.09, 0.064, 2.12);
        const x = side * 4.61;
        place(pillar, sand, x, y + 0.78, z + 1.06, 0.136, 1.56);
        for (const h of [0.09, 0.22, 1.26, 1.36])
          place(drum, trim, x, y + h, z + 1.06, 0.177, 0.08);
        for (let j = 0; j < 9; j++)
          place(
            flame,
            "#ffce82",
            side * 4.39,
            y + 2.13,
            z + (j - 4) * 0.235,
            0.019,
            0.023,
          );
      }
      if (i % 3 === 1) pavilion(side * 5.4, z, 0.51, 4.91);
    }
  }
  pavilion(0, -1.56, 0.97, 2.52);
  for (const side of [-1, 1]) {
    pavilion(side * 2.47, -1.65, 0.48, 2.52);
    pavilion(side * 4.62, -1.12, 0.79, 1.5);
    pavilion(side * 6.43, -1.08, 0.47, 1.5);
    wing(side * 10.4, -2.18, 7.1, 1.02, 0.1);
    pavilion(side * 11.44, -2.21, 0.66, 1.12);
    wing(side * 7.7, 1.21, 2.5, 0.73, 0.07);
    pavilion(side * 7.7, 1.22, 0.925, 0.8);
    // Low retaining walls, railings and rows of oil lamps on the ghats.
    place(cube, red, side * 4.5, 0.12, 0.52, 5.55, 0.26, 1.62);
    place(cube, marble, side * 4.5, 0.268, 0.52, 5.64, 0.055, 1.72);
    for (let i = 0; i < 30; i++) {
      const x = side * (1.93 + i * 0.157);
      place(pillar, sand, x, 0.49, 1.24, 0.041, 0.39);
      if (i % 3 === 0) place(flame, "#ffbb4b", x, 0.797, 1.24, 0.035, 0.092);
    }
    place(cube, marble, side * 4.21, 0.701, 1.24, 4.75, 0.063, 0.13);
    for (let j = 0; j < 68; j++) {
      const t = j / 67;
      place(
        flame,
        "#ffdb93",
        side * (0.85 + t * 6.03),
        3.62 - 1.03 * Math.sin(t * Math.PI) - 0.83 * t,
        -0.85 + 2.18 * t,
        0.022,
        0.027,
      );
    }
  }
  for (let i = 0; i < 10; i++) {
    place(
      cube,
      i % 2 ? sand : marble,
      0,
      0.018 + i * 0.053,
      2.79 - i * 0.263,
      3.59 - i * 0.094,
      0.093,
      0.283,
    );
    for (const side of [-1, 1])
      place(
        flame,
        "#ffca69",
        side * (1.7 - i * 0.045),
        0.105 + i * 0.053,
        2.79 - i * 0.263,
        0.035,
        0.06,
      );
  }
  // Top step meets the marble floor, which starts under the doors.
  place(cube, sand, 0, 0.258, 0.098, 3.05, 0.535, 0.42);
  // Instancing keeps the number of GPU draw calls independent of bay count.
  for (const [shape, items] of batches) {
    const mesh = new T.InstancedMesh(
      shape,
      shape === flame || shape === pane ? lit : stone,
      items.length,
    );
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    scene.add(mesh);
  }
  // A single additive pass softens the flame edges in the air and
  // inside the mirrored image without a full-screen bloom pass.
  const sources = batches.get(flame)!;
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
      varying vec2 offset;
      void main(){
        offset=uv-.5;
        vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        centre.xy+=position.xy*instanceMatrix[0][0]*19.;
        centre.z+=.05;
        gl_Position=projectionMatrix*centre;
      }`,
      fragmentShader: `
      varying vec2 offset;
      void main(){
        float glow=pow(max(1.-length(offset)*2.,0.),3.);
        gl_FragColor=vec4(1.,.52,.16,glow*.48);
      }`,
    }),
    sources.length,
  );
  sources.forEach(({ matrix }, i) => halos.setMatrixAt(i, matrix));
  scene.add(halos);
  return (dusk: number) => {
    stone.uniforms.night.value = dusk;
  };
}

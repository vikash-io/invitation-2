import * as T from "three";

// Repeated pieces share a draw call within each moving assembly.
function ornaments(parent: T.Object3D) {
  const box = new T.BoxGeometry(),
    rod = new T.CylinderGeometry(1, 1, 1, 14),
    bead = new T.SphereGeometry(1, 9, 7),
    bulb = new T.SphereGeometry(1, 6, 5),
    rose = new T.IcosahedronGeometry(1, 0);
  const sets = new Map<T.BufferGeometry, { m: T.Matrix4; c: string }[]>();
  const form = new T.Object3D();
  function put(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d = w,
    turn = 0,
  ) {
    form.position.set(x, y, z);
    form.scale.set(w, h, d);
    form.rotation.z = turn;
    form.updateMatrix();
    if (!sets.has(g)) sets.set(g, []);
    sets.get(g)!.push({ m: form.matrix.clone(), c });
  }
  function build() {
    for (const [g, items] of sets) {
      const mat =
        g === bulb
          ? new T.MeshBasicMaterial()
          : new T.MeshPhongMaterial({
              shininess: g === rose ? 4 : 42,
              specular: g === rose ? 0x251218 : 0xae7445,
            });
      const mesh = new T.InstancedMesh(g, mat, items.length);
      items.forEach(({ m, c }, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, new T.Color(c));
      });
      parent.add(mesh);
    }
  }
  return { put, build, box, rod, bead, bulb, rose };
}
const gold = "#efb954",
  ivory = "#ffe6b2",
  wine = "#8f1438",
  bronze = "#8c4725";
function gates(scene: T.Scene) {
  return [-1, 1].map((side) => {
    const hinge = new T.Group();
    hinge.position.set(side * 1.24, 0.54, -0.22);
    scene.add(hinge);
    const { put, build, box, bead, bulb, rod } = ornaments(hinge);
    const x = -side * 0.62;
    put(box, "#410e20", x, 0.97, 0, 1.24, 1.94, 0.1);
    for (const dx of [-0.594, -0.522, 0.522, 0.594])
      put(box, gold, x + dx, 0.97, 0.06, 0.022, 1.94, 0.025);
    for (const y of [0.05, 0.13, 1.78, 1.89, 0.93, 1.01])
      put(box, gold, x, y, 0.062, 1.2, 0.022, 0.024);
    for (const y of [0.534, 1.398]) {
      put(box, bronze, x, y, 0.06, 0.95, 0.72, 0.04);
      put(box, "#551029", x, y, 0.083, 0.89, 0.68, 0.018);
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        put(
          bead,
          i % 2 ? gold : ivory,
          x + 0.195 * Math.cos(a),
          y + 0.195 * Math.sin(a),
          0.102,
          0.137,
          0.025,
          0.023,
          a,
        );
        put(
          bulb,
          "#ffb54e",
          x + 0.307 * Math.cos(a),
          y + 0.307 * Math.sin(a),
          0.122,
          0.009,
          0.009,
        );
      }
      put(bead, gold, x, y, 0.11, 0.1, 0.1, 0.052);
      put(bead, wine, x, y, 0.158, 0.041, 0.041);
    }
    for (let i = 0; i < 18; i++)
      for (const dx of [-0.558, 0.558])
        put(bead, gold, x + dx, 0.08 + i * 0.105, 0.082, 0.022, 0.022);
    put(rod, gold, -side * 0.16, 0.96, 0.158, 0.024, 0.34);
    for (const y of [0.81, 1.11])
      put(bead, ivory, -side * 0.16, y, 0.123, 0.039, 0.042, 0.063);
    build();
    return { hinge, side };
  });
}

// Inlaid stone and gilded lotus motifs, shaded in world units to keep
// the border a constant width along the entire processional aisle.
function marble(scene: T.Scene, grain: T.Texture) {
  const floor = new T.Mesh(
    new T.PlaneGeometry(15, 20),
    new T.ShaderMaterial({
      uniforms: { grain: { value: grain } },
      vertexShader: `
 varying vec2 tile;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 tile=p.xz;
 gl_Position=projectionMatrix*viewMatrix*p;
 }`,
      fragmentShader: `
 varying vec2 tile;
 uniform sampler2D grain;
 float band(float dist,float width){
 float aa=max(fwidth(dist),.001);
 return 1.-smoothstep(width-aa,width+aa,abs(dist));
 }
 void main(){
 vec2 p=tile;float x=abs(p.x);
 float cloud=texture2D(grain,p*.012).r;
 float grainy=texture2D(grain,p*.29).r;
 float vein=abs(sin(8.*p.x+3.*p.y+cloud*6.+grainy*.34));
 vec3 stone=vec3(.112,.068,.105)*(.67+cloud*.56)+vec3(.042,.019,.012)*exp(-vein*7.);
 vec2 grid=abs(fract(p*.85)-.5);
 stone*=1.-.35*band(max(grid.x,grid.y)-.5,.004);
 vec2 q=vec2(p.x,mod(p.y+1.15,2.3)-1.15);
 float a=atan(q.y,q.x), r=length(q);
 float petals=band(r-.33-.17*cos(12.*a),.012)+band(r-.28-.13*cos(12.*a),.009);
 float inlay=band(x-.85,.012)+band(x-.91,.023)+band(x-.98,.009)+band(r-.6,.013)+band(r-.64,.006)+petals;
 vec3 base=mix(stone,vec3(.23,.016,.04)*(.47+.62*cloud),1.-smoothstep(.97,1.,x));
 base=mix(base,vec3(.83,.39,.085)*(.35+.7*grainy),clamp(inlay,0.,1.));
 vec2 lamp=vec2(x-1.24,mod(p.y+.2,1.3)-.65);
 float glow=exp(-3.6*length(lamp))+.19*exp(-7.*abs(lamp.x+grainy*.06));
 base+=glow*vec3(1.,.37,.056);
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0.54, -9.71);
  scene.add(floor);
}

// Pleats are modelled into the silk, gathering at the ties before
// flaring out above the dais. Each curtain has a matching gold hem.
function silk(scene: T.Scene, side: number, z: number) {
  const cloth = new T.PlaneGeometry(1, 1, 52, 28);
  const p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      v = p.getY(i) + 0.5;
    const gather = Math.abs(v - 0.34);
    p.setXYZ(
      i,
      side * (1.47 + (0.115 + 1.8 * gather * gather) * u - 0.46 * gather),
      0.82 + 2.91 * v,
      z + (0.035 + 0.086 * gather) * Math.cos(u * 19) + 0.12 * Math.sin(5 * v),
    );
  }
  cloth.computeVertexNormals();
  scene.add(
    new T.Mesh(
      cloth,
      new T.MeshPhongMaterial({
        color: z < -15 ? 0xea6b58 : 0xc4204a,
        specular: 0xffb973,
        side: T.DoubleSide,
        shininess: 17,
      }),
    ),
  );
}

export function courtyard(
  scene: T.Scene,
  grain: T.Texture,
  random: () => number,
) {
  marble(scene, grain);
  const doors = gates(scene);
  const { put, build, box, rod, bead, bulb, rose } = ornaments(scene);
  const flowers = [
    "#d61646",
    "#fa584a",
    "#ffc653",
    "#ffe7c3",
    "#9b1538",
    "#ff8393",
  ];
  function garland(x: number, y: number, z: number, r: number) {
    for (let j = 0; j < 6; j++) {
      const a = j * 1.047;
      put(
        rose,
        flowers[Math.floor(random() * flowers.length)],
        x + Math.cos(a) * r * 0.74,
        y + Math.sin(a) * r * 0.74,
        z + (random() - 0.4) * r,
        r * 0.72,
        r * 0.74,
        r * 0.76,
        a,
      );
    }
  }
  function lamp(x: number, y: number, z: number, s: number) {
    put(rod, bronze, x, y, z, 0.095 * s, 0.085 * s);
    put(bead, gold, x, y + 0.048 * s, z, 0.114 * s, 0.03 * s);
    put(bulb, "#ffb331", x, y + 0.116 * s, z, 0.032 * s, 0.084 * s);
    put(bulb, "#fff2ae", x, y + 0.097 * s, z + 0.015 * s, 0.026 * s, 0.046 * s);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = -0.85 - i * 1.3;
      lamp(side * 1.24, 0.59, z, 1);
      if (i < 3) continue;
      const x = side * 2.35;
      put(rod, gold, x, 1.03, z, 0.05, 0.95);
      for (const h of [0.59, 0.7, 1.22, 1.42])
        put(bead, bronze, x, h, z, 0.19, 0.07);
      lamp(x, 1.51, z, 1.45);
      for (let j = 0; j < 13; j++)
        garland(
          x + 0.28 * Math.cos(j * 0.49),
          1.27 + 0.058 * Math.cos(j * 3),
          z + 0.28 * Math.sin(j * 0.49),
          0.09,
        );
    }
    for (let i = 0; i < 210; i++) {
      const x = side * (0.4 + 0.76 * random()),
        z = -0.3 - random() * 12.7;
      put(
        rose,
        flowers[i % 6],
        x,
        0.548,
        z,
        0.023,
        0.006,
        0.035,
        random() * 0.125,
      );
    }
    // A double row of festoon lights swoops from the balconies.
    for (let i = 0; i <= 72; i++) {
      const t = i / 72;
      for (const high of [0, 0.55]) {
        put(
          bulb,
          "#ffce77",
          side * (0.03 + 4.53 * t),
          4.93 + high - 0.96 * Math.sin(Math.PI * t) - 0.4 * t,
          -12.8 + 8.36 * t,
          0.024,
          0.032,
        );
      }
    }
  }
  for (let i = 0; i <= 9; i++) {
    const z = -4.55 - i * 1.18;
    for (let j = -30; j <= 30; j++) {
      const x = j * 0.15;
      put(
        bulb,
        j % 4 ? "#ffcf7f" : "#fff4be",
        x,
        4.48 - 0.68 * Math.cos(x * 0.35) + 0.3 * Math.sin(i * 1.64),
        z,
        0.014,
        0.018,
      );
    }
  }
  // Tiered chandeliers with crystal drops and brass hoops.
  for (const [z, top, s] of [
    [-2.4, 2.37, 0.33],
    [-6.5, 4.5, 1],
    [-10.75, 4.3, 0.87],
    [-14.42, 3.62, 0.67],
  ]) {
    put(rod, gold, 0, top - 0.24 * s, z, 0.015 * s, 0.55 * s);
    for (let k = 0; k < 3; k++) {
      const r = (0.44 - 0.12 * k) * s,
        y = top - (0.5 + 0.24 * k) * s;
      put(rod, gold, 0, y, z, r, 0.044 * s);
      for (let j = 0; j < 24; j++) {
        const a = (j * Math.PI) / 12;
        const x = Math.sin(a) * r,
          zz = z + Math.cos(a) * r;
        put(
          bulb,
          j % 3 ? "#ffbf55" : "#ffefbd",
          x,
          y - 0.06 * s,
          zz,
          0.026 * s,
          0.114 * s,
        );
        put(bead, ivory, x, y - 0.19 * s, zz, 0.031 * s, 0.071 * s);
      }
    }
    put(bulb, "#ffdd88", 0, top - 1.22 * s, z, 0.068 * s, 0.115 * s);
  }
  // The wedding pavilion, two carved seats and a floral canopy.
  const centre = -14.48;
  for (let i = 0; i < 4; i++) {
    put(
      box,
      i % 2 ? ivory : bronze,
      0,
      0.568 + i * 0.078,
      centre,
      4.76 - i * 0.21,
      0.079,
      4.3 - i * 0.29,
    );
  }
  for (const side of [-1, 1]) {
    for (const z of [-13.1, -15.78]) {
      const x = side * 1.55;
      put(rod, ivory, x, 2.28, z, 0.11, 2.87);
      for (const h of [0.89, 1.04, 1.78, 3.26, 3.49])
        put(rod, gold, x, h, z, 0.17, 0.081);
      silk(scene, side, z);
      for (let j = 0; j < 7; j++) garland(x, 1.76 + j * 0.031, z + 0.11, 0.095);
    }
    const x = 0.43 * side;
    put(box, bronze, x, 1.01, centre, 0.69, 0.38, 0.6);
    put(box, wine, x, 1.23, centre, 0.7, 0.105, 0.61);
    put(bead, gold, x, 1.5, centre - 0.27, 0.369, 0.535, 0.085);
    put(bead, wine, x, 1.5, centre - 0.236, 0.332, 0.479, 0.077);
    for (let j = 0; j < 13; j++) {
      const a = (j * Math.PI) / 12;
      put(
        bead,
        ivory,
        x + 0.35 * Math.cos(a),
        1.5 + 0.51 * Math.sin(a),
        centre - 0.199,
        0.018,
        0.018,
      );
    }
    for (const sign of [-1, 1]) {
      put(rod, gold, x + sign * 0.32, 1.21, centre + 0.25, 0.029, 0.49);
      put(bead, gold, x + sign * 0.32, 1.47, centre + 0.25, 0.047, 0.058);
    }
    for (let j = 0; j < 22; j++)
      garland(
        side * (0.71 + random() * 1.08),
        0.91 + random() * 0.14,
        -13.31 + random() * 0.33,
        0.1,
      );
  }
  put(box, wine, 0, 3.73, centre, 3.95, 0.16, 3.45);
  for (const y of [3.63, 3.82]) put(box, gold, 0, y, centre, 4.04, 0.048, 3.51);
  for (let i = 0; i <= 56; i++) {
    const x = i * 0.067 - 1.876;
    garland(x, 3.68 + random() * 0.074, -12.71, 0.14);
    garland(x, 3.5 - 0.46 * Math.abs(Math.cos(x * 2.78)), -12.75, 0.065);
    if (i % 3 === 0)
      for (let j = 0; j < 4 + (i % 7); j++)
        put(bulb, "#ffd689", x, 3.58 - j * 0.08, -12.79, 0.014, 0.024);
  }
  // A floral halo frames the dais.
  for (let i = 0; i < 98; i++) {
    const a = i * 0.0642;
    garland(Math.cos(a) * 1.29, 2.12 + 1.29 * Math.sin(a), -15.53, 0.128);
    put(
      bulb,
      "#ffecb3",
      Math.cos(a) * 1.117,
      2.12 + 1.117 * Math.sin(a),
      -15.47,
      0.017,
      0.023,
    );
  }
  build();
  const warm = new T.PointLight(0xffcf89, 19, 7, 1.6);
  warm.position.set(0, 2.56, -12.15);
  const entry = new T.PointLight(0xffb365, 5, 4, 1.65);
  entry.position.set(0, 1.8, 1.16);
  scene.add(warm, entry);
  const petals = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial(),
    210,
  );
  petals.frustumCulled = false;
  const confetti = Array.from({ length: petals.count }, (_, i) => {
    petals.setColorAt(i, new T.Color(flowers[i % flowers.length]));
    return [random() * 6 - 3, random() * 5, -5 - random() * 9, random()];
  });
  const pose = new T.Object3D();
  scene.add(petals);
  const fireworks = celebration(scene);
  return (z: number, time: number, narrow: number) => {
    fireworks(z, time, narrow);
    const opening = 1 - T.MathUtils.smootherstep(z, 1.15, 5.8);
    for (const { hinge, side } of doors)
      hinge.rotation.y = -side * opening * 1.53;
    warm.intensity = 19 + 0.68 * Math.sin(time * 4);
    petals.visible = z < 2;
    if (!petals.visible) return;
    confetti.forEach(([x, y, depth, s], i) => {
      const height = 4.99 - ((time * (0.32 + s * 0.31) + y) % 4.42);
      const size = 0.023 * T.MathUtils.smoothstep(height, 0.58, 0.9);
      pose.position.set(
        x + 0.28 * Math.sin(2 * time + i),
        height,
        depth + 0.19 * Math.cos(time + i),
      );
      pose.rotation.set(
        time * 2.47 + i,
        time * 0.95 + i,
        1.34 * Math.cos(i + time),
      );
      pose.scale.set(size, size * 0.19, size * 1.55);
      pose.updateMatrix();
      petals.setMatrixAt(i, pose.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  };
}

// Three short volleys above the far balconies. Each spark and its tail
// follow the same trajectory at staggered ages in one instanced draw.
function celebration(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { elapsed: { value: 0 }, portrait: { value: 0 } },
    vertexShader: `
   uniform float elapsed,portrait;
   varying vec2 st;
   varying vec3 tint;
   varying float alpha;
   void main(){
     float idx=float(gl_InstanceID);
     float volley=floor(idx/640.);
     float spark=floor(mod(idx,640.)/8.);
     float tail=mod(idx,8.);
     float angle=spark*2.39996;
     float v=(spark+.5)/40.-1.;
     vec3 dir=vec3(sqrt(1.-v*v)*vec2(cos(angle),sin(angle)),v);
     vec3 origin=vec3((volley-1.)*mix(3.6,1.85,portrait),5.72+volley*.31,-17.35);
     float age=elapsed-volley*.68-tail*.034;
     float t=clamp(age,0.,2.5);
     vec3 pos=origin+dir*(1.-exp(-2.5*t))*(1.48+.3*sin(spark*8.));
     pos.y-=.37*t*t;
     vec4 centre=modelViewMatrix*vec4(pos,1.);
     centre.xy+=position.xy*(.18-.014*tail);
     gl_Position=projectionMatrix*centre;
     st=uv-.5;
     tint=mix(vec3(1.,.37,.13),vec3(1.,.9,.51),.5+.48*cos(spark+volley*4.));
     alpha=smoothstep(0.,.16,age)*(1.-smoothstep(1.,2.35,age))*(1.-tail*.115);
   }`,
    fragmentShader: `
   varying vec2 st;
   varying vec3 tint;
   varying float alpha;
   void main(){
     float r=length(st);
     gl_FragColor=vec4(tint,alpha*(1.-smoothstep(.012,.12,r)+.55*exp(-6.*r)));
   }`,
  });
  const show = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    material,
    3 * 640,
  );
  show.frustumCulled = false;
  scene.add(show);
  let start: number | undefined;
  return (z: number, time: number, narrow: number) => {
    if (z > -4.8) start = undefined;
    if (z < -6.15) start ??= time;
    const age = start === undefined ? -1 : time - start;
    show.visible = age >= 0 && age < 4;
    material.uniforms.elapsed.value = age;
    material.uniforms.portrait.value = Math.min(1, narrow * 2);
  };
}

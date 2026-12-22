import { T, pi, tau, s, c, V, rand, group, put } from "./forms.js";

// Each open-bottomed paper lantern has a ribbed, luminous shell.
export function festival(scene) {
  const count = 94,
    obj = new T.Object3D(),
    clock = { value: 0 };
  const lathe = new T.LatheGeometry(
    [
      [0.31, 0],
      [0.33, 0.04],
      [0.45, 0.47],
      [0.456, 0.85],
      [0.39, 1.05],
      [0.31, 1.13],
      [0.04, 1.155],
      [0, 1.16],
    ].map(([x, y]) => new T.Vector2(x, y)),
    16,
  );
  const silk = new T.ShaderMaterial({
    uniforms: { clock },
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;varying float seed;
 void main(){st=vec2(uv.x,position.y);seed=instanceMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;varying float seed;uniform float clock;
 void main(){
 float f=fract(st.x*8.);
 float ribs=smoothstep(.02,.09,min(f,1.-f))*.32+.68;
 float v=st.y+.03*sin(seed+clock*3.);
 vec3 col=mix(vec3(1.,.123,.036),vec3(1.,.73,.19),1.-smoothstep(.08,1.05,v));
 col*=ribs*(1.6-.6*v);
 col+=vec3(1.,.85,.45)*1.8*exp(-8.*abs(v-.20));
 if(st.y<.052)col*=.18;
 gl_FragColor=vec4(col,1.);}`,
  });
  const paper = new T.InstancedMesh(lathe, silk, count);
  const glows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 st;void main(){st=uv-.5;vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 st;void main(){float d=length(st)*2.;gl_FragColor=vec4(1.,.34,.047, .57*pow(max(0.,1.-d),4.));}`,
    }),
    count,
  );
  scene.add(paper, glows);
  paper.frustumCulled = glows.frustumCulled = false;
  const fleet = Array.from({ length: count }, (_, i) => [
    rand(),
    rand(),
    rand(),
    rand(),
    rand(),
  ]);
  let lit = -100;
  // Embers are lit points suspended at distinct depths in the breeze.
  const seeds = Float32Array.from({ length: 3 * 490 }, () => rand());
  const motes = new T.BufferGeometry();
  motes.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const sparks = new T.Points(
    motes,
    new T.ShaderMaterial({
      uniforms: { clock },
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock;varying float brightness;
 void main(){float phase=position.z*100.;
 vec3 p=position*vec3(76.,34.,41.)-vec3(38.,0.,19.);
 p.x+=1.4*sin(clock*.54+phase);p.y=mod(p.y+clock*(.21+position.x*.47),34.);
 vec4 v=modelViewMatrix*vec4(p,1.);
 brightness=.15+.85*pow(.5+.5*sin(clock*1.7+phase),3.);
 gl_Position=projectionMatrix*v;gl_PointSize=clamp((80.+210.*brightness)/-v.z,1.,11.);}`,
      fragmentShader: `varying float brightness;void main(){float d=2.*length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.6,.17,brightness*pow(max(0.,1.-d),2.));}`,
    }),
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  // Gravity and drag curve each spark trail above the water.
  const bursts = [];
  for (let k = 0; k < 3; k++) {
    const coords = [],
      delay = [];
    for (let j = 0; j < 85; j++) {
      const y = rand() * 2 - 1,
        a = rand() * tau,
        h = Math.sqrt(1 - y * y),
        speed = 6 + rand() * 7;
      for (let m = 0; m < 10; m++) {
        coords.push(speed * h * s(a), y * speed, speed * h * c(a));
        delay.push(m * 0.027);
      }
    }
    const shape = new T.BufferGeometry();
    shape.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    shape.setAttribute("lag", new T.Float32BufferAttribute(delay, 1));
    const stars = new T.Points(
      shape,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: {
          age: { value: 0 },
          tint: { value: new T.Color([0xffbd6b, 0xff7e6c, 0xffdb9c][k]) },
        },
        vertexShader: `attribute float lag;uniform float age;varying float fade;
 void main(){float a=max(0.,age-lag);
 vec3 p=position*(1.-exp(-1.42*a));
 p.y-=2.14*a*a;
 fade=step(lag,age)*(1.-smoothstep(.35,2.1,a))*(1.-lag*3.6);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=1.6+3.2*fade;}`,
        fragmentShader: `uniform vec3 tint;varying float fade;
 void main(){gl_FragColor=vec4(tint,fade*max(0.,1.-length(gl_PointCoord-.5)*2.));}`,
      }),
    );
    stars.position.set([-35, 37, 17][k], [29, 33, 28][k], -58 + k * 6);
    stars.frustumCulled = false;
    scene.add(stars);
    bursts.push(stars);
  }
  return {
    release(t) {
      lit = t;
    },
    move(t, night) {
      clock.value = t;
      bursts.forEach((b, i) => {
        const age = (t + 2.85 * i) % 9.5;
        b.visible = night > 0.6 && age < 2.4;
        b.material.uniforms.age.value = age;
      });
      for (let i = 0; i < count; i++) {
        const [u, v, w, d, b] = fleet[i],
          burst = i >= 70,
          age = t - lit - 2.5 * v;
        const z = burst ? -4 - w * 25 : -21 - 86 * w;
        const y = burst
          ? age * (3.6 + 2.2 * b)
          : 3 + ((v * 61 + t * (0.48 + 0.85 * d)) % 61);
        const size = burst ? 1.32 + 1.4 * d : 1.15 + 2.28 * d;
        const x = (u - 0.5) * (burst ? 48 : 145) + 2.15 * s(0.37 * t + b * 12);
        const scale = burst && (age < 0 || age > 16) ? 0 : size;
        obj.position.set(x, y, z);
        obj.rotation.set(
          0.11 * s(t + b * 12),
          u * tau + t * 0.08,
          0.13 * c(t * 0.87 + 7 * d),
        );
        obj.scale.setScalar(scale);
        obj.updateMatrix();
        paper.setMatrixAt(i, obj.matrix);
        obj.position.set(x, y + 0.4 * size, z + 0.4 * size);
        obj.scale.setScalar(scale * 5.35);
        obj.updateMatrix();
        glows.setMatrixAt(i, obj.matrix);
      }
      glows.instanceMatrix.needsUpdate =
        paper.instanceMatrix.needsUpdate = true;
    },
  };
}

// Procedural reflections follow the band normals as the rings rotate.
export function jewellery(camera) {
  const pair = group(camera),
    metal = new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `varying vec3 n,v; void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=q.xyz;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec3 n,v;
 void main(){
 vec3 N=normalize(n),V=normalize(v),r=reflect(V,N);
 float h=r.y+.11*sin(8.*r.x+r.z)+.08*cos(4.*r.z);
 float a=.6+.55*smoothstep(-.45,.3,h);
 a+=1.8*exp(-36.*abs(h-.44))+1.2*exp(-30.*abs(h+.65));
 a*=.07+.93*smoothstep(.03,.23,abs(h+.09));
 a*=.28+.72*smoothstep(.013,.18,abs(r.x+.52));
 float f=pow(1.-abs(dot(N,V)),3.);
 vec3 gold=vec3(1.,.53,.125)*a+vec3(1.,.85,.54)*f;
 gold+=vec3(1.,.94,.86)*max(0.,a-1.2);
 gl_FragColor=vec4(gold,1.);
 }`,
    });
  const a = group(pair, -0.52, 0, 0),
    b = group(pair, 0.6, 0.02, 0.12);
  function band(g, r, width) {
    const profile = [
      [-0.103, -0.7],
      [-0.09, -0.94],
      [-0.055, -1],
      [0.076, -1],
      [0.101, -0.88],
      [0.115, -0.6],
      [0.13, 0],
      [0.115, 0.6],
      [0.101, 0.88],
      [0.076, 1],
      [-0.055, 1],
      [-0.09, 0.94],
      [-0.103, 0.7],
      [-0.103, -0.7],
    ];
    const mesh = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(r + x, y * width)),
      120,
    );
    put(g, mesh, metal).rotation.x = pi / 2;
    for (const sign of [-1, 1])
      put(
        g,
        new T.TorusGeometry(r + 0.112, 0.015, 8, 108),
        metal,
        0,
        0,
        sign * width * 0.63,
      );
  }
  band(a, 1.14, 0.205);
  band(b, 1, 0.116);
  const crystal = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying vec3 v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);v=q.xyz;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec3 v;void main(){
 vec3 n=normalize(cross(dFdx(v),dFdy(v))),r=reflect(normalize(v),n);
 float f=sin(r.y*25.+r.z*11.);
 vec3 tint=mix(vec3(.24,.35,.58),vec3(1.,.88,.66),.5+.5*sin(15.*r.x));
 gl_FragColor=vec4(tint*(1.2+f*.97)+vec3(.25),1.);}`,
  });
  const gem = new T.LatheGeometry(
    [
      [0, 0],
      [0.355, 0.29],
      [0.36, 0.32],
      [0.21, 0.45],
      [0, 0.45],
    ].map(([x, y]) => new T.Vector2(x, y)),
    12,
  );
  put(b, gem, crystal, 0, 1.03, 0);
  for (let j = 0; j < 6; j++) {
    const angle = (j * tau) / 6;
    const claw = group(b);
    claw.rotation.y = angle;
    put(
      claw,
      new T.CylinderGeometry(0.024, 0.037, 0.41, 8),
      metal,
      0.235,
      1.22,
      0,
    ).rotation.z = -0.55;
    put(claw, new T.SphereGeometry(0.037, 8, 6), metal, 0.33, 1.39, 0);
  }
  for (let j = 0; j < 16; j++) {
    const u = (j - 7.5) * 0.103;
    put(
      a,
      new T.OctahedronGeometry(0.064, 0),
      crystal,
      1.265 * s(u),
      1.265 * c(u),
      0,
    );
  }
  const flare = put(
    b,
    new T.PlaneGeometry(1.27, 1.27),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){vec2 p=abs(v);float k=max(0.,1.-length(p)*2.);gl_FragColor=vec4(1.,.9,.64,k*k*(exp(-80.*min(p.x,p.y))+exp(-15.*length(p))));}`,
    }),
    0.17,
    1.45,
    0.33,
  );
  return (t, amount, scale, angle) => {
    pair.visible = amount > 0.001;
    if (!pair.visible) return;
    pair.position.set(0, 0.08 * c(0.9 * t), -10);
    pair.scale.setScalar(amount * scale);
    pair.rotation.z = 0.13 * s(0.52 * t);
    a.rotation.set(
      -0.26 + 0.12 * s(t),
      -0.57 + 0.19 * c(0.76 * t) + angle,
      0.41,
    );
    b.rotation.set(0.53, 0.71 + 0.32 * s(0.7 * t) + angle, -0.41);
    flare.scale.setScalar(0.24 + 0.99 * Math.pow(0.5 + 0.5 * c(2.7 * t), 4));
  };
}

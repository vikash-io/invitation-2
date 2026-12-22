import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
async function beachMaterial(name, color) {
  const response = await fetch("/themes/glow/" + name + ".bin");
  if (!response.ok) throw Error("Missing beach material: " + name);
  const bitmap = await createImageBitmap(
    new Blob([await response.arrayBuffer()], { type: "image/jpeg" }),
    { imageOrientation: "flipY", colorSpaceConversion: "none" },
  );
  const tex = new T.Texture(bitmap);
  tex.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(300 / 26, 110 / 26);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
const [lightProbe, sandColor, sandNormal] = await Promise.all([
  new HDRLoader().loadAsync("/themes/glow/horizon.bin"),
  beachMaterial("sand", true),
  beachMaterial("relief", false),
]);
lightProbe.mapping = T.EquirectangularReflectionMapping;
import { paint, look } from "./palette.js";
import { bay } from "./bay.js";
import { palmCrown, drape, petal } from "./breeze.js";
import {
  T,
  pi,
  tau,
  s,
  c,
  clamp,
  V,
  group,
  oval,
  put,
  lathe,
  mat,
  tube,
  gold,
  pole,
  rand,
} from "./forms.js";
const fog = `float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 a){vec2 b=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+vec2(1.)),f.x),f.y);}`;
const time = { value: 0 },
  dusk = { value: 0 };
const tones = Array.from({ length: 6 }, () => ({ value: new T.Color() }));
paint((p) =>
  [...p.sky, ...p.sea, p.night].forEach((hex, i) =>
    tones[i].value.set(hex).convertLinearToSRGB(),
  ),
);
function shader(frag, motion = "") {
  return new T.ShaderMaterial({
    uniforms: {
      time,
      dusk,
      ...Object.fromEntries(tones.map((v, i) => ["tone" + i, v])),
    },
    side: T.DoubleSide,
    vertexShader: `
  varying vec3 w;uniform float time;
  void main(){
  w=(modelMatrix*vec4(position,1.)).xyz;
  ${motion}
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:
      "uniform vec3 tone0,tone1,tone2,tone3,tone4,tone5;varying vec3 w;uniform float time,dusk;" +
      fog +
      frag,
  });
}
function batch(g) {
  g.updateWorldMatrix(true, true);
  const groups = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const id = o.material.uuid + o.geometry.uuid;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(o);
  });
  const inv = g.matrixWorld.clone().invert();
  g.clear();
  for (const os of groups.values()) {
    const item = new T.InstancedMesh(os[0].geometry, os[0].material, os.length);
    os.forEach((o, i) =>
      item.setMatrixAt(i, inv.clone().multiply(o.matrixWorld)),
    );
    g.add(item);
  }
}
function texture() {
  const b = document.createElement("canvas");
  b.width = b.height = 96;
  const x = b.getContext("2d"),
    grad = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (let [u, a] of [
    [0, 1],
    [0.1, 0.8],
    [0.28, 0.36],
    [0.64, 0.075],
    [1, 0],
  ])
    grad.addColorStop(u, "rgba(255,255,255," + a + ")");
  x.fillStyle = grad;
  x.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(b);
}
export function coast(scene) {
  // The light probe lights surfaces and reflects in metal. The sky and surf
  // remain 3D geometry, with time-varying atmospheric and water shaders.
  scene.environment = lightProbe;
  scene.environmentRotation.y = -1.35;
  const horizon = bay(scene);
  const sky = put(
    scene,
    new T.SphereGeometry(700, 56, 40),
    shader(`
 void main(){
  vec3 dir=normalize(w-cameraPosition);
  vec2 p=vec2(atan(dir.x,-dir.z),dir.y);
  float h=max(0.,p.y);
  vec3 col=mix(tone0,tone1,smoothstep(0.,.165,h));
  col=mix(col,tone2,smoothstep(.056,.29,h));
  // Sheared wind layers thin out into the haze at the horizon.
  vec2 q=p*vec2(7.,27.)+vec2(.012*time,0.);
  q.y+=.49*n(q*.89)+.26*n(q*1.69)+.075*n(q*4.04);
  vec2 flow=vec2(.021*time,0.);
  float cloud=.42*n(q)+.25*n(q*2.13-flow)+.154*n(q*4.65)+.093*n(q*9.8+flow)+.054*n(q*21.8)+.029*n(q*46.);
  float front=smoothstep(.48,.764,cloud)*smoothstep(.005,.12,h);
  float gleam=smoothstep(.48,.55,cloud)*(1.-smoothstep(.56,.68,cloud));
  vec3 vapor=mix(tone1*.81,tone2*.67,smoothstep(.025,.23,h));
  col=mix(col,vapor,front*.83)+vec3(.23,.15,.086)*gleam;
  float r=distance(dir,normalize(vec3(-.059,.077,-1.)));
  col+=vec3(.46,.37,.21)*exp(-15.*r)+vec3(.105,.059,.026)*exp(-4.*r);
  col=mix(col,vec3(1.,1.,.934),(1.-smoothstep(.0178,.019,r))*(1.-.29*front));
  vec3 twilight=mix(vec3(.89,.394,.297),vec3(.216,.17,.38),smoothstep(-.015,.145,h));
  twilight=mix(twilight,tone5,smoothstep(.138,.4,h));
  twilight+=vec3(.22,.102,.134)*smoothstep(.38,.91,cloud);
  vec2 star=p*185.;float chance=hash(floor(star));
  twilight+=vec3(.89,.75,.58)*step(.985,chance)*(1.-smoothstep(.008,.19,length(fract(star)-.5)))*(.72+.28*sin(chance*700.+time))*smoothstep(.024,.13,h);
  col=mix(col,twilight,dusk);
  if(abs(p.x)>.223){
   float k=(.43+.43*n(vec2(14.*p.x,7.))+.14*n(vec2(52.*p.x,7.)))*smoothstep(.235,.68,abs(p.x));
   if(p.y<k*.082-.035)col=mix(col,vec3(.42,.309,.425),.65);
   if(p.y<k*k*.064-.036)col=mix(col,vec3(.22,.22,.346),.82);
  }
  gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(2.2)),1.);}`),
  );
  sky.material.side = T.BackSide;
  const waterGeo = new T.PlaneGeometry(1, 1, 176, 117);
  const verts = waterGeo.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const d = 17 + Math.pow(verts.getY(i) + 0.5, 2.4) * 466;
    verts.setXYZ(i, verts.getX(i) * Math.min(690, 125 + 3.2 * d), 0.01, -d);
  }
  const ocean = put(
    scene,
    waterGeo,
    shader(
      `void main(){
   vec3 dir=normalize(w-cameraPosition);
   vec2 p=w.xz*vec2(.51,1.61);
   float depth=smoothstep(19.,136.,-w.z);
   float k=n(p+vec2(.305,-.88)*time)*.49+n(p*2.19+vec2(.46,.89)*time)*.33+n(p*5.74-time*.68)*.18;
   float roll=w.z*.659-time*1.18+.41*sin(w.x*.32)+.62*n(w.xz*.38+time*.18);
   float crest=sin(roll)+.22*sin(roll*2.+k)+.22*sin(w.z*2.2-time*1.8+w.x*.26);
   float glancing=clamp(.46+.29*cos(roll)+1.13*(k-.51)+depth*.23,.0,1.);
   float sun=abs(dir.x+.059+(k-.5)*.37+.042*sin(w.x*1.55-time));

   float sparkle=exp(-35.*sun)*smoothstep(.5,.695,k+.089*crest);
   vec3 blue=mix(tone3,mix(tone3,tone4,.62),depth);
   vec3 sky=mix(tone0,mix(tone1,vec3(.67,.645,.726),.47),smoothstep(.027,.33,sun));
   vec3 col=mix(blue,sky,.11+glancing*.69);
   col+=vec3(1.,.662,.345)*(sparkle*2.76+exp(-15.*sun)*(.125+.118*crest));
   col=mix(col,mix(vec3(.051,.122,.189),vec3(.537,.289,.31),glancing*.63)+sparkle*vec3(.71,.384,.198),dusk);
   float wash=w.z+21.12+.65*sin(.273*w.x-.55*time)+1.61*sin(1.18*time)+1.32*k;
   if(wash>0.)discard;
   float fizz=n(w.xz*2.97+vec2(.43,-.98)*time);
   float foam=(1.-smoothstep(.10,.89,-wash))*(.43+.73*fizz);
   foam+=smoothstep(.71,1.27,crest+.45*(k-.5))*smoothstep(-59.,-27.,w.z)*(.37+.58*fizz);
   foam+=smoothstep(.45,.94,fizz)*smoothstep(-4.6,0.,wash);
   col=mix(col,vec3(.986,.91,.876)*(1.-.57*dusk),clamp(foam,0.,1.));
   col=mix(col,mix(tone0,vec3(.42,.209,.298),dusk),.53*smoothstep(95.,461.,-w.z));
   gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(2.2)),1.);}`,
      `w.y+=smoothstep(17.,30.,-w.z)*(.41+.31*sin(w.z*.659-time*1.18+.41*sin(w.x*.32))+.076*cos(w.z*2.2+w.x*.26-time*1.8));`,
    ),
  );
  const sand = new T.MeshStandardMaterial({
    color: 0xffe7d3,
    map: sandColor,
    normalMap: sandNormal,
    normalScale: new T.Vector2(0.79, 0.79),
    roughness: 0.82,
  });
  sand.onBeforeCompile = (sh) => {
    sh.vertexShader =
      "varying vec3 pos;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npos=position;",
      );
    sh.fragmentShader =
      "varying vec3 pos;\n" +
      fog +
      "\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb*=1.06+.15*n(pos.xy*.8)-.42*smoothstep(33.,40.,pos.y+n(pos.xy*.75));",
      );
  };
  const beach = put(scene, new T.PlaneGeometry(300, 110), sand, 0, -0.028, 19);
  beach.rotation.x = -pi / 2;
  beach.receiveShadow = true;
  const sun = new T.DirectionalLight(0xffc580, 4.2);
  sun.position.set(-2, 7, -35);
  scene.add(sun);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -26,
    right: 26,
    bottom: -28,
    top: 28,
    near: 0.2,
    far: 108,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00033;
  sun.shadow.normalBias = 0.027;
  sun.shadow.radius = 2;
  scene.add(new T.HemisphereLight(0xfff6f4, 0xffc596, 0.37));
  const bounce = new T.DirectionalLight(0xffecd9, 0.68);
  bounce.position.set(8, 18, 25);
  paint((p) => bounce.color.set(p.light));
  scene.add(bounce);
  const rim = new T.DirectionalLight(0xffb256, 2.5);
  rim.position.set(0, 4, -20);
  scene.add(rim);
  const fill = new T.PointLight(0xff9336, 9, 24);
  fill.position.set(-6, 12, 7);
  scene.add(fill);
  const garland = new T.PointLight(0xff995b, 35, 14);
  garland.position.set(0, 22, -0.2);
  scene.add(garland);
  const sprite = texture();
  function shadow(x, z, w, h) {
    const m = new T.MeshBasicMaterial({
      map: sprite,
      color: 0x492330,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
    const b = put(
      scene,
      new T.PlaneGeometry(w * 1.42, h * 1.6),
      m,
      x,
      0.009,
      z,
    );
    b.rotation.x = -pi / 2;
    return b;
  }
  const lamp = new T.MeshBasicMaterial({ color: 0xffffcc });
  lamp.color.multiplyScalar(1.95);
  const halo = new T.SpriteMaterial({
    map: sprite,
    color: 0xffb248,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.8,
  });
  const bulbs = [];
  const decor = group(scene),
    botanic = group(scene);
  function light(x, y, z, r) {
    oval(decor, lamp, x, y, z, r, r * 1.25, r);
    const sp = new T.Sprite(halo);
    scene.add(sp);
    sp.position.set(x, y, z + 0.09);
    sp.scale.setScalar(r * 15);
    sp.userData.base = sp.scale.x;
    bulbs.push(sp);
  }
  const wind = [drape(scene)];
  const wood = 0x63382c;
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = sign * (21 + 8 * i),
        z = -13 + i * 0.45,
        y = 25 + 6 * i + rand() * 2;
      const curve = Array.from({ length: 11 }, (_, n) => [
        x + sign * (1 - (n / 10) ** 2) * 6,
        (y * n) / 10,
        z,
      ]);
      tube(scene, wood, 0.57, curve, 24);
      const branches = [];
      for (let j = 0; j < 15; j++) {
        const a = j * 2.4,
          r = 9 + rand() * 8,
          h = 2 + rand() * 8,
          drop = rand() * 9;
        branches.push({ a, r, h, drop });
      }
      wind.push(palmCrown(botanic, x, y, z, branches));
    }
  }
  // Silk, jasmine and brass over the couple. The ocean is visible through the canopy.
  const cream = 0xfff8e5;
  const cloths = [];
  for (const sign of [-1, 1]) {
    const x = sign * 8.3,
      z = -5.34;
    pole(scene, wood, 0.175, [x, 0, z], [x, 21.38, z]);
    const geo = new T.PlaneGeometry(1, 1, 28, 36);
    const silk = new T.MeshStandardMaterial({
      color: cream,
      side: T.DoubleSide,
      roughness: 0.9,
      transparent: true,
      opacity: 0.815,
      emissive: 0x351c0f,
      depthWrite: false,
    });
    const banner = put(scene, geo, silk, x, 0, z + 0.13);
    banner.frustumCulled = false;
    cloths.push({ geo, sign });
    for (let h of [0, 1]) {
      const pts = [];
      for (let k = 0; k <= 34; k++) {
        const u = k / 34;
        const p = [
          x + sign * u * 27,
          21 + 5.2 * u - (5.22 + 1.55 * h) * 4 * u * (1 - u),
          z + (6 + h * 5) * u,
        ];
        pts.push(p);
        if (k % 2 === 0) light(p[0], p[1] - 0.12, p[2], 0.116);
      }
      tube(scene, 0x49282b, 0.017, pts, 38);
    }
    for (let j = 0; j < 7; j++) {
      const m = x + sign * (rand() * 4 - 2),
        l = z + rand() * 5,
        r = rand() * 0.3 + 0.29;
      const h = 0.62 + rand() * 1.21;
      pole(scene, 0xc17833, r, [m, 0, l], [m, h * 0.23, l]);
      pole(scene, 0xffc069, r * 0.82, [m, 0.23 * h, l], [m, h, l]);
      light(m, h + 0.14, l, r * 0.42);
    }
  }
  const arc = (u) => [-8.36 + 16.72 * u, 20.25 + 2.21 * s(u * pi), -5.37];
  tube(
    scene,
    wood,
    0.24,
    Array.from({ length: 26 }, (_, i) => arc(i / 25)),
    32,
  );
  const petalColors = look.flowers.map((hex) => mat(hex));
  paint((p) => petalColors.forEach((m, i) => m.color.set(p.flowers[i])));
  const greens = [0x32654f, 0x213e34, 0x719059];
  function cluster(x, y, z, r) {
    for (let j = 0; j < 11; j++) {
      const a = rand() * tau,
        b = rand() * r;
      oval(
        decor,
        greens[j % 3],
        x + s(a) * b,
        y + c(a) * b,
        z,
        0.122 * r,
        0.6 * r,
        0.16 * r,
      ).rotation.z = -a;
    }
    for (let j = 0; j < 7; j++) {
      const a = j * 2.39,
        d = Math.sqrt(j / 8) * r;
      const X = x + d * c(a),
        Y = y + d * s(a),
        Z = z + 0.3 + rand() * 0.19;
      let color = petalColors[Math.floor(rand() * 6)];
      const size = r * (0.148 + rand() * 0.129);
      for (let k = 0; k < 5; k++) {
        const f = (k * tau) / 5;
        oval(
          decor,
          color,
          X + c(f) * size * 0.63,
          Y + s(f) * size * 0.63,
          Z,
          size * 0.8,
          size * 0.59,
          size * 0.56,
        ).rotation.z = f;
      }
      oval(decor, 0xffb443, X, Y, Z + 0.07, 0.065);
    }
  }
  for (let j = 0; j <= 26; j++) {
    const u = j / 26,
      [x, y, z] = arc(u);
    cluster(x, y, z, j % 7 === 0 ? 1.25 : 0.76);
    if (j % 2 === 0) {
      const len = 0.63 + rand() * 1.24;
      for (let k = 0; k < len * 6; k++)
        oval(decor, cream, x, y - k * 0.16, z + 0.06, 0.071, 0.127, 0.074);
      light(x, y - len, z + 0.06, 0.078);
    }
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      cluster(
        sign * (8.42 + 0.25 * s(i)),
        20 - i * 0.69,
        -4.91,
        1.19 - i * 0.07,
      );
    cluster(sign * 8.4, 8.4, -4.63, 1.21);
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4;
      light(
        sign * 8.35 + 0.76 * c(a),
        20.7 - i * 0.7,
        -4.23 + 0.21 * s(a),
        0.052 + 0.021 * c(3 * a),
      );
    }
    for (let j = 0; j < 7; j++)
      cluster(
        sign * 8 + rand() * 3 - 1.5,
        rand() * 1.64,
        -3.1 + rand() * 1.54,
        1.17,
      );
  }
  for (let i = 0; i < 325; i++) {
    const r = rand() * 21,
      a = rand() * tau;
    oval(
      decor,
      petalColors[i % 6],
      r * c(a),
      0.022,
      r * s(a),
      0.082,
      0.013,
      0.168,
    ).rotation.y = a;
  }
  batch(decor);
  const particles = new T.InstancedMesh(
    petal(),
    new T.MeshStandardMaterial({
      color: 0xffede6,
      emissive: 0x731912,
      side: T.DoubleSide,
    }),
    238,
  );
  const temp = new T.Object3D();
  const confetti = Array.from({ length: 238 }, (_, i) => {
    return [
      rand() * 42 - 21,
      rand() * 25,
      rand() * 16 - 8,
      0.55 + rand(),
      rand() * 8,
    ];
  });
  paint(() => {
    for (let i = 0; i < particles.count; i++)
      particles.setColorAt(i, petalColors[i % 6].color);
    particles.instanceColor.needsUpdate = true;
  });
  particles.frustumCulled = false;
  scene.add(particles);
  let tossed = -19;
  return {
    shadow,
    toss(t) {
      tossed = t;
    },
    move(t, night = 0) {
      time.value = t;
      horizon(t, night);
      wind.forEach((move) => move(t));
      dusk.value = night;
      scene.environmentIntensity = 0.133 - 0.071 * night;
      sun.intensity = 3.25 - 2.9 * night;
      rim.intensity = 1.57 - 1.08 * night;
      garland.intensity = 49 + night * 24 + 3 * s(2.1 * t);
      fill.intensity = 14 + night * 9 + 1.4 * s(3.4 * t);
      halo.opacity = 0.82 + 0.14 * s(1.91 * t);
      bulbs.forEach((lamp, i) => {
        lamp.scale.setScalar(
          lamp.userData.base * (1 + 0.12 * s(t * 2.8 + i * 1.67)),
        );
      });
      for (const { geo, sign } of cloths) {
        const a = geo.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const u = (i % 29) / 28 - 0.5,
            v = Math.floor(i / 29) / 36,
            y = 20.86 * (1 - v);
          const width =
            0.35 + 3.92 * (1 - Math.exp(-Math.pow((y - 8.4) * 0.22, 2)));
          a.setXYZ(
            i,
            u * width +
              sign * 0.34 * s(y * 0.42) +
              0.66 * s(t * 1.22 + v * 6) * v * Math.abs(v - 0.595) * 2.2,
            y,
            0.31 * c(u * 34 + 0.32 * s(t * 1.6 + v * 4)) +
              0.52 * s(8 * v + t * 1.28) * v,
          );
        }
        a.needsUpdate = true;
        geo.computeVertexNormals();
      }
      const age = t - tossed;
      confetti.forEach(([x, y, z, r, phase], i) => {
        const burst = i > 84;
        const h = burst ? age : -1;
        const f = burst ? clamp(h / 3.9) : 0;
        const py = burst
          ? 13 + age * (11 + r * 4) - 4.55 * age * age
          : 24 - ((y + 2.3 * t * r) % 25);
        const px = burst
          ? Math.sign(x) * (12 - (6 + r * 3) * age) + 0.42 * x * age
          : x;
        temp.position.set(
          px + 1.74 * s(t * 1.33 + phase),
          py,
          z + c(phase + t) * 1.41,
        );
        temp.rotation.set(phase + 2 * t, phase + t * 2.5, t * 1.97 + x);
        temp.scale.set(0.155 * r, 0.133 * r, 0.195 * r);
        if (py < 0 || py > 30 || (burst && (age < 0 || f >= 1)))
          temp.scale.setScalar(0);
        temp.updateMatrix();
        particles.setMatrixAt(i, temp.matrix);
      });
      particles.instanceMatrix.needsUpdate = true;
    },
  };
}

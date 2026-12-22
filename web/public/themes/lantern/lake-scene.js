import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { codeCastle } from "./castles.js";
import { couple } from "./people.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const canvas = document.getElementById("world");
const small = innerWidth < 800;
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new T.Scene();
const FOG = new T.Color(0x0d0e24);
scene.fog = new T.FogExp2(FOG, 0.0085);
const camera = new T.PerspectiveCamera(small ? 62 : 50, 1, 0.1, 900);

// ---------- seeded random so every guest sees the same sky ----------
let seed = 20280214;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const range = (a, b) => a + (b - a) * rand();

// ---------- sky: warm horizon fading to deep night ----------
const sky = new T.Mesh(
  new T.SphereGeometry(600, 32, 16),
  new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {},
    vertexShader: `varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 v;
      void main(){
        float h = v.y;
        vec3 horizon = vec3(0.62,0.30,0.26);
        vec3 dusk    = vec3(0.17,0.11,0.30);
        vec3 night   = vec3(0.015,0.02,0.07);
        vec3 c = mix(horizon, dusk, smoothstep(0.0, 0.08, h));
        c = mix(c, night, smoothstep(0.06, 0.42, h));
        // below the horizon the lake shows a dim mirror of the night, not bright sky
        c = mix(c, vec3(0.02,0.025,0.07), smoothstep(0.0, -0.06, h));
        // a soft band of light behind the castle
        float glow = exp(-pow(atan(v.x, -v.z)*2.2, 2.0)) * exp(-h*9.0);
        c += vec3(1.0,0.55,0.3) * glow * 0.3 * step(0.0, h);
        float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453);
        c += (n - 0.5) / 160.0;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }),
);
scene.add(sky);

// ---------- stars ----------
{
  const n = 1400, p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = range(0, Math.PI * 2), y = range(0.12, 1);
    const r = Math.sqrt(1 - y * y);
    p.set([Math.cos(a) * r * 560, y * 560, Math.sin(a) * r * 560], i * 3);
    s[i] = range(0.6, 2.2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setAttribute("size", new T.BufferAttribute(s, 1));
  scene.add(new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `attribute float size; uniform float time; varying float a;
      void main(){ a = 0.55 + 0.45*sin(time*1.3 + position.x*0.7);
        gl_PointSize = size; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord-0.5);
      gl_FragColor = vec4(vec3(1.,.95,.85), a*smoothstep(.5,.0,d)); }`,
  })));
}

// ---------- the radial glow texture shared by lanterns and windows ----------
function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,236,190,1)");
  g.addColorStop(0.18, "rgba(255,180,90,.55)");
  g.addColorStop(0.5, "rgba(255,120,40,.12)");
  g.addColorStop(1, "rgba(255,100,30,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const halo = glowTexture();

// ---------- distant hills, layered so fog gives depth ----------
function ridge(z, height, color, seedShift) {
  const shape = new T.Shape(); const w = 900;
  shape.moveTo(-w, -5);
  for (let x = -w; x <= w; x += 12) {
    const y = height * (0.55 + 0.3 * Math.sin(x * 0.011 + seedShift) + 0.15 * Math.sin(x * 0.037 + seedShift * 2));
    shape.lineTo(x, y);
  }
  shape.lineTo(w, -5); shape.closePath();
  const m = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({ color }));
  m.position.z = z; return m;
}
const land = new T.Group();
land.add(ridge(-330, 46, 0x161230, 1), ridge(-230, 30, 0x100d22, 4), ridge(-150, 16, 0x0a0918, 7));
scene.add(land);

// ---------- the castle: a silhouette on a rocky island ----------
const castle = new T.Group();
const built = codeCastle(rand);
castle.add(built.group);
castle.position.set(0, 0, -78);
scene.add(castle);

// lit windows: arched warm panes that flicker like candles, plus a soft glow each
const panes = built.windows.filter((w) => !w.glowOnly);
const arch = new T.Shape();
arch.moveTo(-0.5, -0.5); arch.lineTo(0.5, -0.5); arch.lineTo(0.5, 0.12);
arch.absarc(0, 0.12, 0.5, 0, Math.PI, false); arch.lineTo(-0.5, -0.5);
const round = new T.CircleGeometry(0.5, 24);
const paneMat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
const paneMesh = new T.InstancedMesh(new T.ShapeGeometry(arch, 8), paneMat, Math.max(1, panes.length));
const roundMesh = new T.InstancedMesh(round, paneMat, Math.max(1, panes.length));
paneMesh.count = roundMesh.count = 0;
const flicker = [];
for (const w of panes) {
  const target = w.round ? roundMesh : paneMesh;
  const i = target.count++;
  target.setMatrixAt(i, new T.Matrix4().compose(w.p, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), w.ry), new T.Vector3(w.w, w.h, 1)));
  flicker.push({ target, i, phase: rand() * 40, rate: 2 + rand() * 5, warmth: (w.dim ? 0.5 : 1) * (0.8 + rand() * 0.35) });
  target.setColorAt(i, new T.Color(2.3, 1.4, 0.55));
}
castle.add(paneMesh, roundMesh);
{
  const pts = built.windows.filter((w) => !w.round).map((w) => w.p).concat(built.lamps);
  const g = new T.BufferGeometry().setFromPoints(pts);
  castle.add(new T.Points(g, new T.PointsMaterial({ map: halo, size: 2.6, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffb466 })));
}
// low mist hugging the island and the water
const mistTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
})();
const mist = [];
for (let i = 0; i < 16; i++) {
  const sp = new T.Sprite(new T.SpriteMaterial({ map: mistTex, color: 0x8d92c8, transparent: true, opacity: 0.11, depthWrite: false, fog: true }));
  const a = (i / 16) * Math.PI * 2;
  sp.position.set(Math.cos(a) * 22, 2.5 + rand() * 3, -78 + Math.sin(a) * 14 + 6);
  sp.scale.set(26 + rand() * 14, 7 + rand() * 4, 1);
  mist.push({ sp, a, r: 20 + rand() * 6, speed: 0.01 + rand() * 0.02 });
  scene.add(sp);
}


// lighting: cool moon rim, warm bounce from all the lanterns
scene.add(new T.HemisphereLight(0x6670b0, 0x1a1020, 0.55));
const moon = new T.DirectionalLight(0x9fb0ff, 0.7); moon.position.set(-40, 60, -140); scene.add(moon);
const warm = new T.PointLight(0xffa04a, 260, 110, 1.6); warm.position.set(0, 18, -50); scene.add(warm);

// ---------- lanterns ----------
const COUNT = small ? 420 : 800;
const shell = new T.LatheGeometry([
  [0.17, 0], [0.19, 0.04], [0.22, 0.2], [0.25, 0.38], [0.25, 0.46], [0.0, 0.47],
].map(([x, y]) => new T.Vector2(x, y)), 14);
{ // brighter near the flame at the bottom
  const p = shell.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 0.47;
    c.set([3.2 - 1.4 * t, 1.75 - 1.05 * t, 0.62 - 0.45 * t], i * 3);
  }
  shell.setAttribute("color", new T.BufferAttribute(c, 3));
}
const paper = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true });
const lanterns = new T.InstancedMesh(shell, paper, COUNT);
const mirrored = new T.InstancedMesh(shell, paper.clone(), COUNT);
mirrored.material.opacity = 0.38;
lanterns.frustumCulled = mirrored.frustumCulled = false;
const L = Array.from({ length: COUNT }, () => {
  // most rise from the lake in front of the castle, a few drift close to the camera
  const near = rand() < 0.16;
  let x, z;
  do {
    x = near ? range(-14, 14) : range(-75, 75);
    z = near ? range(-10, 32) : range(-115, -8);
  } while (Math.hypot(x, z + 78) < 36 || Math.hypot(x - 4, z + 27) < 7);
  return {
    x, z,
    y: range(0, 90),
    speed: range(0.55, 1.25),
    sway: range(0.3, 1.2),
    phase: range(0, 6.3),
    scale: range(0.8, 1.3) * (near ? 0.9 : 1.6),
    tint: range(0.75, 1.1),
  };
});
L.forEach((l, i) => { const c = new T.Color(l.tint, l.tint * range(0.85, 1), l.tint); lanterns.setColorAt(i, c); mirrored.setColorAt(i, c); });
scene.add(lanterns, mirrored);

const glowPos = new Float32Array(COUNT * 2 * 3);
const glowGeo = new T.BufferGeometry();
glowGeo.setAttribute("position", new T.BufferAttribute(glowPos, 3));
const glows = new T.Points(glowGeo, new T.PointsMaterial({ map: halo, size: 2.1, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffc27a }));
glows.frustumCulled = false;
scene.add(glows);

// ---------- the couple's boat, beside the end of the dock ----------
const boat = new T.Group();
{
  const plank = (() => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 256;
    const x = c.getContext("2d");
    for (let i = 0; i < 8; i++) { const g = 52 + rand() * 18; x.fillStyle = `rgb(${g * 1.15},${g * 0.75},${g * 0.5})`; x.fillRect(0, i * 32, 64, 31); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  })();
  const woodM = new T.MeshStandardMaterial({ map: plank, roughness: 0.85, side: T.DoubleSide });
  const hull = new T.Mesh(new T.SphereGeometry(1, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), woodM);
  hull.scale.set(0.85, 0.48, 2.3);
  boat.add(hull);
  const rimPts = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return new T.Vector3(Math.cos(a) * 0.85, 0, Math.sin(a) * 2.3); });
  boat.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rimPts, true), 96, 0.05, 6, true), woodM));
  for (const z of [-1.2, 1.2]) { const seat = new T.Mesh(new T.BoxGeometry(1.4, 0.07, 0.32), woodM); seat.position.set(0, -0.12, z); boat.add(seat); }
  // a small lamp on a pole at the bow
  const pole = new T.Mesh(new T.CylinderGeometry(0.025, 0.03, 1.5, 6), woodM);
  pole.position.set(0, 0.6, 2.1); pole.rotation.x = 0.25; boat.add(pole);
  const bowLamp = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), new T.MeshBasicMaterial({ color: new T.Color(3, 1.8, 0.7) }));
  bowLamp.position.set(0, 1.32, 2.3); boat.add(bowLamp);
  const bowGlow = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xffb35c, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
  bowGlow.scale.setScalar(1.4); bowGlow.position.copy(bowLamp.position); boat.add(bowGlow);
  // the bow lamp keeps the couple warmly lit after their lantern has gone
  const bowLight = new T.PointLight(0xffa04a, 3, 6, 2);
  bowLight.position.copy(bowLamp.position); boat.add(bowLight);
}
// The couple (Quaternius Universal Base Characters, CC0), dressed and posed in people.js.
const { her, him } = await couple();
her.position.set(0, -0.3, -0.5);                         // faces +z, toward him
him.position.set(0, -0.3, 0.5); him.rotation.y = Math.PI; // faces -z, toward her
boat.add(her, him);
// The lantern they are about to release.
const held = new T.Group();
const heldShell = new T.Mesh(shell, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: new T.Color(0.3, 0.3, 0.3) }));
heldShell.scale.setScalar(1.1);
const heldGlow = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xffc27a, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
heldGlow.scale.setScalar(1.5); heldGlow.material.opacity = 0.55; heldGlow.position.y = 0.2;
const heldLight = new T.PointLight(0xffa955, 4.5, 7, 2);
heldLight.position.y = 0.38;
held.add(heldShell, heldGlow, heldLight);
const HELD_AT = new T.Vector3(0, 0.88, 0);
held.position.copy(HELD_AT);
boat.add(held);
boat.rotation.y = 1.3;
const BOAT_AT = new T.Vector3(4.4, 0.18, -27.5);
boat.position.copy(BOAT_AT);
scene.add(boat);
const rim = new T.SpotLight(0xaab8ff, 40, 14, 0.5, 0.6, 2);
rim.position.set(BOAT_AT.x - 3, 5, BOAT_AT.z - 5); rim.target = boat; scene.add(rim);
const boatMirror = SkeletonUtils.clone(boat);
boatMirror.traverse((o) => {
  if (o.isLight) o.intensity = 0;
  if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; }
});
scene.add(boatMirror);
let released = 0;
const releaseButton = document.getElementById("release");
releaseButton.addEventListener("click", () => {
  if (released) return;
  released = timer.getElapsed();
  releaseButton.textContent = "Your lantern is on its way";
  if (parent !== window) setTimeout(() => parent.postMessage({ type: "lantern-rsvp" }, location.origin), 2600);
});

// ---------- the lake: a dark, rippling mirror ----------
const mirror = castle.clone(true);
mirror.scale.y = -1; mirror.position.y = 0;
mirror.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.32; } });
scene.add(mirror);
const lake = new T.Mesh(
  new T.PlaneGeometry(1400, 1400),
  new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { time: { value: 0 }, ...T.UniformsLib.fog },
    vertexShader: `varying vec3 w;
      #include <fog_pars_vertex>
      void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz;
        vec4 mvPosition = viewMatrix*p; gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; varying vec3 w;
      #include <fog_pars_fragment>
      void main(){
        float r = sin(w.z*0.9 + time*1.1 + sin(w.x*0.15)*2.0) * sin(w.x*0.35 - time*0.6);
        float glint = smoothstep(0.9, 1.0, r) * 0.07;
        gl_FragColor = vec4(vec3(0.02,0.03,0.08) + glint*vec3(1.,.7,.4), 0.74);
        #include <fog_fragment>
      }`,
  }),
);
lake.rotation.x = -Math.PI / 2;
scene.add(lake);

// ---------- post: bloom turns emissive paper into light ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new T.Vector2(1, 1), small ? 0.8 : 0.95, 0.6, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- scroll drives one camera path ----------
// Chapters: sky → descent → across the lake → along the castle → crane up → down onto the boat.
const path = new T.CatmullRomCurve3([
  new T.Vector3(0, 46, 46), new T.Vector3(4, 30, 34), new T.Vector3(-6, 13, 20),
  new T.Vector3(3, 5, 4), new T.Vector3(36, 12, -30), new T.Vector3(18, 19, -8),
  new T.Vector3(8, 8.5, -13), new T.Vector3(5.1, 2.1, -20.4),
]);
const look = new T.CatmullRomCurve3([
  new T.Vector3(0, 58, -40), new T.Vector3(0, 34, -60), new T.Vector3(0, 20, -78),
  new T.Vector3(0, 16, -78), new T.Vector3(0, 20, -78), new T.Vector3(4.4, 1.5, -27.5),
  new T.Vector3(4.4, 1.8, -27.5), new T.Vector3(4.3, 3.7, -30),
]);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let target = 0, progress = reduced ? 1 : 0;
const copy = [...document.querySelectorAll("[data-show]")].map((el) => ({ el, r: el.dataset.show.split(",").map(Number) }));
const hint = document.querySelector(".hint");
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  target = reduced ? 1 : Math.min(1, Math.max(0, scrollY / Math.max(1, max)));
}
addEventListener("scroll", onScroll, { passive: true });
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  bloom.resolution.set(w, h);
  camera.aspect = w / h; camera.fov = w / h < 0.8 ? 62 : 50; camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize(); onScroll();

const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3(), e = new T.Euler();
const eye = new T.Vector3(), aim = new T.Vector3();
const timer = new T.Timer();
timer.connect(document);
let slow = 0;
function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta()), t = timer.getElapsed();
  progress += (target - progress) * (1 - Math.exp(-dt * 3.2));
  path.getPoint(progress, eye); look.getPoint(progress, aim);
  eye.x += Math.sin(t * 0.21) * 0.4; eye.y += Math.sin(t * 0.33) * 0.25;
  camera.position.copy(eye); camera.lookAt(aim);
  if (location.hash === "#closeup") { document.querySelector(".copy").style.display = "none"; camera.position.set(BOAT_AT.x + (location.search.includes("him") ? 0.9 : location.search.includes("front") ? -1.6 : 2.3), 1.7, BOAT_AT.z + (location.search.includes("him") ? 1.4 : 2.4)); camera.lookAt(BOAT_AT.x + (location.search.includes("him") ? 0.1 : -0.1), 1.45, BOAT_AT.z - (location.search.includes("him") ? 0.4 : 0)); }

  L.forEach((l, i) => {
    l.y += l.speed * dt * 1.6;
    if (l.y > 95) l.y = 0;
    const grow = Math.min(1, l.y / 3);
    const x = l.x + Math.sin(t * 0.25 * l.sway + l.phase) * 1.4;
    const z = l.z + Math.cos(t * 0.2 * l.sway + l.phase) * 1.0;
    e.set(Math.sin(t * 0.7 + l.phase) * 0.06, t * 0.1 + l.phase, Math.cos(t * 0.6 + l.phase) * 0.06);
    // fade out anything drifting into the camera, so it never whites out the screen
    const near = T.MathUtils.smoothstep(Math.hypot(x - eye.x, l.y - eye.y, z - eye.z), 4, 11);
    q.setFromEuler(e); s.setScalar(l.scale * grow * near);
    v.set(x, l.y + 0.2, z); m.compose(v, q, s); lanterns.setMatrixAt(i, m);
    v.set(x, -l.y - 0.2, z); s.y *= -1; m.compose(v, q, s); mirrored.setMatrixAt(i, m);
    glowPos.set(near < 0.5 ? [0, -999, 0] : [x, l.y + 0.12 * l.scale, z], i * 6);
    glowPos.set([x, -l.y - 0.12 * l.scale, z], i * 6 + 3);
  });
  lanterns.instanceMatrix.needsUpdate = mirrored.instanceMatrix.needsUpdate = true;
  glowGeo.attributes.position.needsUpdate = true;
  scene.traverse((o) => { if (o.material?.uniforms?.time) o.material.uniforms.time.value = t; });
  warm.intensity = 240 + Math.sin(t * 3.1) * 20;
  built.update(t);
  for (const f of flicker) {
    const k = f.warmth * (0.82 + 0.1 * Math.sin(t * f.rate + f.phase) + 0.08 * Math.sin(t * f.rate * 2.7 + f.phase * 3));
    f.target.setColorAt(f.i, new T.Color(2.3 * k, 1.4 * k, 0.55 * k));
  }
  paneMesh.instanceColor && (paneMesh.instanceColor.needsUpdate = true);
  roundMesh.instanceColor && (roundMesh.instanceColor.needsUpdate = true);
  // the boat rocks gently; its reflection follows upside down
  boat.position.y = BOAT_AT.y + Math.sin(t * 1.1) * 0.05;
  boat.rotation.z = Math.sin(t * 0.9) * 0.025; boat.rotation.x = Math.sin(t * 0.7) * 0.02;
  boatMirror.position.set(boat.position.x, -boat.position.y, boat.position.z);
  boatMirror.rotation.set(-boat.rotation.x, boat.rotation.y, -boat.rotation.z);
  boatMirror.scale.set(1, -1, 1);
  if (location.hash === "#release" && progress > 0.97 && !released && !window.__auto) { window.__auto = 1; releaseButton.click(); }
  if (released) {
    const k = t - released;
    held.position.set(HELD_AT.x + Math.sin(k * 0.8) * 0.4 * Math.min(1, k / 3), HELD_AT.y + k * k * 0.12 + k * 0.6, HELD_AT.z);
    heldLight.intensity = 4.5 * Math.max(0, 1 - k / 4);
    if (k > 14) { released = 0; held.position.copy(HELD_AT); heldLight.intensity = 4.5; releaseButton.textContent = "Light another"; }
  } else {
    held.position.y = HELD_AT.y + Math.sin(t * 1.6) * 0.02;
  }
  boatMirror.children.forEach((c, i) => { if (boat.children[i] === held) c.position.copy(held.position); });
  for (const m of mist) { m.a += m.speed * dt; m.sp.position.x = Math.cos(m.a) * m.r; }

  for (const { el, r: [a, b] } of copy) {
    const fade = 0.04;
    const opacity = Math.min(1, Math.max(0, (progress - a) / fade), Math.max(0, (b - progress) / fade));
    el.style.opacity = opacity;
    el.inert = opacity === 0;
  }
  hint.style.opacity = progress < 0.04 ? 1 : 0;

  // drop the pixel ratio if frames stay slow on this device
  slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 40 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); resize(); slow = 0; }
  composer.render(dt);
  requestAnimationFrame(frame);
}
await new Promise(requestAnimationFrame);
frame();

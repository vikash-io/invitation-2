import * as T from "three";
import { stoneTexture } from "./castles.js";

// The great hall inside the castle. World coordinates: the doorway is at z = Z0,
// the rose window at z = ZB, the floor at y = F. The vault splits open for the finale.
export const F = 10.5, Z0 = -68.7, ZB = -120, W = 10, H = 13;
export const ALTAR = new T.Vector3(0, F + 0.5, -112.5);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
  if (repeat) t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}
function glowMap() {
  return canvasTex(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,232,180,1)"); g.addColorStop(0.28, "rgba(255,170,80,.38)"); g.addColorStop(1, "rgba(255,120,40,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  });
}

export function buildHall({ rand, shell }) {
  const hall = new T.Group();
  const len = Z0 - ZB, zc = (Z0 + ZB) / 2;
  const stoneMap = stoneTexture(rand);
  const stone = (u, v, tint = 0xffffff) => {
    const map = stoneMap.clone(); map.needsUpdate = true; map.repeat.set(u, v);
    return new T.MeshStandardMaterial({ map, color: tint, roughness: 0.9, side: T.DoubleSide });
  };
  const halo = glowMap();
  const fire = new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.8, 0.6) });
  const flames = [];
  function flame(x, y, z, size = 0.7) {
    const f = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), fire);
    f.position.set(x, y, z); f.scale.set(1, 1.8, 1); hall.add(f);
    const s = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.8 }));
    s.position.set(x, y, z); s.scale.setScalar(size); hall.add(s);
    flames.push({ f, s, size, phase: rand() * 30, rate: 7 + rand() * 6 });
  }

  // ---- floor: polished dark marble, and a red aisle with gold edges
  const marble = canvasTex(512, 512, (x, w, h) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const dark = (i + j) % 2;
      const g = dark ? 26 + rand() * 6 : 58 + rand() * 10;
      x.fillStyle = `rgb(${g * 1.05},${g},${g * 1.12})`; x.fillRect(i * 64, j * 64, 64, 64);
      x.strokeStyle = `rgba(255,255,255,${dark ? 0.04 : 0.08})`;
      for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(i * 64 + rand() * 64, j * 64); x.bezierCurveTo(i * 64 + rand() * 64, j * 64 + 20, i * 64 + rand() * 64, j * 64 + 40, i * 64 + rand() * 64, j * 64 + 64); x.stroke(); }
    }
  }, [W / 2.4, len / 2.4]);
  const floor = new T.Mesh(new T.PlaneGeometry(W * 2, len), new T.MeshStandardMaterial({ map: marble, color: 0x8a8494, roughness: 0.4, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, F, zc); hall.add(floor);
  const carpet = canvasTex(64, 512, (x, w, h) => {
    x.fillStyle = "#7a0f22"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#c79a42"; x.fillRect(0, 0, 5, h); x.fillRect(w - 5, 0, 5, h);
    x.fillStyle = "#5e0a1a"; for (let y = 0; y < h; y += 32) x.fillRect(10, y, w - 20, 2);
  }, [1, 6]);
  const aisle = new T.Mesh(new T.PlaneGeometry(2.6, len - 9), new T.MeshStandardMaterial({ map: carpet, roughness: 0.9 }));
  aisle.rotation.x = -Math.PI / 2; aisle.position.set(0, F + 0.012, Z0 - (len - 9) / 2); hall.add(aisle);

  // ---- walls with tall night windows between the columns
  for (const sx of [-1, 1]) {
    const wall = new T.Mesh(new T.PlaneGeometry(len, H), stone(len / 5, H / 5, 0xb8b0c8));
    wall.rotation.y = -sx * Math.PI / 2; wall.position.set(sx * W, F + H / 2, zc); hall.add(wall);
  }
  const front = new T.Mesh(new T.PlaneGeometry(W * 2, H), stone(4, H / 5, 0xb8b0c8));
  front.position.set(0, F + H / 2, Z0 + 0.01); front.rotation.y = Math.PI; hall.add(front);
  const back = new T.Mesh(new T.PlaneGeometry(W * 2, H), stone(4, H / 5, 0xb8b0c8));
  back.position.set(0, F + H / 2, ZB); hall.add(back);
  // the gable above the back wall holds the rose window
  const gable = new T.Mesh(new T.CircleGeometry(W, 48, 0, Math.PI), stone(4, 2, 0xb8b0c8));
  gable.position.set(0, F + H, ZB); hall.add(gable);
  const windowMat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 v; uniform float time;
      void main(){
        vec2 p = v*vec2(4.,9.); vec2 g = fract(p); float lead = step(0.92, g.x) + step(0.95, g.y);
        vec3 a = vec3(0.12,0.2,0.62), b = vec3(0.45,0.12,0.5), c = vec3(0.75,0.5,0.15);
        float k = fract(sin(dot(floor(p), vec2(12.9, 78.2)))*43758.5);
        vec3 col = k < 0.45 ? a : k < 0.8 ? b : c;
        col *= 0.9 + 0.1*sin(time*0.5 + k*6.);
        gl_FragColor = vec4(mix(col*0.8, vec3(0.02), clamp(lead,0.,1.)), 1.);
      }`,
  });
  const arched = new T.Shape();
  arched.moveTo(-0.9, 0); arched.lineTo(0.9, 0); arched.lineTo(0.9, 5); arched.absarc(0, 5, 0.9, 0, Math.PI); arched.lineTo(-0.9, 0);
  const archedGeo = new T.ShapeGeometry(arched, 16);
  { // map uv to 0..1 for the glass shader
    const p = archedGeo.attributes.position, uv = archedGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.9) / 1.8, p.getY(i) / 5.9);
  }
  const cols = [];
  for (let z = Z0 - 5.5; z > ZB + 8; z -= 4.8) cols.push(z);
  for (const sx of [-1, 1]) for (let i = 0; i < cols.length - 1; i++) {
    const w = new T.Mesh(archedGeo, windowMat);
    w.position.set(sx * (W - 0.03), F + 4, (cols[i] + cols[i + 1]) / 2);
    w.rotation.y = -sx * Math.PI / 2; hall.add(w);
  }
  // ---- the rose window: radial stained glass with lead tracery
  const rose = new T.Mesh(new T.CircleGeometry(3.8, 96), new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 v; uniform float time;
      void main(){
        float r = length(v), a = atan(v.y, v.x);
        float petals = 12.;
        // a rosette: rings that swell into petals, with thin lead tracery
        float rr = r + 0.06 * cos(a * petals) * smoothstep(0.2, 0.6, r);
        float seg = fract(a / 6.2832 * petals * 2.);
        float ring = fract(rr * 3.2);
        float lead = smoothstep(0.035, 0.0, min(seg, 1. - seg) * r * 3.) + smoothstep(0.06, 0.0, min(ring, 1. - ring)) + smoothstep(0.96, 0.985, r);
        float id = floor(a / 6.2832 * petals * 2.) + floor(rr * 3.2) * 31.;
        float k = fract(sin(id * 12.9898) * 43758.5);
        vec3 blue = vec3(0.1, 0.2, 0.72), ruby = vec3(0.62, 0.08, 0.16), gold = vec3(0.95, 0.68, 0.25), green = vec3(0.1, 0.4, 0.3);
        vec3 col = k < 0.55 ? blue : k < 0.78 ? ruby : k < 0.92 ? gold : green;
        col = mix(col, gold * 1.2, smoothstep(0.18, 0.0, r));          // a golden heart
        col *= 0.8 + 0.12 * sin(time * 0.6 + id) + 0.25 * (1. - r);
        gl_FragColor = vec4(mix(col, vec3(0.015), clamp(lead, 0., 1.)), 1.);
      }`,
  }));
  rose.position.set(0, F + 15.2, ZB + 0.05); hall.add(rose);
  // shafts of light from the rose window across the hall
  const shaftTex = canvasTex(64, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(170,190,255,0.5)"); g.addColorStop(1, "rgba(170,190,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const s = x.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, "rgba(0,0,0,1)"); s.addColorStop(0.5, "rgba(0,0,0,0)"); s.addColorStop(1, "rgba(0,0,0,1)");
    x.globalCompositeOperation = "destination-out"; x.fillStyle = s; x.fillRect(0, 0, w, h);
  });
  const shafts = [];
  for (let i = 0; i < 5; i++) {
    const m = new T.Mesh(new T.PlaneGeometry(2.4 + rand() * 1.5, 30), new T.MeshBasicMaterial({ map: shaftTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.18, side: T.DoubleSide }));
    m.geometry.translate(0, -15, 0);
    m.position.set((i - 2) * 1.1, F + 15.2, ZB + 0.3);
    m.rotation.set(-1.08 + (rand() - 0.5) * 0.1, 0, (i - 2) * 0.12);
    hall.add(m); shafts.push(m);
  }

  // ---- columns and arcades
  const colMat = stone(1.2, 3, 0xd8d0e4);
  for (const sx of [-1, 1]) for (const z of cols) {
    const shaft = new T.Mesh(new T.CylinderGeometry(0.5, 0.56, H - 1.2, 24), colMat);
    shaft.position.set(sx * 6.6, F + (H - 1.2) / 2 + 0.4, z); hall.add(shaft);
    const base = new T.Mesh(new T.BoxGeometry(1.4, 0.4, 1.4), colMat); base.position.set(sx * 6.6, F + 0.2, z); hall.add(base);
    const cap = new T.Mesh(new T.BoxGeometry(1.4, 0.5, 1.4), colMat); cap.position.set(sx * 6.6, F + H - 0.55, z); hall.add(cap);
    // a sconce on each column, facing the aisle
    const arm = new T.Mesh(new T.BoxGeometry(0.5, 0.06, 0.06), new T.MeshStandardMaterial({ color: 0x1c1a20, metalness: 0.8, roughness: 0.4 }));
    arm.position.set(sx * 6.0, F + 4.2, z); hall.add(arm);
    flame(sx * 5.78, F + 4.32, z, 1.2);
    // garlands of white and blush flowers spiral the columns
  }
  for (const sx of [-1, 1]) for (let i = 0; i < cols.length - 1; i++) {
    const a = new T.Mesh(new T.TorusGeometry(2.4, 0.28, 10, 28, Math.PI), colMat);
    a.rotation.y = Math.PI / 2; a.position.set(sx * 6.6, F + H - 0.3, (cols[i] + cols[i + 1]) / 2); hall.add(a);
  }
  // flower garlands: instanced blossoms hanging in swags between the columns
  const blossom = new T.SphereGeometry(0.07, 8, 6);
  const petalM = new T.MeshStandardMaterial({ roughness: 0.6, emissive: 0x201510 });
  const swagPts = [];
  for (const sx of [-1, 1]) for (let i = 0; i < cols.length - 1; i++)
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      swagPts.push(new T.Vector3(sx * 6.1, F + 8.4 - Math.sin(t * Math.PI) * 1.6, cols[i] + (cols[i + 1] - cols[i]) * t));
    }
  // ---- the dais, a floral arch and the couple's place
  const dais1 = new T.Mesh(new T.BoxGeometry(11, 0.25, 7), stone(2, 1, 0xe0d8ea)); dais1.position.set(0, F + 0.125, ALTAR.z - 0.6); hall.add(dais1);
  const dais2 = new T.Mesh(new T.BoxGeometry(7.5, 0.25, 5), stone(1.5, 1, 0xe0d8ea)); dais2.position.set(0, F + 0.375, ALTAR.z - 0.8); hall.add(dais2);
  const archPts = [];
  for (let k = 0; k <= 160; k++) {
    const a = (k / 160) * Math.PI;
    for (let j = 0; j < 3; j++) archPts.push(new T.Vector3(Math.cos(a) * (2.9 + (j - 1) * 0.16), F + 0.5 + Math.sin(a) * 3.6 + (j - 1) * 0.1, ALTAR.z - 2.2 + (j - 1) * 0.12));
  }
  for (let k = 0; k < 30; k++) for (const sx of [-1, 1]) archPts.push(new T.Vector3(sx * (2.9 + rand() * 0.25), F + 0.5 + rand() * 0.8, ALTAR.z - 2.2 + (rand() - 0.5) * 0.4));
  const allFlowers = swagPts.concat(archPts);
  const flowers = new T.InstancedMesh(blossom, petalM, allFlowers.length);
  const palette = [0xfff4ec, 0xffd9e2, 0xf4a7b9, 0xfff1d6, 0xe9c4ff];
  const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3();
  allFlowers.forEach((p, i) => {
    sc.setScalar(0.7 + rand() * 0.8);
    m4.compose(p.clone().add(new T.Vector3((rand() - 0.5) * 0.12, (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.12)), q, sc);
    flowers.setMatrixAt(i, m4);
    flowers.setColorAt(i, new T.Color(palette[Math.floor(rand() * palette.length)]));
  });
  hall.add(flowers);
  // candelabras along the aisle
  const brass = new T.MeshStandardMaterial({ color: 0xb8893e, metalness: 0.85, roughness: 0.35 });
  for (const sx of [-1, 1]) for (const z of cols) {
    const post = new T.Mesh(new T.CylinderGeometry(0.03, 0.08, 1.6, 10), brass);
    post.position.set(sx * 1.9, F + 0.8, z); hall.add(post);
    const bar = new T.Mesh(new T.BoxGeometry(0.62, 0.03, 0.03), brass);
    bar.position.set(sx * 1.9, F + 1.55, z); hall.add(bar);
    for (const dx of [-0.28, 0, 0.28]) {
      const c = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.2, 10), new T.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0x2a2010 }));
      c.position.set(sx * 1.9 + dx, F + 1.68, z); hall.add(c);
      flame(sx * 1.9 + dx, F + 1.82, z, 0.55);
    }
  }
  // tall candles framing the arch
  for (const sx of [-1, 1]) for (const dz of [0, 1.2]) {
    const c = new T.Mesh(new T.CylinderGeometry(0.08, 0.09, 1.6, 12), new T.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0x2a2010 }));
    c.position.set(sx * 3.6, F + 0.5 + 0.8, ALTAR.z - 1.6 + dz); hall.add(c);
    flame(sx * 3.6, F + 0.5 + 1.68, ALTAR.z - 1.6 + dz, 1.0);
  }

  // ---- the vault, in two halves that swing open
  const vaultMat = stone(10, 6, 0x9a92b0);
  const halves = [];
  for (const sx of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(sx * W, F + H, zc);
    const g = new T.CylinderGeometry(W, W, len, 32, 1, true, sx > 0 ? Math.PI / 2 : Math.PI, Math.PI / 2);
    g.rotateX(Math.PI / 2);
    const shell2 = new T.Mesh(g, vaultMat);
    shell2.position.set(-sx * W, 0, 0); pivot.add(shell2);
    for (const z of cols) {
      const rib = new T.Mesh(new T.TorusGeometry(W - 0.15, 0.22, 8, 24, Math.PI / 2), colMat);
      rib.rotation.z = sx > 0 ? 0 : Math.PI / 2;
      rib.position.set(-sx * W, 0, z - zc); pivot.add(rib);
    }
    hall.add(pivot); halves.push({ pivot, sx });
  }

  // ---- lanterns floating beneath the vault
  const N = 260;
  const paper = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: new T.Color(0.42, 0.42, 0.42) });
  const lanterns = new T.InstancedMesh(shell, paper, N + 90);
  lanterns.frustumCulled = false;
  const glowPos = new Float32Array((N + 90) * 3);
  const glowGeo = new T.BufferGeometry(); glowGeo.setAttribute("position", new T.BufferAttribute(glowPos, 3));
  const glows = new T.Points(glowGeo, new T.PointsMaterial({ map: halo, size: 0.75, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, color: 0xffb066 }));
  glows.frustumCulled = false;
  hall.add(lanterns, glows);
  const L = Array.from({ length: N + 90 }, (_, i) => ({
    x: (rand() - 0.5) * (W * 2 - 3), z: ZB + 4 + rand() * (len - 7), y: F + 6 + rand() * 15,
    phase: rand() * 6.3, s: 0.55 + rand() * 0.5, speed: 0.6 + rand() * 0.8, burst: i >= N, born: -1,
  }));
  for (let i = 0; i < L.length; i++) lanterns.setColorAt(i, new T.Color(0.85 + rand() * 0.2, 0.8 + rand() * 0.2, 0.8));

  // ---- warm light inside
  hall.add(new T.HemisphereLight(0xffd8a8, 0x1a1020, 0.3));
  for (const z of [Z0 - 8, zc, ZB + 10]) {
    const l = new T.PointLight(0xffb06a, 16, 24, 1.6); l.position.set(0, F + 5, z); hall.add(l);
  }
  const altarLight = new T.PointLight(0xffc890, 9, 12, 1.6); altarLight.position.set(0, F + 4, ALTAR.z + 2); hall.add(altarLight);
  const roseLight = new T.SpotLight(0x8aa0ff, 45, 45, 0.5, 0.7, 1.5);
  roseLight.position.set(0, F + 15, ZB + 1); roseLight.target.position.set(0, F, ZB + 16); hall.add(roseLight, roseLight.target);

  // ---- falling petals for the finale
  const petalGeo = new T.PlaneGeometry(0.06, 0.09);
  const petals = new T.InstancedMesh(petalGeo, new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.7, emissive: 0x220a10 }), 400);
  petals.frustumCulled = false;
  const P = Array.from({ length: 400 }, () => ({ x: (rand() - 0.5) * 12, z: ALTAR.z + 6 - rand() * 14, y0: rand(), phase: rand() * 6.3, spin: 1 + rand() * 3 }));
  P.forEach((p, i) => petals.setColorAt(i, new T.Color([0xffd9e2, 0xf28aa5, 0xfff4ec, 0xd8243e][i % 4])));
  hall.add(petals);

  const m = new T.Matrix4(), e = new T.Euler(), v = new T.Vector3();
  let burstAt = -1;
  return {
    group: hall,
    flames,
    release(t) { burstAt = t; },
    update(t, dt, { roof = 0, shower = 0 } = {}) {
      windowMat.uniforms.time.value = t; rose.material.uniforms.time.value = t;
      for (const { pivot, sx } of halves) pivot.rotation.z = -sx * roof * 1.95;
      for (const f of flames) {
        const k = 0.8 + 0.12 * Math.sin(t * f.rate + f.phase) + 0.08 * Math.sin(t * f.rate * 2.3 + f.phase * 2);
        f.f.scale.set(1, 1.4 + 0.5 * k, 1); f.s.material.opacity = 0.32 + 0.22 * k; f.s.scale.setScalar(f.size * (0.9 + 0.25 * k));
      }
      shafts.forEach((s, i) => (s.material.opacity = (0.14 + 0.05 * Math.sin(t * 0.6 + i)) * (1 - roof * 0.7)));
      L.forEach((l, i) => {
        let y = l.y + Math.sin(t * 0.6 + l.phase) * 0.25;
        if (l.burst) {
          if (burstAt < 0) { y = -999; }
          else {
            const k = t - burstAt - (i % 90) * 0.045;
            if (k < 0) y = -999;
            else { y = ALTAR.y + 1.3 + k * k * 0.35 + k * 1.2; l.x = ((i * 7.31) % 1 - 0.5) * 6 * Math.min(1, k / 3); l.z = ALTAR.z + 1 + ((i * 3.7) % 1 - 0.5) * 4; }
          }
        } else if (roof > 0) y += roof * roof * (20 + l.speed * 30); // rise out through the open roof
        e.set(Math.sin(t * 0.5 + l.phase) * 0.05, t * 0.2 + l.phase, 0);
        v.set(l.x + Math.sin(t * 0.2 + l.phase) * 0.3, y, l.z);
        m.compose(v, new T.Quaternion().setFromEuler(e), new T.Vector3().setScalar(y < -900 ? 0 : l.s));
        lanterns.setMatrixAt(i, m);
        glowPos.set([v.x, y + 0.1 * l.s, v.z], i * 3);
      });
      lanterns.instanceMatrix.needsUpdate = true; glowGeo.attributes.position.needsUpdate = true;
      P.forEach((p, i) => {
        const fall = (p.y0 + t * 0.06) % 1;
        const show = shower > 0 && p.y0 < shower;
        v.set(p.x + Math.sin(t * 0.8 + p.phase) * 0.5, show ? F + 9 - fall * 9 : -999, p.z);
        e.set(t * p.spin + p.phase, t * 0.7 * p.spin, p.phase);
        m.compose(v, new T.Quaternion().setFromEuler(e), new T.Vector3(1, 1, 1));
        petals.setMatrixAt(i, m);
      });
      petals.instanceMatrix.needsUpdate = true;
    },
  };
}

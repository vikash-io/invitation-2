import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

// Quaternius Universal Base Characters (CC0), dressed for the wedding and posed
// holding a lantern in front of them. Characters face +z in their own space.

const loader = new GLTFLoader();
const load = (url) => loader.loadAsync(url);

const V = (x, y, z) => new T.Vector3(x, y, z);
const worldPos = (o) => o.getWorldPosition(new T.Vector3());

// Rotate a bone so that, in world space, direction `from` turns into direction `to`.
function turnBone(bone, from, to) {
  const q = new T.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
  const boneWorld = bone.getWorldQuaternion(new T.Quaternion());
  const parentWorld = bone.parent.getWorldQuaternion(new T.Quaternion());
  bone.quaternion.copy(parentWorld.invert().multiply(q).multiply(boneWorld));
  bone.updateMatrixWorld(true);
}
function rotateBoneWorld(bone, axis, angle) {
  const q = new T.Quaternion().setFromAxisAngle(axis, angle);
  const boneWorld = bone.getWorldQuaternion(new T.Quaternion());
  const parentWorld = bone.parent.getWorldQuaternion(new T.Quaternion());
  bone.quaternion.copy(parentWorld.invert().multiply(q).multiply(boneWorld));
  bone.updateMatrixWorld(true);
}
// Two-bone IK: bend the elbow toward `pole` so the hand lands on `target`.
function reach(upper, lower, hand, target, pole) {
  const a = worldPos(upper), b = worldPos(lower), c = worldPos(hand);
  const la = a.distanceTo(b), lb = b.distanceTo(c);
  const toT = target.clone().sub(a);
  const d = Math.min(Math.max(toT.length(), 0.05), la + lb - 1e-3);
  const dir = toT.normalize();
  const cosA = (la * la + d * d - lb * lb) / (2 * la * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const bend = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const elbow = a.clone().add(dir.clone().multiplyScalar(la * cosA)).add(bend.multiplyScalar(la * sinA));
  turnBone(upper, b.clone().sub(a), elbow.clone().sub(a));
  const b2 = worldPos(lower), c2 = worldPos(hand);
  turnBone(lower, c2.clone().sub(b2), target.clone().sub(b2));
}
// Attach a mesh that was modelled in the rest pose to a bone, keeping where it sits.
function attach(bone, mesh) {
  bone.updateMatrixWorld(true);
  mesh.applyMatrix4(bone.matrixWorld.clone().invert());
  bone.add(mesh);
}
const lathe = (pts, mat, sz = 1, segs = 40) => {
  const g = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), segs);
  g.scale(1, 1, sz);
  return new T.Mesh(g, mat);
};
function tube(a, b, r0, r1, mat) {
  const len = a.distanceTo(b);
  const g = new T.CylinderGeometry(r1, r0, len, 16, 1, true);
  const m = new T.Mesh(g, mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
function goldBorder(color) {
  const c = document.createElement("canvas"); c.width = 8; c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = color; x.fillRect(0, 0, 8, 256);
  x.fillStyle = "#c99a3e"; x.fillRect(0, 238, 8, 14);   // zari border at the hem
  x.fillStyle = "#e7c36a"; x.fillRect(0, 243, 8, 3);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping;
  return t;
}

// Clothing cut from the body itself: copy the triangles a garment covers, push them
// out along their normals and bind them to the same skeleton, so cloth bends with every pose.
function clothFrom(body, keep, inflate, material, smooth = 0) {
  const g = body.geometry, pos = g.attributes.position, nor = g.attributes.normal;
  const index = g.index ? g.index.array : [...Array(pos.count).keys()];
  const v = new T.Vector3();
  const ok = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) ok[i] = keep(v.fromBufferAttribute(pos, i)) ? 1 : 0;
  const tris = [];
  for (let i = 0; i < index.length; i += 3)
    if (ok[index[i]] && ok[index[i + 1]] && ok[index[i + 2]]) tris.push(index[i], index[i + 1], index[i + 2]);
  const out = new T.BufferGeometry();
  const moved = new Float32Array(pos.count * 3);
  // Relax the surface so fabric skims over muscles instead of clinging to them.
  // UV seams duplicate vertices, so smooth over welded positions to avoid cracks.
  const base = Float32Array.from(pos.array);
  if (smooth) {
    const key = new Map(), weld = new Int32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const k = `${Math.round(base[i * 3] * 1e4)},${Math.round(base[i * 3 + 1] * 1e4)},${Math.round(base[i * 3 + 2] * 1e4)}`;
      if (!key.has(k)) key.set(k, key.size);
      weld[i] = key.get(k);
    }
    const n = key.size, links = Array.from({ length: n }, () => new Set());
    for (let i = 0; i < tris.length; i += 3)
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) links[weld[tris[i + a]]].add(weld[tris[i + b]]);
    let P = new Float32Array(n * 3);
    for (let i = 0; i < pos.count; i++) P.set(base.subarray(i * 3, i * 3 + 3), weld[i] * 3);
    for (let it = 0; it < smooth; it++) {
      const Q = Float32Array.from(P);
      for (let w = 0; w < n; w++) {
        if (!links[w].size) continue;
        let x = 0, y = 0, z = 0;
        for (const o of links[w]) { x += P[o * 3]; y += P[o * 3 + 1]; z += P[o * 3 + 2]; }
        const m = links[w].size;
        const f = it % 2 ? -0.32 : 0.6; // mostly smooth, partly regrow so limbs keep some volume
        Q[w * 3] += (x / m - P[w * 3]) * f;
        Q[w * 3 + 1] += (y / m - P[w * 3 + 1]) * f;
        Q[w * 3 + 2] += (z / m - P[w * 3 + 2]) * f;
      }
      P = Q;
    }
    for (let i = 0; i < pos.count; i++) base.set(P.subarray(weld[i] * 3, weld[i] * 3 + 3), i * 3);
  }
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = typeof inflate === "function" ? inflate(v) : inflate;
    moved[i * 3] = base[i * 3] + nor.getX(i) * k;
    moved[i * 3 + 1] = base[i * 3 + 1] + nor.getY(i) * k;
    moved[i * 3 + 2] = base[i * 3 + 2] + nor.getZ(i) * k;
  }
  out.setAttribute("position", new T.BufferAttribute(moved, 3));
  out.setIndex(tris);
  out.computeVertexNormals();
  if (g.attributes.uv) out.setAttribute("uv", g.attributes.uv.clone());
  out.setAttribute("skinIndex", g.attributes.skinIndex.clone());
  out.setAttribute("skinWeight", g.attributes.skinWeight.clone());
  const mesh = new T.SkinnedMesh(out, material);
  mesh.frustumCulled = false;
  mesh.bind(body.skeleton, body.bindMatrix);
  body.parent.add(mesh);
  return mesh;
}

// Remove body triangles hidden under a garment, so skin can never poke through.
function hideUnder(body, covered) {
  const g = body.geometry, pos = g.attributes.position, idx = g.index.array, v = new T.Vector3();
  const keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    let inside = true;
    for (let k = 0; k < 3; k++) if (!covered(v.fromBufferAttribute(pos, idx[i + k]))) inside = false;
    if (!inside) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
}

async function character(kind) {
  const file = kind === "her" ? "Superhero_Female_FullBody" : "Superhero_Male_FullBody";
  const g = (await load("./people/" + file + ".gltf")).scene;
  g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } });
  g.updateMatrixWorld(true);
  const bone = (n) => g.getObjectByName(n);
  const head = bone("Head");

  // Hair and beard, positioned on the head in the rest pose.
  const darkHair = new T.Color(0x24150f);
  const hairFiles = kind === "her" ? ["Hair_Long"] : ["Hair_SimpleParted", "Hair_Beard", "Eyebrows_Regular"];
  for (const f of hairFiles) {
    const h = (await load("./people/hair/" + f + ".gltf")).scene;
    h.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.color.multiply(darkHair).multiplyScalar(2.2);
      o.frustumCulled = false;
    });
    attach(head, h);
  }

  // Clothes, modelled around the rest pose and fixed to the bones that move them.
  // Materials carry a role so each guest can be recoloured: "main", "accent", "trim".
  const mat = (role, color, rough = 0.55) => {
    const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: role === "trim" ? 0.85 : 0.08, side: T.DoubleSide });
    m.userData.role = role;
    return m;
  };
  const gold = mat("trim", 0xd2a24a, 0.35);
  let body;
  g.traverse((o) => { if (o.isSkinnedMesh && (!body || o.geometry.attributes.position.count > body.geometry.attributes.position.count)) body = o; });
  if (kind === "her") {
    const main = mat("main", 0x8e1028), accent = mat("accent", 0xb0263a, 0.5);
    // A fitted blouse from the neckline to the waist with elbow sleeves, cut
    // from her own body so it moves with her. Smoothing removes the muscles.
    clothFrom(body, (p) => p.y > 0.97 && p.y < (Math.abs(p.x) > 0.1 ? 1.54 : 1.47) && Math.abs(p.x) < 0.43, (p) => (Math.abs(p.x) > 0.24 ? 0.016 : 0.022), accent, 32);
    // Hide the body under the blouse and everything under the skirt.
    hideUnder(body, (p) => (p.y > 0.99 && p.y < (Math.abs(p.x) > 0.12 ? 1.52 : 1.45) && Math.abs(p.x) < 0.41) || (p.y < 1.03 && Math.abs(p.x) < 0.34));
    // A full lehenga from the waist to the floor that clears the hips, with a zari hem.
    attach(bone("pelvis"), lathe([[0.165, 1.08], [0.182, 1.0], [0.235, 0.9], [0.28, 0.75], [0.33, 0.5], [0.39, 0.22], [0.44, 0.03], [0.45, 0.0]], main, 0.92));
    attach(bone("pelvis"), lathe([[0.455, 0.0], [0.445, 0.08]], gold, 0.92));
    attach(bone("pelvis"), lathe([[0.168, 1.085], [0.178, 1.03]], gold, 0.92));
    // A dupatta falling down her back from the shoulders, with a zari border.
    const dupatta = mat("dupatta", 0xe2b35a, 0.45);
    const fall = (pts, m) => {
      const geo = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 24, Math.PI - 0.75, 1.5);
      geo.scale(1, 1, 0.9);
      return new T.Mesh(geo, m);
    };
    const shawl = [[0.13, 1.5], [0.17, 1.42], [0.2, 1.3], [0.22, 1.12], [0.26, 0.9], [0.31, 0.7], [0.35, 0.52]];
    attach(bone("spine_03"), fall(shawl, dupatta));
    attach(bone("spine_03"), fall([[0.352, 0.52], [0.338, 0.58]], gold));
  } else {
    const main = mat("main", 0xeadcbc, 0.5), accent = mat("accent", 0x8e1028, 0.45);
    const ivory = mat("legs", 0xf3ead6, 0.75);
    // Fitted sherwani top with full sleeves: torso and arms up to the wrists.
    clothFrom(body, (p) => p.y > 1.0 && p.y < 1.535 && Math.abs(p.x) < 0.66, (p) => (Math.abs(p.x) > 0.25 ? 0.03 : 0.04), main, 36);
    // Churidar trousers: legs down to the ankles.
    clothFrom(body, (p) => p.y > 0.09 && p.y < 1.06, 0.022, ivory, 20);
    hideUnder(body, (p) => (p.y > 1.0 && p.y < 1.52 && Math.abs(p.x) < 0.64) || (p.y > 0.11 && p.y < 1.04));
    // The sherwani flares from the waist to the knee, with a zari hem.
    attach(bone("pelvis"), lathe([[0.228, 1.08], [0.232, 0.88], [0.255, 0.7], [0.285, 0.5]], main, 0.8));
    attach(bone("pelvis"), lathe([[0.288, 0.5], [0.283, 0.55]], gold, 0.8));
    // A sash hides the seam at the waist.
    attach(bone("pelvis"), lathe([[0.232, 1.0], [0.238, 1.04], [0.232, 1.08]], accent, 0.8));
    // Stand collar and gold buttons down the front.
    attach(bone("neck_01"), lathe([[0.066, 1.5], [0.068, 1.565]], main, 0.95, 24));
    const front = bone("spine_03");
    for (let i = 0; i < 7; i++) {
      const y = 1.47 - i * 0.075;
      const b = new T.Mesh(new T.SphereGeometry(0.009, 10, 8), gold);
      b.position.set(0, y, 0.128 - Math.max(0, 1.2 - y) * 0.12 + (y > 1.3 ? 0.012 : 0.022));
      attach(y > 1.25 ? front : bone("spine_01"), b);
    }
    // A stole draped over one shoulder.
    const stole = new T.Mesh(new T.PlaneGeometry(0.16, 0.85, 1, 8), accent);
    stole.position.set(-0.13, 1.1, 0.16); stole.rotation.set(-0.08, 0, 0.12);
    attach(front, stole);
  }
  g.updateMatrixWorld(true);
  return g;
}

// ---- poses (characters stand at the origin facing +z while they are posed)
function bonesOf(g) { return (n) => g.getObjectByName(n); }
function sideSign(g, s) { return Math.sign(worldPos(g.getObjectByName("hand_" + s)).x) || (s === "l" ? 1 : -1); }
export function poseLantern(g, kind) {
  const bone = bonesOf(g);
  g.updateMatrixWorld(true);
  const ahead = 0.42, height = kind === "her" ? 1.24 : 1.28;
  for (const s of ["l", "r"]) {
    const sign = sideSign(g, s);
    reach(bone("upperarm_" + s), bone("lowerarm_" + s), bone("hand_" + s), V(sign * 0.11, height, ahead), V(sign * 0.9, -1, -0.2));
  }
  rotateBoneWorld(bone("neck_01"), V(1, 0, 0), -0.12);
  rotateBoneWorld(bone("Head"), V(1, 0, 0), kind === "her" ? -0.3 : -0.24);
  g.updateMatrixWorld(true);
}
let candleParts;
export function poseCandle(g, kind, rand = Math.random) {
  const bone = bonesOf(g);
  g.updateMatrixWorld(true);
  const hold = rand() > 0.5 ? "l" : "r", rest = hold === "l" ? "r" : "l";
  const hs = sideSign(g, hold), rs = sideSign(g, rest);
  const at = V(hs * 0.07, kind === "her" ? 1.16 : 1.2, 0.3);
  reach(bone("upperarm_" + hold), bone("lowerarm_" + hold), bone("hand_" + hold), at, V(hs * 0.8, -1, -0.3));
  reach(bone("upperarm_" + rest), bone("lowerarm_" + rest), bone("hand_" + rest), V(rs * 0.21, kind === "her" ? 0.86 : 0.9, 0.06), V(0, 0, -1));
  rotateBoneWorld(bone("Head"), V(0, 1, 0), (rand() - 0.5) * 0.5);
  rotateBoneWorld(bone("Head"), V(1, 0, 0), -0.05 - rand() * 0.12);
  g.updateMatrixWorld(true);
  // A small candle in the hand, flame and halo included.
  if (!candleParts) {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,230,170,1)"); gr.addColorStop(0.3, "rgba(255,170,80,.35)"); gr.addColorStop(1, "rgba(255,120,40,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const halo = new T.CanvasTexture(c); halo.colorSpace = T.SRGBColorSpace;
    candleParts = {
      wax: new T.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.6, emissive: 0x3a2a10 }),
      body: new T.CylinderGeometry(0.02, 0.022, 0.15, 12),
      fire: new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.8, 0.6) }),
      tip: new T.SphereGeometry(0.012, 8, 6),
      halo: new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.8 }),
    };
  }
  const candle = new T.Group();
  const wax = new T.Mesh(candleParts.body, candleParts.wax); candle.add(wax);
  const flame = new T.Mesh(candleParts.tip, candleParts.fire); flame.scale.set(1, 1.8, 1); flame.position.y = 0.1; candle.add(flame);
  const glow = new T.Sprite(candleParts.halo); glow.scale.setScalar(0.45); glow.position.y = 0.1; candle.add(glow);
  candle.position.copy(at).add(V(0, 0.07, 0));
  attach(bone("hand_" + hold), candle);
  return { flame, glow };
}

// Load both characters once; every guest is a recoloured clone.
export async function cast() {
  const bases = { her: await character("her"), him: await character("him") };
  return function make(kind, colors = {}) {
    const g = SkeletonUtils.clone(bases[kind]);
    const seen = new Map();
    g.traverse((o) => {
      if (!o.isMesh || !o.material?.userData?.role) return;
      const role = o.material.userData.role;
      if (!colors[role]) return;
      if (!seen.has(o.material)) { const m = o.material.clone(); m.color.set(colors[role]); seen.set(o.material, m); }
      o.material = seen.get(o.material);
    });
    return g;
  };
}

export async function couple() {
  const make = await cast();
  const her = make("her"), him = make("him");
  poseLantern(her, "her"); poseLantern(him, "him");
  return { her, him };
}


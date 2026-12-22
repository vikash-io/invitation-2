import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export { T };
export const V = (...p) => new T.Vector3(...p),
  pi = Math.PI,
  tau = 2 * pi,
  s = Math.sin,
  c = Math.cos,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
let seed = 70;
export function rand() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
export const group = (p, x = 0, y = 0, z = 0) => {
  const o = new T.Group();
  o.position.set(x, y, z);
  p.add(o);
  return o;
};
const mats = new Map();
export function mat(color) {
  if (color.isMaterial) return color;
  if (!mats.has(color))
    mats.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.76,
        side: T.DoubleSide,
      }),
    );
  return mats.get(color);
}
export function put(g, geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat(m));
  g.add(o);
  o.position.set(x, y, z);
  return o;
}
export const low = new T.SphereGeometry(1, 6, 4),
  round = new T.SphereGeometry(1, 15, 10);
export function oval(g, m, x, y, z, a, b = a, d = a) {
  const o = put(g, Math.max(a, b, d) > 0.33 ? round : low, m, x, y, z);
  o.scale.set(a, b, d);
  return o;
}
export function tube(g, m, r, pts, n = 12) {
  const path = new T.CatmullRomCurve3(pts.map((p) => V(...p)));
  return put(g, new T.TubeGeometry(path, n, r, 6, false), m);
}
export const up = V(0, 1, 0);
export function bone(o, a, b, extra = 0) {
  const d = b.clone().sub(a);
  o.position.copy(a).lerp(b, 0.5);
  o.scale.y = d.length() + extra;
  o.quaternion.setFromUnitVectors(up, d.normalize());
}
export function pole(g, m, r, a, b, top = r) {
  const o = put(g, new T.CylinderGeometry(top, r, 1, 10), m);
  bone(o, V(...a), V(...b));
  return o;
}
export function lathe(g, m, rows, seg = 36, folds = 0) {
  const pts = [],
    uv = [],
    idx = [];
  rows.forEach(([y, w, d = w, off = 0, wave = 0], j) => {
    for (let i = 0; i <= seg; i++) {
      const a = (i * tau) / seg,
        f =
          1 +
          wave * (s(folds * a + 0.15 * y) + 0.32 * s(2 * folds * a + 0.45 * y));
      pts.push(-s(a) * w * f, y, -c(a) * d * f + off);
      uv.push(i / seg, (y - rows[0][0]) / (rows.at(-1)[0] - rows[0][0]));
      if (i && j) {
        let k = j * (seg + 1) + i;
        idx.push(k - seg - 2, k - seg - 1, k, k - seg - 2, k, k - 1);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return put(g, geo, m);
}
export const gold = new T.MeshStandardMaterial({
  color: 0xffc356,
  metalness: 0.37,
  roughness: 0.34,
  side: T.DoubleSide,
});
export const black = 0x190f14,
  pearl = 0xffecc6;
// Static pieces share a buffer in the local pose of each articulated part.
const staticColor = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.69,
  side: T.DoubleSide,
});
export function fuse(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    batches = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geom = o.geometry.index
      ? o.geometry.toNonIndexed()
      : o.geometry.clone();
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    geom.deleteAttribute("uv");
    const key = o.material === gold ? gold : staticColor;
    if (key === staticColor) {
      const rgb = new Float32Array(geom.attributes.position.count * 3);
      for (let j = 0; j < rgb.length; j += 3) o.material.color.toArray(rgb, j);
      geom.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    }
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(geom);
  });
  g.clear();
  for (const [m, gs] of batches) put(g, mergeGeometries(gs), m);
}
export function fabric(color, bridal = false, pattern = true) {
  const b = document.createElement("canvas");
  b.width = 1024;
  b.height = 1024;
  const ctx = b.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.strokeStyle = ctx.fillStyle = bridal ? "#ffcd76" : "#cb9749";
  ctx.globalAlpha = bridal ? 0.92 : 0.61;
  const flower = (x, y, r) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = r * 0.1;
    for (let j = 0; j < 8; j++) {
      ctx.rotate(pi / 4);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.56, r * 0.14, r * 0.46, 0, 0, tau);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.19, 0, tau);
    ctx.fill();
    ctx.restore();
  };
  for (let y = 0; y < 1024; y += 64)
    for (let x = 0; x < 1024; x += 64)
      flower(x + 32 * ((y / 64) % 2), y, pattern ? 11 : 5);
  if (pattern)
    for (const [y, sz] of [
      [0, 1],
      [1024, -1],
    ]) {
      ctx.save();
      ctx.translate(0, y);
      ctx.scale(1, sz);
      for (let j of [1, 6, 10, 39, 46, 53, 56])
        ctx.fillRect(0, j, 1024, j === 6 ? 4 : 2);
      for (let k = 0; k < 32; k++) {
        flower(k * 32, 25, 14);
        if (bridal) {
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(k * 32, 57, 16, 0, pi);
          ctx.stroke();
          flower(k * 32, 84, 9);
        }
      }
      ctx.restore();
    }
  // Brocade lattice, scallops and stitched vines drawn at texture resolution.
  if (pattern) {
    ctx.globalAlpha = bridal ? 0.62 : 0.45;
    ctx.strokeStyle = bridal ? "#f7b44c" : "#b6894f";
    ctx.lineWidth = 1.35;
    for (let y = 0; y < 1024; y += 128)
      for (let x = 0; x < 1024; x += 64) {
        const a = x + ((y / 128) % 2) * 32;
        ctx.beginPath();
        ctx.moveTo(a, y - 48);
        for (let side of [-1, 1]) {
          ctx.moveTo(a, y - 48);
          ctx.bezierCurveTo(
            a + side * 28,
            y - 32,
            a + side * 32,
            y + 20,
            a,
            y + 48,
          );
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(a, y, 17, 0, tau);
        ctx.stroke();
      }
    if (bridal) {
      for (let y of [900, 945, 991]) {
        for (let x = 0; x < 1024; x += 32) {
          ctx.beginPath();
          ctx.arc(x, y, 16, pi, 2 * pi);
          ctx.stroke();
          flower(x, y - 10, 9);
        }
      }
      for (let y of [870, 880, 914, 921, 953, 965]) {
        ctx.fillRect(0, y, 1024, 3);
      }
    }
  }
  const map = new T.CanvasTexture(b);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  map.wrapS = T.RepeatWrapping;
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.68,
    side: T.DoubleSide,
  });
}

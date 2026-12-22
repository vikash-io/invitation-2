import * as T from "three";

// Both builders place the castle on an island whose top sits at y = 7 (local),
// and report lit windows as { p, ry, w, h } so the page can light them the same way.

const BASE = 10.5;

// ---------------------------------------------------------------- textures
function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
export function stoneTexture(rand) {
  return canvas(512, 512, (x, w, h) => {
    x.fillStyle = "#1a1c2c"; x.fillRect(0, 0, w, h);
    const row = 32;
    for (let y = 0; y < h; y += row) {
      let cx = (y / row) % 2 ? -30 : 0;
      while (cx < w) {
        const bw = 44 + rand() * 46;
        const shade = 46 + rand() * 22;
        x.fillStyle = `rgb(${shade * 0.86},${shade * 0.9},${shade * 1.22})`;
        x.fillRect(cx + 2, y + 2, bw - 3, row - 3);
        // weathering along the top edge of each block
        x.fillStyle = "rgba(255,255,255,0.05)";
        x.fillRect(cx + 2, y + 2, bw - 3, 3);
        cx += bw;
      }
    }
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = `rgba(${rand() > 0.5 ? "255,255,255" : "0,0,0"},${rand() * 0.07})`;
      x.fillRect(rand() * w, rand() * h, 2, 2);
    }
  });
}
export function roofTexture(rand) {
  return canvas(256, 256, (x, w, h) => {
    x.fillStyle = "#0d0e1c"; x.fillRect(0, 0, w, h);
    const s = 16;
    for (let y = 0; y < h + s; y += s * 0.75) {
      const off = (Math.round(y / (s * 0.75)) % 2) * (s / 2);
      for (let cx = -s; cx < w + s; cx += s) {
        const g = 30 + rand() * 18;
        x.fillStyle = `rgb(${g * 0.8},${g * 0.85},${g * 1.35})`;
        x.beginPath();
        x.arc(cx + off, y, s / 2, 0, Math.PI);
        x.fill();
        x.strokeStyle = "rgba(0,0,0,0.5)";
        x.stroke();
      }
    }
  });
}

// ---------------------------------------------------------------- option 1: built in code
export function codeCastle(rand, { doors = false } = {}) {
  const group = new T.Group();
  const windows = [];
  const flags = [];
  const stoneMap = stoneTexture(rand), roofMap = roofTexture(rand);
  const mats = new Map();
  // One material per texture scale, so blocks keep roughly the same size everywhere.
  function stone(u, v) {
    const key = "s" + u.toFixed(1) + v.toFixed(1);
    if (!mats.has(key)) {
      const map = stoneMap.clone(); map.needsUpdate = true; map.repeat.set(u, v);
      mats.set(key, new T.MeshStandardMaterial({ map, roughness: 0.95, side: T.DoubleSide }));
    }
    return mats.get(key);
  }
  function slate(u, v) {
    const key = "r" + u.toFixed(1) + v.toFixed(1);
    if (!mats.has(key)) {
      const map = roofMap.clone(); map.needsUpdate = true; map.repeat.set(u, v);
      mats.set(key, new T.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0.15, side: T.DoubleSide }));
    }
    return mats.get(key);
  }
  const gold = new T.MeshStandardMaterial({ color: 0xc89a4a, metalness: 0.9, roughness: 0.35 });
  const banner = new T.MeshStandardMaterial({ color: 0x7a1420, roughness: 0.8, side: T.DoubleSide, emissive: 0x1a0306 });

  // A concave, flared cone: the classic fairytale spire.
  function spire(r, h) {
    const pts = [new T.Vector2(r * 1.32, -0.25), new T.Vector2(r * 1.26, 0)];
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      pts.push(new T.Vector2(r * 1.22 * Math.pow(1 - t, 1.7), h * t));
    }
    const g = new T.LatheGeometry(pts, 28);
    const m = new T.Mesh(g, slate(Math.max(2, r * 2.4), h / 1.4));
    return m;
  }
  function finial(y, scale = 1) {
    const f = new T.Group();
    const rod = new T.Mesh(new T.CylinderGeometry(0.035 * scale, 0.07 * scale, 2.2 * scale, 6), gold);
    rod.position.y = y + 1.1 * scale;
    const ball = new T.Mesh(new T.SphereGeometry(0.17 * scale, 12, 8), gold);
    ball.position.y = y + 0.75 * scale;
    f.add(rod, ball);
    return f;
  }
  function flag(y, size) {
    const g = new T.PlaneGeometry(size * 1.7, size, 10, 1);
    g.translate(size * 0.85, 0, 0);
    const m = new T.Mesh(g, banner);
    m.position.y = y;
    flags.push({ mesh: m, base: g.attributes.position.array.slice(), phase: rand() * 6 });
    return m;
  }
  function crenels(r, y, group) {
    const n = Math.max(8, Math.round((Math.PI * 2 * r) / 0.95));
    for (let i = 0; i < n; i += 2) {
      const a = (i / n) * Math.PI * 2;
      const c = new T.Mesh(new T.BoxGeometry(0.62, 0.75, 0.55), stone(0.3, 0.3));
      c.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      c.rotation.y = a;
      group.add(c);
    }
  }
  function archWindows(x, z, r, y0, rows, groupY, facing = 0.75) {
    for (let k = 0; k < rows; k++)
      for (const a of [-facing, 0, facing]) if (rand() > 0.3)
        windows.push({ p: new T.Vector3(x + Math.sin(a) * (r + 0.04), groupY + y0 + k * 3.3, z + Math.cos(a) * (r + 0.04)), ry: a, w: 0.55, h: 1.05 });
  }
  // A round tower with string courses, a corbelled gallery and a spire (or battlements).
  function tower(x, z, r, h, roofH, { battlement = false, flagged = false, base = BASE } = {}) {
    const t = new T.Group();
    const body = new T.Mesh(new T.CylinderGeometry(r, r * 1.07, h, 32, 1, true), stone((Math.PI * 2 * r) / 5, h / 5));
    body.position.y = h / 2; t.add(body);
    for (let y = 5.5; y < h - 2; y += 5.5) {
      const band = new T.Mesh(new T.CylinderGeometry(r * 1.035, r * 1.035, 0.22, 32), stone(2, 0.1));
      band.position.y = y; t.add(band);
    }
    const corbel = new T.Mesh(new T.CylinderGeometry(r * 1.2, r, 1.1, 32), stone((Math.PI * 2 * r) / 5, 0.25));
    corbel.position.y = h + 0.55; t.add(corbel);
    if (battlement) {
      crenels(r * 1.12, h + 1.45, t);
      const cap = spire(r * 0.6, roofH * 0.6); cap.position.y = h + 1.1; t.add(cap);
      t.add(finial(h + 1.1 + roofH * 0.6, 0.7));
    } else {
      const roof = spire(r, roofH); roof.position.y = h + 1.1; t.add(roof);
      t.add(finial(h + 1.1 + roofH, r / 2));
      if (flagged) t.add(flag(h + 1.1 + roofH + 1.8 * (r / 2), 1.1 * (r / 2)));
    }
    archWindows(x, z, r, 3, Math.floor((h - 3) / 3.3), base);
    t.position.set(x, base, z);
    group.add(t);
    return t;
  }
  // A small corner turret that hangs off a wall, on a pointed corbel.
  function bartizan(x, y, z, r, h) {
    const b = new T.Group();
    const under = new T.Mesh(new T.ConeGeometry(r, r * 2.2, 20), stone(1, 0.4));
    under.rotation.x = Math.PI; under.position.y = -r * 1.1; b.add(under);
    const body = new T.Mesh(new T.CylinderGeometry(r, r, h, 20, 1, true), stone(1, h / 5));
    body.position.y = h / 2; b.add(body);
    const roof = spire(r, h * 1.5); roof.position.y = h; b.add(roof);
    b.add(finial(h + h * 1.5, 0.45));
    windows.push({ p: new T.Vector3(x, y + h * 0.5, z + r + 0.03), ry: 0, w: 0.38, h: 0.7 });
    b.position.set(x, y, z);
    group.add(b);
  }
  function hall(x, z, w, h, d) {
    const body = new T.Mesh(new T.BoxGeometry(w, h, d), stone(w / 5, h / 5));
    body.position.set(x, BASE + h / 2, z); group.add(body);
    // Steep gabled roof.
    const tri = new T.Shape();
    tri.moveTo(-w / 2 - 0.5, 0); tri.lineTo(0, h * 0.75); tri.lineTo(w / 2 + 0.5, 0); tri.closePath();
    const roof = new T.Mesh(new T.ExtrudeGeometry(tri, { depth: d + 0.8, bevelEnabled: false }), slate(w / 2.4, w / 2.4));
    roof.position.set(x, BASE + h, z - d / 2 - 0.4); group.add(roof);
    for (let k = 0; k < Math.floor(h / 3.4); k++)
      for (let i = -1; i <= 1; i++) if (rand() > 0.25)
        windows.push({ p: new T.Vector3(x + i * (w / 3.4), BASE + 3 + k * 3.4, z + d / 2 + 0.04), ry: 0, w: 0.7, h: 1.4 });
    // A great rose window over the door.
    windows.push({ p: new T.Vector3(x, BASE + h - 2.6, z + d / 2 + 0.05), ry: 0, w: 1.6, h: 1.6, round: true, dim: true });
    return body;
  }
  function curtain(x1, z1, x2, z2, h) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const w = new T.Mesh(new T.BoxGeometry(len, h, 1.6), stone(len / 5, h / 5));
    w.position.set((x1 + x2) / 2, BASE + h / 2, (z1 + z2) / 2);
    w.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    group.add(w);
    const teeth = Math.floor(len / 1.1);
    for (let i = 0; i < teeth; i += 2) {
      const c = new T.Mesh(new T.BoxGeometry(0.66, 0.8, 1.7), stone(0.3, 0.3));
      const f = (i + 0.5) / teeth;
      c.position.set(x1 + (x2 - x1) * f, BASE + h + 0.4, z1 + (z2 - z1) * f);
      c.rotation.y = w.rotation.y; group.add(c);
    }
  }

  // Layout: a tall central keep, a great hall in front, towers stepping down to the water.
  hall(0, 1, 10, 13, 7);
  tower(0, -4.5, 2.4, 33, 13, { flagged: true });
  tower(-5.8, -1.5, 1.9, 24, 10, { flagged: true });
  tower(5.8, -1.5, 1.9, 26, 10.5, { flagged: true });
  tower(-9.5, 3.5, 2.5, 15, 8);
  tower(9.5, 3.5, 2.5, 16, 8.5);
  tower(-3.2, -9, 1.6, 20, 8);
  tower(3.4, -9.5, 1.5, 22, 8.5);
  tower(-14, 8.5, 1.9, 9, 0, { battlement: true });
  tower(14, 8.5, 1.9, 10, 0, { battlement: true });
  bartizan(-5.2, BASE + 11.5, 4.6, 0.75, 2.2);
  bartizan(5.2, BASE + 11.5, 4.6, 0.75, 2.2);
  curtain(-14, 8.5, -9.5, 3.5, 6);
  curtain(9.5, 3.5, 14, 8.5, 6);
  curtain(-9.5, 3.5, -5, 3.5, 8);
  curtain(5, 3.5, 9.5, 3.5, 8);
  curtain(-14, 8.5, 14, 8.5, 4.5);
  // A gatehouse arch in the front wall.
  let gate = null;
  if (!doors) windows.push({ p: new T.Vector3(0, BASE + 1.7, 9.32), ry: 0, w: 2.2, h: 3.2 });
  else {
    // A grand double door. Light waits behind it; the leaves swing out toward the guest.
    const oak = new T.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.8 });
    const ironM = new T.MeshStandardMaterial({ color: 0x1c1a20, metalness: 0.8, roughness: 0.4 });
    const glowTex = (() => {
      const c = document.createElement("canvas"); c.width = 64; c.height = 96;
      const x = c.getContext("2d"), g = x.createRadialGradient(32, 60, 4, 32, 60, 70);
      g.addColorStop(0, "#fff1cf"); g.addColorStop(0.45, "#f2a85a"); g.addColorStop(1, "#5a2a12");
      x.fillStyle = g; x.fillRect(0, 0, 64, 96);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    })();
    const light = new T.Mesh(new T.PlaneGeometry(2.7, 3.7), new T.MeshBasicMaterial({ map: glowTex, color: new T.Color(1.25, 1.1, 1) }));
    light.position.set(0, BASE + 1.85, 9.33); group.add(light);
    const arch = new T.Mesh(new T.TorusGeometry(1.55, 0.22, 10, 28, Math.PI), stone(1, 0.3));
    arch.position.set(0, BASE + 3.7, 9.45); group.add(arch);
    for (const sx of [-1, 1]) {
      const jamb = new T.Mesh(new T.BoxGeometry(0.44, 3.7, 0.5), stone(0.2, 0.8));
      jamb.position.set(sx * 1.55, BASE + 1.85, 9.45); group.add(jamb);
    }
    const leaves = [];
    for (const sx of [-1, 1]) {
      const pivot = new T.Group();
      pivot.position.set(sx * 1.35, BASE, 9.42);
      const leaf = new T.Mesh(new T.BoxGeometry(1.35, 3.7, 0.12), oak);
      leaf.position.set(-sx * 0.675, 1.85, 0); pivot.add(leaf);
      for (const y of [0.7, 1.85, 3.0]) {
        const band = new T.Mesh(new T.BoxGeometry(1.2, 0.08, 0.04), ironM);
        band.position.set(-sx * 0.65, y, 0.08); pivot.add(band);
      }
      const ring = new T.Mesh(new T.TorusGeometry(0.09, 0.015, 8, 20), ironM);
      ring.position.set(-sx * 1.18, 1.7, 0.09); pivot.add(ring);
      group.add(pivot); leaves.push({ pivot, sx });
    }
    gate = { open(a) { for (const { pivot, sx } of leaves) pivot.rotation.y = sx * a * 1.75; }, light };
  }

  // ---- a grand base: rock, a raised stone platform, a stair to the water and a dock
  const lamps = [];
  // Iron lamp posts with a caged lantern: glass, a flickering flame and a small halo.
  const iron = new T.MeshStandardMaterial({ color: 0x15131a, roughness: 0.6, metalness: 0.7 });
  const glass = new T.MeshBasicMaterial({ color: new T.Color(1.4, 0.8, 0.32), transparent: true, opacity: 0.55 });
  const fireM = new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.8, 0.6) });
  const haloMap = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,226,170,1)"); g.addColorStop(0.25, "rgba(255,170,80,.4)"); g.addColorStop(1, "rgba(255,120,40,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  const flames = [];
  function lamp(p, ground) {
    const post = new T.Mesh(new T.CylinderGeometry(0.045, 0.07, p.y - 0.2 - ground, 8), iron);
    post.position.set(p.x, ground + (p.y - 0.2 - ground) / 2, p.z); group.add(post);
    const plate = new T.Mesh(new T.BoxGeometry(0.24, 0.04, 0.24), iron);
    plate.position.set(p.x, p.y - 0.2, p.z); group.add(plate);
    const pane = new T.Mesh(new T.BoxGeometry(0.17, 0.3, 0.17), glass);
    pane.position.set(p.x, p.y - 0.03, p.z); group.add(pane);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const bar = new T.Mesh(new T.BoxGeometry(0.025, 0.34, 0.025), iron);
      bar.position.set(p.x + dx * 0.095, p.y - 0.03, p.z + dz * 0.095); group.add(bar);
    }
    const roof = new T.Mesh(new T.ConeGeometry(0.17, 0.2, 4), iron);
    roof.rotation.y = Math.PI / 4; roof.position.set(p.x, p.y + 0.24, p.z); group.add(roof);
    const flame = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), fireM);
    flame.position.set(p.x, p.y - 0.06, p.z); group.add(flame);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: haloMap, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.8 }));
    halo.scale.setScalar(1.1); halo.position.copy(flame.position); group.add(halo);
    flames.push({ flame, halo, phase: rand() * 30, rate: 7 + rand() * 6 });
  }
  const wood = new T.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.9, side: T.DoubleSide });
  { // tiered rock, wide at the waterline
    const g = new T.CylinderGeometry(27, 38, 9, 48, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
      const n = Math.sin(x * 0.45) * Math.cos(z * 0.38) * 1.6 + Math.sin(x * 1.3 + z * 0.7) * 0.7;
      p.setXYZ(i, x + n * 0.6, y + (y > 0 ? n * 0.5 : 0), z + n * 0.6);
    }
    g.computeVertexNormals();
    const rock = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x201b2b, roughness: 1, flatShading: true, side: T.DoubleSide }));
    rock.position.y = 2.6;
    group.add(rock);
  }
  // The platform the castle stands on: battered stone walls with buttresses.
  const R = 21, H = 4.2, top = BASE;
  const plinth = new T.Mesh(new T.CylinderGeometry(R, R * 1.06, H, 64, 1, true), stone((Math.PI * 2 * R) / 5, H / 5));
  plinth.position.y = top - H / 2; group.add(plinth);
  const cap = new T.Mesh(new T.CylinderGeometry(R + 0.5, R + 0.5, 0.5, 64), stone((Math.PI * 2 * R) / 5, 0.1));
  cap.position.y = top - 0.1; group.add(cap);
  const floor = new T.Mesh(new T.CircleGeometry(R, 64), stone(8, 8));
  floor.rotation.x = -Math.PI / 2; floor.position.y = top + 0.02; group.add(floor);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    if (Math.abs(Math.sin(a / 2 - 0)) < 0.12) continue; // leave the front open for the stair
    const b = new T.Mesh(new T.BoxGeometry(1.3, H, 1.6), stone(0.3, 1));
    b.position.set(Math.sin(a) * (R + 0.5), top - H / 2, Math.cos(a) * (R + 0.5));
    b.rotation.y = a; group.add(b);
    // lanterns on posts around the terrace edge
    lamp(new T.Vector3(Math.sin(a + 0.16) * (R - 0.3), top + 1.4, Math.cos(a + 0.16) * (R - 0.3)), top);
  }
  // A wide stair from the gate down to the dock.
  const steps = 16, run = 0.9, rise = (top - 1.2) / steps;
  for (let i = 0; i < steps; i++) {
    const st = new T.Mesh(new T.BoxGeometry(6.5, rise, run + 0.05), stone(1.2, 0.2));
    st.position.set(0, top - rise * (i + 0.5), R + 0.3 + i * run);
    group.add(st);
  }
  for (const sx of [-1, 1]) {
    const wall = new T.Mesh(new T.BoxGeometry(0.6, 1.4, steps * run), stone(0.2, 3));
    wall.position.set(sx * 3.5, top * 0.55, R + 0.3 + (steps * run) / 2);
    wall.rotation.x = Math.atan2(top - 1.2, steps * run);
    group.add(wall);
    lamp(new T.Vector3(sx * 3.5, top + 1.3, R + 0.4), top);
    lamp(new T.Vector3(sx * 3.5, 2.6, R + steps * run), 1.2);
  }
  // The dock: a wooden jetty reaching out onto the lake.
  const dockZ = R + steps * run + 0.5;
  const deck = new T.Mesh(new T.BoxGeometry(4, 0.3, 12), wood);
  deck.position.set(0, 1.05, dockZ + 6); group.add(deck);
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.14, 0.16, 2.6, 8), wood);
    post.position.set(sx * 1.85, 0.4, dockZ + 1 + i * 3.6); group.add(post);
  }
  lamp(new T.Vector3(-1.85, 2.5, dockZ + 11.6), 1.2);
  lamp(new T.Vector3(1.85, 2.5, dockZ + 11.6), 1.2);
  return {
    group, windows, lamps, gate,
    update(t) {
      for (const f of flames) {
        const k = 0.8 + 0.12 * Math.sin(t * f.rate + f.phase) + 0.08 * Math.sin(t * f.rate * 2.3 + f.phase * 2);
        f.flame.scale.set(1, 1.2 + 0.4 * k, 1);
        f.halo.material.opacity = 0.55 + 0.35 * k;
        f.halo.scale.setScalar(0.95 + 0.25 * k);
      }
      for (const f of flags) {
        const p = f.mesh.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = f.base[i * 3];
          p.array[i * 3 + 2] = Math.sin(x * 2.2 - t * 3.2 + f.phase) * 0.18 * x;
        }
        p.needsUpdate = true;
      }
    },
  };
}

import {
  measure,
  handFrame,
  clasp,
  guestArm,
  guestPhrase,
  stepTarget,
} from "./choreography.js";
import { T, V, group, pi, tau, s, c, clamp } from "./forms.js";
import { paint } from "./palette.js";
import { complexion } from "./heads.js";
import { adorn, guestColour } from "./couture.js";
const delta = (a, b) => a.clone().sub(b),
  unit = (a, b) => delta(a, b).normalize();
const rotate = (x, y, z) =>
  new T.Quaternion().setFromEuler(new T.Euler(x, y, z, "YXZ"));

// Packed rest positions, vertex albedo, garment slot, bone indices, weights and UV.
async function load(name) {
  const res = await fetch("/themes/glow/" + name + ".bin");
  if (!res.ok) throw Error("Missing model " + name);
  const buf = await res.arrayBuffer(),
    view = new DataView(buf),
    offset = 4 + view.getUint32(0, true);
  const { n, j } = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buf, 4, offset - 4)),
  );
  const geo = new T.BufferGeometry(),
    p = [],
    rgb = [],
    kind = [],
    indices = [],
    w = [],
    uv = [],
    tri = [];
  for (let i = 0; i < n; i++) {
    const a = offset + 22 * i;
    for (let k = 0; k < 3; k++) p.push(view.getInt16(a + k * 2, true) / 1600);
    const tint = new T.Color().fromArray(new Uint8Array(buf, a + 6, 3));
    tint
      .multiplyScalar(1 / 255)
      .convertSRGBToLinear()
      .toArray(rgb, i * 3);
    kind.push(view.getUint8(a + 9));
    const wg = Array.from(new Uint8Array(buf, a + 14, 4)),
      sum = wg.reduce((v, u) => v + u, 0);
    if (!sum) throw Error("Unbound vertex " + i);
    indices.push(...new Uint8Array(buf, a + 10, 4));
    w.push(...wg.map((x) => x / sum));
    uv.push(
      view.getUint16(a + 18, true) / 65535,
      view.getUint16(a + 20, true) / 65535,
    );
  }
  for (let i = offset + 22 * n; i < buf.byteLength; i += 2)
    tri.push(view.getUint16(i, true));
  for (const [key, array, size] of [
    ["position", p, 3],
    ["color", rgb, 3],
    ["fabric", kind, 1],
    ["skinWeight", w, 4],
    ["uv", uv, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(array, size));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
  // Narrow the splayed rest pose across the knuckles and soften the curl.
  // Work in the coordinate frame of each hand so left and right mirror exactly.
  const position = geo.attributes.position;
  for (const side of [1, -1]) {
    const prefix = side > 0 ? "l-" : "r-",
      wrist = V(...j[prefix + "hand"]);
    const frame = handFrame(
      delta(V(...j[prefix + "finger-3-1"]), wrist),
      delta(V(...j[prefix + "finger-2-1"]), V(...j[prefix + "finger-5-1"])),
    );
    const inverse = frame.clone().invert();
    for (let i = 0; i < n; i++) {
      if (kind[i] !== 0 || indices[4 * i] !== (side === 1 ? 5 : 11)) continue;
      const p = V()
        .fromBufferAttribute(position, i)
        .sub(wrist)
        .applyQuaternion(inverse);
      const reach = clamp((p.y - 0.26) / 1.21),
        tip = clamp((p.y - 0.726) / 0.782);
      p.x *= 1 - 0.295 * reach;
      p.z *= 1 - 0.58 * tip * tip;
      p.y += 0.054 * tip;
      p.applyQuaternion(frame).add(wrist);
      position.setXYZ(i, p.x, p.y, p.z);
    }
  }
  // Retain the collar and neck. The scanned jaw overlaps the tapered neck.
  const eyeY = j["l-eye"][1],
    eyeZ = j["l-eye"][2] - 0.632;
  const cropped = [];
  for (let i = 0; i < tri.length; i += 3) {
    const face = tri.slice(i, i + 3);
    if (face.some((k) => kind[k] === 0 && p[3 * k + 1] > eyeY - 0.625))
      continue;
    cropped.push(...face);
  }
  for (let k = 0; k < n; k++) {
    const y = p[3 * k + 1] - eyeY;
    if (kind[k] || y < -1.32 || Math.abs(p[3 * k]) > 1.18) continue;
    const q = clamp((y + 1.32) / 0.52);
    const z = p[3 * k + 2] - eyeZ;
    position.setXYZ(
      k,
      p[3 * k] * (1 - 0.3 * q),
      p[3 * k + 1],
      eyeZ + Math.min(z, 0.31 - 0.18 * q) * (1 - 0.22 * q),
    );
  }
  geo.setIndex(cropped);
  geo.computeVertexNormals();
  for (const key in j) j[key] = V(...j[key]);
  return { geo, j, detail: softenHands(geo.clone()) };
}
// One local subdivision pass rounds the fingertips for close-ups. The
// transition to the forearm stays exactly on the original weighted edges.
function softenHands(geo) {
  const attrs = geo.attributes,
    base = attrs.position.count;
  const faces = geo.index.array;
  const hand = (i) =>
    attrs.fabric.getX(i) === 0 &&
    [5, 11].includes(attrs.skinIndex.getX(i)) &&
    attrs.skinWeight.getX(i) > 0.999;
  const edges = new Map(),
    links = new Map(),
    boundary = new Set(),
    out = [];
  const key = (a, b) => Math.min(a, b) * base + Math.max(a, b);
  function mid(a, b, opposite) {
    let edge = edges.get(key(a, b));
    if (!edge) {
      edge = { a, b, index: base + edges.size, across: [] };
      edges.set(key(a, b), edge);
      if (!links.has(a)) links.set(a, new Set());
      if (!links.has(b)) links.set(b, new Set());
      links.get(a).add(b);
      links.get(b).add(a);
    }
    edge.across.push(opposite);
    return edge.index;
  }
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i],
      b = faces[i + 1],
      c = faces[i + 2];
    if (!hand(a) || !hand(b) || !hand(c)) {
      out.push(a, b, c);
      continue;
    }
    const x = mid(a, b, c),
      y = mid(b, c, a),
      z = mid(c, a, b);
    out.push(a, x, z, b, y, x, c, z, y, x, y, z);
  }
  for (const e of edges.values())
    if (e.across.length !== 2) {
      boundary.add(e.a);
      boundary.add(e.b);
    }
  for (const [name, src] of Object.entries(attrs)) {
    const n = src.itemSize,
      raw = src.array,
      dst = new raw.constructor((base + edges.size) * n);
    dst.set(raw);
    for (const { a, b, index, across } of edges.values()) {
      for (let d = 0; d < n; d++) {
        const ab = (raw[n * a + d] + raw[n * b + d]) * 0.5;
        let v = name === "skinIndex" ? raw[n * a + d] : ab;
        if (name === "position" && across.length === 2)
          v =
            0.75 * ab +
            0.125 * (raw[n * across[0] + d] + raw[n * across[1] + d]);
        dst[n * index + d] = v;
      }
    }
    if (name === "position")
      for (const [i, neighbors] of links) {
        if (boundary.has(i)) continue;
        for (let d = 0; d < 3; d++) {
          let mean = 0;
          for (const j of neighbors) mean += raw[3 * j + d] / neighbors.size;
          dst[3 * i + d] = 0.725 * raw[3 * i + d] + 0.275 * mean;
        }
      }
    geo.setAttribute(name, new T.BufferAttribute(dst, n));
  }
  geo.setIndex(out);
  geo.computeVertexNormals();
  return geo;
}
const models = await Promise.all(["groom", "bride"].map(load));
function surface(f, lead, style) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.64,
  });
  const cloth = { value: new T.Color() },
    skin = { value: complexion(lead, f, style) };
  paint((p) =>
    cloth.value.set(lead ? (f ? p.silk : p.suit) : guestColour(p, style)),
  );
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      cloth,
      skin,
      bride: { value: +f },
      tailored: { value: +(lead && !f) },
    });
    const common = "varying vec3 rest;varying float slot;\n";
    sh.vertexShader =
      common +
      "attribute float fabric;uniform float bride;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 rest=position;slot=fabric;
`,
      );
    sh.fragmentShader =
      common +
      "uniform vec3 cloth,skin;uniform float bride,tailored;\n" +
      sh.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 if(slot>.5){
 vec2 q=vec2(atan(rest.x,rest.z-.17)*1.64,rest.y)*vec2(3.3,3.15);
 float weave=sin(18.*rest.x+22.*rest.z+cos(11.*rest.y))*.047+.026*sin(rest.y*32.);
 vec2 bud=fract(q)-.5;
 float florets=(1.-smoothstep(.026,.064,abs(length(bud)-.108-.048*cos(6.*atan(bud.y,bud.x)))))*(1.-smoothstep(.12,.32,fwidth(q.y)));
 float gleam=.028+.27*florets;
 float seam=sin(24.*rest.y+3.7*rest.x+1.3*sin(rest.z*5.));
 float crease=pow(abs(seam),6.)*smoothstep(1.6,2.25,abs(rest.x));
 float grain=fract(sin(dot(floor(rest*76.),vec3(13.2,58.4,88.1)))*17844.);
 vec3 threads=mix(cloth,vec3(1.,.65,.27),gleam)*(.97+weave-.112*crease+.06*grain);
 if(tailored>.5){
   // Small staggered zari motifs follow the original fabric, including the sleeves.
   vec2 cell=vec2(atan(rest.x,rest.z-.17)*9.6,rest.y*2.72);
   if(abs(rest.x)>1.91)cell=vec2(abs(rest.x)*2.9+(14.-rest.y)*1.51,rest.z*3.04);
   cell.x+=.5*mod(floor(cell.y),2.);
   vec2 d=fract(cell)-.5;
   float r=length(d*vec2(1.18,.83));
   float edge=fwidth(r)*.45;
   float vine=1.-smoothstep(.026,.065+edge,abs(r-.158-.05*cos(4.*atan(d.y,d.x))));
   float dotting=1.-smoothstep(.035,.08+edge,r);
   float embroidery=(vine*.34+dotting*.59)*(1.-smoothstep(.18,.45,max(fwidth(cell.y),fwidth(cell.x))));
   threads=mix(cloth,vec3(.754,.428,.119),embroidery)*(.953+weave*.41-.083*crease+.058*grain);
 }
 diffuseColor.rgb=slot>2.5?vec3(.084,.046,.029):slot>1.5?mix(cloth,vec3(.68,.58,.44),.46):threads;
 if(bride>.5){
 float sleeve=length(vec2(abs(rest.x)-1.529,rest.y-12.56));
 if(abs(rest.x)>2.07 && (rest.y>10.2 || abs(rest.x)>2.85) && sleeve>1.29)diffuseColor.rgb=sleeve<1.42?vec3(.93,.55,.18):skin;
 if(abs(rest.x)<.92 && rest.y>13.19)diffuseColor.rgb=skin;
 }
 }else {
 float detail=dot(diffuseColor.rgb,vec3(.299,.587,.114));
 diffuseColor.rgb=skin*clamp(.779+detail*.872,.78,1.11);
 }`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 float key=clamp(dot(normal,normalize(vec3(.24,.53,.78))),0.,1.);
 float wrap=clamp(dot(normal,normalize(vec3(-.42,.5,.51)))*.5+.5,0.,1.);
 if(slot<.5){
 outgoingLight+=diffuseColor.rgb*vec3(.32,.28,.265)*(.26+.45*key+.29*wrap);
 outgoingLight+=vec3(.57,.19,.074)*pow(edge,3.2)*(.035+diffuseColor.r*.69);
 outgoingLight+=vec3(.024,.017,.012)*pow(key,23.)*smoothstep(.068,.22,diffuseColor.r);
 }else outgoingLight+=diffuseColor.rgb*(.088+.09*key)+vec3(.13,.079,.042)*pow(edge,3.);
 #include <opaque_fragment>`,
        );
  };
  return m;
}
function actor(parent, f, lead, style, scale) {
  const root = group(parent),
    { geo: body, detail, j } = models[+f],
    geo = lead ? detail : body,
    rig = group(root);
  rig.scale.set(
    scale * (lead ? 1 : 1 + 0.091 * s(style * 1.77)),
    scale,
    scale * (lead ? 1 : 1 + 0.059 * c(style * 1.92)),
  );
  const parts = [
    "pelvis",
    "spine-1",
    "head",
    ...["l-", "r-"].flatMap((prefix) =>
      ["shoulder", "elbow", "hand", "upper-leg", "knee", "ankle"].map(
        (k) => prefix + k,
      ),
    ),
  ];
  const b = parts.map((k, i) => {
    const bone = new T.Bone();
    bone.position.copy(i === 1 ? j.pelvis : j[k]);
    return bone;
  });
  const face = { value: new T.Vector2() };
  const mesh = new T.SkinnedMesh(geo, surface(f, lead, style));
  mesh.add(...b);
  mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(b));
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = lead;
  rig.add(mesh);
  const fabric = adorn({ b, j, lead, style, f, rig, face });
  // Each limb solves against a wrist or ankle target in the dancer's local frame.
  function limb(i, names, prefix, anchor, target, guide, twist = 0) {
    const [a, e, h] = names.map((key) => j[prefix + key]),
      A = anchor;
    const L = a.distanceTo(e),
      D = e.distanceTo(h),
      axis = unit(target, A),
      len = clamp(A.distanceTo(target), Math.abs(L - D) + 0.04, L + D - 0.013);
    const along = (L * L - D * D + len * len) / (2 * len);
    const E = A.clone()
      .addScaledVector(axis, along)
      .addScaledVector(
        guide.addScaledVector(axis, -axis.dot(guide)).normalize(),
        Math.sqrt(Math.max(0, L * L - along * along)),
      );
    const H = A.clone().addScaledVector(axis, len);
    function orient(index, start, end, from, to) {
      b[index].position.copy(start);
      b[index].quaternion.setFromUnitVectors(unit(to, from), unit(end, start));
    }
    orient(i, A, E, a, e);
    // Raise via a forward orientation. A single shortest arc is ambiguous
    // whenever the upper arm moves opposite its downward rest direction.
    if (twist !== null) {
      const intermediate = V(
        prefix === "l-" ? 0.24 : -0.24,
        0.04,
        1,
      ).normalize();
      b[i].quaternion
        .setFromUnitVectors(intermediate, unit(E, A))
        .multiply(
          new T.Quaternion().setFromUnitVectors(unit(e, a), intermediate),
        );
    }
    orient(i + 1, E, H, e, h);
    b[i + 2].position.copy(H);
    if (twist !== null) {
      const dir = unit(H, E);
      // Parallel transport the elbow frame into the forearm to avoid a wrist flip
      // when the hand rises above the shoulder during the spin.
      const normal = unit(e, a).cross(unit(h, e)).normalize();
      const desired = normal
        .clone()
        .applyQuaternion(b[i].quaternion)
        .projectOnPlane(dir)
        .normalize();
      const current = normal.clone().applyQuaternion(b[i + 1].quaternion);
      const roll = Math.atan2(
        dir.dot(current.clone().cross(desired)),
        current.dot(desired),
      );
      b[i + 1].quaternion.premultiply(
        new T.Quaternion().setFromAxisAngle(dir, roll + twist * 0.26),
      );
      b[i + 2].quaternion
        .setFromUnitVectors(unit(j[prefix + "finger-3-1"], h), dir)
        .premultiply(new T.Quaternion().setFromAxisAngle(dir, twist));
    }
  }

  const palms = ["l-", "r-"].map((prefix) =>
    handFrame(
      delta(j[prefix + "finger-3-1"], j[prefix + "hand"]),
      delta(j[prefix + "finger-2-1"], j[prefix + "finger-5-1"]),
    ).invert(),
  );
  const up = V(0, 1, 0);
  return {
    root,
    shoe(row) {
      const foot = b[row ? 14 : 8];
      return rig.localToWorld(
        V(0, -0.704, 0.22).applyQuaternion(foot.quaternion).add(foot.position),
      );
    },
    pose(t, m, hold, back) {
      const { spin, trail, lift, open, turn, arc, close } = m;
      const guest = lead ? null : guestPhrase(t, style, m);
      const phase = lead ? m.phase - (f ? 0.168 : 0) : guest.phase;
      const weight = lead
        ? (f ? 1 : -1) * m.sway * (1 - 0.81 * open)
        : guest.sway;
      const settle = lead
        ? 0.091 * (0.5 + 0.5 * m.beat)
        : (0.084 + guest.cheer * 0.08) * guest.bounce;
      const roll = lead
        ? 0.034 * (f ? 1 : -1) * s(phase - 0.67)
        : 0.063 * s(phase - 0.48);
      const shoulderYaw = lead
        ? (f ? -0.048 : 0.054) * s(phase - 0.49) - 0.035 * spin
        : 0.144 * s(phase - 0.53);
      const q = rotate(
        lead
          ? 0.063 + 0.018 * s(0.76 * t) + 0.031 * close - 0.062 * lift
          : 0.044 + 0.026 * c(phase * 2),
        shoulderYaw,
        roll,
      );
      const pelvis = j.pelvis
        .clone()
        .add(
          V(
            weight,
            -0.026 - settle,
            lead ? 0.049 * c(phase) + 0.055 * close : 0.139 * c(phase),
          ),
        );
      const hips = rotate(0, -0.54 * shoulderYaw, -roll * 0.31);
      const feet = [];
      for (const side of [1, -1]) {
        const prefix = side > 0 ? "l-" : "r-";
        let step;
        if (lead)
          step = stepTarget(
            f,
            side,
            j,
            scale,
            root.position,
            root.rotation.y,
            m,
          );
        else {
          const release = Math.max(0, -side * s(phase)) ** 4;
          const toe = release * (0.054 + 0.124 * guest.cheer);
          step = {
            target: V(
              side * (f ? 0.74 : 0.93),
              j[prefix + "ankle"].y + toe,
              side * 0.273 + 0.15 * release,
            ),
            roll: toe * 0.57,
            angle: 0.08 * side,
          };
        }
        const offset = delta(j[prefix + "upper-leg"], j.pelvis).applyQuaternion(
          hips,
        );
        const reach =
          j[prefix + "upper-leg"].distanceTo(j[prefix + "knee"]) +
          j[prefix + "knee"].distanceTo(j[prefix + "ankle"]) -
          0.018;
        const dx = pelvis.x + offset.x - step.target.x,
          dz = pelvis.z + offset.z - step.target.z;
        // Lower the hips when leaning away so the stance foot never stretches.
        pelvis.y = Math.min(
          pelvis.y,
          step.target.y -
            offset.y +
            Math.sqrt(Math.max(0, reach * reach - dx * dx - dz * dz)),
        );
        feet.push({ ...step, offset });
      }
      const fromHip = (p) => delta(p, j.pelvis).applyQuaternion(q).add(pelvis);
      b[0].position.copy(pelvis);
      b[0].quaternion.copy(hips);
      b[1].position.copy(pelvis);
      b[1].quaternion.copy(q);
      b[2].position.copy(fromHip(j.head));
      const glance = lead
        ? 0.032 * s(1.41 * t + 0.43 * style) + 0.023 * c(phase * 0.76)
        : guest.glance;
      const nod = lead
        ? 0.031 * s(t * 1.53 + style) + 0.014 * s(t * 2.63)
        : 0.044 * s(2 * phase - 0.76) + 0.023 * s(t * 4.1 + style);
      const pitch = lead
        ? (f ? -0.297 : 0.237) * (1 - 0.74 * lift) +
          nod +
          (f ? 0.043 : -0.028) * close
        : -0.039 + nod - 0.097 * guest.cheer;
      // The bride looks ahead into her turn and settles back on her partner.
      const yaw = lead
        ? (f ? -0.219 : 0.13) +
          glance +
          (f ? -0.47 * spin * c(pi * turn) : 0.094 * spin)
        : glance + shoulderYaw * 0.6;
      b[2].quaternion.copy(
        rotate(
          pitch,
          yaw,
          (lead ? (f ? -0.079 : 0.025) : 0) +
            0.52 * roll +
            0.027 * c(0.81 * phase),
        ),
      );
      if (lead) {
        const prefix = f ? "l-" : "r-";
        const a = j[prefix + "shoulder"],
          e = j[prefix + "elbow"],
          h = j[prefix + "hand"];
        const centre = rig
          .localToWorld(fromHip(a))
          .sub(clasp(f, m, V(0, 0, 0), arc).wrist);
        const radius = scale * (a.distanceTo(e) + e.distanceTo(h) - 0.073);
        m.contact.push({ centre, radius });
      }
      const finish = () => {
        for (const side of [1, -1]) {
          const prefix = side === 1 ? "l-" : "r-",
            i = side === 1 ? 3 : 9,
            row = side > 0 ? 0 : 1;
          const foot = feet[row];
          limb(
            i + 3,
            ["upper-leg", "knee", "ankle"],
            prefix,
            foot.offset.add(pelvis),
            foot.target,
            V(side * 0.16, 0, 1),
            null,
          );
          b[i + 5].quaternion.copy(rotate(foot.roll, foot.angle, 0));
          const A = fromHip(j[prefix + "shoulder"]);
          const guide = V(side * 0.84, -1, -0.59);
          let wrist,
            twist = 0.28 * side,
            palm = null,
            strength = 1;
          if (lead) {
            const joined = side === (f ? 1 : -1);
            if (joined) {
              const grip = clasp(f, m, hold, arc);
              wrist = rig.worldToLocal(grip.wrist);
              const inverse = -root.rotation.y;
              palm = handFrame(
                grip.dir.applyAxisAngle(up, inverse),
                grip.index.applyAxisAngle(up, inverse),
              );
              twist = side * 0.66;
              guide.set(side * (0.73 + 0.54 * lift), -1 + 0.79 * lift, -0.35);
            } else {
              wrist = rig.worldToLocal(back.clone());
              const floating = f
                ? V(
                    -2.63 - spin * 1.568,
                    9.13 + spin * 2.37,
                    1.65 + 0.34 * c(phase),
                  )
                : V(2.686, 9.723 + 0.37 * s(phase), 1.816);
              wrist.lerp(floating, open);
              twist = side * (0.641 - 0.41 * open);
              guide.set(side * 0.65, -1, -0.13);
            }
          } else {
            const reaction = guestArm(guest, style, side, A);
            wrist = reaction.wrist;
            twist = side * 0.71;
            guide.set(side, -0.85 + 0.51 * reaction.height, -0.65);
            palm = handFrame(reaction.fingers, reaction.thumb);
            strength = reaction.applause;
          }
          limb(
            i,
            ["shoulder", "elbow", "hand"],
            prefix,
            A,
            wrist,
            guide,
            twist,
          );
          if (palm)
            b[i + 2].quaternion.slerp(palm.multiply(palms[row]), strength);
        }
        const clock =
          t + 0.17 * s(0.703 * t + style) + 0.133 * c(0.467 * t + style);
        const since =
          (clock + style * 0.736 + 1.46) % (3.93 + 0.14 * (style % 5));
        const blink = windowedBlink(since);
        const smile = lead
          ? 0.47 +
            0.218 * s(1.13 * t + style * 0.28) +
            0.257 * open +
            0.127 * close
          : 0.344 + 0.267 * s(0.91 * t + style) + 0.26 * guest.cheer;
        face.value.set(blink, smile);
        fabric(
          t,
          lead ? spin : 0,
          phase,
          blink,
          lead ? 1 - 0.73 * lift : 0,
          lead ? trail : 0,
        );
      };
      if (lead) return finish;
      finish();
    },
  };
}
function windowedBlink(t) {
  const q = clamp(t < 0.085 ? t / 0.085 : 1 - (t - 0.085) / 0.139);
  return q * q * (3 - 2 * q);
}
export function dance(scene, shadow) {
  const groom = actor(scene, false, true, 0, 1.024),
    bride = actor(scene, true, true, 1, 1.027);
  const guests = [];
  for (const side of [-1, 1])
    for (const [x, z] of [
      [13.9, -11.72],
      [10.03, -15.12],
      [21.16, -8.69],
      [14.72, -6.97],
      [24.71, -1.86],
      [22.1, -16.27],
    ]) {
      const k = guests.length,
        guest = actor(
          scene,
          (k + (side > 0 ? 1 : 0)) % 2 === 1,
          false,
          k,
          0.969 + 0.058 * c(k * 1.281),
        );
      const X = side * x + 0.54 * c(1.82 * k),
        Z = z + 0.622 * s(2.11 * k);
      guest.root.position.set(X, 0, Z);
      guest.root.rotation.y = Math.atan2(-X, -Z) + 0.113 * c(k);
      guests.push(guest);
      shadow(X, Z, 7, 4);
    }
  const trainShadow = shadow(2.78, 0, 8.5, 6);
  const soles = [shadow(0, 0, 1.86, 1.08), shadow(0, 0, 1.86, 1.08)];
  const up = V(0, 1, 0);
  let start = 5.46;
  return {
    spin(t) {
      if (t < start || t - start > 4.26) start = t;
    },
    move(t) {
      if (t - start > 12.87) start += 14.56;
      const m = measure(t, t - start);
      const { phase, arc, lift, turn, travel, close, sway } = m;
      const local = (x, y, z) => V(x, y, z).applyAxisAngle(up, arc);
      const space = 2.358 - 0.072 * c(0.71 * t) - 0.12 * close;
      const g = -space - 0.554 * travel,
        b = space + 0.948 * travel;
      groom.root.position.copy(local(g, 0, 0));
      bride.root.position.copy(local(b, 0, 0.036 * c(phase)));
      groom.root.rotation.y = arc + 1.29 + 0.027 * s(phase);
      bride.root.rotation.y = arc - 1.29 + 0.029 * s(phase - 0.1) - turn * tau;
      const hold = local(
        -0.021 + 0.084 * c(phase) + lift * 1.622,
        13.015 + 0.218 * s(phase - 0.68) + 4.535 * lift + 0.119 * close,
        2.71 + sway - 2.55 * lift,
      );
      m.contact = [];
      const leadGroom = groom.pose(
        t,
        m,
        hold,
        local(b - 0.914, 10.815 + m.breath, -1.439 + sway),
      );
      const leadBride = bride.pose(
        t,
        m,
        hold,
        local(g + 1.407, 13.8 + m.breath, -1.17 + sway),
      );
      // The intersection of the two arm reach volumes constrains a single
      // contact point. Both wrists are solved from that point after the torso pass.
      for (let i = 0; i < 7; i++) {
        for (const { centre, radius } of m.contact) {
          const d = hold.distanceTo(centre);
          if (d > radius) hold.lerp(centre, 1 - radius / d);
        }
      }
      leadGroom();
      leadBride();
      trainShadow.position.set(
        bride.root.position.x,
        0.013,
        bride.root.position.z,
      );
      soles.forEach((o, i) => {
        const sole = groom.shoe(i);
        o.position.set(sole.x, 0.014, sole.z);
        o.material.opacity = 0.91 - 0.61 * clamp(sole.y * 4);
      });
      for (const person of guests) person.pose(t, m);
    },
  };
}

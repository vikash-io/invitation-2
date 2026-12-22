import * as T from "three";

// Local dressed MakeHuman poses and HSRD portraits. See /themes/court/credits.txt
// for source scans, adaptations and both little-endian mesh formats.
const tones = {
  nila: [0xba7857, 0xcfa38f],
  vikram: [0xab6f51, 0x695044],
  dune: [0xb87b58, 0xc49386],
  coral: [0xcd906b, 0xd0a48b],
  reef: [0x945b42, 0x6c5045],
  tide: [0xac734f, 0x685347],
  drift: [0x995d41, 0xa57c68],
  mist: [0xbf8064, 0xa57f65],
  pearl: [0xb67551, 0xbf8d79],
  shell: [0xb47a57, 0xc08e73],
};
type Name = keyof typeof tones;
const female = new Set<Name>([
  "nila",
  "coral",
  "shell",
  "pearl",
  "mist",
  "tide",
]);
const smooth = T.MathUtils.smoothstep;

async function read(file: string, signal: AbortSignal) {
  const response = await fetch("/themes/court/" + file + ".bin", { signal });
  if (!response.ok) throw Error("Unavailable wedding model");
  return response.arrayBuffer();
}

async function portrait(name: Name, signal: AbortSignal) {
  const data = await read(name, signal);
  const [count, indices] = new Uint32Array(data, 0, 2),
    faces = 8 + 20 * count;
  const image = await createImageBitmap(
    new Blob([new Uint8Array(data, faces + 2 * indices)], {
      type: "image/webp",
    }),
    { colorSpaceConversion: "none" },
  );
  if (signal.aborted) {
    image.close();
    return;
  }
  const map = new T.Texture(image);
  map.flipY = false;
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  const raw = new T.InterleavedBuffer(new Float32Array(data, 8, 5 * count), 5);
  const geo = new T.BufferGeometry();
  const position = new T.InterleavedBufferAttribute(raw, 3, 0);
  geo.setAttribute("position", position);
  geo.setAttribute("uv", new T.InterleavedBufferAttribute(raw, 2, 3));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(data, faces, indices), 1));
  const [target, original] = tones[name];

  const skin = new T.Color(target),
    base = new T.Color(original);
  skin.setRGB(skin.r / base.r, skin.g / base.g, skin.b / base.b);
  const colors = new Float32Array(count * 3);
  const hair = new T.Color(0.29, 0.23, 0.22),
    tone = new T.Color(),
    white = new T.Color();
  const lead = name === "nila" || name === "vikram",
    groom = name === "vikram";
  const blink = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = Math.abs(position.getX(i)),
      y = position.getY(i),
      z = position.getZ(i);
    const face = smooth(z, 0.2, 0.72) * (1 - smooth(x, 0.53, 0.79));
    const eye = y + (groom ? 0.314 : 0);
    const lid =
      face *
      (1 - smooth(Math.abs(x - 0.304), 0.082, 0.168)) *
      (1 - smooth(Math.abs(eye), 0.047, 0.133));
    blink[i * 3 + 1] = -lid * (eye + 0.036) * 0.87;
    const locks = Math.max(
      smooth(y, 0.28, 0.68),
      (1 - face) * smooth(-z, 0.12, 0.83),
    );
    tone
      .copy(skin)
      .lerp(hair, locks * 0.96)
      .lerp(white, lid * 0.38);
    if (groom) {
      const line = 1.1 - 0.66 * smooth(x, 0.17, 0.78);
      const beard = smooth(-y, line - 0.11, line + 0.1) * smooth(z, 0.11, 0.74);
      const lip =
        (1 - smooth(x, 0.2, 0.32)) *
        (1 - smooth(Math.abs(y + 0.99), 0.055, 0.112));
      tone.multiplyScalar(1 - 0.77 * beard * (1 - lip));
    }
    tone.toArray(colors, i * 3);
  }
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  if (lead) {
    // Avoid highlights on the seams where a single vertex has two UVs.
    const normals = geo.getAttribute("normal"),
      shared = new Map<string, T.Vector3>(),
      refs = [];
    for (let i = 0; i < count; i++) {
      const key = raw.array.subarray(i * 5, i * 5 + 3).join(",");
      const normal = shared.get(key) ?? new T.Vector3();
      shared.set(key, normal);
      refs.push(normal.add(new T.Vector3().fromBufferAttribute(normals, i)));
    }
    refs.forEach((normal, i) =>
      normal.normalize().toArray(normals.array, i * 3),
    );
    geo.morphAttributes.position = [new T.BufferAttribute(blink, 3)];
    geo.morphTargetsRelative = true;
  }
  const material = new T.MeshPhongMaterial({
    map,
    vertexColors: true,
    shininess: 18,
    specular: 0x201815,
    emissiveMap: map,
    emissive: 0x2a1815,
  });
  // A soft fill and reflected gold from the canopy preserve facial
  // contours when a guest looks away from the stage lights.
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
 float fill=.5+.5*dot(normal,normalize(vec3(-.42,.36,.8)));
 outgoingLight+=diffuseColor.rgb*(.09+.17*fill);
 outgoingLight+=vec3(.125,.061,.023)*pow(edge,3.)*(.25+diffuseColor.r);
 #include <opaque_fragment>
 `,
    );
  };
  return new T.Mesh(geo, material);
}

async function seated(lady: boolean, signal: AbortSignal) {
  const data = await read(lady ? "bride-seated" : "groom-seated", signal);
  if (signal.aborted) return;
  const count = new Uint32Array(data, 0, 1)[0],
    raw = new Int16Array(data, 4, 10 * count),
    slots = new Uint8Array(data, 4, 20 * count);
  const g = new T.BufferGeometry();
  const poses = [0, 1, 2].map((pose) => {
    const xyz = new Float32Array(count * 3);
    for (let i = 0; i < count; i++)
      for (let d = 0; d < 3; d++)
        xyz[i * 3 + d] = raw[i * 10 + pose * 3 + d] / 30000;
    return new T.BufferAttribute(xyz, 3);
  });
  const weave = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    weave[2 * i] = slots[20 * i + 18];
    weave[2 * i + 1] = slots[20 * i + 19] / 198;
  }
  g.setAttribute("fabric", new T.BufferAttribute(weave, 2));
  g.setIndex(new T.BufferAttribute(new Uint16Array(data, 4 + 20 * count), 1));
  const normals = poses.map((p) => {
    g.setAttribute("position", p);
    g.computeVertexNormals();
    return g.getAttribute("normal").clone();
  });
  g.setAttribute("position", poses[0]);
  g.setAttribute("normal", normals[0]);
  g.morphAttributes.position = poses.slice(1);
  g.morphAttributes.normal = normals.slice(1);
  g.computeBoundingSphere();
  return g;
}

// Embroidery stays anchored to the weave as the arm poses blend.
function brocade(silk: number, skin: number) {
  const mat = new T.MeshPhongMaterial({
    color: silk,
    shininess: 18,
    specular: 0x271b13,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.skinTone = { value: new T.Color(skin) };
    const vary = "varying vec2 cloth; varying vec3 stitch;\n";
    sh.vertexShader =
      vary +
      "attribute vec2 fabric;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 cloth=fabric; stitch=position;
 `,
      );
    sh.fragmentShader =
      vary +
      "uniform vec3 skinTone;\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec3 gold=vec3(.89,.47,.126);
 vec2 cell=vec2(stitch.x+.55*stitch.z,stitch.y-.33*stitch.z)*28.;
 cell.x+=.5*mod(floor(cell.y),2.);
 vec2 bud=fract(cell)-.5;
 float motif=1.-smoothstep(.02,.085,abs(length(bud)-.145-.05*cos(5.*atan(bud.y,bud.x))));
 float detail=1.-smoothstep(.14,.45,fwidth(cell.y));
 float fold=.94+.06*sin(156.*stitch.y+sin(116.*stitch.x)*2.+94.*stitch.z);
 vec3 zari=mix(diffuseColor.rgb,gold,.37*motif*detail)*fold;
 diffuseColor.rgb=cloth.x>1.5?gold:cloth.x>.55?zari:skinTone;
 diffuseColor.rgb*=cloth.y*(.63+.37*smoothstep(.18,.36,stitch.y));
 `,
      );
  };
  return mat;
}

export function people(redraw: () => void) {
  const controller = new AbortController(),
    signal = controller.signal;
  const bodies = new Map<boolean, ReturnType<typeof seated>>();
  const faces = new Map<Name, ReturnType<typeof portrait>>();
  const textures = new Set<T.Texture>();
  function dress(group: T.Group, head: T.Group, name: Name, silk: number) {
    const lady = female.has(name);
    const body = bodies.get(lady) ?? seated(lady, signal);
    bodies.set(lady, body);
    const person = faces.get(name) ?? portrait(name, signal);
    faces.set(name, person);
    const ready: { body?: T.Mesh; face?: T.Mesh } = {};
    // A missing guest asset leaves just their chair, never detached adornments.
    group.visible = false;
    body
      .then((geo) => {
        if (!geo || signal.aborted) return;
        const mesh = new T.Mesh(geo, brocade(silk, tones[name][0]));
        group.add(mesh);
        ready.body = mesh;
        group.visible = !!ready.face;
        if (group.visible) redraw();
      })
      .catch(() => {
        group.visible = false;
      });
    person
      .then((model) => {
        if (!model) return;
        const map = model.material.map!;
        if (signal.aborted) {
          model.geometry.dispose();
          model.material.dispose();
          map.dispose();
          if (map.image instanceof ImageBitmap) map.image.close();
          return;
        }
        textures.add(map);
        const face = model.clone();
        face.scale.setScalar(name === "nila" ? 0.094 : 0.098);
        head.add(face);
        ready.face = face;
        group.visible = !!ready.body;
        if (group.visible) redraw();
      })
      .catch(() => {
        group.visible = false;
      });
    return ready;
  }
  return {
    dress,
    dispose() {
      controller.abort();
      for (const map of textures) {
        map.dispose();
        if (map.image instanceof ImageBitmap) map.image.close();
      }
    },
  };
}

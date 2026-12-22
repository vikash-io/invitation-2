import { weddingParty } from "./lake-cast";
import * as T from "three";
import { courtyard } from "./lake-courtyard";
import { palaceFlight } from "./lake-flight";
import { lakeGestures } from "./lake-gestures";
import { roseArch } from "./lake-roses";
import { lakeLight, makeNoise } from "./lake-light";
import { makePalace } from "./lake-palace";
import { gardens, birds } from "./lake-gardens";

// A curved hull, gilded rail and scalloped canopy travel together as a
// single boat. The port and starboard rails share the same mould.
function makeBoat() {
  const boat = new T.Group();
  function piece(
    shape: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(shape, new T.MeshLambertMaterial({ color }));
    mesh.position.set(x, y, z);
    boat.add(mesh);
    return mesh;
  }
  const wood = "#672331",
    trim = "#ce9c52";
  for (const side of [-1, 1]) {
    const rail = new T.CatmullRomCurve3(
      [
        [-1.65, 0.53, 0],
        [-1, 0.32, side * 0.34],
        [0, 0.29, side * 0.43],
        [1, 0.32, side * 0.34],
        [1.65, 0.53, 0],
      ].map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    piece(new T.TubeGeometry(rail, 32, 0.035, 6), trim, 0, 0, 0);
    for (const end of [-1, 1])
      piece(
        new T.CylinderGeometry(0.025, 0.03, 0.85, 8),
        trim,
        side * 0.68,
        0.7,
        end * 0.29,
      );
  }
  const hull = piece(new T.SphereGeometry(1, 32, 16), "#163855", 0, 0.12, 0);
  hull.scale.set(1.61, 0.21, 0.47);
  const vertices = hull.geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++)
    vertices.setY(i, vertices.getY(i) + 1.8 * vertices.getX(i) ** 4);
  hull.geometry.computeVertexNormals();
  for (let i = -4; i <= 4; i++) {
    const panel = piece(
      new T.CylinderGeometry(0.49, 0.49, 0.2, 16, 1, false, 0, Math.PI),
      i % 2 ? wood : "#a84743",
      i * 0.2,
      1.06,
      0,
    );
    panel.rotation.z = Math.PI / 2;
  }
  piece(new T.BoxGeometry(1.86, 0.05, 1), trim, 0, 1.06, 0);
  const candles = new T.MeshBasicMaterial({ color: 0xffdb91 });
  for (const side of [-1, 1]) {
    const fabric = new T.PlaneGeometry(0.54, 0.76, 16, 12);
    const cloth = fabric.attributes.position;
    for (let i = 0; i < cloth.count; i++) {
      const x = cloth.getX(i),
        y = cloth.getY(i);
      const gathered = 0.21 + 0.79 * ((y + 0.16) / 0.54) ** 2;
      cloth.setXYZ(
        i,
        x * gathered + side * 0.14 * (1 - gathered),
        y,
        0.042 * Math.sin(x * 41) * gathered,
      );
    }
    fabric.computeVertexNormals();
    piece(fabric, "#ffc68a", side * 0.56, 0.67, 0.313).material.side =
      T.DoubleSide;
    const lamp = new T.Mesh(new T.SphereGeometry(0.062, 9, 6), candles);
    lamp.scale.y = 1.56;
    lamp.position.set(side * 0.49, 0.838, 0.367);
    boat.add(lamp);
    piece(
      new T.CylinderGeometry(0.007, 0.007, 0.17, 6),
      wood,
      side * 0.49,
      0.98,
      0.367,
    );
    piece(new T.BoxGeometry(0.32, 0.126, 0.59), wood, side * 0.37, 0.36, 0);
  }
  return boat;
}

function lanterns(scene: T.Scene, random: () => number) {
  const ambientCount = 44;
  const count = ambientCount + 9;
  const paper = new T.LatheGeometry(
    [
      [0.052, 0],
      [0.069, 0.03],
      [0.086, 0.18],
      [0.077, 0.217],
      [0, 0.221],
    ].map(([x, y]) => new T.Vector2(x, y)),
    10,
  );
  const colors = [];
  for (let i = 0; i < paper.attributes.position.count; i++) {
    const y = paper.attributes.position.getY(i);
    colors.push(
      ...new T.Color(
        y < 0.01
          ? 0x88392a
          : y < 0.08
            ? 0xffefab
            : y < 0.2
              ? 0xff9846
              : 0xe6542b,
      ).toArray(),
    );
  }
  paper.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const lamps = new T.InstancedMesh(
    paper,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    count,
  );
  lamps.frustumCulled = false;
  const glow = new T.InstancedMesh(
    new T.PlaneGeometry(1.56, 1.56),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
 varying vec2 coords;
 void main(){
  coords=uv-.5;
  vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,.09,0.,1.);
  centre.xy+=position.xy*instanceMatrix[0][0];
  gl_Position=projectionMatrix*centre;
 }`,
      fragmentShader: `
 varying vec2 coords;
 void main(){
  float r=length(coords);
  gl_FragColor=vec4(1.,.405,.08,pow(max(1.-r*2.,0.),4.)*.76);
 }`,
    }),
    count,
  );
  glow.instanceMatrix = lamps.instanceMatrix;
  glow.frustumCulled = false;
  scene.add(lamps, glow);
  const lights = Array.from({ length: ambientCount }, () => ({
    x: (random() - 0.5) * 36,
    y: random() * 15,
    z: random() * 16 - 9,
  }));
  const matrix = new T.Matrix4();
  // Launch from the water in front of the current camera, even after
  // scrolling to a new chapter. Reuse the same nine lanterns and halos.
  let litAt = -Infinity;
  const origin = new T.Vector3(),
    right = new T.Vector3(),
    forward = new T.Vector3(),
    pos = new T.Vector3();
  function release(camera: T.PerspectiveCamera, time: number) {
    litAt = time;
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, camera.up);
    origin.copy(camera.position).addScaledVector(forward, 9);
    origin.y = 0.09;
  }
  function update(time: number) {
    lights.forEach(({ x, y, z }, i) => {
      const height = 1.6 + ((y + time * (0.125 + (i % 5) * 0.026)) % 15);
      const size = Math.min(1, (height - 1.6) * 0.9, (16.6 - height) * 0.9);
      lamps.setMatrixAt(
        i,
        matrix
          .makeScale(size, size, size)
          .setPosition(x + Math.sin(time * 0.34 + i) * 0.55, height, z),
      );
    });
    for (let i = 0; i < count - ambientCount; i++) {
      const t = time - litAt - i * 0.24;
      const size =
        t > 0 && t < 8
          ? (i % 3 === 0 ? 1.95 : 1.3) *
            T.MathUtils.smoothstep(t, 0, 0.75) *
            (1 - T.MathUtils.smoothstep(t, 6.6, 8))
          : 0;
      if (size === 0) {
        lamps.setMatrixAt(ambientCount + i, matrix.makeScale(0, 0, 0));
        continue;
      }
      const sway = Math.sin(i * 2.4);
      pos
        .copy(origin)
        .addScaledVector(
          right,
          sway * (0.92 + t * 0.29) + 0.18 * Math.sin(t * 1.3 + i),
        )
        .addScaledVector(forward, (i % 3) * 0.32 + t * 0.47);
      pos.y += t * (0.74 + 0.14 * (i % 3) + 0.055 * t);
      lamps.setMatrixAt(
        ambientCount + i,
        matrix
          .makeRotationZ(Math.sin(t * 2 + i) * 0.11)
          .scale(scale.setScalar(size))
          .setPosition(pos),
      );
    }
    lamps.count = glow.count = time - litAt < 10 ? count : ambientCount;
    lamps.instanceMatrix.needsUpdate = true;
  }
  const scale = new T.Vector3();
  return { update, release };
}

function diyas(scene: T.Scene, random: () => number) {
  const count = 92;
  const cups = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 4),
    new T.MeshLambertMaterial({ color: 0xa94527 }),
    count,
  );
  const flames = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xffe99a }),
    count,
  );
  const matrix = new T.Matrix4();
  const positions = Array.from({ length: count }, () => ({
    x: (random() - 0.5) * 23,
    z: 3 + random() * 11,
  }));
  scene.add(cups, flames);
  return (time: number) => {
    positions.forEach((p, i) => {
      const x = p.x + 0.18 * Math.sin(time * 0.25 + i),
        y = 0.014 + 0.009 * Math.sin(time * 1.21 + i),
        z = p.z + 0.09 * Math.cos(time * 0.37 + i);
      cups.setMatrixAt(
        i,
        matrix.makeScale(0.113, 0.044, 0.076).setPosition(x, y, z),
      );
      flames.setMatrixAt(
        i,
        matrix
          .makeScale(0.021, 0.061 + 0.012 * Math.sin(time * 7 + i), 0.022)
          .setPosition(x, y + 0.083, z),
      );
    });
    cups.instanceMatrix.needsUpdate = true;
    flames.instanceMatrix.needsUpdate = true;
  };
}

export function mountLake(host: HTMLElement, initiallyPaused: boolean) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
  });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(46, 1, 0.045, 200);
  let seed = 193;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = makeNoise(random);
  const light = lakeLight(noise);
  const sun = new T.DirectionalLight(0xffd29a, 2.5);
  sun.position.set(5, 6, -7);
  const ambient = new T.HemisphereLight(0xfbe6f5, 0x9d5e4b, 1.37);
  scene.fog = new T.FogExp2(0xc18a8b, 0.012);
  const boat = makeBoat();
  scene.add(light.sky, light.lake, boat, sun, ambient);
  gardens(scene, random);
  const palace = makePalace(scene, noise, random);
  const fly = birds(scene),
    rise = lanterns(scene, random),
    drift = diyas(scene, random);
  scene.add(camera);
  const roses = roseArch(camera, random);
  const gestures = lakeGestures(host, scene, camera, random, light.ripple);
  const article = host.parentElement!;
  const court = courtyard(scene, noise, random);
  const flight = palaceFlight(camera, host);
  const party = weddingParty(scene, queueStill);
  let paused = initiallyPaused,
    visible = false,
    frame = 0,
    time = 0,
    last = 0,
    progress = 0;
  const sunset = new T.Color(0xd08e85),
    twilight = new T.Color(0x574565);
  function draw(now: number) {
    const previous = last;
    const delta = Math.min((now - last) / 1000, 0.08);
    last = now;
    const rect = host.getBoundingClientRect();
    if (!paused) {
      time += delta;
      const page = article.getBoundingClientRect();
      const target = T.MathUtils.clamp(
        (rect.top - page.top) / Math.max(1, page.height - rect.height),
        0,
        1,
      );
      progress += (target - progress) * (1 - Math.exp(-delta * 5));
    }
    const pan = gestures.update(time, paused ? 0 : delta);
    const journey = flight.move(
      paused ? 0 : Math.min((now - previous) / 1000, 0.45),
      time,
      progress,
      pan,
      rect,
    );
    const dusk = T.MathUtils.smoothstep(journey, 0, 0.78);
    const z = camera.position.z;

    // No reflection pass is needed behind the camera inside the palace.
    light.lake.visible = z > -0.1;
    boat.visible = z > 3.6;
    const narrow = Math.max(0, 1 - camera.aspect);
    court(z, time, narrow);
    party.update(z, time);
    boat.position.set(
      -4.42 +
        narrow * 3.4 * T.MathUtils.smoothstep(z, 5, 14) +
        Math.sin(time * 0.137) * 0.96,
      0.019 * Math.sin(time * 1.57),
      5.3 + Math.cos(time * 0.114) * 0.52,
    );
    boat.rotation.set(
      0.047 * Math.sin(time * 1.32),
      -0.26 + 0.12 * Math.sin(time * 0.37),
      0.017 * Math.sin(time * 1.77),
    );
    light.update(time, dusk, boat.position);
    sun.intensity = 2.5 - 1.92 * dusk;
    ambient.intensity = 1.37 - 0.58 * dusk;
    scene.fog!.color.lerpColors(sunset, twilight, dusk);
    palace(dusk);
    fly(time);
    rise.update(time);
    roses(time, journey * 0.68);
    drift(time);
    renderer.render(scene, camera);
  }
  function loop(now: number) {
    if (now - last >= 32 && !article.querySelector("dialog[open]")) draw(now);
    frame = requestAnimationFrame(loop);
  }
  function run() {
    cancelAnimationFrame(frame);
    host.toggleAttribute("data-paused", paused);
    if (!visible || document.hidden) return;
    draw(performance.now());
    if (!paused) frame = requestAnimationFrame(loop);
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    host.toggleAttribute("data-stacked", w < 830);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(1800000 / (w * h))),
    );
    renderer.setSize(w, h, false);
    run();
  }
  const sizes = new ResizeObserver(resize);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  // In reduced motion mode the final composition is a static cut.
  function queueStill() {
    if (paused && visible && !document.hidden) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(run);
    }
  }
  document.addEventListener("scroll", queueStill, true);
  sizes.observe(host);
  view.observe(host);
  document.addEventListener("visibilitychange", run);
  resize();
  host.append(canvas);
  return {
    release() {
      if (!paused) rise.release(camera, time);
    },
    skip() {
      flight.skip();
      run();
    },
    pause(value: boolean) {
      paused = value;
      run();
    },
    dispose() {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", queueStill, true);
      party.dispose();
      flight.dispose();
      gestures.dispose();
      sizes.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", run);
      canvas.remove();

      light.lake.dispose();
      noise.dispose();
      const materials = new Set<T.Material>();
      scene.traverse((obj) => {
        if (obj instanceof T.InstancedMesh) obj.dispose();
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          if (obj !== light.lake) materials.add(obj.material);
        }
      });
      for (const m of materials) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

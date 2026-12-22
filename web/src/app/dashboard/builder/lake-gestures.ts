import * as T from "three";

// Fixed pools keep the draw calls and memory bounded even on repeated taps.
const slots = 4;
const count = 108;

function wishes(scene: T.Scene, random: () => number) {
  const sparks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        varying vec2 st;
        varying vec3 tint;
        void main(){
          st=uv-.5;
          tint=instanceColor;
          vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          centre.xy+=position.xy*instanceMatrix[0][0];
          gl_Position=projectionMatrix*centre;
        }
      `,
      fragmentShader: `
        varying vec2 st;
        varying vec3 tint;
        void main(){
          float d=length(st);
          float halo=pow(max(0.,1.-2.*d),4.);
          float core=1.-smoothstep(.018,.085,d);
          float rays=exp(-abs(st.x*st.y)*900.)*max(0.,1.-3.*d);
          gl_FragColor=vec4(mix(tint,vec3(1.,.96,.8),core),halo*.62+core+rays*.48);
        }
      `,
    }),
    slots * count,
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  const seeds = Array.from({ length: count }, (_, i) => {
    const a = (i / 84) * Math.PI * 2;
    // The outer points trace the lobes. The rest drift away as embers.
    const r = i < 84 ? 0.98 + random() * 0.04 : random() * 0.85;
    return {
      x: r * Math.sin(a) ** 3,
      y:
        (r *
          (13 * Math.cos(a) -
            5 * Math.cos(2 * a) -
            2 * Math.cos(3 * a) -
            Math.cos(4 * a) +
            2)) /
        16,
      z: random() - 0.5,
      seed: random(),
    };
  });
  const pool = Array.from({ length: slots }, () => ({
    start: -Infinity,
    origin: new T.Vector3(),
    right: new T.Vector3(),
    radius: 0,
    water: false,
  }));
  const p = new T.Vector3(),
    matrix = new T.Matrix4();
  for (let i = 0; i < slots * count; i++) {
    sparks.setColorAt(i, new T.Color(i % 4 === 0 ? 0xff8369 : 0xffcf6a));
  }
  let next = 0;
  function burst(
    point: T.Vector3,
    camera: T.PerspectiveCamera,
    time: number,
    water: boolean,
  ) {
    const item = pool[next];
    next = (next + 1) % slots;
    item.start = time;
    item.origin.copy(point);
    item.right.setFromMatrixColumn(camera.matrixWorld, 0);
    item.radius =
      point.distanceTo(camera.position) * Math.min(0.105, 0.18 * camera.aspect);
    item.water = water;
  }
  function update(time: number) {
    let n = 0;
    for (const item of pool) {
      const age = time - item.start;
      if (age > 3) continue;
      for (const s of seeds) {
        const life = age / (1.9 + s.seed * 1.1);
        if (life >= 1) continue;
        const r = item.radius;
        const expansion = 1 - Math.exp(-5 * age);
        p.copy(item.origin);
        if (item.water) {
          // Low arcs over the surface, followed by floating fireflies.
          const a = s.seed * 28;
          const spread = r * expansion * (0.28 + 0.84 * (s.z + 0.5));
          p.x += Math.sin(a) * spread;
          p.z += Math.cos(a) * spread;
          p.y +=
            0.04 + r * (0.08 + 0.34 * s.seed) * expansion * (1 - 0.72 * life);
        } else {
          const drift = life ** 3;
          p.addScaledVector(
            item.right,
            r * (s.x * expansion + drift * Math.sin(s.seed * 19) * 0.48),
          );
          p.y += r * (s.y * expansion + 0.18 * age - 0.81 * drift);
          p.z += s.z * r * (0.19 + drift);
        }
        const size =
          r *
          (item.water ? 0.25 : 0.36) *
          (1 - life ** 3) *
          (0.84 + 0.23 * Math.sin(7 * age + s.seed * 36));
        sparks.setMatrixAt(
          n++,
          matrix.makeScale(size, size, size).setPosition(p),
        );
      }
    }
    sparks.visible = n > 0;
    sparks.count = n;
    if (n) sparks.instanceMatrix.needsUpdate = true;
  }
  return { burst, update };
}

export function lakeGestures(
  host: HTMLElement,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  random: () => number,
  ripple: (x: number, z: number, strength: number) => void,
) {
  const article = host.parentElement!;
  const stars = wishes(scene, random);
  const pointer = new T.Vector2(),
    target = new T.Vector2(),
    pan = new T.Vector2();
  const ray = new T.Raycaster();
  const surface = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const hit = new T.Vector3();
  const press = new T.Vector2();
  let time = 0,
    lastWake = -1;
  const blocked =
    'button, a, img, input, select, textarea, label, dialog, form, .story-note, .guest-reply, [data-section="events"], [data-section="travel"], [data-section="venue"], [data-section="faq"]';
  function locate(event: MouseEvent) {
    if (
      host.hasAttribute("data-paused") ||
      !(event.target instanceof Element) ||
      event.target.closest(blocked)
    )
      return false;
    const rect = host.getBoundingClientRect();
    pointer.set(
      (2 * (event.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (event.clientY - rect.top)) / rect.height,
    );
    return Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1;
  }
  function onWater() {
    ray.setFromCamera(pointer, camera);
    return ray.ray.intersectPlane(surface, hit) && hit.z > 1.5;
  }
  function centre() {
    target.set(0, 0);
  }
  function move(e: PointerEvent) {
    if (e.pointerType !== "mouse" || e.buttons !== 0) return;
    if (!locate(e)) return centre();
    target.copy(pointer);
    if (time - lastWake > 0.19 && onWater()) {
      ripple(hit.x, hit.z, 0.29);
      lastWake = time;
    }
  }
  function down(e: PointerEvent) {
    press.set(e.clientX, e.clientY);
  }
  function tap(e: MouseEvent) {
    if (
      e.button !== 0 ||
      !locate(e) ||
      Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9 ||
      window.getSelection()?.isCollapsed === false
    )
      return;
    host.setAttribute("data-touched", "");
    const water = !!onWater();
    if (water) ripple(hit.x, hit.z, 1);
    else ray.ray.at(camera.position.z < 3 ? 0.95 : 6, hit);
    stars.burst(hit, camera, time, water);
  }
  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  article.addEventListener("pointermove", move, options);
  article.addEventListener("pointerleave", centre, options);
  article.addEventListener("pointerdown", down, options);
  article.addEventListener("click", tap, options);
  return {
    update(now: number, delta: number) {
      time = now;
      stars.update(time);
      return pan.lerp(target, 1 - Math.exp(-delta * 3.5));
    },
    dispose() {
      events.abort();
      host.removeAttribute("data-touched");
    },
  };
}

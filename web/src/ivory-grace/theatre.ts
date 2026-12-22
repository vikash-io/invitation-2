import * as T from "three";
import { flight } from "./doves";
import { buildChapel } from "./chapel";

// One renderer for the book, the miniature, its lights and the moving dust.
export function startTheatre(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: true,
  });
  const camera = new T.PerspectiveCamera(28, 1, 0.05, 60);
  const scene = new T.Scene();
  const { root, building, garden, leaves, doors, lights } = buildChapel();
  const sun = new T.DirectionalLight(0xffe3b8, 2.22);
  const sky = new T.HemisphereLight(0xfff5e8, 0xffc278, 1.31);
  const fill = new T.DirectionalLight(0xffe9c7, 0.86);
  const doorLight = new T.PointLight(0xffb126, 1.5, 5);
  sun.position.set(6, 8, 5);
  fill.position.set(-4, 2, 3);
  doorLight.position.set(0, 0.95, 1.53);
  building.add(doorLight);
  scene.add(root, sun, sky, fill);

  function radial(halo: boolean) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, halo ? "#fff9cd" : "#44240ddd");
    grad.addColorStop(0.18, halo ? "#ffb12a88" : "#44240daa");
    grad.addColorStop(0.5, halo ? "#ff7b001c" : "#46271377");
    grad.addColorStop(1, halo ? "#f8850000" : "#46291300");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }
  const gleam = radial(true),
    shade = radial(false);
  const doves=flight(scene,gleam);
  const glow = new T.Points(
    new T.BufferGeometry().setFromPoints(lights),
    new T.PointsMaterial({
      size: 0.7,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      map: gleam,
    }),
  );
  garden.add(glow);
  const shadows = new T.MeshBasicMaterial({
    transparent: true,
    map: shade,
    depthWrite: false,
  });
  for (const [x, z, w, d] of [
    [0, 0, 8.2, 5.7],
    [-3.3, 0, 3.6, 2.9],
    [3.3, 0, 3.6, 2.9],
    [0, 1.67, 4.8, 1.4],
  ]) {
    const plane = new T.Mesh(new T.PlaneGeometry(w, d), shadows);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.17, z);
    garden.add(plane);
  }
  const dust = new T.BufferGeometry();
  const dots = new Float32Array(110 * 3);
  for (let i = 0; i < dots.length; i += 3) {
    dots[i] = Math.sin(i * 7.3) * 5.66;
    dots[i + 1] = ((i * 13) % 109) * 0.047;
    dots[i + 2] = Math.cos(i * 0.61) * 3.42;
  }
  dust.setAttribute("position", new T.BufferAttribute(dots, 3));
  const sparks = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.17,
      transparent: true,
      depthWrite: false,
      map: gleam,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(sparks);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0,
    start = 0,
    last = 0,
    elapsed = 0;
  let opening = 0,
    yaw = -0.48,
    target = 0,
    pitch = 0.25,
    daylight = false,
    visibility = true;
  let pointer: number | null = null,
    origin = 0,
    initialYaw = 0, velocity=0, lastMove=0;
  const clamp = (t: number) => Math.max(0, Math.min(1, t));
  const ease = (t: number) => t * t * (3 - 2 * t);
  let distance = 16;
  let offset = 0;

  function render(now: number) {
    frame = 0;
    if (!visibility || document.hidden) return;
    const still = motion.matches;
    if (!start) start = now;
    if (!still && now - last < 28 && !opening && pointer === null) {
      request();
      return;
    }
    const dt = Math.min(0.055, (now - last) / 1000);
    last = now;
    elapsed += dt;
    const intro = still || opening ? 1 : clamp((now - start) / 1740);
    const enter = opening ? ease(clamp((now - opening) / 1460)) : 0;
    const lift = ease(clamp((intro - 0.14) / 0.79));
    leaves.forEach((page, i) => {
      const k = ease(clamp((intro - i * 0.06) / 0.52));
      page.visible = k < 1;
      page.rotation.z = (1 - k) * (i === 0 ? -1 : 1) * 1.36;
      page.position.y = 0.14 - k * k * 0.16;
    });
    building.scale.y = Math.max(0.001, lift);
    building.visible = lift > 0.02;
    garden.scale.y = Math.max(0.001, ease(clamp((intro - 0.32) / 0.68)));
    garden.visible = intro > 0.34;
    if(pointer===null && !still && !opening){
      target+=velocity*dt;
      velocity*=Math.exp(-dt*4.4);
    }
    yaw += (target - yaw) * (still ? 1 : 1 - Math.exp(-dt * 8));
    root.rotation.y =
      (yaw +
        (still || pointer !== null ? 0 : Math.sin(elapsed * 0.47) * 0.057)) *
      (1 - enter);
    root.position.y = still ? 0 : Math.sin(elapsed * 1.25) * 0.046;
    const swing = opening ? ease(clamp((now - opening - 140) / 820)) : 0;
    doors.forEach((door, i) => (door.rotation.y = (i ? 1 : -1) * swing * 1.52));
    doorLight.intensity = 1.5 + enter * 8;
    const level =
      (pitch - 0.054 * Math.abs(Math.sin(root.rotation.y))) *
      (1 - enter * 0.94);
    const radius =
      (distance + 1.26 * Math.abs(Math.sin(root.rotation.y))) * (1 - enter) +
      1.54 * enter;
    const focus = 1.93 - 0.98 * enter;
    camera.position.set(
      0,
      focus + Math.sin(level) * radius,
      Math.cos(level) * radius,
    );
    camera.lookAt(0, focus, 0);
    if (opening)
      camera.setViewOffset(
        canvas.clientWidth,
        canvas.clientHeight,
        0,
        -offset * (1 - enter),
        canvas.clientWidth,
        canvas.clientHeight,
      );
    glow.material.opacity =
      (daylight ? 0.4 : 1) * (0.87 + 0.1 * Math.sin(elapsed * 5));
    sparks.rotation.y = elapsed * 0.085;
    sparks.position.y = Math.sin(elapsed * 0.51) * 0.36;
    sparks.material.opacity = daylight ? 0.23 : 0.89;
    doves.update(elapsed,intro,enter,still);
    if(!still) sun.position.x=5.4+2*Math.sin(elapsed*.51);
    renderer.render(scene, camera);
    if (!still) request();
  }
  function request() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio, 1300 / w));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const frame = canvas.parentElement!;
    const original = frame.getBoundingClientRect();
    // During the push through the doors retain the book's focal length while
    // expanding the render area all the way to the edges of the screen.
    camera.fov =
      (2 *
        Math.atan((Math.tan((Math.PI * 14) / 180) * h) / original.height) *
        180) /
      Math.PI;
    distance = Math.max(16.85, (26.1 * original.height) / original.width);
    offset = original.top + original.height / 2 - h / 2;
    camera.updateProjectionMatrix();
    request();
  });
  resize.observe(canvas);
  const observer = new IntersectionObserver(([entry]) => {
    visibility = entry.isIntersecting;
    request();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", request);
  motion.addEventListener("change", request);
  function down(e: PointerEvent) {
    if (opening || pointer !== null) return;
    pointer = e.pointerId;
    velocity=0;
    lastMove=e.timeStamp;
    origin = e.clientX;
    initialYaw = target;
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (opening) return;
    if (pointer === e.pointerId) {
      const next=initialYaw+((e.clientX-origin)*5)/canvas.clientWidth;
      const v=(next-target)*1000/Math.max(8,e.timeStamp-lastMove);
      velocity=velocity*.55+Math.max(-4,Math.min(4,v))*.45;
      lastMove=e.timeStamp;
      target=next;
      request();
    } else if (e.pointerType === "mouse" && !motion.matches) {
      pitch = 0.25 + 0.032 * (e.offsetY / canvas.clientHeight - 0.5);
    }
  }
  function up(e: PointerEvent) {
    if (pointer !== e.pointerId) return;
    pointer=null;
    if(e.timeStamp-lastMove>85 || e.type!=="pointerup" || Math.abs(e.clientX-origin)<5 || motion.matches) velocity=0;
    if (e.type === "pointerup" && Math.abs(e.clientX - origin) < 5)
      target += Math.PI / 3;
    request();
  }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("pointerup", up);
  return {
    release(){
      velocity=0;
      doves.release(elapsed);
      request();
    },
    rotate(amount: number) {
      velocity=0;
      target += amount;
      request();
    },
    day(on: boolean) {
      daylight = on;
      sun.color.set(on ? 0xfffaf5 : 0xffe3b8);
      sky.intensity = on ? 1.7 : 1.31;
      fill.color.set(on ? 0xe0edff : 0xffe9c7);
      request();
    },
    enter() {
      velocity=0;
      target = 0;
      yaw %= Math.PI * 2;
      if (yaw > Math.PI) yaw -= 2 * Math.PI;
      if (yaw < -Math.PI) yaw += 2 * Math.PI;
      opening = performance.now();
      request();
    },
    dispose() {
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", request);
      motion.removeEventListener("change", request);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("lostpointercapture", up);
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      gleam.dispose();
      shade.dispose();
      renderer.dispose();
    },
  };
}

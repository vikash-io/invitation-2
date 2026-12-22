import { T, pi, s, c, clamp } from "./forms.js";
import { coast } from "./coast.js";
import { dance } from "./ensemble.js";
import { soundtrack } from "./music.js";
import { festival, jewellery } from "./festival.js";

export function mount(canvas, ready) {
  const audio = soundtrack();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const camera = new T.PerspectiveCamera(34, 1, 0.3, 960);
  const scene = new T.Scene();
  scene.add(camera);
  const beach = coast(scene),
    party = dance(scene, beach.shadow);
  const lights = festival(scene),
    rings = jewellery(camera);
  scene.traverse((o) => {
    if (
      o.isMesh &&
      !o.isInstancedMesh &&
      o.material.isMeshStandardMaterial &&
      o.geometry.attributes.position.count < 16000 &&
      !o.material.transparent &&
      !o.material.isShaderMaterial
    )
      o.castShadow = true;
  });
  // Focus on the dancers using the depth of the actual rendered geometry.
  const rt = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: true,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    samples: renderer.capabilities.maxSamples > 1 ? 2 : 0,
  });
  rt.depthTexture = new T.DepthTexture(1, 1);
  const frame = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const lens = new T.ShaderMaterial({
    uniforms: {
      source: { value: rt.texture },
      depth: { value: rt.depthTexture },
      focus: { value: 45 },
      px: { value: new T.Vector2() },
    },
    vertexShader: `varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D source,depth;uniform float focus;uniform vec2 px;varying vec2 uv0;
 void main(){
  float z=288./(960.-texture2D(depth,uv0).r*959.7);
  float coc=smoothstep(2.78,14.,abs(z-focus))*(focus<15.?7.:1.65);
  vec3 col=texture2D(source,uv0).rgb;
  if(coc>.22){
    vec3 sum=textureLod(source,uv0,log2(1.+coc*.72)).rgb;float total=1.;
    for(int j=0;j<10;j++){
     float i=float(j),a=2.4*i;
     vec3 value=textureLod(source,uv0+vec2(sin(a),cos(a))*px*coc*sqrt(.1+.095*i),log2(1.+coc*.56)).rgb;
     float w=1.+2.*smoothstep(.66,1.,dot(value,vec3(.4,.45,.15)));
     sum+=value*w;total+=w;
    }
    col=sum/total;
  }
  float vignette=1.-.18*smoothstep(.18,.64,length(uv0-.5));
  col*=vignette;
  // A soft optical halo around highlights, deep amber shadows and fine grain
  vec3 nearLight=textureLod(source,uv0,3.15).rgb;
  vec3 farLight=textureLod(source,uv0,5.4).rgb;
  vec3 light=.23*max(nearLight-vec3(.49),vec3(0.))+.155*max(farLight-vec3(.4),vec3(0.));
  col=pow(col,vec3(1.103,1.126,1.138))+light*vec3(1.,.65,.42);
  col=col/(1.+col*.44)*1.28+vec3(.006,.003,.004);
  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*(.002+col*.039);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`,
  });
  frame.add(new T.Mesh(new T.PlaneGeometry(2, 2), lens));

  const motion = matchMedia("(prefers-reduced-motion:reduce)");
  let t = 0,
    prev = 0,
    dirty = true,
    paused = motion.matches,
    drag = 0,
    rotation = 0;
  let width,
    height,
    mobile = false,
    nightView = false,
    view = null,
    visible = false,
    id = 0,
    first = true;
  function resize() {
    dirty = true;
    if (width === canvas.clientWidth && height === canvas.clientHeight) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    mobile = width < 720;
    camera.aspect = width / height;
    camera.fov = mobile ? 50 : 32;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(1.85, devicePixelRatio, Math.sqrt(1700000 / (width * height))),
    );
    renderer.setSize(width, height, false);
    rt.setSize(canvas.width, canvas.height);
    lens.uniforms.px.value.set(1 / canvas.width, 1 / canvas.height);
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  resize();
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    dirty = true;
  });
  viewport.observe(canvas);
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let pointer = null;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointer = e.clientX;
    },
    options,
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      pointer = null;
    },
    options,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (pointer === null) return;
      drag = clamp(drag + (pointer - e.clientX) * 0.004, -0.6, 0.6);
      pointer = e.clientX;
      dirty = true;
    },
    options,
  );
  function action(kind) {
    if (kind === "music") {
      audio.toggle();
      return;
    }
    if (kind === "left") drag = clamp(drag - 0.24, -0.6, 0.6);
    if (kind === "right") drag = clamp(drag + 0.24, -0.6, 0.6);
    if (kind === "reset") drag = 0;
    if (kind === "pause") paused = !paused;
    if (kind === "night") nightView = !nightView;
    if (kind === "lanterns" || kind === "petals") {
      paused = false;
      audio.ring();
      if (kind === "lanterns") lights.release(t);
      else {
        party.spin(t);
        beach.toss(t);
      }
    }
    dirty = true;
  }
  motion.addEventListener(
    "change",
    () => {
      paused = motion.matches;
      dirty = true;
    },
    options,
  );
  // Match the standalone beach shots by section name. Builder sections can
  // be reordered, hidden or taller than a screen, especially during RSVP.
  // Each shot sets framing, distance, yaw, elevation, rings and dusk.
  const desktop = {
    hero: [0.722, 0.512, 46.4, -0.046, 10.6, 0, 0],
    story: [0.272, 0.502, 60, 0.48, 7.4, 1, 0],
    events: [0.744, 0.494, 49, -0.205, 8.2, 0, 0.44],
    gallery: [0.5, 0.45, 50, 0.08, 10.5, 0, 1],
    dance: [0.5, 0.519, 26.9, 0.08, 12.9, 0, 1],
    venue: [0.27, 0.5, 65, -0.3, 17, 0, 0.82],
    travel: [0.741, 0.509, 78, 0.21, 23.3, 0, 1],
    faq: [0.255, 0.506, 55, -0.14, 8.4, 0, 1],
    rsvp: [0.74, 0.5, 50, -0.47, 7.8, 0, 1],
  };
  const phone = {
    hero: [0.5, 0.332, 46.6, 0, 9.1, 0, 0],
    story: [0.5, 0.271, 61, 0.42, 7, 1, 0],
    events: [0.5, 0.259, 62, -0.17, 7.8, 0, 0.44],
    gallery: [0.5, 0.28, 51, 0.08, 9, 0, 1],
    dance: [0.5, 0.4, 40.5, 0, 9.25, 0, 1],
    venue: [0.5, 0.26, 65, -0.3, 12, 0, 0.82],
    travel: [0.5, 0.257, 69, 0.38, 14, 0, 1],
    faq: [0.5, 0.25, 64, -0.12, 8, 0, 1],
    rsvp: [0.5, 0.27, 56, 0.07, 7, 0, 1],
  };
  const invitation = canvas.closest("article");
  function framing() {
    const shots = mobile ? phone : desktop;
    const top = canvas.getBoundingClientRect().top;
    let current = null;
    for (const section of invitation.children) {
      const shot = shots[section.dataset.shot ?? section.dataset.section];
      if (!shot) continue;
      const delta = section.getBoundingClientRect().top - top;
      if (current && delta > 0) {
        const f = clamp(1 - delta / height);
        const blend = f * f * (3 - 2 * f);
        return current.map((v, j) => v + (shot[j] - v) * blend);
      }
      current = shot;
    }
    return [...(current ?? shots.hero)];
  }
  // Capture scroll in both the page and the builder's nested preview pane.
  document.addEventListener(
    "scroll",
    () => {
      dirty = true;
    },
    {
      ...options,
      capture: true,
      passive: true,
    },
  );
  sizes.observe(invitation);

  function draw(ms) {
    id = requestAnimationFrame(draw);
    if (
      !width ||
      !height ||
      !visible ||
      document.hidden ||
      (!first && document.querySelector("dialog[open]")) ||
      ms - prev < 24
    )
      return;
    const dt = Math.min(0.16, (ms - prev) * 0.001);
    prev = ms;
    if (!dirty && paused) return;
    dirty = false;
    const k = paused ? 1 : 1 - Math.exp(-7 * dt);
    if (!paused) t += dt;
    rotation += (drag - rotation) * k;
    const target = framing();
    if (nightView) {
      target[6] = 1;
    }
    if (!view) view = [...target];
    view.forEach((v, j) => {
      view[j] += (target[j] - v) * k;
    });
    const [x, y, base, yaw, elevation, jewel, night] = view;
    const closeUp = mobile ? 0 : clamp((46.4 - base) / 19.5);
    const degrees = 2 * Math.tan((camera.fov * pi) / 360);
    const worldWidth = degrees * camera.aspect;
    const ringScale =
      degrees *
      10 *
      Math.min(
        mobile ? 0.118 : 0.178,
        camera.aspect * (mobile ? 0.172 : 0.104),
      );
    const distance =
      Math.max(base, (mobile ? 17.6 : 35 - 13 * closeUp) / worldWidth) *
      (1 + 0.023 * c(t * 0.41));
    const az = yaw + rotation * (1 - jewel) + 0.037 * s(t * 0.29);
    camera.position.set(
      s(az) * distance,
      elevation + 0.32 * s(t * 0.48),
      c(az) * distance,
    );
    camera.lookAt(0, 10 + 3.2 * closeUp, 0);
    camera.setViewOffset(
      width,
      height,
      (0.5 - x) * width,
      (0.5 - y) * height,
      width,
      height,
    );
    beach.move(t, night);
    party.move(t);
    lights.move(t, night);
    rings(t, jewel, ringScale, (0.48 - yaw) * 0.58);
    lens.uniforms.focus.value = distance + (10 - distance) * jewel;
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(frame, ortho);
    if (first) {
      ready();
      first = false;
    }
  }

  id = requestAnimationFrame(draw);
  return {
    action,
    dispose() {
      cancelAnimationFrame(id);
      controller.abort();
      sizes.disconnect();
      viewport.disconnect();
      audio.dispose();
      for (const root of [frame, scene])
        root.traverse((o) => {
          o.geometry?.dispose();
          o.skeleton?.dispose();
          o.shadow?.dispose();
          for (const m of [o.material].flat()) {
            if (!m) continue;
            for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
            m.dispose();
          }
        });
      rt.dispose();
      renderer.dispose();
    },
  };
}

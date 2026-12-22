import * as T from "three";

// Positions stay in the middle of the opening. Pitch is interpolated
// independently so the sightline never flips as the camera crosses z=0.
export function palaceFlight(camera: T.PerspectiveCamera, host: HTMLElement) {
  const article = host.parentElement!;
  const path = new T.CatmullRomCurve3(
    [
      [0, 2.32, 21],
      [1.95, 1.5, 15],
      [1.22, 0.92, 9.4],
      [0.29, 1.04, 5.55],
      [0, 1.32, 2.48],
      [0, 1.39, 0.1],
      [0, 1.42, -2.5],
      [-0.12, 1.59, -4.94],
      [-0.48, 1.84, -7.28],
      [0, 1.45, -9.54],
    ].map((p) => new T.Vector3(...p)),
    false,
    "catmullrom",
    0.46,
  );
  const tilt = [
    0.122, 0.094, 0.12, 0.144, 0.112, 0.069, 0.047, 0.051, 0.014, 0.127,
  ];
  const point = new T.Vector3();
  let ride = 0,
    direction = 0;
  const toggle = (value: number) => {
    direction = value;
    host.toggleAttribute("data-riding", direction !== 0);
    host.toggleAttribute("data-inside", ride === 1);
  };
  const travel = () => {
    if (host.hasAttribute("data-paused")) return;
    toggle(ride === 1 ? -1 : 1);
  };
  function skip() {
    if (!direction) return;
    ride = direction > 0 ? 1 : 0;
    toggle(0);
  }
  const events = new AbortController();
  article.addEventListener("palace-enter", travel, { signal: events.signal });

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !host.hasAttribute("data-paused")) skip();
    },
    { signal: events.signal },
  );
  // Project the full dais into the free space beside or above the reply.
  // A shifted lens keeps the columns vertical, including on narrow phones.
  function frameStage(width: number, height: number, top: number) {
    const section = article.querySelector<HTMLElement>('[data-section="rsvp"]');
    if (!section) return;
    const panel = section.getBoundingClientRect();
    const offset = panel.top - top;
    const stacked = host.hasAttribute("data-stacked");
    const band = stacked ? Math.min(width * 0.72, height * 0.35) : height;
    const open = stacked ? width : width - panel.width - width * 0.04;
    if (stacked) {
      const clip = Math.max(0, band - offset);
      const value = Math.round(clip) + "px";
      if (section.style.getPropertyValue("--reply-clip") !== value)
        section.style.setProperty("--reply-clip", value);
    }
    const mix =
      T.MathUtils.smoothstep(height - offset, height * 0.19, height * 0.96) *
      T.MathUtils.smoothstep(offset + panel.height, 0, height * 0.43);
    if (!mix) return;
    const amount = host.hasAttribute("data-paused") ? Number(mix > 0.5) : mix;
    // At z=-8.55 the widest step subtends 2 * 2.38 / 3.78.
    const focal = Math.min(open / 1.37, band / 0.965);
    const fov = T.MathUtils.radToDeg(2 * Math.atan(height / (2 * focal)));
    camera.position.lerp(centre, amount);
    camera.quaternion.slerp(forward, amount);
    camera.fov = T.MathUtils.lerp(camera.fov, fov, amount);
    camera.setViewOffset(
      width,
      height,
      (amount * (width - open)) / 2,
      (amount * (height - band)) / 2,
      width,
      height,
    );
    return amount;
  }
  const centre = new T.Vector3(0, 2.18, -8.55),
    forward = new T.Quaternion();
  return {
    skip,
    move(
      delta: number,
      time: number,
      progress: number,
      pan: T.Vector2,
      rect: DOMRect,
    ) {
      if (direction) {
        ride = T.MathUtils.clamp(ride + (direction * delta) / 11, 0, 1);
        if ((direction === 1 && ride === 1) || (direction === -1 && ride === 0))
          toggle(0);
      }
      const travel = T.MathUtils.smoothstep(progress, 0, 0.66);
      const t = travel + (1 - travel) * T.MathUtils.smoothstep(ride, 0, 1);
      const narrow = T.MathUtils.clamp(1 - camera.aspect, 0, 0.78);
      const entrance = T.MathUtils.smoothstep(t, 0.18, 0.47);
      const interior = T.MathUtils.smoothstep(t, 0.62, 1);
      const room = 1 - entrance + 0.13 + 0.35 * interior;
      path.getPoint(t, point);
      point.z += narrow * (7 * (1 - entrance) + 3.2 * interior);
      point.x += room * (pan.x * 0.55 + 0.085 * Math.sin(time * 0.22));
      point.y += room * pan.y * 0.12;
      // After arriving, drift sideways with the chapters, keeping the
      // decorated pavilion in view through the last RSVP step.
      const arc = Math.sin(
        Math.PI * 2 * T.MathUtils.smoothstep(progress, 0.66, 1),
      );
      point.x += interior * arc * (1.23 - narrow);
      // A deliberate entry travels past the front row to a portrait of
      // the seated couple. Scrolling away returns to the wider hall.
      const portrait =
        T.MathUtils.smootherstep(ride, 0.73, 1) *
        (1 - T.MathUtils.smoothstep(progress, 0, 0.17));
      point.z = T.MathUtils.lerp(
        point.z,
        -11.68 + Math.max(0, 0.49 - camera.aspect) * 4,
        portrait,
      );
      point.y = T.MathUtils.lerp(point.y, 1.77, portrait);
      point.x *= 1 - 0.75 * portrait;
      camera.position.copy(point);
      const segment = t * (tilt.length - 1),
        i = Math.min(tilt.length - 2, Math.floor(segment));
      const pitch = T.MathUtils.lerp(
        tilt[i],
        tilt[i + 1],
        T.MathUtils.smoothstep(segment - i, 0, 1),
      );
      camera.lookAt(
        point.x * (0.73 - 0.02 * entrance - 0.37 * interior),
        point.y + T.MathUtils.lerp(pitch * 5, -0.106, portrait),
        point.z - 5,
      );
      const fov = T.MathUtils.lerp(
        46 + entrance * 15 + interior * (3 + 12 * narrow),
        Math.max(
          53,
          T.MathUtils.radToDeg(
            2 * Math.atan(0.41 / Math.max(0.32, camera.aspect)),
          ),
        ),
        portrait,
      );
      if (Math.abs(fov - camera.fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      if (camera.view?.enabled) camera.clearViewOffset();
      const finale = frameStage(rect.width, rect.height, rect.top) ?? 0;
      return T.MathUtils.lerp(t, 1, finale);
    },
    dispose() {
      events.abort();
      host.removeAttribute("data-inside");
      host.removeAttribute("data-riding");
    },
  };
}

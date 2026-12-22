"use client";

import { useEffect, useRef } from "react";

// A single instanced mesh, lit independently of the photograph.
export default function Petals({ colors }: { colors: readonly string[] }) {
  const palette = useRef(colors);
  useEffect(() => {
    palette.current = colors;
  }, [colors]);
  const surface = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = surface.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let cleanup: (() => void) | undefined;
    async function start() {
      if (motion.matches) return;
      const T = await import("three");
      if (
        disposed ||
        motion.matches ||
        !canvas.getContext("webgl2", { alpha: true, antialias: true })
      )
        return;
      const renderer = new T.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
      });
      const world = new T.Scene();
      // A tap over the landscape sends a handful of petals into the air.
      const hero = canvas.parentElement!;
      const burst = { x: 0, y: 0, start: -10 };
      function scatter(event: PointerEvent) {
        if ((event.target as Element).closest("a, button")) return;
        const rect = canvas.getBoundingClientRect();
        burst.x = (event.clientX - rect.left) / rect.width - 0.5;
        burst.y = 0.5 - (event.clientY - rect.top) / rect.height;
        burst.start = time;
      }
      hero.addEventListener("pointerdown", scatter);
      const camera = new T.PerspectiveCamera(48, 1, 0.1, 50);
      const geometry = new T.PlaneGeometry(1, 1, 10, 8);
      const vertices = geometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const x = vertices.getX(i),
          y = vertices.getY(i);
        const width = Math.sqrt(Math.max(0, 1 - 4 * y * y)) * (0.76 + y * 0.44);
        vertices.setXYZ(
          i,
          x * width,
          y,
          0.72 * x * x + y * y * 0.42 + 0.09 * Math.sin(x * 6 + y),
        );
      }
      geometry.computeVertexNormals();
      const material = new T.MeshStandardMaterial({
        side: T.DoubleSide,
        roughness: 0.6,
        transparent: true,
        opacity: 0.88,
      });
      const petals = new T.InstancedMesh(geometry, material, 48);
      petals.frustumCulled = false;
      let applied: readonly string[] | undefined;
      const state = Array.from({ length: petals.count }, () => {
        return {
          x: Math.random(),
          y: Math.random(),
          depth: 4 + Math.random() * 9,
          size: 0.05 + Math.random() * 0.072,
          rate: 0.035 + Math.random() * 0.048,
        };
      });
      const sun = new T.DirectionalLight(0xffe7c1, 3);
      sun.position.set(3, 5, 3);
      world.add(petals, sun, new T.HemisphereLight(0xfff1e6, 0xffa6a7, 1.6));
      const dummy = new T.Object3D();
      const resize = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = canvas;
        if (!w || !h) return;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        petals.count = w < 720 ? 24 : state.length;
      });
      resize.observe(canvas);
      let frame = 0,
        last = 0,
        time = 0,
        target = 0,
        wind = 0;
      function track(e: PointerEvent) {
        target = (e.clientX / innerWidth - 0.5) * 0.12;
      }
      function draw(now: number) {
        frame = requestAnimationFrame(draw);
        if (now - last < 32) return;
        time += Math.min(0.06, (now - last) / 1000);
        last = now;
        // Preserve the WebGL context and trajectories through photo changes.
        if (applied !== palette.current) {
          applied = palette.current;
          const shades = applied.map((color) => new T.Color(color));
          for (let i = 0; i < state.length; i++) {
            petals.setColorAt(i, shades[i % shades.length]);
          }
          petals.instanceColor!.needsUpdate = true;
        }
        wind += (target - wind) * 0.05;
        for (let i = 0; i < petals.count; i++) {
          const p = state[i];
          const phase = time * (p.rate * 20) + i;
          const height = 2 * p.depth * Math.tan((24 * Math.PI) / 180);
          const fall = (p.y + time * p.rate) % 1;
          const drift =
            (p.x + time * 0.018 + Math.sin(phase) * 0.025 + wind + 1) % 1;
          dummy.position.set(
            (drift - 0.5) * height * camera.aspect * 1.15,
            (0.5 - fall) * height * 1.12,
            -p.depth,
          );
          dummy.rotation.set(phase, Math.sin(phase * 1.2), i + time * 0.9);
          dummy.scale.setScalar(
            p.size * Math.min(1, fall * 14, (1 - fall) * 14),
          );
          if (i < 8) {
            const t = time - burst.start;
            const angle = (i / 8) * Math.PI * 2;
            const distance = (0.16 + p.rate) * t;
            dummy.position.set(
              (burst.x * camera.aspect + distance * Math.cos(angle)) * height,
              (burst.y + distance * Math.sin(angle) + 0.17 * t - 0.19 * t * t) *
                height,
              -p.depth,
            );
            dummy.scale.setScalar(p.size * Math.max(0, 1.4 - t));
          }
          dummy.updateMatrix();
          petals.setMatrixAt(i, dummy.matrix);
        }
        petals.instanceMatrix.needsUpdate = true;
        renderer.render(world, camera);
      }
      let inView = false;
      function update() {
        cancelAnimationFrame(frame);
        if (inView && !motion.matches && !document.hidden)
          frame = requestAnimationFrame(draw);
      }
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        update();
      });
      observer.observe(canvas);
      document.addEventListener("visibilitychange", update);
      window.addEventListener("pointermove", track);
      cleanup = () => {
        cancelAnimationFrame(frame);
        hero.removeEventListener("pointerdown", scatter);
        resize.disconnect();
        observer.disconnect();
        window.removeEventListener("pointermove", track);
        document.removeEventListener("visibilitychange", update);
        geometry.dispose();
        material.dispose();
        petals.dispose();
        renderer.dispose();
      };
    }
    function refresh() {
      cleanup?.();
      cleanup = undefined;
      void start().catch(() => cleanup?.());
    }
    motion.addEventListener("change", refresh);
    void start().catch(() => cleanup?.());
    return () => {
      disposed = true;
      motion.removeEventListener("change", refresh);
      cleanup?.();
    };
  }, []);
  return <canvas ref={surface} aria-hidden="true" className="wc-petals" />;
}

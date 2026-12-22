import { useEffect, useRef } from "react";
import s from "./ivory.module.css";

// Rounded lathed profiles and a studio reflection strip keep the bands light on mobile.
export default function Rings({ label }: { label: string }) {
  const holder = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const button = holder.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let cleanup: (() => void) | undefined;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || disposed) return;
        observer.disconnect();
        const T = await import("three");
        if (disposed) return;
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
        });
        if (!context) return;
        const renderer = new T.WebGLRenderer({
          canvas,
          context,
          antialias: true,
          alpha: true,
        });
        renderer.setSize(500, 300, false);
        const scene = new T.Scene();
        const camera = new T.OrthographicCamera(
          -2.6,
          2.6,
          1.56,
          -1.56,
          0.1,
          30,
        );
        camera.position.z = 8;

        const studio = document.createElement("canvas");
        studio.width = 512;
        studio.height = 256;
        const ctx = studio.getContext("2d")!;
        const gradient = ctx.createLinearGradient(0, 0, 0, 256);
        [
          "#fffef6",
          "#fff8db",
          "#655845",
          "#fff",
          "#342014",
          "#e5c59c",
          "#fff",
        ].forEach((c, i) => gradient.addColorStop(i / 6, c));
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 512, 256);
        for (const x of [40, 170, 250, 395]) {
          ctx.fillStyle = "#fff";
          ctx.fillRect(x, 0, 23, 210);
          ctx.fillStyle = "#292015";
          ctx.fillRect(x + 24, 15, 8, 170);
        }
        const env = new T.CanvasTexture(studio);
        env.mapping = T.EquirectangularReflectionMapping;
        env.colorSpace = T.SRGBColorSpace;
        scene.environment = env;
        const gold = new T.MeshStandardMaterial({
          color: 0xffcf76,
          metalness: 1,
          roughness: 0.18,
          envMapIntensity: 1.35,
        });
        const profile = new T.Shape();
        profile.moveTo(0.86, -0.11);
        profile.bezierCurveTo(0.86, -0.19, 1, -0.19, 1, -0.09);
        profile.lineTo(1, 0.09);
        profile.bezierCurveTo(1, 0.19, 0.86, 0.19, 0.86, 0.11);
        profile.lineTo(0.86, -0.11);
        const band = new T.LatheGeometry(profile.getPoints(8), 96);
        const pair = new T.Group();
        const a = new T.Mesh(band, gold);
        const b = new T.Mesh(band, gold);
        a.position.x = -0.64;
        b.position.x = 0.64;
        a.rotation.set(0.75, 0, -0.5);
        b.rotation.set(-0.92, 0, 0.55);
        b.scale.set(0.95, 0.78, 0.95);
        // The solitaire is a cut stone with a flat table, crown and pavilion.
        const facets = new T.LatheGeometry(
          [
            new T.Vector2(0, 0),
            new T.Vector2(0.265, 0.21),
            new T.Vector2(0.265, 0.234),
            new T.Vector2(0.166, 0.37),
            new T.Vector2(0, 0.37),
          ],
          10,
        ).toNonIndexed();
        facets.computeVertexNormals();
        const bright = new T.MeshStandardMaterial({
          color: 0xe1f4ff,
          metalness: 0.77,
          roughness: 0.055,
          envMapIntensity: 2.25,
          flatShading: true,
        });
        const mount = new T.Group();
        mount.position.set(0, 0, 1.02);
        mount.rotation.x = Math.PI / 2;
        const jewel = new T.Mesh(facets, bright);
        const prong = new T.CylinderGeometry(0.021, 0.031, 0.27, 8);
        const rim = new T.TorusGeometry(0.972, 0.02, 7, 80);
        const stud = new T.OctahedronGeometry(0.052);
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3;
          const claw = new T.Mesh(prong, gold);
          claw.position.set(
            Math.cos(angle) * 0.203,
            0.13,
            Math.sin(angle) * 0.203,
          );
          mount.add(claw);
        }
        for (const side of [-1, 1]) {
          const edge = new T.Mesh(rim, gold);
          edge.position.y = side * 0.128;
          edge.rotation.x = Math.PI / 2;
          a.add(edge);
          for (let i = 0; i < 8; i++) {
            const angle = side * (0.29 + i * 0.127);
            const gem = new T.Mesh(stud, bright);
            gem.position.set(Math.sin(angle), 0, Math.cos(angle));
            b.add(gem);
          }
        }
        mount.add(jewel);
        b.add(mount);
        pair.add(a, b);
        scene.add(pair);
        let frame = 0,
          previous = 0,
          rotation = 0,
          target = 0,
          tilt = 0,
          active = false,
          phase = 0;
        const draw = (time: number) => {
          frame = 0;
          if (!active || document.hidden) return;
          const resting =
            Math.abs(target - rotation) + Math.abs(tilt - pair.rotation.x) <
            0.002;
          if (!motion.matches && resting && time - previous < 37) {
            animate();
            return;
          }
          if (!motion.matches) phase += Math.min(time - previous, 65) / 1000;
          const ease = motion.matches
            ? 1
            : 1 - Math.exp(-Math.min(time - previous, 50) / 260);
          previous = time;
          rotation += (target - rotation) * ease;
          pair.rotation.y = rotation + 0.32 * Math.sin(phase * 1.3);
          pair.rotation.z = 0.085 * Math.sin(phase * 1.7);
          pair.position.y = 0.095 * Math.sin(phase * 1.86);
          jewel.rotation.y = phase * 0.42;
          pair.rotation.x += (tilt - pair.rotation.x) * ease;
          renderer.render(scene, camera);
          if (!motion.matches) animate();
        };
        const animate = () => {
          if (!frame) frame = requestAnimationFrame(draw);
        };
        let origin = 0,
          initial = 0,
          moved = false;
        const grab = (e: PointerEvent) => {
          origin = e.clientX;
          initial = target;
          moved = false;
          button.setPointerCapture(e.pointerId);
        };
        const spin = (e: MouseEvent) => {
          if (moved && e.detail) return;
          target += motion.matches ? Math.PI / 6 : Math.PI * 2;
          animate();
        };
        const follow = (e: PointerEvent) => {
          if (
            button.hasPointerCapture(e.pointerId) &&
            Math.abs(e.clientX - origin) > 5
          ) {
            moved = true;
            target = initial + (e.clientX - origin) * 0.035;
            animate();
          }
          if (motion.matches) return;
          const rect = button.getBoundingClientRect();
          tilt = ((e.clientY - rect.top) / rect.height - 0.5) * 1.4;
          animate();
        };
        const reset = () => {
          tilt = 0;
          animate();
        };
        const viewport = new IntersectionObserver(([entry]) => {
          active = entry.isIntersecting;
          if (active) animate();
        });
        viewport.observe(button);
        document.addEventListener("visibilitychange", animate);
        motion.addEventListener("change", animate);
        button.addEventListener("pointerdown", grab);
        button.addEventListener("click", spin);
        button.addEventListener("pointermove", follow);
        button.addEventListener("pointerleave", reset);
        button.append(canvas);
        button.disabled = false;
        if (!motion.matches) rotation = -1.1;
        animate();
        cleanup = () => {
          viewport.disconnect();
          document.removeEventListener("visibilitychange", animate);
          motion.removeEventListener("change", animate);
          cancelAnimationFrame(frame);
          button.removeEventListener("pointerdown", grab);
          button.removeEventListener("click", spin);
          button.removeEventListener("pointermove", follow);
          button.removeEventListener("pointerleave", reset);
          canvas.remove();
          for (const geometry of [facets, prong, rim, stud, band])
            geometry.dispose();
          bright.dispose();
          gold.dispose();
          env.dispose();
          renderer.dispose();
        };
      },
      { rootMargin: "180px" },
    );
    observer.observe(button);
    return () => {
      disposed = true;
      observer.disconnect();
      cleanup?.();
    };
  }, []);
  return (
    <button
      className={s.rings}
      ref={holder}
      disabled
      title={label}
      aria-label={label}
    >
      <span aria-hidden>⚭</span>
    </button>
  );
}

"use client";

import { useEffect, useRef } from "react";
import embrace from "./embrace.webp";
import { paint } from "./procession";
import s from "./royal.module.css";

export default function Walk({ skip }: { skip: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const surface = canvas.current!;
    const pose = new Image();
    pose.addEventListener("load", render);
    pose.src = embrace.src;
    const context = surface.getContext("2d");
    const entry = surface.closest<HTMLElement>("#top")!;
    const church = entry.querySelector<HTMLImageElement>("picture img")!;
    const hall = entry.querySelector<HTMLImageElement>("section > img")!;
    const start = entry.querySelector<HTMLButtonElement>("[data-walk]")!;
    const dest = entry.querySelector<HTMLElement>("#couple")!;
    const skip = skipButton.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      progress = 0,
      active = false,
      landed = false;
    function render() {
      if (!context || !church.naturalWidth) return;
      paint(context, church, hall, pose, progress);
      surface.style.visibility = "visible";
    }
    function size() {
      const ratio = Math.min(
        devicePixelRatio,
        2,
        1920 / Math.max(surface.clientWidth, surface.clientHeight),
      );
      surface.width = Math.round(surface.clientWidth * ratio);
      surface.height = Math.round(surface.clientHeight * ratio);
      render();
    }
    function land() {
      if (landed) return;
      landed = true;
      dest.scrollIntoView({ behavior: "instant", block: "start" });
      history.replaceState(history.state, "", "#couple");
      dest.tabIndex = -1;
      dest.focus({ preventScroll: true });
    }
    function reset() {
      cancelAnimationFrame(frame);
      active = false;
      progress = 0;
      delete entry.dataset.walking;
      entry.style.removeProperty("--reveal");
      skip.hidden = true;
      render();
    }
    function finish() {
      land();
      reset();
    }
    function begin() {
      if (active) return;
      landed = false;
      if (
        reduced.matches ||
        !context ||
        !church.naturalWidth ||
        !hall.naturalWidth
      ) {
        finish();
        return;
      }
      active = true;
      entry.dataset.walking = "";
      skip.hidden = false;
      skip.focus({ preventScroll: true });
      const before = performance.now();
      function tick(now: number) {
        progress = Math.min(1, (now - before) / 5500);
        if (progress >= 0.88 && !landed) land();
        if (progress >= 1) {
          reset();
          return;
        }
        render();
        const u = Math.max(0, (progress - 0.88) / 0.12);
        entry.style.setProperty("--reveal", String(u * u * (3 - 2 * u)));
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    function interrupt(e: Event) {
      if (!active) return;
      if (e instanceof KeyboardEvent) {
        if (e.key === "Escape") finish();
        else if (
          [
            "ArrowDown",
            "ArrowUp",
            "PageDown",
            "PageUp",
            "Tab",
            "Home",
            "End",
          ].includes(e.key)
        )
          reset();
      } else if (e.type === "change") finish();
      else if (!(
        e.target instanceof Element && e.target.closest("button") === skip
      ))
        reset();
    }
    const observer = new ResizeObserver(size);
    observer.observe(surface);
    const events = ["wheel", "touchmove", "keydown", "pointerdown"];
    events.forEach((name) =>
      window.addEventListener(name, interrupt, { passive: true }),
    );
    reduced.addEventListener("change", interrupt);
    church.addEventListener("load", size);
    start.addEventListener("click", begin);
    skip.addEventListener("click", finish);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      pose.removeEventListener("load", render);
      events.forEach((name) => window.removeEventListener(name, interrupt));
      reduced.removeEventListener("change", interrupt);
      church.removeEventListener("load", size);
      start.removeEventListener("click", begin);
      skip.removeEventListener("click", finish);
    };
  }, []);
  return (
    <>
      <canvas className={s.walk} ref={canvas} aria-hidden="true" />
      <button type="button" className={s.skip} hidden ref={skipButton}>
        {skip} ›
      </button>
    </>
  );
}

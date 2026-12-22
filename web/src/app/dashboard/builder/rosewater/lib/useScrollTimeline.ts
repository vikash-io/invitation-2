"use client";

// Drives a paused Anime.js timeline from scroll position through a section.
// The section's scroll progress (0 when its top is `lead` of the way up the screen, 1 when its
// end reaches the bottom), so a scene is already coming alive as it scrolls in instead of
// arriving as an empty screen. A scene whose pieces fly in from beyond its edges uses lead 0,
// so it only starts once it fills the screen (otherwise they'd be cut off at its top edge). It is eased toward smoothly, so motion glides instead of jumping with the wheel.
// The timeline is built in "progress milliseconds": 0..1000.

import { useEffect, type RefObject } from "react";
import { createScope, type Timeline } from "animejs";

export const TL = 1000;
const LEAD = 0.75;

// Hidden continue buttons must stay out of the tab order as the timeline reverses.
export function sceneSeeker(el: HTMLElement, timeline: Timeline | null) {
  const advance = el.querySelector<HTMLButtonElement>(".hook");
  const actions = el.querySelector<HTMLElement>(
    ".h-card,.r-card,.env-card,.close-actions",
  );
  const links = Array.from(
    el.querySelectorAll<HTMLElement>(".o-item a, .fam-expand"),
    (link) => link.parentElement!,
  );
  const seal = el.querySelector<HTMLButtonElement>("[data-unseal]");
  return function seek(progress: number) {
    const opened = progress >= 0.8;
    if (seal) {
      if (seal.hidden !== opened) seal.hidden = opened;
      seal.toggleAttribute("data-lifted", progress > 0.34);
    }
    timeline?.seek(progress * TL);
    for (const row of links) {
      const hidden = Number(row.style.opacity || (timeline ? 0 : 1)) < 0.45;
      if (row.inert !== hidden) row.inert = hidden;
    }
    if (actions) {
      const hidden = actions.classList.contains("env-card")
        ? !opened
        : Number(actions.style.opacity || (timeline ? 0 : 1)) < 0.45;
      if (actions.inert !== hidden) actions.inert = hidden;
    }
    if (advance) {
      const hidden = Number(advance.style.opacity) < 0.5;
      if (advance.disabled !== hidden) advance.disabled = hidden;
    }
  };
}

// Batch measurements before writing any SVG transforms. Only currently
// visible chapters need intermediate frames during a long jump.
type Track = {
  el: HTMLElement;
  lead: number;
  shown: number;
  target: number;
  seek: (p: number) => void;
};
const tracks = new Set<Track>();
let frame = 0,
  dirty = false,
  previous = 0;
function update(now: number) {
  frame = 0;
  const dt = previous ? Math.min(80, now - previous) : 16.67;
  const ease = 1 - Math.exp(-dt / 90);
  if (dirty) {
    const height = window.innerHeight;
    for (const item of tracks) {
      const { top, height: h } = item.el.getBoundingClientRect();
      const lead = item.lead * height;
      item.target = Math.max(
        0,
        Math.min(1, (lead - top) / Math.max(1, h - height + lead)),
      );
      if ((top >= height || top + h < 0) && item.target !== item.shown)
        item.shown = NaN;
    }
    dirty = false;
  }
  let pending = false;
  for (const item of tracks) {
    if (item.shown === item.target) continue;
    const gap = item.target - item.shown;
    const jump = !Number.isFinite(gap) || Math.abs(gap) < 0.00065;
    item.shown = jump ? item.target : item.shown + gap * ease;
    item.seek(item.shown);
    if (!jump) pending = true;
  }
  previous = pending ? now : 0;
  if (pending) frame = requestAnimationFrame(update);
}
function invalidate() {
  dirty = true;
  if (!frame) frame = requestAnimationFrame(update);
}
export function followScroll(
  el: HTMLElement,
  lead: number,
  seek: (p: number) => void,
) {
  const item: Track = { el, lead, seek, shown: NaN, target: 0 };
  tracks.add(item);
  window.addEventListener("scroll", invalidate, { passive: true });
  window.addEventListener("resize", invalidate);
  const observer = new ResizeObserver(invalidate);
  observer.observe(el);
  observer.observe(document.body);
  invalidate();
  return () => {
    observer.disconnect();
    tracks.delete(item);
    if (tracks.size) return;
    window.removeEventListener("scroll", invalidate);
    window.removeEventListener("resize", invalidate);
    cancelAnimationFrame(frame);
    frame = previous = 0;
  };
}

export function useScrollTimeline(
  root: RefObject<HTMLElement | null>,
  build: () => Timeline,
  { lead: leadShare = LEAD } = {},
) {
  useEffect(() => {
    const el = root.current;
    if (!el || el.closest(".rw-compact")) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    const syncMotion = () => {
      dispose?.();
      dispose = undefined;
      if (motion.matches) return;

      const s: { tl: Timeline | null } = { tl: null };
      const scope = createScope({ root }).add(() => {
        s.tl = build();
      });
      const stop = followScroll(el, leadShare, sceneSeeker(el, s.tl));
      dispose = () => {
        stop();
        scope.revert();
        // Static layouts show the actions even if the timeline hid them.
        sceneSeeker(el, null)(1);
      };
    };
    syncMotion();
    motion.addEventListener("change", syncMotion);
    return () => {
      motion.removeEventListener("change", syncMotion);
      dispose?.();
    };
    // The caller defines build inline. Only rebuild when motion is re-enabled.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);
}

import { useRef, type PointerEvent } from "react";

// Capture only deliberate horizontal drags, leaving scrolling and zoom to the browser.
export function useSwipe(move: (by: number) => void) {
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  function finish(e: PointerEvent<HTMLElement>) {
    const origin = start.current;
    if (!origin || origin.id !== e.pointerId) return;
    start.current = null;
    const el = e.currentTarget;
    delete el.dataset.swiping;
    el.style.removeProperty("--pull");
    const dx = origin.x - e.clientX;
    if (
      e.type === "pointerup" &&
      Math.abs(dx) > Math.max(45, Math.abs(origin.y - e.clientY) * 1.5)
    )
      move(Math.sign(dx));
  }
  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!e.isPrimary) {
        start.current = null;
        delete e.currentTarget.dataset.swiping;
        e.currentTarget.style.removeProperty("--pull");
        return;
      }
      if (
        e.button !== 0 ||
        (e.target as Element).closest("a,button,input,select,nav")
      )
        return;
      start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const origin = start.current;
      if (!origin || origin.id !== e.pointerId || !e.buttons) return;
      const dx = e.clientX - origin.x;
      const dy = e.clientY - origin.y;
      const el = e.currentTarget;
      if (!el.dataset.swiping) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.5) {
          start.current = null;
          return;
        }
        el.setPointerCapture(e.pointerId);
        el.dataset.swiping = "true";
      }
      el.style.setProperty(
        "--pull",
        Math.max(-1, Math.min(dx / 120, 1)).toFixed(3),
      );
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture(e: PointerEvent<HTMLElement>) {
      // On touch, taking capture releases the child that received pointerdown.
      if (e.target === e.currentTarget) finish(e);
    },
  };
}

// Keep pointer tracking local to the surface without rendering on every move.
export const tilt = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    if (
      e.pointerType === "touch" ||
      e.buttons ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty(
      "--mx",
      ((e.clientX - rect.left) / rect.width - 0.5).toFixed(3),
    );
    el.style.setProperty(
      "--my",
      ((e.clientY - rect.top) / rect.height - 0.5).toFixed(3),
    );
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) {
    e.currentTarget.style.removeProperty("--mx");
    e.currentTarget.style.removeProperty("--my");
  },
};

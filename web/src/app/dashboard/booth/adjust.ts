import { useEffect, useRef, type PointerEvent } from "react";
import { clamp, width, height, type Adjustment } from "./framing";

type Point = { x: number; y: number };

function measure(points: Map<number, Point>) {
  const [a, b] = points.values();
  if (!b) return { ...a, distance: 0 };
  return {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

export function useDrag(enabled: boolean, change: (update: (previous: Adjustment) => Adjustment) => void) {
  const points = useRef(new Map<number, Point>());
  useEffect(() => {
    if (!enabled) points.current.clear();
  }, [enabled]);
  if (!enabled) return {};
  return {
    onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
      if (points.current.size >= 2) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      points.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    },
    onLostPointerCapture(event: PointerEvent<HTMLCanvasElement>) {
      points.current.delete(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
      const active = points.current;
      if (!active.has(event.pointerId)) return;
      const before = measure(active);
      active.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const after = measure(active);
      const ratio = width / event.currentTarget.getBoundingClientRect().width;
      const zoom = before.distance > 5 ? after.distance / before.distance : 1;
      change(previous => ({
        x: clamp(previous.x + (after.x - before.x) * ratio, -width * 0.36, width * 0.36),
        y: clamp(previous.y + (after.y - before.y) * ratio, -height * 0.3, height * 0.3),
        zoom: clamp(previous.zoom * zoom, 0.6, 1.8),
      }));
    },
  };
}

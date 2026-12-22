import { useState, type PointerEvent } from "react";
import { useWedding } from "../lib/wedding";
import s from "./details.module.css";

export function depth(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const { left, top, width, height } = el.getBoundingClientRect();
  const x = e.type === "pointerleave" ? 0 : (e.clientX - left) / width - 0.5;
  const y = e.type === "pointerleave" ? 0 : (e.clientY - top) / height - 0.5;
  el.style.setProperty("--dx", String(x));
  el.style.setProperty("--dy", String(y));
}

export function Candles() {
  const { t } = useWedding();
  const [lit, setLit] = useState(true);
  return (
    <button
      type="button"
      className={s.candles}
      aria-pressed={lit}
      onClick={() => setLit(!lit)}
      aria-label={t("Candlelight", "மெழுகுவர்த்தி ஒளி")}
    >
      {[0, 1, 2].map((i) => (
        <i key={i} aria-hidden="true" />
      ))}
    </button>
  );
}

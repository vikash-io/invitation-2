import type { CSSProperties } from "react";
import s from "./finale.module.css";

export function Lantern({ index }: { index: number }) {
  return (
    <span
      className={s.lantern}
      style={
        {
          "--wind":
            (index % 2 === 0 ? 1 : -1) * (16 + ((index * 13) % 25)) + "vw",
        } as CSSProperties
      }
    >
      <span>
        {Array.from({ length: 10 }, (_, i) => (
          <i
            key={i}
            style={{
              transform: "rotateY(" + 36 * i + "deg) translateZ(1.535em)",
            }}
          />
        ))}
        <b />
      </span>
    </span>
  );
}

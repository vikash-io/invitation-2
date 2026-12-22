import { useId } from "react";
import s from "./personal.module.css";

// Animate real depth around the point guests touch, keeping the layer out of hit testing.
export function scatter(source: HTMLElement | MouseEvent, count: number) {
  const layer = document.createElement("div");
  layer.className = s.shower;
  layer.setAttribute("aria-hidden", "true");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const b =
    source instanceof MouseEvent
      ? { left: source.clientX, top: source.clientY, width: 0, height: 0 }
      : source.getBoundingClientRect();
  const x = b.left + b.width / 2,
    y = b.top + b.height / 2;
  document.body.querySelector("." + s.shower)?.remove();
  document.body.append(layer);
  for (let i = 0; i < count; i++) {
    const petal = document.createElement("i");
    layer.append(petal);
    const full = count > 30,
      dx = (Math.random() - 0.5) * innerWidth * (full ? 1.05 : 0.43);
    const start = full ? Math.random() * innerWidth : x;
    petal.style.left = start + "px";
    petal.style.top = (full ? -40 : y) + "px";
    if (reduce) {
      petal.style.left = (100 * i) / count + "%";
      petal.style.top = 6 + 3 * Math.sin(i) + "%";
      continue;
    }
    const drift = full ? dx * 0.22 : dx;
    const spin = 180 + Math.random() * 540,
      depth = Math.random() * 230 - 110;
    petal.animate(
      [
        { transform: "translate3d(0,0,0)", opacity: 0 },
        {
          transform:
            "translate3d(" +
            drift * 0.52 +
            "px," +
            (full ? innerHeight * 0.28 : -Math.random() * 115) +
            "px," +
            depth +
            "px) rotate(" +
            spin / 2 +
            "deg) rotateX(155deg)",
          opacity: 0.98,
          offset: 0.32,
        },
        { opacity: 0.83, offset: 0.7 },
        {
          transform:
            "translate3d(" +
            drift +
            "px," +
            (full ? innerHeight * 1.2 : 210) +
            "px," +
            depth * 0.7 +
            "px) rotate(" +
            spin +
            "deg) rotateX(560deg)",
          opacity: 0,
        },
      ],
      {
        duration: (full ? 3200 : 1600) + Math.random() * 900,
        delay: Math.random() * (full ? 1300 : 250),
        fill: "both",
      },
    );
  }
  setTimeout(() => layer.remove(), reduce ? 1700 : 5600);
}

export function Butterflies() {
  const id = useId();
  return (
    <div className={s.flight} aria-hidden>
      <svg viewBox="0 0 0 0" width="0" height="0">
        <defs>
          <radialGradient id={id} cx=".08" cy=".65" r=".91">
            <stop stopColor="#6b3033" />
            <stop offset=".22" stopColor="#ce7352" />
            <stop offset=".5" stopColor="#f7a481" />
            <stop offset=".76" stopColor="#db7181" />
            <stop offset=".98" stopColor="#6d2737" />
          </radialGradient>
          <g id={id + "wing"} stroke="#753737" strokeWidth="1.3">
            <path
              fill={"url(#" + id + ")"}
              d="M2 65Q11 27 62 6Q86 -4 92 4Q98 17 89 29Q89 40 79 44Q78 55 64 57Q80 65 64 77Q65 87 53 87Q45 100 35 94Q28 100 19 90L15 100L13 82Q4 81 2 65Z"
            />
            <path
              d="M2 65Q25 51 64 57M2 65Q35 37 87 26M2 65Q25 33 85 6M2 65Q52 39 80 42M2 65Q41 64 62 73M2 65L48 87M2 65L24 89"
              opacity=".65"
              fill="none"
            />
            {[
              [84, 10, 4],
              [80, 20, 3],
              [73, 30, 2],
              [71, 43, 4],
              [58, 66, 3],
              [49, 78, 4],
              [35, 87, 2],
              [23, 84, 2],
            ].map(([cx, cy, r]) => (
              <circle
                key={cx}
                cx={cx}
                cy={cy}
                r={r}
                stroke="none"
                fill="#fff3c9"
              />
            ))}
          </g>
        </defs>
      </svg>
      {[0, 1, 2].map((i) => (
        <div key={i}>
          <span>
            {[1, 2].map((n) => (
              <svg key={n} viewBox="0 0 100 105">
                <use href={"#" + id + "wing"} />
              </svg>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

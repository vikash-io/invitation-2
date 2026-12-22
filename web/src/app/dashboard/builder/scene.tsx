import { useEffect, useId, useRef } from "react";
import { RotateCcw } from "lucide-react";
import { artwork, type Draft } from "@/lib/invitation";

type Theme = Draft["theme"];

// Coordinates in painted scenes follow a 600 × 900 artboard. Align the
// foreground and canopy separately so longer names can expand the middle.
function Night({ id }: { id: string }) {
  return (
    <>
      <svg className="canopy" viewBox="0 0 600 180">
        <defs>
          <linearGradient id={id + "trail"}>
            <stop stopColor="#ffdd94" stopOpacity="0" />
            <stop offset="1" stopColor="#fff6d6" />
          </linearGradient>
        </defs>
        {[0, 1].map((i) => (
          <g
            key={i}
            transform={
              i
                ? "translate(410 68) rotate(155)"
                : "translate(548 4) rotate(158)"
            }
          >
            <g
              className="meteor"
              style={{ animationDelay: i ? "2.25s" : ".15s" }}
            >
              <path d="M-125 0L0 -2V2Z" fill={"url(#" + id + "trail)"} />
              <circle fill="#fffae9" r="3" />
            </g>
          </g>
        ))}
      </svg>
      <svg className="foreground" viewBox="0 450 600 450">
        <defs>
          <radialGradient id={id + "light"}>
            <stop stopColor="#fff2ad" />
            <stop offset=".52" stopColor="#ffb22d" />
            <stop offset="1" stopColor="#d94e19" />
          </radialGradient>
          <g id={id + "lamp"}>
            <path
              d="M-14 -21Q0 -26 14 -21L11 9Q0 16 -11 9Z"
              stroke="#ffc574"
              fill={"url(#" + id + "light)"}
            />
            <path
              d="M-5 -22L-4 9M5 -22L4 9"
              fill="none"
              stroke="#ffe391"
              strokeWidth=".9"
            />
            <ellipse cy="10" rx="10" ry="3" fill="#fff1ad" />
            <path d="M0 10V19" stroke="#e99549" />
          </g>
        </defs>
        {[
          [117, 665, 0.78],
          [237, 622, 0.52],
          [346, 593, 0.67],
          [174, 646, 0.38],
          [445, 560, 0.46],
          [292, 655, 0.93],
        ].map(([x, y, s], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className="sky-lamp" style={{ animationDelay: i * 180 + "ms" }}>
              <use href={"#" + id + "lamp"} transform={`scale(${s})`} />
            </g>
          </g>
        ))}
        <g transform="translate(451 706)">
          <path d="M-9 0V-23Q-9 -31 0 -35Q9 -31 9 -23V0Z" fill="#ffed9b" />
          {[1, -1].map((s) => (
            <g key={s} transform={`scale(${s} 1)`}>
              <g className="door">
                <path
                  d="M0 0V-35Q9 -31 9 -23V0Z"
                  fill="#7e3215"
                  stroke="#ffc056"
                />
                <path d="M3 -25H7V-5H3Z" fill="none" stroke="#e49b40" />
              </g>
            </g>
          ))}
        </g>
        {[150, 250, 323, 430].map((x, i) => (
          <g key={x} transform={`translate(${x} 735)`}>
            <g
              className="reflection"
              style={{ animationDelay: i * 240 + "ms" }}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7].map((j) => (
                <ellipse
                  key={j}
                  cy={j * 8}
                  cx={j % 2 ? 4 : -4}
                  rx={6 + ((j * 7) % 16)}
                  ry="1.4"
                  fill="#fff1ab"
                />
              ))}
            </g>
          </g>
        ))}
      </svg>
    </>
  );
}

// Use the painting as a texture for the two silhouettes. The short strip of
// unobstructed water above them tiles beneath the moving birds and their wakes.
function Swans({ id }: { id: string }) {
  return (
    <g className="lake-pair">
      <defs>
        <image
          id={id + "pond"}
          href={artwork("lotus")!}
          width="600"
          height="900"
        />
        <pattern
          id={id + "water"}
          patternUnits="userSpaceOnUse"
          x="0"
          y="702"
          width="600"
          height="19"
        >
          <use href={"#" + id + "pond"} y="-702" />
        </pattern>
        <linearGradient id={id + "reflection"} x2="0" y2="1">
          <stop stopColor="#fff1bf" stopOpacity=".34" />
          <stop offset=".55" stopColor="#c9ca86" stopOpacity=".61" />
          <stop offset="1" stopColor="#5a9b7d" stopOpacity=".42" />
        </linearGradient>
        <clipPath id={id + "bird"}>
          <path d="M155 770Q169 775 182 773C205 738 248 757 268 783C265 772 246 757 253 737C259 718 289 722 292 762L280 749Q263 723 264 746C266 761 297 776 289 796Q239 802 198 797Q173 794 155 770Z" />
        </clipPath>
      </defs>
      <defs>
        <path
          id={id + "surface"}
          d="M177 763L245 754L251 722H349L355 754L423 763L449 770L440 798H160L151 770Z"
        />
      </defs>
      <use href={"#" + id + "surface"} fill={"url(#" + id + "water)"} />
      <use href={"#" + id + "surface"} fill={"url(#" + id + "reflection)"} />
      {Array.from({ length: 18 }, (_, i) => (
        <path
          key={i}
          d={"M" + (246 + ((i * 17) % 84)) + " " + (725 + i * 4) + "q12 1 23 0"}
          fill="none"
          stroke={i % 2 ? "#fff7ba" : "#678253"}
          strokeWidth="1.2"
          opacity=".45"
        />
      ))}
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={side ? "translate(600 0) scale(-1 1)" : undefined}
        >
          <g className="swimmer">
            <ellipse
              cx="223"
              cy="796"
              rx="73"
              ry="4"
              fill="#715726"
              opacity=".32"
            />
            <g clipPath={"url(#" + id + "bird)"}>
              <use href={"#" + id + "pond"} />
            </g>
            <path
              d="M193 796Q154 790 118 796M218 799Q159 804 133 799"
              fill="none"
              stroke="#fff6d8"
              strokeWidth="2"
            />
          </g>
        </g>
      ))}
    </g>
  );
}

function Lotus({ id }: { id: string }) {
  return (
    <svg className="foreground" viewBox="0 450 600 450">
      <defs>
        <path
          id={id + "petal"}
          d="M0 0Q-24 -18 0 -54Q24 -18 0 0"
          fill="#f78b99"
          stroke="#fff2c7"
          strokeWidth="1.6"
        />
        <g id={id + "fly"} fill="#fff5cf" stroke="#995329" strokeWidth="1.2">
          <g className="wings">
            <path d="M0 0Q-30 -22 -34 -10Q-27 -1 0 0M0 0Q-31 2 -26 12Q-17 13 0 0M0 0Q30 -22 34 -10Q27 -1 0 0M0 0Q31 2 26 12Q17 13 0 0" />
          </g>
          <path d="M0 -7V25" strokeWidth="3" />
          <circle cy="-6" r="4" fill="#773a22" />
        </g>
      </defs>
      <Swans id={id} />
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={side ? "translate(600 0) scale(-1 1)" : undefined}
        >
          <g transform="translate(73 588)">
            <g
              className="dragonfly"
              style={{ animationDelay: side ? ".72s" : "0s" }}
            >
              <use href={"#" + id + "fly"} transform="rotate(38) scale(.74)" />
            </g>
          </g>
          <g transform="translate(221 798)">
            {[0, 1, 2].map((i) => (
              <ellipse
                key={i}
                className="wake"
                style={{ animationDelay: i * 0.44 + "s" }}
                rx="53"
                ry="6"
                fill="none"
                stroke="#fffae0"
                strokeWidth="1.6"
              />
            ))}
          </g>
          <g transform="translate(65 762) scale(.69)">
            {[-70, -45, -23, 0, 23, 45, 70].map((a) => (
              <g
                key={a}
                className="petal-open"
                style={{ "--angle": a + "deg" } as React.CSSProperties}
              >
                <use href={"#" + id + "petal"} />
              </g>
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

function Garden({ rose }: { rose: boolean }) {
  return (
    <>
      {!rose && <div className="sunlight" />}
      <svg className="canopy" viewBox="0 0 600 430">
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(600 0) scale(-1 1)" : undefined}>
            {rose ? (
              <g transform="translate(57 118)">
                <g
                  className="butterfly"
                  style={{ animationDelay: i ? ".67s" : "0s" }}
                >
                  <g
                    className="wings"
                    stroke="#8f3446"
                    strokeWidth="2"
                    fill="#f19b88"
                  >
                    {[1, -1].map((s) => (
                      <g key={s} transform={`scale(${s} 1)`}>
                        <path d="M0 0Q28 -37 32 -17Q33 0 14 2Q25 16 12 19Q4 21 0 0Z" />
                        <path d="M2 0L25 -14M2 0L12 12" stroke="#ffe6a4" />
                        <circle cx="24" cy="-12" r="3" fill="#fff1cf" />
                      </g>
                    ))}
                  </g>
                  <path
                    d="M0 12V-7L-5 -14M0 -7L5 -14"
                    stroke="#702037"
                    fill="none"
                    strokeWidth="2"
                  />
                </g>
              </g>
            ) : (
              Array.from({ length: 12 }, (_, j) => (
                <g
                  key={j}
                  transform={`translate(${12 + j * 13} ${30 + ((j * 47) % 110)})`}
                >
                  <g
                    className="pollen"
                    style={{ animationDelay: j * 110 + "ms" }}
                  >
                    {j % 4 ? (
                      <circle r={2 + (j % 3)} fill="#dda333" />
                    ) : (
                      <path d="M0 0Q-14 -26 15 -34Q24 -12 0 0" fill="#75934c" />
                    )}
                  </g>
                </g>
              ))
            )}
          </g>
        ))}
      </svg>
    </>
  );
}

export default function Scene({
  theme,
  tamil,
}: {
  theme: Theme;
  tamil: boolean;
}) {
  const id = useId();
  const control = useRef<HTMLButtonElement>(null);
  const label = tamil ? "அசைவுகளை மீண்டும் காண்க" : "Replay animation";
  useEffect(() => {
    const hero = control.current?.parentElement;
    if (!hero || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      hero.classList.toggle("scene-away", !entry.isIntersecting);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <div className="inv-scene" aria-hidden="true">
        {theme === "moon" ? (
          <Night id={id} />
        ) : theme === "lotus" ? (
          <Lotus id={id} />
        ) : theme === "blue" ? null : (
          <Garden rose={theme === "rose"} />
        )}
      </div>
      <button
        ref={control}
        type="button"
        className="replay-scene"
        title={label}
        aria-label={label}
        onClick={() => {
          const hero = control.current?.parentElement;
          if (!hero) return;
          // Restart completed CSS animations without remounting the form or losing focus.
          hero.classList.add("scene-reset");
          void hero.offsetWidth;
          hero.classList.remove("scene-reset");
        }}
      >
        <RotateCcw size={16} aria-hidden="true" />
      </button>
    </>
  );
}

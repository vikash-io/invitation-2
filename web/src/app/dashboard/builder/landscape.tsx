import { artwork, type Draft } from "@/lib/invitation";

function Pavilion({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      fill="var(--plaster)"
      stroke="var(--shade)"
      strokeWidth="1.1"
    >
      <path d="M-42 110V0H42V110M-49 4L-52 -2H52L49 4Z" />
      <path d="M-35 -3V-13Q-47 -35 -20 -49Q-4 -57 0 -66Q4 -57 20 -49Q47 -35 35 -13V-3Z" />
      <path
        d="M-35 -9H35M-36 -13H36M0 -66V-84M-24 -13Q-35 -32 -14 -50L0 -66L14 -50Q35 -32 24 -13M-9 -13Q-13 -29 0 -66Q13 -29 9 -13"
        fill="none"
      />
      <circle cy="-72" r="3" fill="var(--gold)" />
      {[-26, 0, 26].map((dx) => (
        <g key={dx} transform={`translate(${dx} 0)`}>
          <path
            d="M-9 53V25Q-11 19 -6 17Q-6 13 0 10Q6 13 6 17Q11 19 9 25V53Z"
            fill="var(--shade)"
          />
          <path
            d="M-6 53V26Q-7 21 0 16Q7 21 6 26V53"
            fill="var(--arch)"
            stroke="none"
          />
          <path d="M-9 107V80Q-9 72 0 67Q9 72 9 80V107" fill="var(--shade)" />
        </g>
      ))}
      <path d="M-46 54H46V60H-46Z" />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={i * 6 - 39} cy="57" r="1" fill="var(--gold)" />
      ))}
    </g>
  );
}
function Grove({ side }: { side: boolean }) {
  return (
    <g transform={side ? "translate(600 0) scale(-1 1)" : undefined}>
      {[0, 30, 56, 95, 140, 177, 204].map((x, i) => (
        <g
          key={i}
          transform={`translate(${x} ${[48, 68, 100, 93, 120, 134, 160][i]}) scale(${1.2 - i * 0.1})`}
        >
          <path d="M0 150Q-32 140 0 0Q32 140 0 150Z" fill="var(--leaf)" />
          <path d="M0 150Q-32 140 0 0" fill="var(--shade)" opacity=".35" />
          <path
            d="M0 169V33M0 124L12 90M0 93L-8 64M0 136L-12 101"
            stroke="var(--gold)"
            fill="none"
            opacity=".6"
          />
        </g>
      ))}
      {Array.from({ length: 25 }, (_, i) => (
        <g
          key={i}
          transform={`translate(${i * 9} ${183 + Math.round(15 * Math.sin(i * 0.4)) + i * 1.45})`}
        >
          <circle
            r={24 - i * 0.55}
            fill={i % 3 === 1 ? "var(--leaf)" : "var(--shade)"}
          />
          {Array.from({ length: 5 }, (_, n) => (
            <circle
              key={n}
              cx={Math.round(13 * Math.cos(n * 2 + i))}
              cy={Math.round(11 * Math.sin(n * 2 + i))}
              r={n % 2 ? 2.6 : 1.6}
              fill="var(--gold)"
            />
          ))}
        </g>
      ))}
    </g>
  );
}
export default function Landscape({ theme }: { theme: Draft["theme"] }) {
  const art = artwork(theme);
  if (art)
    return (
      <div
        className="landscape scene-footer"
        aria-hidden="true"
        style={{ backgroundImage: "url(" + art + ")" }}
      />
    );
  return (
    <svg className="landscape" viewBox="0 0 600 240" aria-hidden="true">
      <circle
        className="setting-sun"
        cx="300"
        cy="112"
        r="79"
        fill="var(--gold)"
        opacity=".42"
      />
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${i * 6 - 93} 300 112)`}
          d="M300 29V18"
          stroke="var(--gold)"
          opacity=".6"
        />
      ))}
      <path
        d="M0 65Q56 55 169 134T380 121T600 63V239H0Z"
        fill="var(--gold)"
        opacity=".32"
      />
      <path
        d="M0 110L58 78Q105 58 220 129T460 117T600 98V239H0Z"
        fill="var(--leaf)"
        opacity=".32"
      />
      {[125, 155, 464, 487].map((x, i) => (
        <path
          key={x}
          className="gull"
          style={{ animationDelay: i * 130 + "ms" }}
          d="M-11 0Q-5 -2 0 5Q4 -6 12 -5"
          fill="none"
          stroke="var(--shade)"
          strokeWidth="1.6"
          transform={`translate(${x} ${[38, 55, 39, 22][i]}) scale(${i % 2 ? 0.65 : 1})`}
        />
      ))}
      {theme !== "blue" ? (
        <>
          {[132, 176, 424, 468].map((x) => (
            <Pavilion key={x} x={x} y={145} scale={0.56} />
          ))}
          {[223, 377].map((x) => (
            <Pavilion key={x} x={x} y={124} scale={0.78} />
          ))}
          <Pavilion x={300} y={100} scale={1} />
        </>
      ) : (
        <path
          className="sailboat"
          fill="var(--plaster)"
          stroke="var(--shade)"
          d="M290 150L290 58L230 150ZM298 150V68L354 150ZM224 158H361L335 174H247Z"
        />
      )}
      <path fill="var(--leaf)" d="M0 178H600V240H0Z" />
      {theme === "blue" &&
        [0, 1, 2].map((i) => (
          <g key={i} transform={`translate(0 ${178 + i * 19})`}>
            <path
              className="tide"
              style={{ animationDelay: i * 170 + "ms" }}
              d={"M-120 0" + "q30 -11 60 0t60 0".repeat(7) + "v16h-840Z"}
              fill={i === 1 ? "#207798" : "#7ac7c3"}
              stroke="#fff8df"
              strokeWidth="2"
              opacity=".75"
            />
          </g>
        ))}
      {Array.from({ length: 54 }, (_, i) => (
        <path
          key={i}
          d={`M${(i * 109) % 530} ${181 + ((i * 13) % 60)}h${18 + (i % 7) * 9}`}
          stroke="var(--plaster)"
          strokeWidth="1.8"
          opacity=".5"
        />
      ))}
      <Grove side={false} />
      <Grove side />
    </svg>
  );
}

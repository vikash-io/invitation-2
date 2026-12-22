// The same lamp is unlit on the form and floats away only after a successful reply.
export default function Diya({ lit = false }: { lit?: boolean }) {
  return (
    <svg className="diya" aria-hidden="true" viewBox="0 0 160 120">
      <defs>
        <linearGradient id="terracotta" x2="0" y2="1">
          <stop stopColor="#ffbd4e" />
          <stop offset=".33" stopColor="#d46115" />
          <stop offset="1" stopColor="#682007" />
        </linearGradient>
        <linearGradient id="flame" x2="0" y2="1">
          <stop stopColor="#ef7716" />
          <stop offset=".6" stopColor="#ffdb50" />
          <stop offset="1" stopColor="#fffce3" />
        </linearGradient>
      </defs>
      <path
        d="M12 72 Q80 92 148 72Q131 111 80 111T12 72"
        fill="url(#terracotta)"
        stroke="#ffbf68"
        strokeWidth="1.5"
      />
      <path
        d="M26 88 Q80 115 134 88 M40 97 Q80 115 120 97"
        stroke="#ffc981"
        fill="none"
      />
      <path
        d="M12 72Q25 61 58 64L80 57L102 64Q135 61 148 72Q80 96 12 72Z"
        fill="#8c300e"
        stroke="#ffd789"
        strokeWidth="2"
      />
      <path d="M80 73L79 50" stroke="#4b1706" strokeWidth="3" />
      {lit && (
        <g className="diya-fire">
          <path
            d="M80 67Q58 66 69 42Q83 21 80 5Q105 60 80 67"
            fill="url(#flame)"
          />
          <path d="M80 65Q70 60 80 37Q89 60 80 65" fill="#fffde8" />
        </g>
      )}
    </svg>
  );
}

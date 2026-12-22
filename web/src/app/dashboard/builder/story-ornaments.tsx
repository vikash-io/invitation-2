// Ornamental linework uses the invitation's ink and gold colours.
// No text or couple-specific details are baked into the drawings.
export function Crest() {
  return (
    <svg
      className="story-crest"
      viewBox="0 0 220 62"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
    >
      <g transform="translate(110 33)">
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M15 16 Q37 12 41 -3 Q27 -2 20 7 M31 10 Q53 14 68 2 Q77 -4 84 1 C91 7 79 12 80 5 M57 8 Q67 14 79 11 M64 4 Q62 -5 70 -8 Q71 0 64 4Z" />
            <path
              d="M46 10 Q55 11 61 19 Q51 19 46 10 M54 7 Q43 7 44 -3 Q51 -1 54 7 M95 1 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2Z"
              fill="currentColor"
            />
            <circle cx="8.5" cy="1" r="14.5" strokeWidth="2.2" />
            {side === 1 && (
              <path d="M5 -16 L-1 -22 L3 -27 H14 L18 -22 L12 -14 M-1 -22 H18 M5 -27 L6 -22 L9 -14 L12 -22 11 -27" />
            )}
          </g>
        ))}
        <path fill="currentColor" d="M0 16l3 5-3 5-3-5Z" />
      </g>
    </svg>
  );
}

export function Keepsake({ index }: { index: number }) {
  return (
    <svg
      className="story-keepsake"
      viewBox="0 0 180 90"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="90" cy="45" r="38" fill="#ffe4b7" stroke="none" />
      <circle cx="90" cy="45" r="43" strokeDasharray="1 5" stroke="#c68946" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(90 45) scale(${side} 1)`}>
          <path
            d="M36 19 Q55 22 75 -6 M51 15 Q65 15 70 11 M61 7 Q60 -5 65 -8 M37 24 Q46 29 53 26"
            stroke="#a86b36"
          />
          <path
            d="M49 16Q39 9 46 5Q52 7 49 16M56 13Q66 16 63 20Q57 20 56 13M69 1Q69 -11 79 -12Q79 -4 69 1"
            fill="#8c8150"
            stroke="none"
          />
          <path
            d="M52 -20l2 6 5 2-5 2-2 6-2-6-5-2 5-2Z"
            fill="#cf8835"
            stroke="none"
          />
        </g>
      ))}
      {index % 3 === 0 ? (
        <g>
          <path d="M64 65h52M70 70h40" stroke="#bd753d" />
          <path
            d="M89 58Q62 48 64 29Q83 30 89 58M91 58Q115 43 115 29Q100 30 91 58"
            fill="#d67167"
          />
          <path d="M90 59Q72 41 90 16Q108 41 90 59Z" fill="#fff6dc" />
          <path
            d="M90 60Q76 37 56 44Q66 65 90 60Q114 65 124 44Q104 37 90 60Z"
            fill="#eb9c82"
          />
          <path d="M65 49Q78 51 86 58M115 49Q102 51 94 58M90 29V53" />
        </g>
      ) : index % 3 === 1 ? (
        <g transform="rotate(-9 90 45)">
          <path d="M58 37L90 14L122 37V68H58Z" fill="#df9a70" />
          <path d="M66 49V26H114V49" fill="#fff9e9" />
          <path d="M76 34h28M76 39h22" stroke="#ba8252" />
          <path d="M58 37L90 55L122 37V68H58Z" fill="#ffefd1" />
          <path d="M58 68L84 51M122 68L96 51" />
          <circle cx="90" cy="53" r="7" fill="#8e3245" />
          <path d="M90 50v6M87 53h6" stroke="#ffde80" />
        </g>
      ) : (
        <g>
          <path d="M55 49Q90 57 125 49L114 61H66Z" fill="#386276" />
          <path d="M70 50V36H110V50M78 51V36H102V51" />
          <path d="M64 36Q84 15 116 36Z" fill="#d66258" />
          <path d="M76 36Q90 16 104 36M90 26V18" />
          <path d="M63 66h33M102 66h13M80 71h27" stroke="#528181" />
          <path d="M104 18l5 3 5-3M67 23l4 2 4-2" />
        </g>
      )}
    </svg>
  );
}

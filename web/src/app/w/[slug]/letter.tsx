export default function Letter({ sent }: { sent: boolean }) {
  return (
    <svg className="letter" viewBox="0 0 160 104" aria-hidden="true">
      <g fill="none" stroke="var(--gold)" strokeLinecap="round">
        {[0, 1].map((side) => (
          <g
            key={side}
            transform={side ? "translate(160 0) scale(-1 1)" : undefined}
          >
            <path d="M40 80Q15 66 13 40M26 67Q9 68 6 56Q19 55 26 67ZM34 75Q25 61 35 55Q40 63 34 75ZM19 58Q14 43 24 40Q27 50 19 58ZM14 48Q3 43 6 34Q16 36 14 48Z" />
            <path
              d="M36 15Q36 25 28 25Q36 25 36 35Q36 25 44 25Q36 25 36 15"
              fill="var(--gold)"
            />
          </g>
        ))}
      </g>
      <path d="M40 43L80 11L120 43V91H40Z" fill="#d29a63" stroke="#ffdfa2" />
      <g className="letter-paper">
        <rect x="49" y="23" width="62" height="55" rx="2" fill="#fffaea" />
        <path d="M55 71V29H105V71" fill="none" stroke="#ddaf70" />
        {sent ? (
          <path
            d="M71 42L78 49L90 35"
            fill="none"
            stroke="var(--tone)"
            strokeWidth="4"
          />
        ) : (
          <path
            d="M80 53L70 43C63 34 76 29 80 37C84 29 97 34 90 43Z"
            fill="var(--tone)"
          />
        )}
      </g>
      <path d="M40 43L80 70L120 43V91H40Z" fill="#f5d2a2" stroke="#f9e5bc" />
      <path d="M40 91L80 61L120 91Z" fill="#ffe8c0" stroke="#c78b56" />
      <circle
        cx="80"
        cy="66"
        r="10"
        fill="var(--tone)"
        stroke="var(--gold)"
        strokeWidth="2"
      />
      <path
        d="M80 60L82 64L86 66L82 68L80 72L78 68L74 66L78 64Z"
        fill="#ffe6ac"
      />
    </svg>
  );
}

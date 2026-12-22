import type { ReactNode } from "react";

export default function Hook({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      className="hook"
      onClick={(event) => {
        const section = event.currentTarget.closest("section");
        if (section)
          window.scrollBy({
            top: section.getBoundingClientRect().bottom,
            behavior: "smooth",
          });
      }}
    >
      <span>{children}</span>
      <span className="cue-arrow" aria-hidden="true">
        <svg viewBox="0 0 16 16">
          <path
            d="M3.5 6l4.5 4.5L12.5 6"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
}

export const hookIn = {
  opacity: [0, 1],
  translateY: [10, 0],
  duration: 110,
  ease: "outQuad",
} as const;

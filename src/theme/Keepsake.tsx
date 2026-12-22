import { useState } from "react";
import { ArrowUp, Flame } from "lucide-react";
import { Lantern } from "./Lantern";
import { useWedding } from "./lib/wedding";
import s from "./Keepsake.module.css";
export function Lake({ children, royal }: { children?: React.ReactNode; royal?: boolean }) {
  const { partnerOne, partnerTwo, t } = useWedding();
  const [count, release] = useState(0);
  return (
    <footer className={s.lake} id="blessing">
      <div className={s.lights} aria-hidden>
        {Array.from({ length: 20 }, (_, i) => (
          <i
            key={i}
            style={{
              top: 10 + ((i * 37) % 64) + "%",
              left: ((i * 47) % 98) + "%",
              animationDelay: -i * 0.7 + "s",
            }}
          />
        ))}
        {count > 0 && (
          <span
            className={s.burst}
            key={"spark" + count}
            style={{ left: count % 2 ? "18%" : "82%" }}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <i key={i} style={{ rotate: i * 15 + "deg" }} />
            ))}
          </span>
        )}
        {Array.from({ length: Math.min(count, 8) }, (_, i) => (
          <Lantern key={count - i} index={count - i} />
        ))}
      </div>
      <div className={s.gratitude}>
        <p>{t("With love and gratitude", "அன்புடனும் நன்றியுடனும்")}</p>
        <h2 lang="en">
          {partnerOne} <i>{royal ? "with" : "&"}</i> {partnerTwo}
        </h2>
        <button type="button" onClick={() => release((c) => c + 1)}>
          <Flame size={17} />
          {t("Release a lantern", "விளக்கேற்றுங்கள்")}
        </button>
      </div>
      {children && <div className={s.actions}>{children}</div>}
      <a href="#top" aria-label={t("Back to top", "மேலே செல்ல")}>
        <ArrowUp size={21} />
      </a>
    </footer>
  );
}

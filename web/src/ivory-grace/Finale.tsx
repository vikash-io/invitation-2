import { useState, type CSSProperties } from "react";
import { ArrowUp, Flame, Flower2 } from "lucide-react";
import { GildedCross, Shower } from "./Envelope";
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

export function Finale({ title, tamil }: { title: string; tamil: boolean }) {
  const [lanterns, release] = useState(0);
  const [flowers, scatter] = useState(0);
  const t = (en: string, ta: string) => (tamil ? ta : en);
  return (
    <footer id="blessing" className={s.finale}>
      <GildedCross />
      <p>
        {t(
          "We look forward to celebrating with you.",
          "உங்களுடன் கொண்டாட ஆவலாக இருக்கிறோம்.",
        )}
      </p>
      <h2 lang="en">{title}</h2>
      <div className={s.actions}>
        <button onClick={() => release((k) => k + 1)}>
          <Flame size={18} />
          {t("Release a lantern", "விளக்கேற்றுங்கள்")}
        </button>
        <button onClick={() => scatter((k) => k + 1)}>
          <Flower2 size={18} />
          {t("Shower us with petals", "மலர் தூவி வாழ்த்துங்கள்")}
        </button>
        {flowers > 0 && <Shower key={flowers} />}
      </div>
      <div className={s.sky} aria-hidden>
        {Array.from({ length: Math.min(lanterns, 10) }, (_, i) => {
          const index = lanterns - i;
          return <Lantern key={index} index={index} />;
        })}
      </div>
      <button
        className={s.top}
        onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          })
        }
      >
        <ArrowUp size={16} />
        {t("Back to top", "மேலே செல்ல")}
      </button>
    </footer>
  );
}

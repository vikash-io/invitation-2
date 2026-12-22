import { useState } from "react";
import { ArrowUp, Flame } from "lucide-react";
import { Lantern } from "@/ivory-grace/Finale";
import seal from "@/ivory-grace/seal.webp";
import { useWedding } from "./lib/wedding";
import { scatter } from "./Flutter";
import { PaperChapel, Foil, Crest } from "./PaperChapel";
import s from "./Keepsake.module.css";

export function Stationery({
  candlelight = false,
  paperChapel = false,
}: {
  candlelight?: boolean;
  paperChapel?: boolean;
}) {
  const { partnerOne, partnerTwo, footerDate, church, placeName, t } =
    useWedding();
  return (
    <div
      className={s.desk + " rw-stationery"}
      data-chapel={paperChapel || undefined}
    >
      {candlelight && (
        <div className={s.dusk} aria-hidden="true">
          {Array.from({ length: 30 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 99) + "%",
                top: 16 + ((i * 29) % 81) + "%",
                animationDelay: -i * 1.73 + "s",
                animationDuration: 7 + (i % 6) + "s",
              }}
            />
          ))}
        </div>
      )}
      {paperChapel && <Crest />}
      <div className={s.letterhead + " rw-letterhead"}>
        <p>
          {candlelight
            ? t("The wedding of", "திருமண அழைப்பிதழ்")
            : t("Wedding invitation", "திருமண அழைப்பிதழ்")}
        </p>
        <div lang="en">
          {partnerOne} <i>&amp;</i> {partnerTwo}
        </div>
        <time>{footerDate}</time>
      </div>
      <button
        className={s.envelope}
        type="button"
        aria-label={t("Open the gold seal", "முத்திரையைத் திறக்கவும்")}
        onClick={(e) => {
          if (!paperChapel) scatter(e.currentTarget, 18);
          e.currentTarget
            .closest("section")
            ?.querySelector<HTMLButtonElement>(".cue")
            ?.click();
        }}
      >
        <span aria-hidden className={s.paper + " rw-paper"}>
          <span className={s.liner} />
          <span className={s.lid + " rw-lid"}>
            <span />
          </span>
          {!paperChapel && (
            <span className={s.insert + " rw-insert"}>
              ✝
              <i>
                {partnerOne[0]} &amp; {partnerTwo[0]}
              </i>
              {candlelight && (
                <>
                  <small>{church.name}</small>
                  <small>
                    {church.time} · {placeName}
                  </small>
                </>
              )}
            </span>
          )}
          <span className={s.pocket}>{paperChapel && <Foil />}</span>
          <span className={s.cover + " rw-lid"}>
            <span />
          </span>
          <span className={s.wax + " rw-wax"}>
            <img alt="" src={seal.src} draggable={false} />
            <span>
              {partnerOne[0]}
              <i>&amp;</i>
              {partnerTwo[0]}
            </span>
          </span>
        </span>
      </button>
      {paperChapel && <PaperChapel />}
    </div>
  );
}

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

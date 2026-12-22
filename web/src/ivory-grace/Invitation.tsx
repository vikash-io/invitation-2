import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarPlus,
  Church,
  Flower2,
  MapPin,
  RotateCcw,
  BookOpen,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import { downloadCalendar } from "@/app/w/[slug]/calendar";
import { Envelope, GildedCross, Petals } from "./Envelope";
import { Music } from "./Music";
import { Album } from "./Album";
import { Finale } from "./Finale";
import Rings from "./Rings";
import s from "./ivory.module.css";

type Copy = [string, string];
type Venue = { name: Copy; address: Copy; map: string };
type Family = { role: Copy; names: string[] }[];
export type Invitation = {
  shortNames: [string, string];
  monogram: string;
  fullNames: [Copy, Copy];
  degrees: [string, string];
  start: string;
  city: Copy;
  ceremony: Venue;
  reception: Venue;
  families: [Family, Family];
  hosts: Copy;
  invitation: Copy;
  verse: Copy;
  citation: Copy;
};

function Countdown({ start, tamil }: { start: string; tamil: boolean }) {
  const [seconds, setSeconds] = useState(() =>
    Math.floor((Date.parse(start) - Date.now()) / 1000),
  );
  useEffect(() => {
    const id = setInterval(() => {
      const remaining = Math.floor((Date.parse(start) - Date.now()) / 1000);
      setSeconds(remaining);
      if (remaining <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [start]);
  if (seconds <= 0) return null;
  const labels = tamil
    ? ["நாட்கள்", "மணி", "நிமிடம்", "வினாடி"]
    : ["Days", "Hours", "Minutes", "Seconds"];
  return (
    <div className={s.timer} role="timer" aria-live="off">
      {[86400, 3600, 60, 1].map((unit, i) => (
        <div key={unit}>
          <strong>
            {String(
              Math.floor(seconds / unit) % [Infinity, 24, 60, 60][i],
            ).padStart(2, "0")}
          </strong>
          {labels[i]}
        </div>
      ))}
    </div>
  );
}

type Photos = { couple: string; family: string };
export function IvoryGrace({
  draft: d,
  couple,
  family,
}: Photos & { draft: Invitation }) {
  const [tamil, setTamil] = useState(false);

  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("album");
  const [open, setOpen] = useState(false);
  const reveal = useCallback(() => setOpen(true), []);
  const content = useRef<HTMLDivElement>(null);
  const lang = tamil ? 1 : 0;
  const t = (en: string, ta: string) => (tamil ? ta : en);
  const date = new Date(d.start);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(tamil ? "ta-IN" : "en-GB", {
      timeZone: "Asia/Kolkata",
      ...options,
    }).format(date);
  const day = format({ day: "numeric", month: "long", year: "numeric" });
  const weekday = format({ weekday: "long" });
  const time = format({
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).toUpperCase();
  const ceremony = t("Holy Matrimony", "பரிசுத்த விவாகம்");
  const title = d.shortNames.join(" & ");
  useEffect(() => {
    if (!open) return;
    content.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
    const sections = content.current!.querySelectorAll("[data-rise]");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.removeAttribute("data-rise");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px 8%" },
    );
    sections.forEach((section) => observer.observe(section));
    const places = Array.from(
      content.current!.querySelectorAll("section[id],footer[id]"),
    );
    function track() {
      const current = places
        .filter(
          (section) =>
            section.getBoundingClientRect().top <= window.innerHeight * 0.4,
        )
        .pop();
      if (current) setActive(current.id);
    }
    track();
    window.addEventListener("scroll", track, { passive: true });
    return () => {
      window.removeEventListener("scroll", track);
      observer.disconnect();
    };
  }, [open]);

  function saveDate() {
    downloadCalendar("", title, [
      {
        id: d.monogram + d.start.slice(0, 10),
        event_date: d.start.slice(0, 10),
        start_time: d.start.slice(11, 16),
        instant: date,
        title: ceremony,
        venue: [d.ceremony.name[lang], d.ceremony.address[lang]].join(", "),
      },
    ]);
  }

  return (
    <main className={s.page} lang={t("en", "ta")}>
      {open && (
        <div
          className={s.bar}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setMenu(false);
              document.getElementById("contents")?.focus();
            }
          }}
        >
          <span className={s.brand} lang="en">
            {d.shortNames[0][0]} <em>&amp;</em> {d.shortNames[1][0]}
          </span>
          <button
            id="contents"
            className={s.contents}
            aria-expanded={menu}
            aria-controls="chapters"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={18} /> : <Menu size={18} />}
            {t("Menu", "பட்டி")}
          </button>
          {menu && (
            <button
              className={s.dismiss}
              aria-label={t("Close menu", "மூடு")}
              onClick={() => setMenu(false)}
            />
          )}
          <nav
            id="chapters"
            data-visible={menu}
            className={s.chapters}
            aria-label={t("Invitation sections", "அழைப்பிதழ் பகுதிகள்")}
          >
            {[
              ["album", t("Album", "புகைப்படங்கள்")],
              ["vows", t("Invitation", "அழைப்பு")],
              ["celebration", t("Venues", "இடங்கள்")],
              ["families", t("Family", "குடும்பம்")],
              ["blessing", t("Blessings", "ஆசி")],
            ].map(([id, name]) => (
              <a
                key={id}
                href={"#" + id}
                aria-current={active === id ? "location" : undefined}
                onClick={() => setMenu(false)}
              >
                {id === "album" && <BookOpen size={16} />}
                {name}
              </a>
            ))}
          </nav>
        </div>
      )}
      <div className={s.controls}>
        {open && (
          <button
            aria-label={t("Replay invitation", "மீண்டும் திறக்க")}
            title={t("Replay invitation", "மீண்டும் திறக்க")}
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "instant" });

              setMenu(false);
              setOpen(false);
            }}
          >
            <RotateCcw size={17} />
          </button>
        )}
        <button onClick={() => setTamil(!tamil)} lang={t("ta", "en")}>
          {t("தமிழ்", "English")}
        </button>
        <Music tamil={tamil} />
      </div>
      {!open ? (
        <Envelope
          names={d.shortNames}
          initials={d.monogram}
          date={day}
          tamil={tamil}
          onOpen={reveal}
        />
      ) : (
        <div ref={content} tabIndex={-1} className={s.inside}>
          <section className={s.welcome} id="album">
            <Petals />
            <Album
              couple={couple}
              family={family}
              tamil={tamil}
              verse={d.verse[lang]}
              citation={d.citation[lang]}
            >
              <div className={s.words}>
                <GildedCross />
                <p className={s.label}>
                  {t("Together with our families", "எங்கள் குடும்பத்தினருடன்")}
                </p>
                <h1 lang="en">
                  {d.shortNames[0]} <em>&amp;</em> {d.shortNames[1]}
                </h1>
                <p className={s.date}>{day}</p>
                <p>
                  {d.city[lang]} · {time} IST
                </p>
                <Countdown start={d.start} tamil={tamil} />
                <a className={s.primary} href="#celebration">
                  {t("Wedding details", "திருமண விவரங்கள்")}{" "}
                  <ChevronDown size={17} />
                </a>
              </div>
            </Album>
          </section>
          <section id="vows" className={s.formal} data-rise>
            <div className={s.letter}>
              <Rings
                label={t("Spin the wedding rings", "மோதிரங்களைச் சுழற்றுங்கள்")}
              />
              <p className={s.ringHint}>
                {t("Touch the rings to spin", "மோதிரங்களைத் தொட்டுச் சுழற்றவும்")}
              </p>
              <h2>{ceremony}</h2>
              <strong>{d.hosts[lang]}</strong>
              <p>{d.invitation[lang]}</p>
              {d.fullNames.map((name, i) => (
                <div key={name[0]}>
                  {!i ? null : <em>&amp;</em>}
                  <h3>{name[lang]}</h3>
                  <small>{d.degrees[i]}</small>
                </div>
              ))}
            </div>
          </section>
          <section className={s.events} id="celebration">
            <div data-rise>
              <p className={s.label}>{t("The celebration", "திருமண விழா")}</p>
              <h2>
                {weekday}, {day}
              </h2>
              <div className={s.columns}>
                {[d.ceremony, d.reception].map((place, i) => (
                  <article
                    key={place.map}
                    className={s.venue}
                    onPointerMove={(e) => {
                      if (e.pointerType !== "mouse") return;
                      const b = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.transform =
                        "perspective(1200px) rotateX(" +
                        (0.5 - (e.clientY - b.top) / b.height) * 9 +
                        "deg) rotateY(" +
                        ((e.clientX - b.left) / b.width - 0.5) * 12 +
                        "deg)";
                    }}
                    onPointerLeave={(e) => {
                      e.currentTarget.style.transform = "";
                    }}
                  >
                    <div className={s.still} aria-hidden />
                    {i ? <Flower2 /> : <Church />}
                    <h3>{i ? t("Reception", "வரவேற்பு") : ceremony}</h3>
                    <strong>
                      {i
                        ? t("Following the ceremony", "திருமணத்தைத் தொடர்ந்து")
                        : time + " IST"}
                    </strong>
                    <p>
                      {place.name[lang]}
                      <br />
                      {place.address[lang]}
                    </p>
                    <a
                      className={s.primary}
                      href={place.map}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MapPin size={16} />
                      {i
                        ? t("Reception directions", "மண்டப வழி")
                        : t("Church directions", "ஆலய வழி")}
                    </a>
                  </article>
                ))}
              </div>
              <button className={s.calendar} onClick={saveDate}>
                <CalendarPlus size={18} />
                {t("Add ceremony to calendar", "நாட்காட்டியில் சேர்க்க")}
              </button>
            </div>
          </section>
          <section id="families" className={s.family} data-rise>
            <p className={s.label}>{t("With love from", "அன்புடன்")}</p>
            <h2>{t("Our families", "எங்கள் குடும்பங்கள்")}</h2>
            <div className={s.columns}>
              {d.families.map((side, i) => (
                <article key={i} className={s.lineage}>
                  <span lang="en" className={s.medallion} aria-hidden>
                    {d.shortNames[i][0]}
                  </span>
                  <h3>
                    {i
                      ? t("Groom’s family", "மணமகன் குடும்பம்")
                      : t("Bride’s family", "மணமகள் குடும்பம்")}
                  </h3>
                  {side.map((group) => (
                    <div key={group.role[0]}>
                      <p className={s.label}>{group.role[lang]}</p>
                      {group.names.map((name) => (
                        <p key={name} lang="en">
                          {name}
                        </p>
                      ))}
                    </div>
                  ))}
                </article>
              ))}
            </div>
          </section>
          <Finale title={title} tamil={tamil} />
        </div>
      )}
    </main>
  );
}

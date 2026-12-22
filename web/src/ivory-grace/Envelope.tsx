import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  Bird,
  ArrowRight,
  Rotate3D,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { startTheatre } from "./theatre";
import night from "./night.webp";
import garden from "./garden.webp";
import wide from "./landscape.webp";
import tall from "./portrait.webp";
import seal from "./seal.webp";
import s from "./ivory.module.css";

export function GildedCross() {
  const foil = useId(),
    sprig = useId();
  return (
    <svg className={s.cross} viewBox="0 0 180 72" fill="none" aria-hidden>
      <defs>
        <linearGradient id={foil} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#966021" />
          <stop offset=".45" stopColor="#e0b96f" />
          <stop offset=".7" stopColor="#946023" />
          <stop offset="1" stopColor="#c49745" />
        </linearGradient>
        <g id={sprig} fill={"url(#" + foil + ")"}>
          <path d="M78 56 Q48 59 24 31" stroke="#b38a49" fill="none" />
          <path d="M34 41Q18 36 15 27Q29 29 34 41M43 48Q31 36 37 26Q45 36 43 48M53 53Q44 39 50 34Q56 43 53 53M63 55Q57 45 62 42Q66 47 63 55M42 48Q29 50 23 44Q35 43 42 48M54 53Q39 61 32 54Q44 51 54 53M67 56Q58 64 49 61Q56 56 67 56" />
          <circle cx="26" cy="39" r="1.6" />
          <circle cx="44" cy="32" r="1.8" />
          <circle cx="57" cy="40" r="1.3" />
        </g>
      </defs>
      <use href={"#" + sprig} />
      <use href={"#" + sprig} transform="translate(180) scale(-1 1)" />
      <path
        d="M87 6L90 2L93 6L92 21L105 20L109 23L105 26L92 25L93 57L90 63L87 57L88 25L75 26L71 23L75 20L88 21Z"
        fill={"url(#" + foil + ")"}
        stroke="#94642b"
        strokeWidth=".7"
      />
    </svg>
  );
}

export function Shower() {
  return (
    <span className={s.shower} aria-hidden>
      {Array.from({ length: 36 }, (_, i) => {
        const angle = Math.PI * (0.08 + (i * 0.84) / 35);
        const radius = 32 + ((i * 17) % 43);
        return (
          <i
            key={i}
            style={
              {
                "--dx": Math.cos(angle) * radius + "vmin",
                "--dy": -Math.sin(angle) * radius + "vmin",
                "--spin": (i % 2 ? 390 : -450) + i * 13 + "deg",
                animationDelay: ((i * 13) % 12) / 30 + "s",
              } as CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

export function Petals() {
  return (
    <div aria-hidden className={s.petals}>
      {Array.from({ length: 18 }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: ((i * 37) % 99) + "%",
              animationDelay: -((i * 7) % 17) + "s",
              animationDuration: 11 + ((i * 13) % 9) + "s",
              "--scale": 0.45 + (i % 5) / 7,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

type Props = {
  names: string[];
  initials: string;
  date: string;
  tamil: boolean;
  onOpen: () => void;
};

export function Envelope({ names, initials, date, tamil, onOpen }: Props) {
  const [opening, setOpening] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const breaking = useRef(false);
  const theatre = useRef<ReturnType<typeof startTheatre>>(null);
  const [ready, setReady] = useState<boolean | null>(null);
  const [day, setDay] = useState(false);
  useEffect(() => {
    let stopped = false;
    const timeout = window.setTimeout(() => {
      if (!stopped && !theatre.current) {
        stopped = true;
        setReady(false);
      }
    }, 4500);
    const surface = canvas.current!;
    const lost = () => {
      theatre.current?.dispose();
      theatre.current = null;
      setReady(false);
    };
    surface.addEventListener("webglcontextlost", lost);
    import("./theatre")
      .then(({ startTheatre }) => {
        if (stopped || breaking.current) return;
        theatre.current = startTheatre(surface);
        setReady(!!theatre.current);
      })
      .catch(() => {
        if (!stopped) setReady(false);
      });
    return () => {
      stopped = true;
      clearTimeout(timeout);
      surface.removeEventListener("webglcontextlost", lost);
      theatre.current?.dispose();
      theatre.current = null;
    };
  }, []);
  useEffect(() => {
    theatre.current?.day(day);
  }, [day, ready]);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(onOpen, ready ? 1650 : 2350);
    return () => clearTimeout(timer);
  }, [opening, onOpen, ready]);
  const prompt = tamil ? "முத்திரையைத் தொட்டுத் திறக்கவும்" : "Tap the seal to open";
  return (
    <section
      className={s.cover}
      data-opening={opening}
      data-ready={ready === null ? "loading" : ready}
      data-day={day}
    >
      <picture>
        <source media="(max-aspect-ratio:1/1)" srcSet={night.src} />
        <img className={s.art} src={garden.src} alt="" fetchPriority="high" />
      </picture>
      <button
        className={s.light}
        aria-pressed={day}
        onClick={() => setDay(!day)}
        aria-label={tamil ? "பகல் காட்சி" : "Daylight view"}
        title={day ? "Candlelight" : "Daylight"}
      >
        {day ? <Moon size={19} /> : <Sun size={19} />}
      </button>
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={tall.src} />
        <img className={s.daylight} src={wide.src} alt="" fetchPriority="low" />
      </picture>
      <Petals />
      <div className={s.inscription}>
        <GildedCross />
        <p className={s.label}>
          {tamil ? "திருமண அழைப்பிதழ்" : "The wedding of"}
        </p>
        <h1 lang="en">
          {names[0]} <em>&amp;</em> {names[1]}
        </h1>
        <div className={s.date}>{date}</div>
      </div>
      <div className={s.stage}>
        <canvas
          ref={canvas}
          className={s.scene}
          aria-label={
            tamil ? "சுழற்றக்கூடிய ஆலயம்" : "Rotatable chapel on a wedding book"
          }
        />
        {ready && (
          <div className={s.turn}>
            <button
              aria-label={tamil ? "இடப்புறம்" : "Rotate left"}
              onClick={() => theatre.current?.rotate(-Math.PI / 3)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label={tamil ? "வலப்புறம்" : "Rotate right"}
              onClick={() => theatre.current?.rotate(Math.PI / 3)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      {ready && (
        <div className={s.drag}>
          <Rotate3D size={16} />
          {tamil ? "இழுத்துச் சுழற்றவும்" : "Drag to rotate"}
          <button onClick={()=>theatre.current?.release()} className={s.doves}>
            <Bird size={17} /> {tamil ? "புறாக்களை விடு" : "Release doves"}
          </button>
        </div>
      )}
      {ready ? (
        <button
          className={s.enter}
          aria-busy={opening}
          onClick={() => {
            if (opening) return;
            if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
              onOpen();
              return;
            }
            theatre.current?.enter();
            setOpening(true);
          }}
        >
          <span className={s.wax}>
            <img src={seal.src} alt="" />
            <span aria-hidden>{initials}</span>
          </span>
          {tamil ? "அழைப்பிதழைத் திறக்கவும்" : "Open invitation"}{" "}
          <ArrowRight size={18} />
        </button>
      ) : (
        <button
          className={s.open}
          disabled={ready === null}
          aria-label={prompt}
          aria-busy={opening}
          onClick={() => {
            if (opening) return;
            if (matchMedia("(prefers-reduced-motion: reduce)").matches)
              onOpen();
            else {
              breaking.current = true;
              setOpening(true);
            }
          }}
          onPointerMove={(event) => {
            if (!box.current || event.pointerType !== "mouse" || opening)
              return;
            const b = event.currentTarget.getBoundingClientRect();
            box.current.style.transform =
              "rotateX(" +
              (0.5 - (event.clientY - b.top) / b.height) * 13 +
              "deg) rotateY(" +
              ((event.clientX - b.left) / b.width - 0.5) * 15 +
              "deg)";
          }}
          onPointerLeave={() => {
            if (box.current) box.current.style.transform = "";
          }}
        >
          <span className={s.envelope} ref={box} aria-hidden>
            <span className={s.paper}>
              <span className={s.initials}>
                {names[0][0]} <em>&amp;</em> {names[1][0]}
              </span>
              <span>{date}</span>
            </span>
            <span className={s.pocket} />
            <span className={s.flap}>
              <svg viewBox="0 0 400 140" preserveAspectRatio="none">
                <path
                  d="M0 0H400L213 130 Q200 139 187 130Z"
                  fill="url(#sage)"
                />
                <defs>
                  <linearGradient id="sage" x2=".2" y2="1">
                    <stop stopColor="#819176" />
                    <stop offset=".6" stopColor="#566e59" />
                    <stop offset="1" stopColor="#354f42" />
                  </linearGradient>
                </defs>
                <path
                  d="M2 -6L200 129L398 -6 M19 0L200 124L381 0"
                  fill="none"
                  stroke="#e8cf92"
                  strokeWidth="1"
                />
              </svg>
            </span>
            <span className={s.wax}>
              <img src={seal.src} alt="" />
              <span>{initials}</span>
            </span>
          </span>
          {opening && <Shower />}
          <span className={s.hint}>{prompt}</span>
        </button>
      )}
      {ready && opening && <Shower />}
    </section>
  );
}

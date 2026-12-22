"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import {
  CalendarPlus,
  Play,
  Pause,
  Route,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Expand,
  Flower2,
  MapPin,
  X,
} from "lucide-react";
import { blank, type Draft } from "@/lib/invitation";
import { downloadCalendar } from "@/app/w/[slug]/calendar";
import type { Invitation } from "@/ivory-grace/Invitation";
import { Music } from "@/ivory-grace/Music";
import Rings from "@/ivory-grace/Rings";
import Rosewater from "../rosewater";

import Reply from "@/app/w/[slug]/reply";
import { useSlideshow, photoDuration } from "./lib/useSlideshow";
import { useTour } from "./lib/useTour";
import { ClosingActions } from "./components/ClosingScene";
import Countdown from "./components/Countdown";
import { useWedding } from "./lib/wedding";
import { Butterflies, scatter } from "./Flutter";
import s from "./personal.module.css";
import { RoyalOpening, RoyalEvents } from "./royal/Royal";
import { Album } from "./royal/Album";
import royalStyle from "./royal/royal.module.css";
import { Lake, Stationery } from "./Keepsake";

type Props = {
  concise?: boolean;
  paperChapel?: boolean;
  replies?: Pick<Draft, "slug" | "events"> | null;
  draft: Invitation;
  couple: string;
  family: string;
} & (
  | { royal: true; receptionPortrait: string }
  | { royal?: false; receptionPortrait?: string }
);
const reduce = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function tilt(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse" || reduce()) return;
  const card = e.currentTarget;
  const r = card.getBoundingClientRect();
  card.style.setProperty(
    "--pitch",
    (0.5 - (e.clientY - r.top) / r.height) * 12 + "deg",
  );
  card.style.setProperty(
    "--yaw",
    ((e.clientX - r.left) / r.width - 0.5) * 17 + "deg",
  );
}
function resetTilt(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.removeProperty("--pitch");
  e.currentTarget.style.removeProperty("--yaw");
}

function Portraits({ couple, family, concise }: Pick<Props, "couple" | "family" | "concise">) {
  const { t, partnerOne, partnerTwo } = useWedding();
  const photos = [couple, family];
  const labels = [
    partnerOne + " & " + partnerTwo,
    t("Family portrait", "குடும்பப் படம்"),
  ];
  const [index, set] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const swiped = useRef(false);
  const advance = useCallback(() => set(i => 1 - i), []);
  const { album, playing, setPlaying, rotating, setEnlarged, setTouching } =
    useSlideshow(!!concise, index, advance);

  function turn() {
    set((i) => 1 - i);
  }
  return (
    <section
      ref={album}
      id="album"
      data-section="gallery"
      className={s.album}
      aria-labelledby="album-title"
      aria-roledescription={concise ? t("carousel", "படத் தொடர்") : undefined}
      onKeyDown={(event) => {
        if (!concise || viewer.current?.open) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          turn();
        }
      }}
    >
      {concise && (
        <div className={s.fireflies} aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                top: (8 + (i * 61) % 88) + "%",
                animationDelay: -i * 1.37 + "s",
                animationDuration: (6 + i % 7) + "s",
              }}
            />
          ))}
        </div>
      )}
      <h2 id="album-title">{t("Our photographs", "எங்கள் புகைப்படங்கள்")}</h2>
      <div className={s.portraits}>
        {!concise && <button
          className={s.backPrint}
          onClick={turn}
          aria-label={labels[1 - index]}
          key={1 - index}
        >
          <img src={photos[1 - index]} alt="" draggable={false} />
        </button>}
        <button
          className={s.frame}
          onPointerMove={tilt}
          onPointerLeave={resetTilt}
          aria-label={t("Enlarge photo", "பெரிதாக்கு") + " · " + labels[index]}
          onTouchStart={(e) => {
            setTouching(true);
            swiped.current = false;
            start.current =
              e.touches.length === 1 ? e.touches[0].clientX : null;
          }}
          onTouchCancel={() => setTouching(false)}
          onTouchEnd={(e) => {
            setTouching(false);
            if (
              start.current !== null &&
              Math.abs(e.changedTouches[0].clientX - start.current) > 48
            ) {
              swiped.current = true;
              turn();
            }
            start.current = null;
          }}
          onClick={(e) => {
            if (!e.detail || !swiped.current) {
              viewer.current?.showModal();
              setEnlarged(true);
            }
          }}
        >
          {concise ? (
            <span className={s.slides} data-index={index}>
              {photos.map((photo, position) => (
                <span key={photo} className={s.slide} aria-hidden={position !== index}>
                  <span className={s.photo}>
                    <img src={photo} alt={labels[position]} draggable={false} />
                    <i><Expand size={17} /></i>
                  </span>
                </span>
              ))}
            </span>
          ) : (
            <span key={index}>
              <img src={photos[index]} alt={labels[index]} draggable={false} />
            </span>
          )}
          {!concise && <i><Expand size={17} /></i>}
        </button>
        <div className={s.switcher}>
          <button aria-label={t("Previous photo", "முந்தைய படம்")} onClick={turn}>
            <ChevronLeft size={18} />
          </button>
          {concise ? photos.map((photo, position) => (
            <button
              key={photo}
              className={s.thumbnail}
              aria-label={labels[position]}
              aria-pressed={position === index}
              onClick={() => set(position)}
            >
              <img src={photo} alt="" />
            </button>
          )) : <span aria-live="polite">{labels[index]}</span>}
          {concise && (
            <button
              className={s.playback}
              aria-label={playing ? t("Pause slideshow", "படங்களை நிறுத்து") : t("Play slideshow", "படங்களை இயக்கு")}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {rotating && (
                <svg key={index} viewBox="0 0 44 44" aria-hidden="true">
                  <circle cx="22" cy="22" r="21" pathLength="1" style={{ animationDuration: photoDuration + "ms" }} />
                </svg>
              )}
            </button>
          )}
          <button aria-label={t("Next photo", "அடுத்த படம்")} onClick={turn}>
            <ChevronRight size={18} />
          </button>
        </div>
        {concise && <p className={s.caption} aria-live={rotating ? "off" : "polite"}>{labels[index]}</p>}
        <dialog
          ref={viewer}
          onClose={() => setEnlarged(false)}
          className={s.zoom}
          aria-label={labels[index]}
          onClick={(e) => {
            if (e.target === viewer.current) viewer.current.close();
          }}
          onKeyDown={(e) => {
            if (["ArrowRight", "ArrowLeft"].includes(e.key)) turn();
          }}
        >
          <button
            aria-label={t("Close", "மூடு")}
            onClick={() => viewer.current?.close()}
          >
            <X />
          </button>
          <img src={photos[index]} alt={labels[index]} />
          <button onClick={turn}>
            {labels[1 - index]} <ChevronRight size={18} />
          </button>
        </dialog>
      </div>
    </section>
  );
}

function Introduction({ draft: d }: Pick<Props, "draft">) {
  const { t, tamil } = useWedding();
  const l = +tamil;
  return (
    <section id="vows" data-section="story" className={s.story}>
      <div className={s.words}>
        <p className={s.eyebrow}>{t("Holy Matrimony", "பரிசுத்த விவாகம்")}</p>
        <Rings label={t("Spin the wedding rings", "மோதிரங்களைச் சுழற்றுங்கள்")} />
        <small>
          {t("Touch the rings to spin", "மோதிரங்களைத் தொட்டுச் சுழற்றவும்")}
        </small>
        <h2>{d.hosts[l]}</h2>
        <p>{d.invitation[l]}</p>
        {d.fullNames.map((parts, i) => (
          <div key={i}>
            {!!i && <em>&amp;</em>}
            <h3>{parts[l]}</h3>
            <span>{d.degrees[i]}</span>
          </div>
        ))}
        <a href="#couple" className={s.action}>
          {t("Meet the couple", "மணமக்கள்")} <ChevronDown size={16} />
        </a>
      </div>
    </section>
  );
}

function Relatives({ groups, parentRows }: {
  groups: Invitation["families"][number];
  parentRows?: number;
}) {
  const { tamil } = useWedding();
  const rows = groups.map((group) => (
    <div key={group.role[0]} className={
      group.names.some((n) => n.startsWith("Late ")) ? s.memorial : undefined
    }>
      <span className={s.eyebrow}>{group.role[+tamil]}</span>
      {group.names.map((name) => <p key={name} lang="en">{name}</p>)}
    </div>
  ));
  return (
    <div className={s.relatives}>
      {parentRows ? (
        <>
          <div>{rows.slice(0, parentRows)}</div>
          <div>{rows.slice(parentRows)}</div>
        </>
      ) : rows}
    </div>
  );
}

function CalendarDownload({ draft: d, className }: { draft: Invitation; className: string }) {
  const { church, ceremonyTitle, t } = useWedding();
  function save() {
    downloadCalendar("", d.shortNames.join(" & "), [
      {
        id: d.monogram + d.start.slice(0, 10),
        title: ceremonyTitle!,
        event_date: d.start.slice(0, 10),
        start_time: d.start.slice(11, 16),
        instant: new Date(d.start),
        venue: [church.name, church.address].join(", "),
      },
    ]);
  }
  return (
    <button type="button" className={className} onClick={save}>
      <CalendarPlus size={16} />
      {t("Add to calendar", "நாட்காட்டியில் சேர்")}
    </button>
  );
}

function Celebration({ draft: d }: { draft: Invitation }) {
  const { t, tamil, dateLabel, church, ceremonyTitle } = useWedding();
  const track = useRef<HTMLDivElement>(null);
  const [event, setEvent] = useState(0);
  function choose(index: number) {
    track.current?.children[index]?.scrollIntoView({
      block: "nearest",
      inline: "center",
      behavior: reduce() ? "instant" : "smooth",
    });
  }
  const l = +tamil;
  return (
    <section id="celebration" data-section="venue" className={s.events}>
      <p className={s.eyebrow}>{t("Time & venues", "நேரம் மற்றும் இடங்கள்")}</p>
      <h2>{dateLabel}</h2>
      <Countdown />
      <div
        className={s.venueSwitch}
        role="group"
        aria-label={t("Celebration", "நிகழ்ச்சிகள்")}
      >
        {[ceremonyTitle, t("Reception", "வரவேற்பு")].map((label, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={event === i}
            onClick={() => choose(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className={s.places}
        ref={track}
        onScroll={(e) => {
          const node = e.currentTarget;
          setEvent(
            node.scrollLeft > (node.scrollWidth - node.clientWidth) / 2 ? 1 : 0,
          );
        }}
      >
        {[d.ceremony, d.reception].map((place, i) => (
          <article key={i} onPointerMove={tilt} onPointerLeave={resetTilt}>
            <div className={s.view} aria-hidden>
              <span />
            </div>
            <h3>{i ? t("Reception", "வரவேற்பு") : ceremonyTitle}</h3>
            <p>
              {i
                ? t("Following the ceremony", "திருமணத்தைத் தொடர்ந்து")
                : church.time + " IST"}
            </p>
            <strong>{place.name[l]}</strong>
            <address>{place.address[l]}</address>
            <a
              className={s.action}
              href={place.map}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MapPin size={16} />
              {i
                ? t("Reception directions", "மண்டப வழி")
                : t("Church directions", "ஆலய வழி")}
            </a>
          </article>
        ))}
      </div>
      <CalendarDownload draft={d} className={s.save} />
    </section>
  );
}

function RouteLink({ draft: d, compact = false }: { draft: Invitation; compact?: boolean }) {
  const { t } = useWedding();
  const route = new URLSearchParams({
    api: "1",
    origin: [d.ceremony.name[0], d.ceremony.address[0]].join(", "),
    destination: [d.reception.name[0], d.reception.address[0]].join(", "),
  });
  return <a href={"https://www.google.com/maps/dir/?" + route} className={compact ? "btn ghost" : s.action}
    target="_blank" rel="noopener noreferrer">
    <Route size={16} /> {compact ? t("Directions", "வழி") : t("Route to the reception", "வரவேற்பு மண்டபத்திற்கான வழி")}
  </a>;
}

function Travel({ draft: d }: { draft: Invitation }) {
  const { t, church, reception } = useWedding();
  return (
    <section
      id="travel"
      className={"rw-chapter " + s.travel}
      data-section="travel"
    >
      <h3>{t("From church to reception", "ஆலயத்திலிருந்து மண்டபத்திற்கு")}</h3>
      <p>
        {t(
          "After the service, please join us at the reception hall. You can open the route from the church below.",
          "திருமண ஆராதனையைத் தொடர்ந்து வரவேற்புக்கு அன்புடன் அழைக்கிறோம். ஆலயத்திலிருந்து மண்டபத்திற்குச் செல்லும் வழியைக் கீழே காணலாம்.",
        )}
      </p>
      <div className={s.route}>
        <span>
          {church.name}
          <small>{church.address}</small>
        </span>
        <Route size={22} />
        <span>
          {reception.name}
          <small>{reception.address}</small>
        </span>
      </div>
      <RouteLink draft={d} />
    </section>
  );
}
function Farewell() {
  const { t } = useWedding();
  return (
    <button
      className={"btn " + s.showerButton}
      onClick={(e) => {
        scatter(e.currentTarget, 64);
      }}
    >
      <Flower2 size={16} />
      {t("Petal shower", "மலர் தூவுங்கள்")}
    </button>
  );
}

export default function Personal(props: Props) {
  const { draft: d, couple, royal } = props;
  const relatives: [React.ReactNode, React.ReactNode] = [
    <Relatives key="one" groups={d.families[0]} parentRows={royal ? 1 : undefined} />,
    <Relatives key="two" groups={d.families[1]} parentRows={royal ? 2 : undefined} />,
  ];
  const calendar = props.concise && <CalendarDownload draft={d} className="btn ghost" />;
  const route = props.concise && <RouteLink draft={d} compact />;
  const [tamil, toggle] = useState(false);
  const [menu, show] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLElement>(null);
  const t = (en: string, ta: string) => (tamil ? ta : en);
  const l = +tamil;
  const { playing, toggleTour } = useTour(root);
  const day = d.start.slice(0, 10);
  const draft: Draft = {
    ...blank(),
    theme: "rosewater",
    partner_one: d.shortNames[0],
    partner_two: d.shortNames[1],
    city: d.city[l],
    venue: d.ceremony.name[l],
    address: d.ceremony.address[l],
    map: d.ceremony.map,
    event_date: day,
    rosewater: {
      verse: d.verse[l],
      citation: d.citation[l],
      familyOne: d.families[0][0].names.join("\n"),
      familyTwo: d.families[1]
        .slice(0, 2)
        .flatMap((group) => group.names)
        .join("\n"),
    },
    story: d.invitation[l],
    faq: [
      {
        question: t(
          "When does the ceremony begin?",
          "திருமணம் எப்போது தொடங்குகிறது?",
        ),
        answer:
          new Date(d.start).toLocaleString(tamil ? "ta-IN" : "en-IN", {
            dateStyle: "full",
            timeStyle: "short",
            timeZone: "Asia/Kolkata",
          }) + " IST",
      },
      {
        question: t("Is the reception at the church?", "வரவேற்பு ஆலயத்திலா?"),
        answer:
          t(
            "The reception follows the ceremony at ",
            "திருமணத்தைத் தொடர்ந்து வரவேற்பு நடைபெறும் இடம் ",
          ) +
          d.reception.name[l] +
          ", " +
          d.reception.address[l] +
          ".",
      },
      {
        question: t(
          "How can I save the wedding date?",
          "திருமண நாளை எப்படிச் சேமிப்பது?",
        ),
        answer: t(
          "Use Add to calendar in Time & venues to download the ceremony details to your phone.",
          "நேரம் மற்றும் இடங்கள் பகுதியில் நாட்காட்டியில் சேர் என்பதைத் தேர்வு செய்யவும்.",
        ),
      },
    ],
    rsvp: t(
      "Preview only. Replies won’t be sent or saved.",
      "முன்னோட்டம் மட்டும். பதில்கள் அனுப்பப்படாது அல்லது சேமிக்கப்படாது.",
    ),
    events: [
      {
        id: "ceremony",
        title: t("Holy Matrimony", "பரிசுத்த விவாகம்"),
        event_date: day,
        start_time: d.start.slice(11, 16),
        venue: d.ceremony.name[l],
      },
      {
        id: "reception",
        title: t("Reception", "வரவேற்பு"),
        venue: d.reception.name[l],
        event_date: day,
        start_time: "",
      },
    ],
  };
  const links = [
    ["top", t("Welcome", "வரவேற்பு")],
    ...(royal ? [
      ["couple", t("The couple", "மணமக்கள்")],
      ["verse", t("Bible verse", "வேத வசனம்")],
    ] : []),
    ["vows", t("The invitation", "அழைப்பிதழ்")],
    ...(!royal ? [["couple", t("The couple", "மணமக்கள்")]] : []),
    ["families", t("Our families", "குடும்பங்கள்")],
    ["album", t("Our photographs", "புகைப்படங்கள்")],
    ["ceremony", t("Holy Matrimony", "பரிசுத்த விவாகம்")],
    ["schedule", t("Schedule", "நிகழ்ச்சி நிரல்")],
    ["reception", t("Reception", "வரவேற்பு")],
    ["celebration", t("Time & venues", "நேரம் மற்றும் இடங்கள்")],
    ["travel", t("Travel", "பயணம்")],
    ["faq", t("Questions", "கேள்விகள்")],
    ["envelope", t("Reply card", "பதில் அட்டை")],
    ["rsvp", t("RSVP", "வருகை")],
    ["closing", t("Save the date", "நாளைக் குறிக்கவும்")],
    ["blessing", t("Blessings", "ஆசி")],
  ].filter(([id]) => {
    if (royal && !props.replies && id === "rsvp") return false;
    return !props.concise || !["schedule", "travel", "faq", "envelope", "celebration", "closing"].includes(id);
  });
  useEffect(() => {
    const el = root.current!;
    const cover = el.querySelector<HTMLElement>(".opening")!;
    function bloom(event: MouseEvent) {
      if (
        event.target instanceof Element &&
        (event.target.closest("button") || cover.classList.contains("cue-off"))
      )
        return;
      scatter(event, 19);
    }
    const party = el.querySelector<HTMLElement>("#reception")!;
    const celebrate = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        !event.target.closest("button,a,.r-card")
      )
        scatter(event, 24);
    };
    if (!royal) {
      party.addEventListener("click", celebrate);
      cover.addEventListener("click", bloom);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.setAttribute("data-show", "");
            observer.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px -6%" },
    );
    el.querySelectorAll(
      royal ? "section, #blessing" : "#vows, #album, #celebration, article:not(.invitation), .rw-chapter",
    ).forEach((node) => observer.observe(node));
    const bar = el.querySelector<HTMLProgressElement>("progress")!;
    const links = Array.from(
      el.querySelectorAll<HTMLAnchorElement>("#chapters a"),
    );
    let offsets: number[] = [];
    let current = -1;
    function measure() {
      offsets = links.map(
        (a) => el.querySelector(a.hash)!.getBoundingClientRect().top + scrollY,
      );
      progress();
    }
    function progress() {
      const next = offsets.reduce(
        (found, top, i) => (top <= scrollY + innerHeight * 0.35 ? i : found),
        0,
      );
      if (next !== current) {
        links[current]?.removeAttribute("aria-current");
        links[next].setAttribute("aria-current", "location");
        current = next;
      }
      bar.value =
        window.scrollY /
        Math.max(1, document.documentElement.scrollHeight - innerHeight);
    }
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    window.addEventListener("scroll", progress, { passive: true });
    return () => {
      party.removeEventListener("click", celebrate);
      cover.removeEventListener("click", bloom);
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", progress);
    };
  }, [royal, props.replies]);
  return (
    <main
      className={"guest-site " + s.personal + (royal ? " " + royalStyle.royal : "")}
      data-concise={props.concise || undefined}
      data-royal={royal || undefined}
      ref={root}
      lang={tamil ? "ta" : "en"}
    >
      {!royal && <div className={s.drift} aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 39 + 4) % 100) + "%",
              animationDelay: -(i * 3.32) + "s",
              animationDuration: 10 + (i % 6) + "s",
            }}
          />
        ))}
      </div>}
      <progress
        className={s.progress}
        max="1"
        aria-label={t("Reading progress", "வாசிப்பு நிலை")}
      />
      {menu && (
        <div className={s.dismiss} aria-hidden onClick={() => show(false)} />
      )}
      <div
        className={s.nav + (royal ? " " + royalStyle.nav : "")}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            show(false);
            menuButton.current?.focus();
          }
        }}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
            show(false);
        }}
      >
        <button
          aria-label={t("Invitation menu", "அழைப்பிதழ் பட்டி")}
          ref={menuButton}
          aria-expanded={menu}
          aria-controls="chapters"
          onClick={() => show(!menu)}
        >
          <span lang="en">
            {d.shortNames[0][0]} <i>&amp;</i> {d.shortNames[1][0]}
          </span>
          {menu ? <X size={16} /> : <ChevronDown size={16} />}
        </button>
        <nav
          id="chapters"
          hidden={!menu}
          aria-label={t("Invitation sections", "அழைப்பிதழ் பகுதிகள்")}
        >
          {links.map(([id, label]) => (
            <a href={"#" + id} key={id} onClick={() => show(false)}>
              {label}
            </a>
          ))}
        </nav>
        <button
          className={s.tour}
          data-playing={playing}
          aria-pressed={playing}
          aria-label={
            playing
              ? t("Pause tour", "இடைநிறுத்து")
              : t("Play invitation", "அழைப்பிதழை இயக்கு")
          }
          onClick={() => {
            show(false);
            toggleTour();
          }}
        >
          {playing ? (
            <Pause fill="currentColor" size={14} />
          ) : (
            <Play fill="currentColor" size={14} />
          )}
          <span>
            {playing ? t("Pause", "நிறுத்து") : t("Play tour", "இயக்கு")}
          </span>
        </button>
        <button onClick={() => toggle(!tamil)} lang={t("ta", "en")}>
          {t("தமிழ்", "English")}
        </button>
        <Music tamil={tamil} />
      </div>
      <Rosewater
        draft={draft}
        photo={couple}
        tamil={tamil}
        guest
        chapters={draft.sections.map(({ type }) => type).filter(type => !props.concise || (type !== "travel" && type !== "faq"))}
        section={(type) => {
          switch (type) {
            case "story":
              return (
                <div className="rw-scenes">
                  <Introduction draft={d} />
                </div>
              );
            case "gallery":
              if (royal) return <Album couple={couple} family={props.family} />;
              return (
                <div className="rw-scenes">
                  <Portraits concise={props.concise} couple={couple} family={props.family} />
                </div>
              );
            case "venue":
              return (
                <div className="rw-scenes">
                  <Celebration draft={d} />
                </div>
              );
            case "travel":
              return <Travel draft={d} />;
            case "faq":
              return (
                <section className="rw-chapter" id="faq" data-section="faq">
                  <h3>{t("Questions", "பொதுவான கேள்விகள்")}</h3>
                  {draft.faq.map(({ question, answer }, i) => (
                    <details key={i}>
                      <summary>{question}</summary>
                      <p>{answer}</p>
                    </details>
                  ))}
                </section>
              );
            case "rsvp":
              if (royal && !props.replies) return null;
              return (
                <section className="rw-chapter" id="rsvp" data-section="rsvp">
                  {props.replies === null ? (
                    <p role="status">{t("RSVP is currently unavailable.", "தற்போது பதில் அளிக்க இயலாது.")}</p>
                  ) : props.replies ? (
                    <Reply
                      draft={{
                        ...draft,
                        slug: props.replies.slug,
                        rsvp: "",
                        events: props.replies.events.map(event => ({
                          ...event,
                          title: event.title === "Holy Matrimony"
                            ? draft.events[0].title
                            : event.title === "Reception" ? draft.events[1].title : event.title,
                        })),
                      }}
                      tamil={tamil}
                    />
                  ) : (
                    <Reply demo draft={draft} tamil={tamil} />
                  )}
                </section>
              );
            default:
              return null;
          }
        }}
        edition={{
          concise: props.concise,
          className: royal ? royalStyle.book : undefined,
          opening: royal && <RoyalOpening draft={d} relatives={relatives} />,
          events: royal && <RoyalEvents calendar={calendar} route={route} replies={!!props.replies} />,
          calendar,
          route,
          artwork: (
            <>
              {!royal && <Butterflies />}
              <Stationery candlelight={props.concise} paperChapel={props.paperChapel} />
            </>
          ),
          relatives,
          reception: {
            portrait: props.receptionPortrait,
            address: d.reception.address[l],
            maps: d.reception.map,
            when: t("Following the ceremony", "திருமணத்தைத் தொடர்ந்து"),
          },
          farewell: <Farewell />,
          finale: (
            <Lake royal={royal}>
              {props.concise && <ClosingActions preview>{!royal && <Farewell />}</ClosingActions>}
            </Lake>
          ),
        }}
      />
    </main>
  );
}

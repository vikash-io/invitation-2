import { useEffect, useRef, useState } from "react";
import { CalendarPlus, Play, Pause, Route, ChevronDown, X } from "lucide-react";
import { downloadCalendar } from "@/reply/calendar";
import type { Invitation } from "@/wedding/types";
import type { EventItem } from "@/lib/invitation";
import { Music } from "./Music";
import Reply from "@/reply/reply";
import { useTour } from "./lib/useTour";
import { ClosingActions } from "./components/ClosingActions";
import { useWedding, WeddingContext, type Wedding } from "./lib/wedding";
import { Lake } from "./Keepsake";
import s from "./personal.module.css";
import { RoyalOpening, RoyalEvents } from "./royal/Royal";
import { Album } from "./royal/Album";
import royalStyle from "./royal/royal.module.css";

type Props = {
  draft: Invitation;
  couple: string;
  family: string;
  replies: {slug: string; events: EventItem[]} | null;
};

function dateLabel(day: string, weekday = false, tamil = false) {
  if (!day) return "";
  const date = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(date.getTime())) return "";
  const lang = tamil ? "ta-IN" : "en-GB";
  const prefix = weekday
    ? date.toLocaleDateString(lang, { weekday: "long", timeZone: "UTC" }) + ", "
    : "";
  return (
    prefix +
    date.toLocaleDateString(lang, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    })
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

export default function Personal(props: Props) {
  const { draft: d, couple } = props;
  const relatives: [React.ReactNode, React.ReactNode] = [
    <Relatives key="one" groups={d.families[0]} parentRows={1} />,
    <Relatives key="two" groups={d.families[1]} parentRows={2} />,
  ];
  const calendar = <CalendarDownload draft={d} className="btn ghost" />;
  const route = <RouteLink draft={d} compact />;
  const [tamil, toggle] = useState(false);
  const [menu, show] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLElement>(null);
  const t = (en: string, ta: string) => (tamil ? ta : en);
  const l = +tamil;
  const { playing, toggleTour } = useTour(root);

  const day = d.start.slice(0, 10);
  const time = d.start.slice(11, 16);
  const start = d.start;
  const church = {
    name: d.ceremony.name[l], address: d.ceremony.address[l], maps: d.ceremony.map,
    time: (Number(time.slice(0, 2)) % 12 || 12) + time.slice(2) + (Number(time.slice(0, 2)) >= 12 ? " PM" : " AM"),
    start, end: new Date(Date.parse(start) + 3600000).toISOString(),
  };
  const wedding: Wedding = {
    t, tamil, photo: couple, placeName: d.city[l], start, saveDate: church,
    partnerOne: d.shortNames[0], partnerTwo: d.shortNames[1],
    first: { name: d.shortNames[0], parents: d.families[0][0].names },
    second: { name: d.shortNames[1], parents: d.families[1].slice(0,2).flatMap(group => group.names) },
    verse: d.verse[l], citation: d.citation[l],
    dateLabel: dateLabel(day,true,tamil), footerDate: dateLabel(day,false,tamil),
    ceremonyDate: dateLabel(day,true,tamil), service: false,
    ceremonyTitle: t("Holy Matrimony", "பரிசுத்த விவாகம்"),
    receptionTitle: t("Reception", "வரவேற்பு"),
    church: { ...church, order: [] },
    reception: {
      name: d.reception.name[l], address: d.reception.address[l], maps: d.reception.map,
      time: t("Following the ceremony", "திருமணத்தைத் தொடர்ந்து"),
      start: "", end: "", note: dateLabel(day,false,tamil),
    },
  };
  const links = [
    ["top", t("Welcome", "வரவேற்பு")],
      ["couple", t("The couple", "மணமக்கள்")],
      ["verse", t("Bible verse", "வேத வசனம்")],
    ["vows", t("The invitation", "அழைப்பிதழ்")],
    ["families", t("Our families", "குடும்பங்கள்")],
    ["album", t("Our photographs", "புகைப்படங்கள்")],
    ["ceremony", t("Holy Matrimony", "பரிசுத்த விவாகம்")],
    ["reception", t("Reception", "வரவேற்பு")],
    ["rsvp", t("RSVP", "வருகை")],
    ["blessing", t("Blessings", "ஆசி")],
  ].filter(([id]) => id !== "rsvp" || props.replies);
  useEffect(() => {
    const el = root.current!;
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
      "section, #blessing",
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
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", progress);
    };
  }, [props.replies]);
  return (
    <main className={"guest-site " + s.personal + " " + royalStyle.royal}
      data-concise data-royal
      ref={root}
      lang={tamil ? "ta" : "en"}
    >
      <progress
        className={s.progress}
        max="1"
        aria-label={t("Reading progress", "வாசிப்பு நிலை")}
      />
      {menu && (
        <div className={s.dismiss} aria-hidden onClick={() => show(false)} />
      )}
      <div
        className={s.nav + " " + royalStyle.nav}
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

      <article aria-label="Wedding invitation" className={royalStyle.book} lang={tamil ? "ta" : "en"}>
        <WeddingContext.Provider value={wedding}>
          <RoyalOpening draft={d} relatives={relatives} />
          <Album couple={couple} family={props.family} />
          <RoyalEvents calendar={calendar} route={route} replies={!!props.replies} />
          {props.replies && (
            <section className="rw-chapter" id="rsvp" data-section="rsvp">
              <Reply tamil={tamil} draft={{
                slug: props.replies.slug, partner_one: wedding.partnerOne, partner_two: wedding.partnerTwo,
                event_date: day, venue: church.name, city: wedding.placeName,
                events: props.replies.events.map(event => ({
                  ...event,
                  title: event.title === "Holy Matrimony" ? wedding.ceremonyTitle!
                    : event.title === "Reception" ? wedding.receptionTitle! : event.title,
                })),
              }} />
            </section>
          )}
          <Lake royal><ClosingActions preview /></Lake>
        </WeddingContext.Provider>
      </article>
    </main>
  );
}

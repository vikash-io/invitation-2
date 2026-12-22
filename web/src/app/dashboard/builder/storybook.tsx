"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Pause,
  Play,
  CalendarPlus,
  Flame,
  Sparkles,
  Castle,
  SkipForward,
  MapPin,
} from "lucide-react";
import { safeLink, type Draft } from "@/lib/invitation";
import { downloadCalendar } from "../../w/[slug]/calendar";
import { Crest, Keepsake } from "./story-ornaments";
import StoryFilm from "./story-film";

export function Lake({ tamil }: { tamil: boolean }) {
  const frame = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const player = useRef<ReturnType<
    typeof import("./lake-scene").mountLake
  > | null>(null);
  useEffect(() => {
    const host = frame.current!;
    let cancelled = false;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setPaused(motion.matches);
      player.current?.pause(motion.matches);
    };
    sync();
    motion.addEventListener("change", sync);
    // The poster is also the permanent backdrop on devices without WebGL.
    import("./lake-scene")
      .then(({ mountLake }) => {
        if (cancelled) return;
        player.current = mountLake(host, motion.matches);
        setReady(!!player.current);
      })
      .catch(() => setReady(false));
    return () => {
      cancelled = true;
      motion.removeEventListener("change", sync);
      player.current?.dispose();
      player.current = null;
    };
  }, []);
  return (
    <>
      <div
        ref={frame}
        className="story-lake"
        aria-hidden="true"
        style={{ backgroundImage: 'url("/themes/storybook.svg")' }}
      />
      {ready && !paused && (
        <button
          type="button"
          className="story-wish story-control"
          aria-label={tamil ? "விளக்குகளை ஏற்றுங்கள்" : "Light a lantern"}
          title={tamil ? "விளக்குகளை ஏற்றுங்கள்" : "Light a lantern"}
          onClick={() => player.current?.release()}
        >
          <Flame size={18} fill="#ffc46b" strokeWidth={1.5} />
          <span>{tamil ? "விளக்குகளை ஏற்றுங்கள்" : "Light a lantern"}</span>
        </button>
      )}
      {ready && (
        <div className="story-controls">
          <button
            type="button"
            className="story-skip-flight"
            onClick={() => player.current?.skip()}
          >
            <SkipForward size={14} />
            {tamil ? "தவிர்க்கவும்" : "Skip journey"}
          </button>
          <button
            className="story-control"
            type="button"
            aria-label={
              paused
                ? tamil
                  ? "இயக்கவும்"
                  : "Play animation"
                : tamil
                  ? "இடைநிறுத்து"
                  : "Pause animation"
            }
            onClick={() => {
              player.current?.pause(!paused);
              setPaused(!paused);
            }}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>
      )}
    </>
  );
}
function jump(element?: Element | null) {
  if (!element) return;
  const still =
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    element.closest(".storybook")?.querySelector("[data-paused]");
  element.scrollIntoView({
    behavior: still ? "instant" : "smooth",
    block: "start",
  });
}
export function Opening({
  draft: d,
  photo,
  date,
  tamil,
  onward,
  schedule,
  guest,
  first,
  nextStory,
}: {
  draft: Draft;
  photo: string;
  date: string;
  tamil: boolean;
  onward: boolean;
  schedule: boolean;
  guest: boolean;
  first: boolean;
  nextStory: boolean;
}) {
  return (
    <div className="story-opening">
      <div className="story-letter">
        {photo ? (
          <img src={photo} alt={tamil ? "திருமணப் படம்" : "Wedding cover"} />
        ) : (
          <Crest />
        )}
        <small>{tamil ? "எங்கள் திருமணம்" : "The wedding of"}</small>
        <h2>
          {d.partner_one || "Your name"} <i>&amp;</i>{" "}
          {d.partner_two || "Partner’s name"}
        </h2>
        <div className="story-date">
          {date}
          {d.city && (
            <>
              {" "}
              <span>✦</span> {d.city}
            </>
          )}
        </div>
      </div>
      <div className="story-links">
        {first && (
          <span className="story-tap-hint">
            <Sparkles size={14} aria-hidden="true" />
            {tamil
              ? "வானத்தையோ ஏரியையோ தொட்டுப் பாருங்கள்"
              : "Tap the sky or the lake"}
          </span>
        )}
        {first && (
          <button
            type="button"
            className="story-enter"
            onClick={(e) =>
              e.currentTarget
                .closest("article")
                ?.dispatchEvent(new Event("palace-enter"))
            }
          >
            <Castle size={17} aria-hidden="true" />
            <span>
              {tamil ? "அரண்மனைக்குள் செல்லுங்கள்" : "Enter the palace"}
            </span>
            <span>
              {tamil ? "ஏரிக்குத் திரும்பவும்" : "Return to the lake"}
            </span>
          </button>
        )}
        {onward && (
          <button
            className="story-next"
            type="button"
            onClick={(e) =>
              jump(e.currentTarget.closest("section")?.nextElementSibling)
            }
          >
            {nextStory
              ? tamil
                ? "எங்கள் கதை"
                : "Begin our story"
              : tamil
                ? "அழைப்பிதழைக் காண்க"
                : "Explore invitation"}
            <ArrowDown size={16} />
          </button>
        )}
        <div className="story-options">
          {schedule && (
            <button
              type="button"
              onClick={(e) =>
                jump(
                  e.currentTarget
                    .closest("article")
                    ?.querySelector('[data-section="events"]'),
                )
              }
            >
              {tamil ? "நிகழ்ச்சிகள்" : "View schedule"}
            </button>
          )}
          {(guest || d.id) && (
            <StoryFilm
              auto={guest && first}
              names={[d.partner_one, d.partner_two].filter(Boolean).join(" & ")}
              date={date}
              tamil={tamil}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function StoryVenue({
  draft: d,
  tamil,
}: {
  draft: Draft;
  tamil: boolean;
}) {
  const place = [d.venue, d.address, d.city].filter(Boolean).join(", ");
  const map = safeLink(d.map)
    ? d.map
    : place
      ? "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(place)
      : "";
  const visible = (type: "events" | "hero") =>
    d.sections.some((s) => s.type === type && s.enabled);
  const events =
    visible("events") && d.events.length
      ? d.events
      : visible("hero") && d.event_date
        ? [
            {
              id: "wedding",
              event_date: d.event_date,
              title: "",
              start_time: "",
              venue: place,
            },
          ]
        : [];
  return (
    <>
      <strong>{d.venue || d.city}</strong>
      <p>{d.address}</p>
      <div className="story-place">
        {map && (
          <a href={map} target="_blank" rel="noopener noreferrer">
            <MapPin size={16} />
            {tamil ? "வழிகாட்டு" : "Get directions"}
          </a>
        )}
        {events.length > 0 && (
          <button
            type="button"
            onClick={() =>
              downloadCalendar(
                d.slug,
                d.partner_one + " & " + d.partner_two,
                events,
              )
            }
          >
            <CalendarPlus size={16} />
            {tamil ? "நாட்காட்டியில் சேர்க்கவும்" : "Add to calendar"}
          </button>
        )}
      </div>
    </>
  );
}

export function Timeline({ story, tamil }: { story: string; tamil: boolean }) {
  const moments = story
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return (
    <ol className="story-path">
      {moments.map((line, i) => {
        const [date, title, ...rest] = line.split("|").map((s) => s.trim());
        const dated = date && title && rest.join("|").trim();
        return (
          <li key={i}>
            <div className="story-note">
              <Keepsake index={i} />
              <small>
                {dated
                  ? date
                  : (tamil ? "அத்தியாயம் " : "Chapter ") +
                    String(i + 1).padStart(2, "0")}
              </small>
              {dated && <h4>{title}</h4>}
              <p>{dated || line}</p>
              {dated && (
                <span aria-hidden="true" className="story-folio">
                  {String(i + 1).padStart(2, "0")}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Replay({ tamil }: { tamil: boolean }) {
  return (
    <footer className="story-end">
      <button
        type="button"
        onClick={(e) => jump(e.currentTarget.closest("article"))}
      >
        <ArrowUp size={15} />
        {tamil ? "மீண்டும் படிக்க" : "Back to the beginning"}
      </button>
    </footer>
  );
}

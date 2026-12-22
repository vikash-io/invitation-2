"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MailOpen,
  Music,
  Pause,
  Play,
  Flower,
  Sunset,
  Moon,
  Flame,
} from "lucide-react";
import { artwork, type Draft } from "@/lib/invitation";
import type { mount } from "./scene";
import { entrance } from "./entrance";

function Sun() {
  return (
    <path d="M14 32h62M27 32a18 18 0 0 1 36 0M21 37q6-3 12 0t12 0t12 0t12 0M31 42q4-2 9 0t10 0t9 0M45 10V1m5.4 10 1.2-4.3M56 13l4.8-8.3M60.7 16.3l3.4-3.4M64 21l8-4.7M66 26.6l5-1.4M39.6 11l-1.2-4.3M34 13l-4.8-8.3M29.3 16.3l-3.4-3.4M26 21l-8-4.7M24 26.6l-5-1.4" />
  );
}
// The seal uses the first whole character, including any vowel or accent marks.
function initial(name: string) {
  const text = name.trim().normalize();
  const first =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
          .segment(text)
          .containing(0)?.segment
      : Array.from(text)[0];
  return first?.toUpperCase() || "✦";
}

const Beach = createContext<{
  scene: React.RefObject<ReturnType<typeof mount> | null>;
  ready: boolean;
  paused: boolean;
  setPaused: (value: boolean) => void;
} | null>(null);

// Keep a single WebGL scene alive across all visible invitation sections.
export function GlowStage({ children }: { children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mount> | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const target = canvas.current!;
    let disposed = false;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => setPaused(motion.matches);
    changed();
    motion.addEventListener("change", changed);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || disposed) return;
      observer.disconnect();
      if (
        !window.WebGL2RenderingContext ||
        !target.getContext("webgl2", {
          antialias: true,
          powerPreference: "high-performance",
        })
      )
        return;
      import("./scene")
        .then(({ mount }) => {
          if (!disposed) scene.current = mount(target, () => setReady(true));
        })
        .catch(() => {
          if (!disposed) setReady(false);
        });
    });
    observer.observe(target);
    return () => {
      disposed = true;
      observer.disconnect();
      motion.removeEventListener("change", changed);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  return (
    <Beach.Provider value={{ scene, ready, paused, setPaused }}>
      <div className="glow-stage" data-ready={ready} aria-hidden="true">
        <img className="glow-poster" src={artwork("marigold_glow")!} alt="" />
        <canvas ref={canvas} />
      </div>
      {children}
    </Beach.Provider>
  );
}

export function FirstDance({ tamil }: { tamil: boolean }) {
  const { scene, ready, setPaused } = useContext(Beach)!;
  if (!ready) return null;
  return (
    <div className="glow-dance" data-section="dance">
      <strong>{tamil ? "எங்கள் முதல் நடனம்" : "Our first dance"}</strong>
      <div>
        <button
          type="button"
          aria-label={tamil ? "இடப்புறம் திருப்பு" : "Rotate left"}
          onClick={() => scene.current?.action("left")}
        >
          <ArrowLeft size={18} />
        </button>
        <button
          type="button"
          onClick={() => {
            scene.current?.action("petals");
            setPaused(false);
          }}
        >
          <Flower size={18} />
          {tamil ? "மலர்களைத் தூவுங்கள்" : "Spin & shower petals"}
        </button>
        <button
          type="button"
          aria-label={tamil ? "வலப்புறம் திருப்பு" : "Rotate right"}
          onClick={() => scene.current?.action("right")}
        >
          <ArrowRight size={18} />
        </button>
      </div>
      <button type="button" onClick={() => scene.current?.action("reset")}>
        {tamil ? "பார்வையை மீட்டமை" : "Reset view"}
      </button>
    </div>
  );
}

export default function Glow({
  draft,
  date,
  photo,
  guest,
  tamil,
  first,
}: {
  draft: Draft;
  date: string;
  photo: string;
  guest: boolean;
  tamil: boolean;
  first: boolean;
}) {
  const element = useRef<HTMLDialogElement>(null);
  const { scene, ready, paused, setPaused } = useContext(Beach)!;
  const envelope = useRef<ReturnType<typeof entrance> | null>(null);
  const [music, setMusic] = useState(false);
  const [night, setNight] = useState(false);
  const location = [
    draft.sections.some((s) => s.type === "venue" && s.enabled)
      ? draft.venue
      : "",
    draft.city,
  ]
    .filter((part, i, all) => part && all.indexOf(part) === i)
    .join(", ");
  const one = draft.partner_one.trim() || "Your name",
    two = draft.partner_two.trim() || "Partner’s name";
  const names = (
    <>
      {one} <i>&amp;</i> {two}
    </>
  );
  useEffect(() => {
    const handle = entrance(element.current!, guest && first, [
      initial(draft.partner_one),
      initial(draft.partner_two),
    ]);
    envelope.current = handle;
    return () => handle.dispose();
  }, [draft.partner_one, draft.partner_two, guest, first]);

  const label = (en: string, ta: string) => (tamil ? ta : en);
  const togglePause = () => {
    scene.current?.action("pause");
    setPaused(!paused);
  };
  const celebrate = (kind: "lanterns" | "petals") => {
    scene.current?.action(kind);
    setPaused(false);
  };
  return (
    <div className="glow-hero">
      <div className="glow-title">
        <svg viewBox="0 0 90 48" aria-hidden>
          <Sun />
        </svg>
        <span>{label("The wedding of", "எங்கள் திருமணம்")}</span>
        <h2>{names}</h2>
        <div className="glow-when">
          <time dateTime={draft.event_date}>{date}</time>
          {location && (
            <>
              <span aria-hidden="true">✦</span>
              {location}
            </>
          )}
        </div>
        {draft.sections.some((s) => s.enabled && s.type === "rsvp") && (
          <div>
            <a className="glow-details" href="#rsvp">
              <MailOpen size={17} />
              {label("Reply to the invitation", "அழைப்புக்குப் பதில்")}
            </a>
          </div>
        )}
      </div>
      <div className="glow-tools">
        {ready && (
          <button
            type="button"
            title={label("Release lanterns", "விளக்குகளை ஏற்றுங்கள்")}
            onClick={() => celebrate("lanterns")}
          >
            <Flame />
            <span>{label("Release lanterns", "விளக்குகளை ஏற்றுங்கள்")}</span>
          </button>
        )}
        <div
          className="glow-controls"
          role="group"
          aria-label={label("Invitation controls", "அழைப்பிதழ் கட்டுப்பாடுகள்")}
        >
          <button
            type="button"
            onClick={() => envelope.current?.present()}
            title={label("Open invitation", "அழைப்பைத் திற")}
          >
            <MailOpen />
          </button>
          {ready && (
            <>
              <button
                type="button"
                onClick={togglePause}
                title={
                  paused
                    ? label("Play motion", "இயக்கு")
                    : label("Pause motion", "நிறுத்து")
                }
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button
                type="button"
                title={label("Music", "இசை")}
                aria-pressed={music}
                onClick={() => {
                  scene.current?.action("music");
                  setMusic(!music);
                }}
              >
                <Music />
              </button>
              <button
                type="button"
                title={label("Night view", "இரவுக் காட்சி")}
                aria-pressed={night}
                onClick={() => {
                  scene.current?.action("night");
                  setNight(!night);
                }}
              >
                {night ? <Sunset /> : <Moon />}
              </button>
            </>
          )}
        </div>
        {ready && (
          <button
            type="button"
            title={label("Shower petals", "மலர்களைத் தூவுங்கள்")}
            onClick={() => celebrate("petals")}
          >
            <Flower />
            <span>{label("Shower petals", "மலர்களைத் தூவுங்கள்")}</span>
          </button>
        )}
      </div>
      <dialog
        ref={element}
        style={
          {
            "--fit":
              Math.max(3, Math.min(14, 151 / (one.length + two.length + 2))) +
              "cqw",
          } as React.CSSProperties
        }
        id="arrival"
        aria-label="Wedding invitation"
      >
        <div className="desk" aria-hidden="true"></div>
        <div className="shade" aria-hidden="true"></div>
        <div className="sprinkles" aria-hidden="true"></div>
        <div className="packet">
          <div className="salutation">
            <span>{tamil ? "எங்கள் திருமணம்" : "The wedding of"}</span>
            <div className="names">{names}</div>
          </div>
          <button
            type="button"
            className="envelope"
            aria-label="Open the golden seal"
          >
            <span className="pocket" aria-hidden="true"></span>
            <span className="note" aria-hidden="true">
              <svg viewBox="0 0 90 48">
                <Sun />
              </svg>
              <span className="names">{names}</span>
              <span className="date">{date}</span>
            </span>
            <span className="gusset" aria-hidden="true"></span>
            <span className="bottom-fold" aria-hidden="true"></span>
            <span className="crease" aria-hidden="true"></span>
            <span className="hinge" aria-hidden="true">
              <span className="flap">
                <svg viewBox="0 0 600 226" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="foil">
                      <stop stopColor="#a8783c" />
                      <stop offset=".23" stopColor="#ffe4a5" />
                      <stop offset=".44" stopColor="#c09052" />
                      <stop offset=".71" stopColor="#fcdca0" />
                      <stop offset="1" stopColor="#a06b31" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0 10L287 209Q300 219 313 209L600 10"
                    stroke="url(#foil)"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M0 17L287 216Q300 226 313 216L600 17"
                    stroke="url(#foil)"
                    strokeWidth=".7"
                    strokeDasharray=".9 3.7"
                  />
                </svg>
                <svg className="press" viewBox="0 0 90 48">
                  <Sun />
                </svg>
              </span>
              <span className="lining"></span>
            </span>
            <span className="seal" aria-hidden="true">
              <canvas></canvas>
            </span>
            <span className="prompt">
              {tamil ? "அழைப்பைத் திற" : "Open invitation"}
            </span>
          </button>
        </div>
        <button type="button" className="bypass">
          {tamil ? "தவிர்க்கவும்" : "Skip intro"}{" "}
          <svg viewBox="0 0 24 24">
            <path d="M2 12h19m-7-7 7 7-7 7" />
          </svg>
        </button>
      </dialog>
      {photo && (
        <img
          className="glow-cover"
          src={photo}
          alt={label("Wedding cover", "திருமணப் படம்")}
        />
      )}
    </div>
  );
}

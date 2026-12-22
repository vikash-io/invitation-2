"use client";

import { useEffect, useRef, useState } from "react";
import { createScope, createTimeline, stagger, type Timeline } from "animejs";
import { followScroll, sceneSeeker } from "../lib/useScrollTimeline";

import { poseChapel } from "../lib/paperFold";
import Hook, { hookIn } from "./Hook";
import { FloatingHearts, Flourish } from "./VerseHearts";
import { letters, useWedding } from "../lib/wedding";

// The illustrated wedding announcement rests halfway through this scene.
const LANDING = 0.5;
// The insert is fully raised here, before the stationery fades away.
const ENVELOPE_OPEN = 0.8;
function Prelude() {
  const { partnerOne, partnerTwo, t, footerDate } = useWedding();
  return (
    <div className="rw-prelude" aria-hidden>
      <div className="rw-paper-edge" />
      <div className="rw-bouquet" />
      <div className="rw-bouquet opposite" />
      <div className="rw-prologue">
        <svg
          className="rw-cross"
          viewBox="0 0 120 100"
          fill="none"
          stroke="currentColor"
          aria-hidden
        >
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              transform={`rotate(${i * 11.25} 60 43)`}
              d={i % 2 ? "M60 10v5" : "M60 3v12"}
              opacity=".58"
            />
          ))}
          <path
            fill="currentColor"
            d="M57 15h6l-1 21 16-1v6l-16-1 1 45-3 5-3-5 1-45-16 1v-6l16 1z"
          />
        </svg>
        <p>{t("A Divine Union", "இறைவன் இணைத்த பந்தம்")}</p>
      </div>
      <div className="rw-hands">
        <div className="rw-bride-hand" />
        <div className="rw-groom-hand" />
        <span className="rw-halo">
          <Rings />
        </span>
      </div>
      <div
        className={
          letters(partnerOne + partnerTwo).length > 15
            ? "rw-signature rw-long"
            : "rw-signature"
        }
      >
        <div>
          {partnerOne} <i>&amp;</i> {partnerTwo}
        </div>
        <span>{footerDate}</span>
      </div>
    </div>
  );
}

function Name({ word }: { word: string }) {
  return (
    <span
      className="n"
      style={
        {
          "--characters": Math.max(5, letters(word).length),
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {letters(word).map((c, i) => (
        <span key={i} className="ch">
          {c}
        </span>
      ))}
    </span>
  );
}

/** Open to the illustrated announcement, then continue to the verse. */
function next(event: React.MouseEvent<HTMLButtonElement>) {
  const scene = event.currentTarget.closest("section");
  if (!scene) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scene
      .querySelector(".verse")
      ?.scrollIntoView({ block: "center", behavior: "instant" });
  } else {
    const portion = event.currentTarget.matches(".cue")
      ? Number(event.currentTarget.dataset.stopAt ?? scene.dataset.landing)
      : 1;
    window.scrollBy({
      top:
        scene.getBoundingClientRect().top +
        portion * (scene.offsetHeight - innerHeight),
      behavior: "smooth",
    });
  }
}

function Rings() {
  return (
    <svg
      className="rw-rings"
      aria-hidden="true"
      viewBox="0 0 164 62"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="71" cy="36" r="21" />
      <circle cx="93" cy="36" r="21" />
      <path d="M51 36a20 20 0 0 0 30 17M113 36a20 20 0 0 1-30 17M62 6l4-5h10l4 5-9 9zM62 6h18M69 1l-2 5 4 9 4-9-2-5" />
      {[false, true].map((flip) => (
        <g
          key={String(flip)}
          transform={flip ? "translate(164 0) scale(-1 1)" : undefined}
        >
          <path d="M7 26Q18 46 46 43" strokeWidth="1" />
          <path
            fill="currentColor"
            stroke="none"
            d="M13 34Q3 32 1 21q11 4 12 13M20 39q-7-8-2-17 7 9 2 17M31 42q-7-7-4-13 8 4 4 13M24 40q-7 7-17 2 8-6 17-2M40 43q-6 9-18 6 9-7 18-6"
          />
          <circle cx="38" cy="35" r="1.6" />
        </g>
      ))}
    </svg>
  );
}

export default function OpeningScene({
  children,
  invitationFirst = false,
}: {
  invitationFirst?: boolean;
  children?: React.ReactNode;
}) {
  const wedding = useWedding();
  const root = useRef<HTMLElement>(null);

  const coverShare = invitationFirst ? 0.27 : 0;

  const [paperChapel, setPaperChapel] = useState(false);
  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  // One reversible timeline for the hands, the landscape and the verse.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (
      el.closest(".rw-compact") ||
      reduced ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    const cover = el.querySelector<HTMLElement>(".rw-stationery");
    const candlelight = el.closest("[data-concise]");
    const chapel = cover?.hasAttribute("data-chapel");
    setPaperChapel(!!chapel);
    const s: { tl: Timeline | null; seal?: Timeline } = { tl: null };
    const scope = createScope({ root }).add(() => {
      el.classList.add("intro-run");
      if (cover) {
        s.seal = createTimeline({
          autoplay: false,
          defaults: { ease: "inOutSine" },
        })
          .add(
            ".rw-wax",
            { scale: [1, 1.26], opacity: [1, 0], duration: 220 },
            0,
          )
          .add(
            ".rw-letterhead",
            candlelight
              ? { scale: [1, 0.82], translateY: ["0%", "-21%"], duration: 480 }
              : { opacity: [1, 0], translateY: [0, -30], duration: 180 },
            chapel ? 80 : candlelight ? 300 : 820,
          )
          .add(
            ".rw-lid",
            { rotateX: [0, 179], duration: chapel ? 235 : 465 },
            chapel ? 60 : 100,
          );
        if (chapel) {
          s.seal.add(
            ".rw-paper",
            {
              translateY: ["0%", "26%"],
              scaleY: [1, 0.19],
              opacity: [1, 0],
              duration: 235,
            },
            196,
          );
        } else {
          s.seal
            .add(
              ".rw-insert",
              {
                translateY: ["0%", candlelight ? "-49%" : "-55%"],
                duration: 360,
              },
              425,
            )
            .add(
              ".rw-paper",
              { translateY: ["0%", candlelight ? "7%" : "38%"], duration: 500 },
              280,
            );
        }
        s.seal.add(
          ".rw-stationery",
          { scale: [1, 1.17], opacity: [1, 0], duration: 180 },
          820,
        );
      }
      s.tl = createTimeline({
        autoplay: false,
        defaults: { ease: "inOutSine" },
      })
        .add(
          ".rw-bride-hand",
          {
            translateX: ["-7%", "5%"],
            translateY: ["-5%", "4%"],
            duration: 200,
          },
          0,
        )
        .add(
          ".rw-groom-hand",
          {
            translateX: ["7%", "-5%"],
            translateY: ["5%", "-4%"],
            duration: 200,
          },
          0,
        )
        .add(
          ".rw-halo",
          { opacity: [0, 1], scale: [0.45, 1.15], duration: 100 },
          145,
        )
        .add(
          ".rw-prelude",
          { opacity: [1, 0], scale: [1, 1.13], duration: 130 },
          220,
        )
        .add(".rw-garden", { scale: [1.09, 1], duration: 230 }, 235)
        .add(
          ".together",
          { opacity: [0, 1], translateY: [10, 0], duration: 100 },
          280,
        )
        .add(
          ".names .ch",
          {
            opacity: [0, 1],
            translateY: [".4em", "0em"],
            duration: 115,
            delay: stagger([0, 65]),
            ease: "outCubic",
          },
          305,
        )
        .add(".and", { opacity: [0, 1], scale: [0.6, 1], duration: 105 }, 335)
        .add(
          ".after",
          {
            opacity: [0, 1],
            translateY: [10, 0],
            delay: stagger(12),
            duration: 85,
          },
          375,
        )
        .add(
          ".rw-read",
          { opacity: [0, 1], translateY: [8, 0], duration: 55 },
          430,
        )
        .add(".rw-read", { opacity: [1, 0], duration: 60 }, 555)
        .add(
          ".inside",
          { scale: [1, 1.19], opacity: [1, 0], duration: 135 },
          555,
        )
        .add(".rw-garden", { scale: [1, 1.5], duration: 360 }, 550)
        .add(
          ".rw-petals",
          { scale: [1, 1.3], opacity: [1, 0], duration: 200 },
          600,
        )
        .add(".rw-veil", { opacity: [0, 1], duration: 205 }, 590)
        .add(
          ".verse",
          { opacity: [0, 1], scale: [0.92, 1], duration: 150, ease: "outQuad" },
          745,
        )
        .add(".hook", hookIn, 885);
    });

    const seek = sceneSeeker(el, s.tl);

    let shown = 0;

    // the hearts float only while the verse is showing and the scene is on screen
    const verse = el.querySelector(".verse");
    const cue = el.querySelector<HTMLButtonElement>(".cue");
    const read = el.querySelector<HTMLButtonElement>(".rw-read")!;
    let inView = true;
    const syncHearts = () => {
      verse?.classList.toggle("hearts-run", inView && shown > 0.74);
      const announced = shown >= 0.45;
      el.classList.toggle("cue-off", announced);
      read.disabled = shown < 0.45 || shown > 0.58;
      if (cue) cue.disabled = announced;
    };
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      syncHearts();
    });
    io.observe(el);

    const stop = followScroll(el, 0, (p) => {
      if (cover) {
        const progress = Math.min(1, p / coverShare);
        s.seal?.seek(progress * 1000);
        if (chapel) poseChapel(cover, progress / ENVELOPE_OPEN);
        // Allow for pixel rounding at the scroll destination.
        const open = progress >= ENVELOPE_OPEN - 0.01;
        if (cover.inert !== open) {
          cover.inert = open;
          setEnvelopeOpen(open);
        }
      }
      shown = Math.max(0, (p - coverShare) / (1 - coverShare));
      seek(shown);
      syncHearts();
    });
    return () => {
      stop();
      io.disconnect();
      scope.revert();
      el.classList.remove("intro-run", "cue-off");
      if (cue) cue.disabled = false;
      if (cover) {
        cover.inert = false;
        setEnvelopeOpen(false);
      }
    };
  }, [coverShare, reduced]);

  const openEnvelope = invitationFirst && !reduced && !envelopeOpen;
  const cueLabel = envelopeOpen
    ? wedding.t("Continue", "தொடரவும்")
    : wedding.t("Open invitation", "அழைப்பிதழைத் திறக்கவும்");

  return (
    <section
      className="opening"
      id="top"
      data-landing={coverShare + (1 - coverShare) * LANDING}
      ref={root}
      aria-label="Invitation"
    >
      <div className="pin">
        <div className="stage">
          <div className="rw-garden" aria-hidden="true" />
          <div className="rw-veil" aria-hidden="true" />
          <div className="rw-petals" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: `${(i * 37 + 2) % 100}%`,
                  animationDelay: `-${(i * 7.79) % 16}s`,
                  animationDuration: `${11 + (i % 7)}s`,
                }}
              />
            ))}
          </div>
          {children}
          <Prelude />
          <div className="inside">
            <p className="together">
              {wedding.t("The wedding of", "திருமண அழைப்பிதழ்")}
            </p>
            <h1
              className={
                letters(wedding.partnerOne + wedding.partnerTwo).length > 15
                  ? "names rw-long"
                  : "names"
              }
            >
              <span className="sr-only">
                {wedding.partnerOne} and {wedding.partnerTwo}
              </span>
              <Name word={wedding.partnerOne} />
              <span className="and" aria-hidden="true">
                &amp;
              </span>
              <Name word={wedding.partnerTwo} />
            </h1>

            <p className="when after">{wedding.dateLabel}</p>
            <p className="where after">{wedding.placeName}</p>
          </div>
        </div>

        <button
          type="button"
          className="cue"
          data-stop-at={openEnvelope ? coverShare * ENVELOPE_OPEN : undefined}
          aria-description={
            paperChapel && envelopeOpen && !reduced
              ? wedding.t(
                  `The paper chapel opens to reveal the bride and groom. ${wedding.church.name}, ${wedding.church.time}, ${wedding.placeName}.`,
                  `காகித ஆலயத்தின் கதவுகள் திறந்து மணமக்கள் தோன்றுகின்றனர். ${wedding.church.name}, ${wedding.church.time}, ${wedding.placeName}.`,
                )
              : undefined
          }
          onClick={next}
        >
          <span>{cueLabel}</span>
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

        <button type="button" className="rw-read" onClick={next}>
          {wedding.t("Continue", "தொடரவும்")} <span aria-hidden>↓</span>
        </button>
        <blockquote className="verse">
          <FloatingHearts />
          <p>
            {wedding.verse ||
              wedding.t(
                "Of all the days we’ve shared, this is the one we’d love to share with you.",
                "எங்கள் வாழ்வின் இனிய நாளை உங்களுடன் கொண்டாட விரும்புகிறோம்.",
              )}
          </p>
          <Flourish />
          <cite>
            {wedding.citation ||
              wedding.partnerOne + " & " + wedding.partnerTwo}
          </cite>
        </blockquote>
        <Hook>
          {invitationFirst
            ? wedding.t("Our invitation", "அழைப்பிதழ்")
            : wedding.t("Meet the couple", "மணமக்கள்")}
        </Hook>
      </div>
    </section>
  );
}

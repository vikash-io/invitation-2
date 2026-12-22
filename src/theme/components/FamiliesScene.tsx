"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Expand, X } from "lucide-react";
import { createTimeline } from "animejs";
import { letters, useWedding } from "../lib/wedding";
import { useScrollTimeline } from "../lib/useScrollTimeline";
import Hook, { hookIn } from "./Hook";

const first = (name: string) => name.split(" ")[0];
// keep titles and initials with the name after them, so a line never ends on "& Mrs."
const glue = (s: string) => s.replace(/(&|Late|Mrs?\.|[A-Z]\.) /g, "$1 ");

// The doves carry a single ribbon between the two families.
function BlessingDoves() {
  return (
    <svg
      className="fam-doves"
      viewBox="0 0 220 72"
      aria-hidden="true"
      fill="none"
    >
      {[false, true].map((mirror) => (
        <g
          key={String(mirror)}
          transform={mirror ? "translate(220 0) scale(-1 1)" : undefined}
        >
          <path
            d="M96 32Q102 44 110 44M110 45Q88 69 65 55T20 55"
            stroke="#f3cf92"
            strokeWidth="1.6"
          />
          <path d="M60 40C42 26 47 15 42 3Q58 8 67 26L72 39" fill="#f2dac8" />
          <path d="M92 29L100 32L92 35" fill="#f1c676" />
          <path
            d="M43 39Q30 38 15 31Q15 38 26 44L10 47Q14 53 30 52L21 59Q36 61 51 50C70 58 80 47 86 39Q88 36 94 35C96 22 81 19 75 29Q65 41 43 39Z"
            fill="#fffdf4"
          />
          <path
            d="M70 38C64 22 42 26 17 6Q15 15 30 24L17 18Q19 26 35 31L24 29Q30 42 57 44"
            fill="#fffdf4"
            stroke="#ecd0b7"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M31 24Q41 30 51 31M35 32Q43 36 55 37"
            stroke="#e3bd96"
            strokeLinecap="round"
          />
          <circle cx="88" cy="29.5" r="1.5" fill="#6e303d" />
          <path
            d="M8 13Q8 20 14 20Q8 20 8 27Q8 20 2 20Q8 20 8 13M81 5Q81 11 86 11Q81 11 81 17Q81 11 76 11Q81 11 81 5"
            fill="#ffdfa4"
          />
        </g>
      ))}
      <path
        d="M110 54C88 40 105 33 110 41C115 33 132 40 110 54"
        fill="#ffdfa4"
      />
    </svg>
  );
}

function PortraitSprigs() {
  return (
    <svg className="fam-sprigs" viewBox="0 0 160 146" aria-hidden="true">
      {[-1, 1].map((side) => (
        <g
          key={side}
          transform={side === -1 ? "translate(160 0) scale(-1 1)" : undefined}
        >
          <path
            d="M86 137C39 132 11 105 13 59M37 117Q15 113 6 95"
            fill="none"
            stroke="#f6d39a"
            strokeWidth="1.5"
          />
          <path
            d="M13 66Q4 53 15 41Q21 52 13 66M14 80Q2 75 2 60Q13 65 14 80M17 88Q16 73 27 67Q28 81 17 88M24 102Q10 97 5 82Q19 85 24 102M32 112Q24 101 31 91Q38 102 32 112M44 123Q26 125 17 115Q34 113 44 123M65 132Q49 143 37 133Q48 126 65 132"
            fill="currentColor"
          />
          {[
            [16, 34],
            [24, 56],
            [44, 114],
            [65, 125],
          ].map(([x, y], i) => (
            <g
              key={i}
              transform={`translate(${x} ${y}) scale(${i < 2 ? 0.52 : 0.88})`}
            >
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse
                  key={a}
                  transform={`rotate(${a})`}
                  cy="-5"
                  rx="3.7"
                  ry="5"
                  fill="#fff9e9"
                />
              ))}
              <circle r="3" fill="#d39751" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

export default function FamiliesScene({
  relatives,
  interactive,
}: {
  interactive: boolean;
  relatives?: [React.ReactNode, React.ReactNode];
}) {
  const wedding = useWedding();
  const root = useRef<HTMLElement>(null);

  const viewer = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const dialog = viewer.current;
    if (active === null || !dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }, [active]);

  useScrollTimeline(root, () =>
    createTimeline({ autoplay: false, defaults: { ease: "outCubic" } })
      // starting states live in globals.css ("Starting states for the scroll scenes")
      .add(
        ".blessing",
        { opacity: [0, 1], translateY: [18, 0], duration: 240 },
        0,
      )
      .add(
        ".fam-doves",
        { scale: [0.78, 1], translateY: [8, 0], duration: 320 },
        20,
      )
      // back layer: soft glows, drifting slowest
      .add(
        ".fam-bride .fam-glow",
        { opacity: [0, 1], scale: [0.7, 1], duration: 340 },
        60,
      )
      .add(
        ".fam-groom .fam-glow",
        { opacity: [0, 1], scale: [0.7, 1], duration: 340 },
        200,
      )
      .add(
        ".fam-glow",
        { translateY: ["6%", "-6%"], duration: 1000, ease: "linear" },
        0,
      )
      // the families rise into view, one after the other
      .add(
        ".fam-bride .fam-img",
        { translateY: ["28%", "0%"], opacity: [0, 1], duration: 340 },
        80,
      )
      .add(
        ".fam-groom .fam-img",
        { translateY: ["28%", "0%"], opacity: [0, 1], duration: 340 },
        220,
      )
      .add(
        ".fam-img",
        { translateY: ["0%", "-3%"], duration: 440, ease: "linear" },
        560,
      )
      // their names arrive from the outside edges
      .add(
        ".fam-bride figcaption",
        { translateX: ["32px", "0px"], opacity: [0, 1], duration: 240 },
        330,
      )
      .add(
        ".fam-groom figcaption",
        { translateX: ["-32px", "0px"], opacity: [0, 1], duration: 240 },
        450,
      )
      .add(".hook", hookIn, 760),
  );

  const families = [
    {
      cls: "fam-bride",
      who: first(wedding.first.name),
      parents: wedding.first.parents,
    },
    {
      cls: "fam-groom",
      who: first(wedding.second.name),
      parents: wedding.second.parents,
    },
  ];

  function familyTitle(i: number) {
    return families[i].who + wedding.t("’s family", " குடும்பம்");
  }

  function portrait(i: number) {
    return (
      <>
        <span className="fam-medallion" aria-hidden="true" data-side={i}>
          {relatives && wedding.photo ? (
            <img src={wedding.photo} alt="" draggable={false} />
          ) : (
            letters(families[i].who)[0]
          )}
        </span>
        <PortraitSprigs />
      </>
    );
  }

  function names(i: number) {
    return (
      relatives?.[i] ??
      families[i].parents.map((p, j) => (
        <span key={j} className="fam-name">
          {glue(`${j > 0 ? "& " : ""}${p}`)}
        </span>
      ))
    );
  }

  return (
    <section
      id="families"
      className="families"
      ref={root}
      aria-labelledby="families-title"
    >
      <div className="fpin">
        <h2 id="families-title" className="blessing">
          <BlessingDoves />
          {wedding.t(
            "With the blessings of our families",
            "எங்கள் குடும்பங்களின் ஆசியுடன்",
          )}
        </h2>

        {families.map((f, index) => (
          <figure key={f.cls} className={`fam ${f.cls}`}>
            <div className="fam-glow" aria-hidden="true" />
            <div className="fam-img">
              {portrait(index)}
              {interactive && (
                <button
                  type="button"
                  className="fam-expand"
                  aria-haspopup="dialog"
                  aria-label={wedding.t(
                    `View ${familyTitle(index)}`,
                    `${familyTitle(index)} பார்க்க`,
                  )}
                  onClick={() => setActive(index)}
                >
                  <Expand size={14} aria-hidden />
                </button>
              )}
            </div>
            <figcaption>
              <span className="fam-who">{familyTitle(index)}</span>
              {names(index)}
            </figcaption>
          </figure>
        ))}
        {interactive && (
          <dialog
            ref={viewer}
            className="fam-card"
            aria-labelledby="fam-card-title"
            onClose={() => setActive(null)}
            onClick={(e) => {
              if (e.target === e.currentTarget) e.currentTarget.close();
            }}
          >
            {active !== null && (
              <div className="fam-sheet">
                <button
                  type="button"
                  className="fam-dismiss"
                  aria-label={wedding.t("Close", "மூடு")}
                  onClick={() => viewer.current?.close()}
                >
                  <X size={19} aria-hidden />
                </button>
                <div aria-live="polite" aria-atomic="true">
                  <div key={active} className="fam-keepsake">
                    <div className="fam-large">{portrait(active)}</div>
                    <div>
                      <h3 id="fam-card-title">{familyTitle(active)}</h3>
                      {names(active)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="fam-switch"
                  onClick={() => setActive(1 - active)}
                >
                  {familyTitle(1 - active)} <ArrowRight size={16} aria-hidden />
                </button>
              </div>
            )}
          </dialog>
        )}
        <Hook>{wedding.t("Continue", "தொடரவும்")}</Hook>
      </div>
    </section>
  );
}

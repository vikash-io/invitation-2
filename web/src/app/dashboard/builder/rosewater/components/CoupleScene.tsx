"use client";

// Scene 2: the couple. Parallax in three depths, back to front:
//   a church-window arch that draws itself, with a warm glow, and flowers that grow up its
//   sides as it draws (slowest),
//   the couple rising into it,
//   the bride's and groom's names arriving from their own sides.

import { useRef, useState } from "react";
import { createTimeline, stagger } from "animejs";
import { letters, useWedding } from "../lib/wedding";
import { useScrollTimeline, TL } from "../lib/useScrollTimeline";
import FloralArch from "./FloralArch";
import Hook, { hookIn } from "./Hook";

export default function CoupleScene({
  paired = false,
  illustration,
}: {
  paired?: boolean;
  illustration?: string;
}) {
  const [photos, setPhotos] = useState([true, true]);
  const wedding = useWedding();
  const root = useRef<HTMLElement>(null);

  useScrollTimeline(root, () =>
    createTimeline({ autoplay: false, defaults: { ease: "outCubic" } })
      // starting states live in globals.css ("Starting states for the scroll scenes")
      // back: the window draws itself and glows; it drifts slowest
      .add(
        ".window-line",
        { strokeDashoffset: [1, 0], duration: 420, ease: "inOutSine" },
        0,
      )
      .add(
        ".window-glow",
        { opacity: [0, 1], duration: 420, ease: "linear" },
        60,
      )
      .add(
        ".window",
        { translateY: ["8%", "-3%"], duration: TL, ease: "linear" },
        0,
      )
      // the flowers grow up the arch from the ground: leaves unfurl, then the roses open
      .add(
        ".af-leaf",
        { opacity: [0, 1], scale: [0, 1], duration: 140, delay: stagger(4) },
        140,
      )
      .add(
        ".af-rose",
        {
          opacity: [0, 1],
          scale: [0, 1],
          rotate: [-40, 0],
          duration: 180,
          delay: stagger(10),
          ease: "outBack(1.5)",
        },
        220,
      )
      // middle: the couple rise into the window, then keep a gentle drift
      .add(
        ".couple-figure",
        { translateY: ["34%", "0%"], opacity: [0, 1], duration: 460 },
        0,
      )
      .add(
        ".couple-figure",
        { translateY: ["0%", "-4%"], duration: 540, ease: "linear" },
        460,
      )
      // names: each arrives from its own side, then rides a little faster than the couple
      .add(
        ".person-bride",
        { translateX: ["-48px", "0px"], opacity: [0, 1], duration: 280 },
        300,
      )
      .add(
        ".person-groom",
        { translateX: ["48px", "0px"], opacity: [0, 1], duration: 280 },
        360,
      )
      .add(
        [".person-bride", ".person-groom"],
        { translateY: ["0%", "-6%"], duration: 360, ease: "linear" },
        640,
      )
      .add(".hook", hookIn, 720),
  );

  if (paired)
    return (
      <section
        id="couple"
        className="couple"
        ref={root}
        aria-labelledby="couple-title"
      >
        <div className="cpin rw-pair">
          <h2 id="couple-title">
            {wedding.t("Two become one", "இருவர் ஒன்றாகின்றனர்")}
          </h2>
          <div className="rw-portraits">
            {[wedding.first, wedding.second].map(({ name, parents }, i) => (
              <figure key={i} className={i ? "person-groom" : "person-bride"}>
                <div className="rw-portrait">
                  <div className="couple-figure">
                    {illustration ? (
                      <button
                        type="button"
                        className="rw-flip"
                        aria-label={
                          name +
                          " · " +
                          (photos[i]
                            ? wedding.t("Show illustration", "ஓவியத்தைக் காண்க")
                            : wedding.t("Show photograph", "புகைப்படத்தைக் காண்க"))
                        }
                        aria-pressed={photos[i]}
                        onClick={() =>
                          setPhotos((prev) =>
                            prev.map((value, n) => (n === i ? !value : value)),
                          )
                        }
                      >
                        <span>
                          <img src={illustration} alt="" draggable={false} />
                        </span>
                        <span>
                          <img src={wedding.photo} alt="" draggable={false} />
                        </span>
                      </button>
                    ) : (
                      <img src={wedding.photo} alt={name} draggable={false} />
                    )}
                  </div>
                  <div className="window" aria-hidden>
                    <FloralArch
                      w={780}
                      id={"pair-" + i}
                      leftTop={670}
                      rightTop={790}
                      seed={301 + i}
                    />
                  </div>
                </div>
                <figcaption>
                  <h3>{name}</h3>
                  {parents.map((parent, j) => (
                    <span key={j}>{parent}</span>
                  ))}
                </figcaption>
              </figure>
            ))}
          </div>
          {illustration && (
            <p className="rw-hint">
              {wedding.t(
                "Tap a portrait to turn it over",
                "படத்தைத் திருப்ப அதைத் தொடவும்",
              )}
            </p>
          )}
          <Hook>{wedding.t("Our families", "எங்கள் குடும்பங்கள்")}</Hook>
        </div>
      </section>
    );
  return (
    <section
      id="couple"
      className="couple"
      ref={root}
      aria-labelledby="couple-title"
    >
      <h2 id="couple-title" className="sr-only">
        {wedding.t("The couple", "மணமக்கள்")}
      </h2>
      <div className="cpin">
        <div className="window" aria-hidden="true">
          <FloralArch id="c-arch" leftTop={560} rightTop={760} seed={2024} />
        </div>

        <div className="couple-figure">
          {wedding.photo ? (
            <img
              className="rw-picture"
              src={wedding.photo}
              alt={wedding.partnerOne + " & " + wedding.partnerTwo}
            />
          ) : (
            <div className="rw-monogram">
              <img src="/themes/rosewater.webp" alt="" />
              <span>
                {letters(wedding.partnerOne)[0]} &amp;{" "}
                {letters(wedding.partnerTwo)[0]}
              </span>
            </div>
          )}
        </div>

        {[wedding.first, wedding.second].map((p, i) => (
          <div
            key={i}
            className={`person ${i === 0 ? "person-bride" : "person-groom"}`}
          >
            <h3 className="pname">{p.name}</h3>
            <p className="parents">
              {p.parents.map((name, j) => (
                <span className="parent" key={j}>
                  {name}
                </span>
              ))}
            </p>
          </div>
        ))}
        <Hook>
          {wedding.first.parents.length || wedding.second.parents.length
            ? wedding.t("Our families", "எங்கள் குடும்பங்கள்")
            : wedding.t("Our celebration", "எங்கள் விழா")}
        </Hook>
      </div>
    </section>
  );
}

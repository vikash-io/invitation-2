"use client";

// Scene 5: The Reception. A dim evening hall; as you scroll, the fairy lights come on bulb by
// bulb, the chandeliers glow, the candles catch, the room warms from dusk to gold and the rose
// arch blooms. Five depths move at their own speeds. Then the reception details arrive.

import { useRef } from "react";
import { createTimeline, stagger } from "animejs";
import { ReceptionDefs, ReceptionLayers } from "./ReceptionArt";
import { useWedding, mapsUrl, calendarUrl } from "../lib/wedding";
import { useScrollTimeline, TL } from "../lib/useScrollTimeline";
import Hook, { hookIn } from "./Hook";

export default function ReceptionScene({ portrait, route }: { portrait?: string; route?: React.ReactNode }) {
  const wedding = useWedding();
  const root = useRef<HTMLElement>(null);
  const { reception } = wedding;

  useScrollTimeline(root, () => {
    const timeline = createTimeline({
      autoplay: false,
      defaults: { ease: "outCubic" },
    });
    if (portrait) {
      timeline.add(
        ".rw-drapes i",
        { scaleX: [1, 0], duration: 325, ease: "inOutSine" },
        90,
      );
    }
    return (
      timeline
        // starting states live in globals.css ("Starting states for the scroll scenes")
        .add(
          ".r-head",
          { opacity: [0, 1], translateY: [16, 0], duration: 180 },
          0,
        )
        // the lights come on: bulbs one after another, then chandeliers and candles
        .add(
          ".bulb-glow",
          {
            opacity: [0, 1],
            duration: 110,
            delay: stagger(24),
            ease: "outQuad",
          },
          120,
        )
        .add(".chandelier-glow", { opacity: [0, 1], duration: 240 }, 260)
        .add(
          ".flame-lit",
          { opacity: [0, 1], duration: 160, delay: stagger(14) },
          280,
        )
        .add(
          ".candle-glow",
          { opacity: [0, 1], duration: 200, delay: stagger(20) },
          320,
        )
        .add(
          ".floor-glow",
          { opacity: [0, 1], duration: 260, ease: "linear" },
          360,
        )
        // the room warms from dusk to gold
        .add(
          ".r-dim",
          { opacity: [1, 0], duration: 360, ease: "inOutSine" },
          200,
        )
        .add(
          ".rose-arch",
          { scale: [0.94, 1], opacity: [0.55, 1], duration: 300 },
          340,
        )
        // and the couple step into the arch as the room lights up
        .add(
          ".r-couple",
          { opacity: [0, 1], translateY: [40, 0], duration: 280 },
          portrait ? 140 : 400,
        )
        // depth: the farther the layer, the less it moves
        .add(
          ".rl-wall",
          { translateY: ["2%", "-2%"], duration: TL, ease: "linear" },
          0,
        )
        .add(
          ".rl-arch",
          { translateY: ["4%", "-4%"], duration: TL, ease: "linear" },
          0,
        )
        .add(
          ".rl-lights",
          { translateY: ["7%", "-9%"], duration: TL, ease: "linear" },
          0,
        )
        .add(
          ".rl-strings",
          { translateY: ["10%", "-14%"], duration: TL, ease: "linear" },
          0,
        )
        .add(
          ".rl-front",
          { translateY: ["18%", "-10%"], duration: TL, ease: "linear" },
          0,
        )
        .add(
          ".rw-evening",
          { opacity: [0, 1], scale: [1.12, 1], duration: portrait ? 215 : 340 },
          portrait ? 765 : 570,
        )
        // the details
        .add(
          ".r-card",
          { opacity: [0, 1], translateY: [30, 0], duration: 200 },
          portrait ? 780 : 680,
        )
        .add(".hook", hookIn, 880)
    );
  });

  return (
    <section
      id="reception"
      className="reception"
      data-landing={portrait ? 0.38 : undefined}
      ref={root}
      aria-labelledby="reception-title"
    >
      <ReceptionDefs />
      <div className="rpin">
        <ReceptionLayers portrait={portrait} />
        {portrait && (
          <div className="rw-drapes" aria-hidden>
            <i />
            <i />
          </div>
        )}
        <div className="r-dim" aria-hidden="true" />

        <div className="rw-evening" aria-hidden="true" />
        <header className="r-head">
          <h2 id="reception-title" className="r-title">
            {wedding.receptionTitle || "The Reception"}
          </h2>
          <p className="r-note">{reception.note}</p>
        </header>

        <div className="r-card">
          <p className="r-time">{reception.time}</p>
          <p className="r-venue">{reception.name}</p>
          <p className="r-address">{reception.address}</p>
          <div className="r-actions">
            {reception.name && (
              <a
                className="btn"
                href={mapsUrl(reception)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {wedding.t("Open in Maps", "வரைபடம்")}
              </a>
            )}
            {route}
            {reception.start && (
              <a
                className="btn ghost"
                href={calendarUrl(
                  `${wedding.partnerOne} & ${wedding.partnerTwo}: ${wedding.receptionTitle}`,
                  reception,
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                {wedding.t("Add to calendar", "நாட்காட்டி")}
              </a>
            )}
          </div>
        </div>
        <Hook>{wedding.t("Continue", "தொடரவும்")}</Hook>
      </div>
    </section>
  );
}

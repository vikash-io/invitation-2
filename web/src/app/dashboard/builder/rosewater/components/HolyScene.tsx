"use client";

// Scene 4: The Holy Matrimony. The church rises against a soft sky; its doors swing open,
// the stained glass lights up and the bell swings; light spills down the steps; we walk in
// through the doorway into the warm light, where the ceremony details are waiting.

import { useRef } from "react";
import { createTimeline, stagger } from "animejs";
import ChurchArt from "./ChurchArt";
import { useWedding, mapsUrl, calendarUrl } from "../lib/wedding";
import { useScrollTimeline } from "../lib/useScrollTimeline";
import Hook, { hookIn } from "./Hook";

export default function HolyScene({ calendar, aisle = false, followedByReception = false }: { calendar?: React.ReactNode; aisle?: boolean; followedByReception?: boolean }) {
  const wedding = useWedding();
  const root = useRef<HTMLElement>(null);
  const { church } = wedding;

  useScrollTimeline(root, () =>
    createTimeline({ autoplay: false, defaults: { ease: "outCubic" } })
      // starting states live in globals.css ("Starting states for the scroll scenes")
      // the church rises into view, the heading with it
      .add(
        ".h-head",
        { opacity: [0, 1], translateY: [16, 0], duration: 200 },
        0,
      )
      .add(
        ".church",
        { translateY: ["16%", "0%"], opacity: [0, 1], duration: 260 },
        0,
      )
      // the doors swing open (each leaf narrows toward its hinge and tilts away, like a door turning)
      .add(
        ".door-l",
        {
          scaleX: [1, 0.12],
          skewY: ["0deg", "-9deg"],
          duration: 300,
          ease: "inOutSine",
        },
        230,
      )
      .add(
        ".door-r",
        {
          scaleX: [1, 0.12],
          skewY: ["0deg", "9deg"],
          duration: 300,
          ease: "inOutSine",
        },
        230,
      )
      // light: the stained glass glows and light spills down the steps
      .add(".win-glow", { opacity: [0, 1], duration: 300, ease: "linear" }, 250)
      .add(".rays", { opacity: [0, 1], duration: 260, ease: "linear" }, 300)
      // the bell rings: a swing that settles
      .add(
        ".bell",
        {
          rotate: [
            { to: 16, duration: 70, ease: "outSine" },
            { to: -12, duration: 90, ease: "inOutSine" },
            { to: 8, duration: 80, ease: "inOutSine" },
            { to: -4, duration: 70, ease: "inOutSine" },
            { to: 0, duration: 60, ease: "inOutSine" },
          ],
        },
        280,
      )
      // the urns by the steps come into bloom as the church settles
      .add(
        ".urn-leaf",
        { opacity: [0, 1], scale: [0, 1], duration: 120, delay: stagger(5) },
        120,
      )
      .add(
        ".urn-rose",
        {
          opacity: [0, 1],
          scale: [0, 1],
          rotate: [-40, 0],
          duration: 150,
          delay: stagger(9),
          ease: "outBack(1.5)",
        },
        170,
      )
      // walk in through the doorway, into the light (the title steps aside first)
      .add(
        ".h-head",
        {
          opacity: [1, 0],
          translateY: [0, -20],
          duration: 120,
          ease: "inQuad",
        },
        540,
      )
      .add(".church", { scale: [1, 3.8], duration: 300, ease: "inQuad" }, 560)
      .add(".church", { opacity: [1, 0], duration: 120, ease: "linear" }, 740)
      .add(
        ".h-light",
        {
          opacity: { from: 0, to: 1, duration: 220, ease: "linear" },
          ...(aisle && {
            scale: { from: 1, to: 1.24, duration: 350, ease: "outSine" },
          }),
        },
        640,
      )
      // the details, waiting in the light
      .add(
        ".h-card",
        { opacity: [0, 1], translateY: [28, 0], duration: 180 },
        820,
      )
      .add(".hook", hookIn, 900),
  );

  return (
    <section
      id="ceremony"
      className="holy"
      ref={root}
      aria-labelledby="holy-title"
    >
      <div className="hpin">
        <div className="h-sky" aria-hidden="true" />
        <header className="h-head">
          <h2 id="holy-title" className="h-title">
            {wedding.ceremonyTitle}
          </h2>
          <p className="h-date">{wedding.ceremonyDate}</p>
        </header>

        <div className="church">
          <ChurchArt />
        </div>

        <div className="h-light" aria-hidden="true">
          {aisle && (
            <div className="rw-aisle">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  style={{ transform: "translateZ(" + -i * 285 + "px)" }}
                >
                  <i />
                  <i />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="h-card">
          <p className="rw-ceremony-name">{wedding.ceremonyTitle}</p>
          <p className="h-time">{church.time}</p>
          <p className="h-church">{church.name}</p>
          <p className="h-address">{church.address}</p>
          <div className="h-actions">
            {church.name && (
              <a
                className="btn"
                href={mapsUrl(church)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {wedding.t("Open in Maps", "வரைபடம்")}
              </a>
            )}
            {calendar ?? (church.start && (
              <a
                className="btn ghost"
                href={calendarUrl(
                  `${wedding.partnerOne} & ${wedding.partnerTwo}: ${wedding.ceremonyTitle}`,
                  church,
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                {wedding.t("Add to calendar", "நாட்காட்டி")}
              </a>
            ))}
          </div>
        </div>
        <Hook>{followedByReception ? wedding.t("Reception", "வரவேற்பு") : wedding.t("The schedule", "நிகழ்ச்சி நிரல்")}</Hook>
      </div>
    </section>
  );
}

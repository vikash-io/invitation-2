"use client";

// Scene 4b: The Order of Service. We are still inside the church, in the warm light the
// Holy Matrimony scene ends in. A thin gold line draws down like an aisle, and each part of the
// service lights up in turn as the line reaches it; a small cross closes the service.
//
// Kept light on purpose: iPhones give Safari a small budget of GPU layers for the whole page, and
// going over it makes text vanish. So each row moves as one piece (dot and words together) and
// the line is a single element, instead of dozens of separately layered parts.

import { Church, Utensils, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { createTimeline, stagger } from "animejs";
import { useWedding } from "../lib/wedding";
import { useScrollTimeline } from "../lib/useScrollTimeline";
import Hook, { hookIn } from "./Hook";

export default function OrderScene({ venues = false }: { venues?: boolean }) {
  const wedding = useWedding();
  const root = useRef<HTMLElement>(null);
  const { church } = wedding;
  const items = church.order;
  const lastTimed = items.reduce((last, it, i) => (it.time ? i : last), -1);

  // the service unfolds between 160 and 820; each item gets an equal step
  const start = 160;
  const step = Math.floor(640 / items.length);

  useScrollTimeline(root, () =>
    createTimeline({ autoplay: false, defaults: { ease: "outCubic" } })
      // starting states live in globals.css ("Starting states for the scroll scenes")
      // the heading settles in the light
      .add(
        ".o-head",
        { opacity: [0, 1], translateY: [16, 0], duration: 160 },
        0,
      )
      // the line draws down from the first part to the last, and each part lights up as it arrives
      .add(
        ".o-line",
        {
          scaleY: [0, 1],
          duration: step * Math.max(1, items.length - 1),
          ease: "linear",
        },
        start,
      )
      .add(
        ".o-item",
        {
          opacity: [0, 1],
          translateX: [-10, 0],
          duration: 110,
          delay: stagger(step),
        },
        start - 20,
      )
      // the service closes with a small cross
      .add(
        ".o-end",
        {
          opacity: [0, 1],
          scale: [0.4, 1],
          rotate: [-30, 0],
          duration: 140,
          ease: "outBack(1.6)",
        },
        start + step * items.length,
      )
      .add(".hook", hookIn, 900),
  );

  return (
    <section
      id="schedule"
      className="order"
      ref={root}
      aria-labelledby="order-title"
    >
      <div className="opin">
        <header className="o-head">
          <h2 id="order-title" className="o-title">
            {wedding.service
              ? wedding.t("Order of Service", "திருமண நிகழ்ச்சிகள்")
              : wedding.t("Our celebrations", "நிகழ்ச்சி நிரல்")}
          </h2>
          <p className="o-sub">{venues ? wedding.ceremonyDate : church.name}</p>
        </header>

        <div className="o-wrap">
          <span className="o-line" aria-hidden="true" />
          <ol className="o-list">
            {items.map((it, i) => (
              <li
                key={i}
                className={`o-item${it.time ? " timed" : ""}${i === lastTimed ? " last-timed" : ""}`}
              >
                <span className="o-dot" aria-hidden="true" />
                {venues ? (
                  <a href={i ? "#reception" : "#ceremony"}>
                    {i ? <Utensils aria-hidden /> : <Church aria-hidden />}
                    <span>
                      <small>{it.time}</small>
                      <strong>{it.name}</strong>
                      {i ? wedding.reception.name : church.name}
                    </span>
                    <ChevronRight aria-hidden />
                  </a>
                ) : (
                  <>
                    <span className="o-name">{it.name}</span>
                    {it.time && <span className="o-time">{it.time}</span>}
                  </>
                )}
              </li>
            ))}
          </ol>
        </div>

        <svg className="o-end" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2.5v19M5.5 8.5h13"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </svg>

        <Hook>
          {wedding.receptionTitle || wedding.t("Continue", "தொடரவும்")}
        </Hook>
      </div>
    </section>
  );
}

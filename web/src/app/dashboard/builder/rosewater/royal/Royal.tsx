"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Mail, MapPin, Repeat2 } from "lucide-react";
import type { Invitation } from "@/ivory-grace/Invitation";
import { useWedding } from "../lib/wedding";
import { followScroll } from "../lib/useScrollTimeline";
import FamiliesScene from "../components/FamiliesScene";
import Walk from "./Walk";
import { usePresentation } from "./usePresentation";
import hero from "./hero.webp";
import mobile from "./mobile.webp";
import palace from "./palace.webp";
import { Candles, depth } from "./Details";
import s from "./royal.module.css";

function Rule() {
  return (
    <svg
      className={s.rule}
      viewBox="0 0 168 18"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      <path d="M0 9h65m38 0h65M64 9q8 -5 11 0q-7 4 -11 0M104 9q-8 -5 -11 0q7 4 11 0" />
      <g fill="#fff7e7" strokeWidth=".35">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            cx="84"
            cy="4.8"
            rx="2.25"
            ry="4.2"
            transform={`rotate(${angle} 84 9)`}
          />
        ))}
      </g>
      <circle cx="84" cy="9" r="1.6" fill="currentColor" />
    </svg>
  );
}

function Next({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={s.next}>
      {children}
      <ChevronDown size={16} />
    </a>
  );
}

function Entrance() {
  const {
    t,
    partnerOne,
    partnerTwo,
    footerDate,
    placeName,
    photo,
    ceremonyTitle,
  } = useWedding();
  const entry = useRef<HTMLDivElement>(null);
  const open = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = entry.current!;
    const trigger = open.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    function sync() {
      stop?.();
      trigger.inert = false;
      el.style.removeProperty("--journey");
      if (!motion.matches) {
        stop = followScroll(el, 0, (progress) => {
          trigger.inert = progress > 0.24;
          el.style.setProperty("--journey", String(progress));
        });
      }
    }
    sync();
    motion.addEventListener("change", sync);
    return () => {
      stop?.();
      motion.removeEventListener("change", sync);
    };
  }, []);

  return (
    <div id="top" className={s.entry} ref={entry}>
      <section className={s.cover + " opening"} aria-labelledby="wedding-title">
        <img className={s.palace} src={palace.src} alt="" />
        <div className={s.chapel}>
          <picture>
            <source media="(max-aspect-ratio: 4/5)" srcSet={mobile.src} />
            <img src={hero.src} fetchPriority="high" alt="" />
          </picture>
          <Walk skip={t("Skip", "தவிர்")} />
        </div>
        <div className={s.heading}>
          <p className={s.label}>{ceremonyTitle}</p>
          <h1 id="wedding-title" lang="en">
            <span>{partnerOne}</span> <em>with</em> <span>{partnerTwo}</span>
          </h1>
          <time>{footerDate}</time>
        </div>
        <button data-walk type="button" ref={open} className={s.open}>
          <Mail size={18} strokeWidth={1.45} />
          {t("Open invitation", "அழைப்பிதழைத் திறக்கவும்")}
        </button>
      </section>
      <section
        className={s.couple + " couple"}
        id="couple"
        aria-labelledby="couple-title"
      >
        <div
          className={s.portrait}
          onPointerMove={depth}
          onPointerLeave={depth}
        >
          <img src={photo} alt={partnerOne + " with " + partnerTwo} />
        </div>
        <div>
          <p className={s.label}>{t("The bride & groom", "மணமக்கள்")}</p>
          <h2 id="couple-title" lang="en">
            {partnerOne} <em>with</em> {partnerTwo}
          </h2>
          <p className={s.place}>
            {footerDate} · {placeName}
          </p>
          <Next href="#verse">{t("The blessing", "வேத வசனம்")}</Next>
        </div>
      </section>
    </div>
  );
}

function Scripture({ draft }: { draft: Invitation }) {
  const { t, tamil } = useWedding();
  const [other, turn] = useState(false);
  useEffect(() => turn(false), [tamil]);
  const [lit, light] = useState(true);
  const ta = tamil !== other;
  const verse = draft.verse[+ta];
  const citation = draft.citation[+ta];
  return (
    <section
      id="verse"
      className={s.scripture}
      aria-label={t("Bible verse", "வேத வசனம்")}
    >
      <div className={s.chandeliers}>
        {[0, 1].map((i) => (
          <button
            key={i}
            type="button"
            className={s.lamp}
            aria-pressed={lit}
            aria-label={t("Chandelier light", "சரவிளக்கு ஒளி")}
            onClick={() => light((value) => !value)}
          />
        ))}
      </div>
      <blockquote key={verse} lang={ta ? "ta" : "en"}>
        <p>
          {verse?.match(/[^.!]+[.!]?/g)?.map((line, i) => (
            <span key={i}>{line.trim()} </span>
          ))}
        </p>
        <Rule />
        <cite>{citation}</cite>
      </blockquote>
      <button
        className={s.translate}
        onClick={() => turn(!other)}
        lang={ta ? "en" : "ta"}
      >
        <Repeat2 size={16} /> {ta ? "Read in English" : "தமிழில் வாசிக்க"}
      </button>
      <Next href="#vows">{t("Our invitation", "அழைப்பிதழ்")}</Next>
    </section>
  );
}

function Letter({ draft }: { draft: Invitation }) {
  const { t, tamil } = useWedding();
  const l = +tamil;
  const [folded, fold] = useState(false);
  const hosts = draft.hosts[l].split(t(" & ", " மற்றும் "));
  return (
    <section
      id="vows"
      data-section="story"
      className={s.letter}
      aria-labelledby="hosts"
    >
      <div
        className={s.stationery}
        data-folded={folded}
        onPointerMove={depth}
        onPointerLeave={depth}
      >
        <button
          type="button"
          className={s.crest}
          aria-label={
            folded
              ? t("Open the E & J card", "அழைப்பிதழைத் திறக்கவும்")
              : t("Fold the E & J card", "அழைப்பிதழை மடிக்கவும்")
          }
          aria-expanded={!folded}
          aria-controls="invitation-letter"
          onClick={() => fold((value) => !value)}
        />
        <div className={s.gate} aria-hidden="true">
          <i />
          <i />
        </div>
        <div id="invitation-letter" inert={folded}>
          <h2 id="hosts">
            {hosts.map((host, i) => (
              <span key={host}>
                {i > 0 && <em>{t("&", "மற்றும்")}</em>}
                {host}
              </span>
            ))}
          </h2>
          <Rule />
          <p>{draft.invitation[l]}</p>
          <div className={s.names}>
            {draft.fullNames.map((name, i) => (
              <div key={name[0]}>
                {i > 0 && <em>{t("with", "உடன்")}</em>}
                <h3>{name[l]}</h3>
                <small lang="en">{draft.degrees[i]}</small>
              </div>
            ))}
          </div>
          <Next href="#families">{t("Our families", "எங்கள் குடும்பங்கள்")}</Next>
        </div>
      </div>
    </section>
  );
}

export function RoyalOpening({
  draft,
  relatives,
}: {
  draft: Invitation;
  relatives: [ReactNode, ReactNode];
}) {
  const chapters = useRef<HTMLDivElement>(null);
  usePresentation(chapters);
  return (
    <div data-section="hero" ref={chapters}>
      <Entrance />
      <Scripture draft={draft} />
      <Letter draft={draft} />
      <div className={s.families + " rw-compact"}>
        <FamiliesScene interactive relatives={relatives} />
      </div>
    </div>
  );
}

export function RoyalEvents({
  calendar,
  route,
  replies,
}: {
  calendar: ReactNode;
  route: ReactNode;
  replies: boolean;
}) {
  const { t, church, reception, ceremonyTitle, receptionTitle, ceremonyDate } =
    useWedding();
  const afterReception = replies
    ? { href: "#rsvp", label: t("RSVP", "வருகை") }
    : { href: "#blessing", label: t("Blessings", "ஆசி") };
  return (
    <div data-section="events" className={s.events}>
      {[church, reception].map((place, i) => (
        <section
          key={i}
          className={i ? "reception" : "holy"}
          id={i ? "reception" : "ceremony"}
        >
          <div>
            {i === 1 && <Candles />}
            <p className={s.label}>{ceremonyDate}</p>
            <h2>{i ? receptionTitle : ceremonyTitle}</h2>
            <p className={s.when}>
              {place.time}
              {i ? "" : " IST"}
            </p>
            <Rule />
            <h3>{place.name}</h3>
            <address>{place.address}</address>
            <div className={s.actions}>
              <a href={place.maps} target="_blank" rel="noopener noreferrer">
                <MapPin size={16} />
                {t("Open in Maps", "வரைபடம்")}
              </a>
              {i ? route : calendar}
            </div>
            <Next href={i ? afterReception.href : "#reception"}>
              {i ? afterReception.label : receptionTitle}
            </Next>
          </div>
        </section>
      ))}
    </div>
  );
}

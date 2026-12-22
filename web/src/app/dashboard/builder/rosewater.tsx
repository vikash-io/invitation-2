"use client";
import { Fragment, useEffect, useRef, type ReactNode } from "react";
import {
  safeLink,
  type Draft,
  type EventItem,
  type Kind,
} from "@/lib/invitation";
import { WeddingContext, type Wedding } from "./rosewater/lib/wedding";
import { ArchDefs } from "./rosewater/components/ArchArt";
import OpeningScene from "./rosewater/components/OpeningScene";
import CoupleScene from "./rosewater/components/CoupleScene";
import FamiliesScene from "./rosewater/components/FamiliesScene";
import HolyScene from "./rosewater/components/HolyScene";
import OrderScene from "./rosewater/components/OrderScene";
import ReceptionScene from "./rosewater/components/ReceptionScene";
import RsvpScene from "./rosewater/components/RsvpScene";
import ClosingScene from "./rosewater/components/ClosingScene";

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

function place(event: EventItem | undefined, day: string, fallback: string) {
  const date = event?.event_date || day;
  const time = event?.start_time || "";
  const start = date ? date + "T" + (time || "00:00") + "+05:30" : "";
  const valid = Number.isFinite(Date.parse(start));
  return {
    name: event?.venue || fallback,
    address: "",
    time:
      time && valid
        ? (Number(time.slice(0, 2)) % 12 || 12) +
          time.slice(2, 5) +
          (Number(time.slice(0, 2)) >= 12 ? " PM" : " AM")
        : "",
    start: valid ? start : "",
    end: valid ? new Date(Date.parse(start) + 3600000).toISOString() : "",
  };
}

function Scene({
  children,
  compact = false,
}: {
  children: ReactNode;
  compact?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!compact) root.current?.classList.add("js");
  }, [compact]);
  return (
    <div ref={root} className={compact ? "rw-scenes rw-compact" : "rw-scenes"}>
      {children}
    </div>
  );
}

export default function Rosewater({
  draft: d,
  photo,
  tamil,
  guest,
  chapters,
  section,
  edition,
}: {
  draft: Draft;
  photo: string;
  tamil: boolean;
  guest: boolean;
  chapters: Kind[];
  section: (type: Kind) => ReactNode;
  edition?: {
    concise?: boolean;
    opening?: ReactNode;
    events?: ReactNode;
    className?: string;
    calendar?: ReactNode;
    route?: ReactNode;
    artwork: ReactNode;
    relatives: [ReactNode, ReactNode];
    reception: {
      address: string;
      maps: string;
      when: string;
      portrait?: string;
    };
    farewell: ReactNode;
    finale: ReactNode;
  };
}) {
  const has = (type: Kind) => chapters.includes(type);
  const events = has("events") ? d.events : [];
  const hero = has("hero");
  const venue = has("venue");
  const day = hero ? d.event_date : "";
  const { verse, citation, familyOne, familyTwo } = hero
    ? (d.rosewater ?? {})
    : {};
  const names = (value?: string) =>
    value
      ?.split("\n")
      .map((line) => line.trim())
      .filter(Boolean) ?? [];
  const one = d.partner_one.trim() || "Partner one",
    two = d.partner_two.trim() || "Partner two";
  const t = (en: string, ta: string) => (tamil ? ta : en);
  function eventPlace(e?: EventItem) {
    const v = place(e, day, venue ? d.venue || d.city : hero ? d.city : "");
    const match = venue && (!e?.venue || e.venue.trim() === d.venue.trim());
    return {
      ...v,
      address: match ? d.address : "",
      maps: match && safeLink(d.map) ? d.map : undefined,
    };
  }
  const ceremony = eventPlace(events[0]);
  const order = has("events") ? names(d.serviceOrder) : [];
  const onDay = events.find((e) => e.event_date === day);
  const saveDate = onDay ? eventPlace(onDay) : eventPlace();
  const wedding: Wedding = {
    t,
    tamil,
    placeName: !edition && venue ? d.venue || d.city : d.city,
    partnerOne: one,
    partnerTwo: two,
    photo: hero ? photo : "",
    verse: verse?.trim(),
    citation: citation?.trim(),
    first: { name: one, parents: names(familyOne) },
    second: { name: two, parents: names(familyTwo) },
    dateLabel: dateLabel(day, true, tamil),
    footerDate: dateLabel(day, false, tamil),
    start: saveDate.start,
    saveDate,
    ceremonyDate: dateLabel(events[0]?.event_date || day, true, tamil),
    church: {
      ...ceremony,
      order: order.length
        ? order.map((name) => ({ name }))
        : events.map((e, i) => ({
            name: e.title,
            time:
              i === 1 && edition ? edition.reception.when : eventPlace(e).time,
          })),
    },
    service: !!order.length,
    reception: {
      ...eventPlace(events[1]),
      ...(edition && venue
        ? {
            address: edition.reception.address,
            maps: safeLink(edition.reception.maps)
              ? edition.reception.maps
              : undefined,
            start: "",
            end: "",
            time: edition.reception.when,
          }
        : {}),
      note: events[1] ? dateLabel(events[1].event_date, false, tamil) : "",
    },
    ceremonyTitle: events[0]?.title || t("Wedding ceremony", "திருமண விழா"),
    receptionTitle: events[1]?.title || "",
  };
  // Long lists and long event titles need natural document height.
  const rows = wedding.church.order;
  const longList =
    rows.length > 13 || (!edition && rows.some((row) => row.name.length > 36));
  const scene = (children: ReactNode, staticLayout = false) => (
    <Scene compact={!guest || staticLayout}>{children}</Scene>
  );
  const invitationFirst = !!edition && hero && has("story");
  function render(type: Kind) {
    if (invitationFirst && type === "story") return null;
    if (type === "hero" && edition?.opening) return edition.opening;
    if (type === "events" && edition?.events) return edition.events;
    if (type === "hero")
      return (
        <div data-section="hero" className="rw-hero">
          {scene(
            <OpeningScene invitationFirst={invitationFirst}>
              {edition?.artwork}
            </OpeningScene>,
          )}
          {invitationFirst && section("story")}
          {scene(
            <>
              <CoupleScene
                paired={!!edition && !!photo}
                illustration={edition?.reception.portrait}
              />
              {(wedding.first.parents.length > 0 ||
                wedding.second.parents.length > 0) && (
                <FamiliesScene
                  interactive={guest}
                  relatives={edition?.relatives}
                />
              )}
            </>,
          )}
        </div>
      );

    if (type === "venue" && edition?.concise) return null;
    if (type === "events" && (events.length || order.length))
      return (
        <div data-section="events">
          {events.length > 0 && scene(<HolyScene calendar={edition?.calendar} aisle={!!edition} followedByReception={edition?.concise} />)}
          {rows.length > 0 && !edition?.concise &&
            scene(<OrderScene venues={!!edition} />, longList)}
          {events.length > 1 &&
            scene(<ReceptionScene route={edition?.route} portrait={edition?.reception.portrait} />)}
          {events.length > 2 && section(type)}
        </div>
      );
    if (type === "rsvp" && hero && wedding.start && !edition?.concise)
      return (
        <>
          {scene(<RsvpScene interactive={!!edition} />)}
          {section(type)}
        </>
      );
    return section(type);
  }
  return (
    <article
      aria-label={guest ? "Wedding invitation" : "Invitation preview"}
      className={edition?.className ?? "invitation rosewater"}
      lang={tamil ? "ta" : "en"}
    >
      <WeddingContext.Provider value={wedding}>
        {!chapters.length && !guest && (
          <p className="p-10">Turn on a section to see it here.</p>
        )}
        {(hero || events.length > 0) && <ArchDefs />}
        {chapters.map((type) => (
          <Fragment key={type}>{render(type)}</Fragment>
        ))}
        {hero && !edition?.concise && scene(<ClosingScene>{edition?.farewell}</ClosingScene>)}
        {edition?.finale}
      </WeddingContext.Provider>
    </article>
  );
}

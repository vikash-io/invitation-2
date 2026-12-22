import { createContext, useContext } from "react";

// Keep Tamil vowel signs and other combining marks with their base letter.
const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("ta", { granularity: "grapheme" })
    : null;

export function letters(name: string) {
  return segmenter
    ? Array.from(segmenter.segment(name), (part) => part.segment)
    : (name.match(/.\p{M}*/gu) ?? []);
}

export type Person = { name: string; parents: string[] };
export type Wedding = {
  partnerOne: string;
  partnerTwo: string;
  first: Person;
  second: Person;
  t: (en: string, ta: string) => string;
  tamil: boolean;
  saveDate: Timed;
  ceremonyDate: string;
  service: boolean;
  start: string;
  dateLabel: string;
  footerDate: string;
  placeName: string;
  church: Timed & { order: { name: string; time?: string }[] };
  reception: Timed & { note: string };
  photo?: string;
  verse?: string;
  citation?: string;
  ceremonyTitle?: string;
  receptionTitle?: string;
};
export const WeddingContext = createContext<Wedding | null>(null);
export function useWedding() {
  const data = useContext(WeddingContext);
  if (!data) throw new Error("Missing Rosewater invitation data");
  return data;
}
type Place = { name: string; address: string; maps?: string };
type Timed = Place & { time: string; start: string; end: string };

/** A link that opens the place in Google Maps (its exact listing when we have one). */
export function mapsUrl(p: Place) {
  if (p.maps) return p.maps;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.name, p.address].filter(Boolean).join(", "))}`;
}

/** A Google Calendar link for one event of the day. */
export function calendarUrl(title: string, e: Timed) {
  // in UTC (the trailing Z), so the event lands at the right moment in any guest's calendar
  const fmt = (iso: string) =>
    new Date(iso)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: e.time ? `${fmt(e.start)}/${fmt(e.end)}` : allDay(e.start),
    location: [e.name, e.address].filter(Boolean).join(", "),
    ctz: "Asia/Kolkata",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function allDay(iso: string) {
  const start = iso.slice(0, 10);
  const end = new Date(Date.parse(start + "T00:00:00Z") + 86400000);
  return (start + "/" + end.toISOString().slice(0, 10)).replaceAll("-", "");
}

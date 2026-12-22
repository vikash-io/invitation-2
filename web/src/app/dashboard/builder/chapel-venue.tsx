import { useState } from "react";
import { safeLink, type Draft } from "@/lib/invitation";
import { downloadCalendar } from "../../w/[slug]/calendar";
import {
  MapPin,
  CalendarPlus,
  Expand,
  Shrink,
} from "lucide-react";

export default function ChapelVenue({
  d,
  tamil,
}: {
  d: Draft;
  tamil: boolean;
}) {
  const [lit, setLit] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const divine = d.theme === "divine";
  const place = [d.venue, d.address, d.city].filter(Boolean).join(", ");
  const map = safeLink(d.map)
    ? d.map
    : place
      ? "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(place)
      : "";
  const visible = (name: string) =>
    d.sections.some((s) => s.type === name && s.enabled);
  const events =
    visible("events") && d.events.length
      ? d.events
      : visible("hero") && d.event_date
        ? [
            {
              id: "wedding",
              event_date: d.event_date,
              start_time: "",
              title: "",
              venue: place,
            },
          ]
        : [];
  const reception = events.find((e) =>
    /\b(reception|dinner|dancing)\b|வரவேற்பு|விருந்து/i.test(e.title),
  );
  return (
    <>
      <div className="chapel-place">
        <figure className={"venue-frame" + (expanded ? " enlarged" : "")}>
          <img
            loading="lazy"
            decoding="async"
            src={divine ? "/themes/divine.webp" : "/themes/chapel-morning.webp"}
            alt={
              divine
                ? tamil
                  ? "கோயில் கோபுரம்"
                  : "The temple gopuram at sunrise"
                : tamil
                  ? "தேவாலயம்"
                  : "The chapel in the morning"
            }
          />
        </figure>
        <strong>{d.venue || d.city}</strong>
        <p>{d.address}</p>
        <div className="place-tools">
          {map && (
            <a href={map} target="_blank" rel="noopener noreferrer">
              <MapPin />
              {tamil ? "வழிகாட்டு" : "Get directions"}
            </a>
          )}
          {!!events.length && (
            <button
              type="button"
              onClick={() =>
                downloadCalendar(
                  d.slug || "wedding",
                  d.partner_one + " & " + d.partner_two,
                  events,
                )
              }
            >
              <CalendarPlus />
              {tamil ? "நாட்காட்டியில் சேர்க்கவும்" : "Add to calendar"}
            </button>
          )}
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <Shrink /> : <Expand />}
            {expanded
              ? tamil
                ? "சுருக்கு"
                : "Close view"
              : tamil
                ? "இடத்தைக் காண்க"
                : "View venue"}
          </button>
        </div>
      </div>
      {!divine && reception && (
        <div className="garden-supper">
          <button
            type="button"
            aria-pressed={lit}
            onClick={() => setLit((v) => !v)}
          >
            <span aria-hidden="true" className="votive">
              <i />
            </span>
            {lit
              ? tamil
                ? "மெழுகுவர்த்தி எரிகிறது"
                : "Candle lit"
              : tamil
                ? "மெழுகுவர்த்தி ஏற்றுங்கள்"
                : "Light a candle"}
          </button>
          <h3>{reception.title}</h3>
          <p>
            {new Date(reception.event_date + "T00:00:00Z").toLocaleDateString(
              tamil ? "ta-IN" : "en-GB",
              {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              },
            )}{" "}
            · {reception.start_time}
          </p>
          <p>{reception.venue}</p>
        </div>
      )}
    </>
  );
}

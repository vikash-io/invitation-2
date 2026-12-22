"use client";
import { useEffect } from "react";
import type { Draft } from "@/lib/invitation";
import "./lantern.css";
import { openRsvp } from "./rsvp-sheet";

// The Lantern scenes are standalone Three.js pages in /public/themes/lantern.
// The builder passes the couple's details as query parameters.
function clock(t: string) {
  const [h, m] = t.split(":").map(Number);
  if (Number.isNaN(h)) return t;
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
export default function Lantern({
  draft: d,
  date,
  scene,
  guest,
}: {
  draft: Draft;
  date: string;
  scene: "lake" | "castle";
  guest: boolean;
}) {
  const q = new URLSearchParams();
  if (scene === "lake" && d.sections.some(s => s.type === "rsvp" && s.enabled)) q.set("rsvp", "1");
  q.set("a", d.partner_one || "Aria");
  q.set("b", d.partner_two || "Kabir");
  if (d.event_date) q.set("date", date);
  const place = [d.venue, d.city].filter(Boolean).join(" · ");
  if (place) q.set("place", place);
  for (const e of d.events.slice(0, 4))
    if (e.title)
      q.append("ev", e.start_time ? `${e.title} · ${clock(e.start_time)}` : e.title);
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin === location.origin && e.data?.type === "lantern-rsvp")
        openRsvp();
    }
    addEventListener("message", onMessage);
    return () => removeEventListener("message", onMessage);
  }, []);
  return (
    <div className={"lantern-hero" + (guest ? " guest" : "")}>
      <iframe
        src={`/themes/lantern/${scene}.html?${q}`}
        title={`${d.partner_one || "Aria"} & ${d.partner_two || "Kabir"} · lantern invitation`}
        allow="autoplay; fullscreen"
      />
    </div>
  );
}

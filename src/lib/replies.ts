import { z } from "zod";
import type { EventItem } from "./invitation";

const eventSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{15}$/),
  title: z.string().min(1).max(160),
  venue: z.string().max(250),
  event_date: z.string().transform(value => value.slice(0,10)).pipe(z.iso.date()),
  start_time: z.iso.time({ precision: -1 }),
  position: z.number(),
});

export async function getReplies() {
  const id = process.env.ELAINE_JOEL_WEDDING_ID;
  const base = process.env.POCKETBASE_URL;
  if (!id || !base || !/^[a-z0-9]{15}$/.test(id)) return null;
  const slug = "elaine-and-joel";
  const query = new URLSearchParams({
    filter: 'slug="elaine-and-joel" && published=true && status="published"',
    expand: "wedding_events_via_wedding",
    perPage: "1",
  });
  const response = await fetch(base + "/api/collections/weddings/records?" + query,
    { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("RSVP unavailable");
  const wedding = (await response.json()).items[0];
  if (wedding?.id !== id || wedding.slug !== slug) return null;
  if (wedding.expires_at && !(Date.parse(wedding.expires_at) > Date.now())) return null;
  const sections = z.array(z.object({type: z.string(), enabled: z.boolean()})).parse(wedding.sections);
  const enabled = (type: string) => sections.some(s => s.type === type && s.enabled);
  if (!enabled("rsvp")) return null;
  const events: EventItem[] = enabled("events")
    ? z.array(eventSchema).max(40).parse(wedding.expand?.wedding_events_via_wedding ?? [])
        .sort((a,b) => a.position - b.position)
        .map(({ position, ...event }) => event)
    : [];
  return { slug, events };
}

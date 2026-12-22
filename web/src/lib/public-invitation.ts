import { readInvitation } from "./invitation-record";
import { blank, type EventItem } from "./invitation";

export type InviteParams = { params: Promise<{ slug: string }> };
type PublicWedding = Parameters<typeof readInvitation>[0] & {
  title: string;
  venue: string;
  description: string;
};

export async function publicWedding(slug: string) {
  if (slug.length > 80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const query = new URLSearchParams({
    filter: 'slug="' + slug + '" && published=true && status="published"',
    expand: "wedding_events_via_wedding",
    perPage: "1",
  });
  // Always read anonymously, even for signed-in owners and administrators.
  const response = await fetch(
    process.env.POCKETBASE_URL + "/api/collections/weddings/records?" + query,
    { cache: "no-store", signal: AbortSignal.timeout(8000) },
  );
  if (response.status >= 500) throw new Error("Invitation service unavailable");
  if (!response.ok) return null;
  const w = (await response.json()).items[0];
  if (!w) {
    const state = await fetch(
      process.env.POCKETBASE_URL + "/api/wedconnect/ended/" + slug,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (state.status === 410) return "ended" as const;
    if (state.status >= 500) throw new Error("Invitation service unavailable");
    return null;
  }
  if (w.expires_at && Date.parse(w.expires_at) <= Date.now())
    return "ended" as const;
  return w as PublicWedding;
}

export async function invitation(slug: string) {
  const wedding = await publicWedding(slug);
  if (!wedding || wedding === "ended") return wedding;
  return invitationFromWedding(wedding);
}

export function invitationFromWedding(w: PublicWedding) {
  // No sections configured on a legacy record is different from a couple
  // explicitly hiding every section. Hide the page, cover and form together.
  if (w.sections != null) {
    if (!Array.isArray(w.sections)) return null;
    const record = readInvitation(w);
    return record?.data.sections.some(
      (s) => s.enabled && (s.type !== "gallery" || record.gallery.length),
    )
      ? record
      : null;
  }

  // Support the original demo and records created before the builder.
  const data = blank();
  const [first, ...rest] = w.title.split(" & ");
  Object.assign(data, {
    id: w.id,
    slug: w.slug,
    partner_one: first,
    partner_two: rest.join(" & "),
    venue: w.venue,
    city: w.venue,
    story: w.description,
    event_date: w.event_date.slice(0, 10),
    events: (w.expand?.wedding_events_via_wedding ?? [])
      .map((event: EventItem) => ({
        id: event.id,
        title: event.title,
        venue: event.venue,
        start_time: event.start_time,
        event_date: event.event_date.slice(0, 10),
      }))
      .sort(
        (a: EventItem, b: EventItem) =>
          a.event_date.localeCompare(b.event_date) ||
          a.start_time.localeCompare(b.start_time),
      ),
  });
  data.sections = data.sections.filter(
    ({ type }) =>
      ["hero", "venue", "rsvp"].includes(type) ||
      (type === "story" && data.story) ||
      (type === "events" && data.events.length),
  );
  return { data, cover: w.cover as string, gallery: [] };
}

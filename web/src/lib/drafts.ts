import "server-only";
import { pb, type Session } from "./auth";
import type { Draft } from "./invitation";
import { id, readInvitation } from "./invitation-record";
export { schema } from "./invitation-record";

export function serialize(d: Draft) {
  const {
    captions,
    rosewater,
    serviceOrder,
    photoLayout,
    story,
    venue,
    address,
    map,
    travel,
    faq,
    rsvp,
    sections,
    ...fields
  } = d;
  const content = {
    hero: { captions, rosewater },
    gallery: { photoLayout },
    story: { story },
    events: { serviceOrder },
    venue: { venue, address, map },
    travel: { travel },
    faq: { faq },
    rsvp: { rsvp },
  };
  return {
    ...fields,
    venue,
    sections: sections.map((s) => ({ ...s, ...content[s.type] })),
  };
}

export async function ownDraft(key: string, auth: Session) {
  if (!id.safeParse(key).success || auth.record.role !== "couple") return null;
  const res = await pb(
    "weddings/records/" + key + "?expand=wedding_events_via_wedding",
    undefined,
    auth.token,
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Unable to load invitation");
  const w = await res.json();
  if (w.owner !== auth.record.id || w.status === "archived" || !w.revision)
    return null;
  const parsed = readInvitation(w);
  return parsed && { ...parsed, published: !!w.published };
}

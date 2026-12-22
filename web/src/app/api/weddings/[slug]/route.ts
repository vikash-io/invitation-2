import { invitationFromWedding, publicWedding, type InviteParams } from "@/lib/public-invitation";
import type { Kind } from "@/lib/invitation";

export async function GET(_: Request, { params }: InviteParams) {
  try {
    const record = await publicWedding((await params).slug);
    if (!record || record === "ended") return new Response(null, { status: 404 });
    const invitation = invitationFromWedding(record);
    if (!invitation) return new Response(null, { status: 404 });

    const visible = (kind: Kind) =>
      invitation.data.sections.some(section => section.type === kind && section.enabled);
    const events = visible("events")
      ? (record.expand?.wedding_events_via_wedding ?? []).map(event => ({
          title: event.title,
          event_date: event.event_date,
          start_time: event.start_time,
          venue: event.venue,
          description: event.description,
        })).sort((a, b) => a.event_date.localeCompare(b.event_date) || a.start_time.localeCompare(b.start_time)).slice(0, 500)
      : [];
    return Response.json({
      wedding: {
        id: record.id, slug: record.slug, title: record.title,
        ...(visible("hero") && { event_date: record.event_date }),
        ...(visible("story") && { description: record.description }),
        ...(visible("venue") && { venue: record.venue }),
      },
      events,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}

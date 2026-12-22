import { pb, session } from "@/lib/auth";
import { records } from "@/lib/records";
import type { Guest, Ceremony } from "@/lib/attendance";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const auth = await session();
  if (!auth || auth.record.role !== "couple" || !/^[a-z0-9]{15}$/.test(id))
    return new Response(null, { status: 403 });
  const wedding = await pb("weddings/records/" + id, undefined, auth.token);
  if (!wedding.ok || (await wedding.json()).owner !== auth.record.id)
    return new Response(null, { status: 404 });
  const filter = 'wedding="' + id + '"';
  if (!new URL(req.url).searchParams.has("live")) {
    const [guests, events] = await Promise.all([
      records<Guest>(
        auth,
        "rsvps",
        "id,wedding,guest_name,guest_phone,attendance,guest_count,food_preference,message,created,event_answers",
        filter,
        "-created,id",
      ),
      records<Ceremony>(
        auth,
        "wedding_events",
        "id,title,wedding",
        filter,
        "position,id",
      ),
    ]);
    return Response.json(
      { guests, events },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
  // Relay invalidations only. Each refresh rechecks the session and ownership.
  const stop = new AbortController();
  const signal = AbortSignal.any([
    req.signal,
    stop.signal,
    AbortSignal.timeout(240000),
  ]);
  const endpoint = process.env.POCKETBASE_URL + "/api/realtime";
  const stream = new ReadableStream({
    async start(controller) {
      const send = (s: string) =>
        controller.enqueue(new TextEncoder().encode(s + "\n\n"));
      const heartbeat = setInterval(() => {
        if (!signal.aborted) send(": keepalive");
      }, 15000);
      try {
        const source = await fetch(endpoint, { signal, cache: "no-store" });
        if (!source.ok || !source.body) return;
        const reader = source.body
          .pipeThrough(new TextDecoderStream())
          .getReader();
        let pending = "";
        while (!signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          pending += value;
          const frames = pending.replaceAll("\r\n", "\n").split("\n\n");
          pending = frames.pop()!;
          for (const frame of frames) {
            const line = frame.split("\n").find((l) => l.startsWith("data:"));
            if (!line) continue;
            const data = JSON.parse(line.slice(5));
            if (data.clientId) {
              const subscribed = await fetch(endpoint, {
                method: "POST",
                headers: {
                  Authorization: auth.token,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  clientId: data.clientId,
                  subscriptions: ["rsvps/*", "wedding_events/*"],
                }),
                signal,
              });
              if (!subscribed.ok) return;
              send("data: ready");
            } else if (data.record?.wedding === id) send("data: update");
          }
        }
      } catch {
        /* EventSource reconnects and requests a fresh snapshot. */
      } finally {
        clearInterval(heartbeat);
        stop.abort();
        if (controller.desiredSize !== null) controller.close();
      }
    },
    cancel() {
      stop.abort();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

import { limitRequest } from "@/lib/request-limit";
import { normalizePhone } from "@/lib/phone";
import { z } from "zod";
import { appOrigin } from "@/lib/app-origin";
import { getReplies } from "@/lib/replies";

const reply = z.strictObject({
  guest_name: z.string().trim().min(1).max(100),
  guest_phone: z.string().transform((s) => normalizePhone(s)?.replace(/^\+/, "")).pipe(z.string()),
  guest_count: z.number().int().min(0).max(20),
  attendance: z.enum(["yes", "no"]),
  food_preference: z.enum(["veg", "non-veg", "none"]),
  event_answers: z
    .array(
      z.strictObject({
        event_id: z.string().regex(/^[a-z0-9]{15}$/),
        attending: z.boolean(),
      }),
    )
    .max(40),
  message: z.string().trim().max(1000),
  website: z.literal(""),
});

export async function POST(req: Request) {
  if (req.headers.get("origin") !== appOrigin() || req.headers.get("content-type")?.split(";")[0] !== "application/json")
    return new Response(null, { status: 403 });
  const parsed = reply.safeParse(await req.json().catch(() => null));
  const invalid = () => new Response(null, { status: 400 });
  if (!parsed.success) return invalid();
  const { website, ...data } = parsed.data;
  const yes = data.attendance === "yes";
  if (yes !== data.guest_count > 0 || yes !== (data.food_preference !== "none"))
    return invalid();
  try {
    const limited = limitRequest("rsvp", "elaine-and-joel");
    if (limited) return limited;
    const result = await getReplies();
    if (!result) return new Response(null, { status: 404 });
    const ids = new Set(result.events.map(event => event.id));
    const answers = data.event_answers;
    if (
      answers.length !== ids.size ||
      answers.some((a) => !ids.delete(a.event_id)) ||
      (answers.length && answers.some((a) => a.attending) !== yes)
    )
      return invalid();
    const saved = await fetch(process.env.POCKETBASE_URL + "/api/collections/rsvps/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, wedding: process.env.ELAINE_JOEL_WEDDING_ID }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (saved.ok) return new Response(null, { status: 204 });
    if (saved.status < 500) {
      const error = await saved.json().catch(() => null);
      if (
        error?.data?.guest_phone?.code === "validation_not_unique" ||
        error?.data?.wedding?.code === "validation_not_unique"
      )
        return new Response(null, { status: 409 });
      return invalid();
    }
  } catch {
    // Do not include backend details or guest information in the response.
  }
  return new Response(null, { status: 503 });
}

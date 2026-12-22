import { z } from "zod";
import { frames } from "./gallery";
import { kinds, safeLink, themes, type Draft } from "./invitation";

export const id = z.string().regex(/^[a-z0-9]{15}$/);
const short = (max: number) => z.string().trim().min(1).max(max);
const date = z.iso.date().refine((s) => s >= "1000-01-01" && s < "9999-12-31");
const event = z.object({
  id: id.or(z.literal("")),
  title: short(160),
  venue: short(250),
  event_date: date,
  start_time: z.iso.time({ precision: -1 }),
});
export const schema = z.strictObject({
  id: id.or(z.literal("")),
  revision: z.number().int().nonnegative(),
  partner_one: short(75),
  partner_two: short(75),
  city: short(100),
  event_date: date,
  expires_at: date.or(z.literal("")),
  slug: short(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  theme: z.enum(Object.keys(themes) as (keyof typeof themes)[]),
  sections: z.preprocess(
    (value) =>
      Array.isArray(value) &&
      value.length === kinds.length - 1 &&
      !value.some((s) => s?.type === "gallery")
        ? [...value, { type: "gallery", enabled: true }]
        : value,
    z
      .array(z.object({ type: z.enum(kinds), enabled: z.boolean() }))
      .length(kinds.length)
      .refine((a) => new Set(a.map((s) => s.type)).size === kinds.length),
  ),
  captions: z.array(z.string().max(120)).max(5).optional(),
  rosewater: z.strictObject({
    verse: z.string().max(120).optional(),
    citation: z.string().max(70).optional(),
    familyOne: z.string().max(120).optional(),
    familyTwo: z.string().max(120).optional(),
  }).optional(),
  serviceOrder: z.string().max(800).optional(),
  photoLayout: z
    .array(
      z.strictObject({
        file: z.string().regex(/^[\w.-]{1,255}$/),
        frame: z.enum(Object.keys(frames) as (keyof typeof frames)[]),
        x: z.int().min(0).max(100),
        y: z.int().min(0).max(100),
      }),
    )
    .max(10)
    .refine((photos) => new Set(photos.map((p) => p.file)).size === photos.length)
    .optional(),
  story: z.string().max(5000),
  events: z.array(event).max(40),
  venue: z.string().max(250),
  address: z.string().max(600),
  map: z
    .string()
    .max(1500)
    .refine((s) => !s || safeLink(s)),
  travel: z.string().max(5000),
  faq: z.array(z.object({ question: short(200), answer: short(1000) })).max(20),
  rsvp: z.string().max(500),
});

type InvitationRecord = Pick<
  Draft,
  | "id"
  | "revision"
  | "partner_one"
  | "partner_two"
  | "city"
  | "slug"
  | "theme"
  | "event_date"
  | "expires_at"
> & {
  cover: string;
  gallery?: string[];
  sections: (Draft["sections"][number] & Partial<Draft>)[];
  expand?: {
    wedding_events_via_wedding?: (Draft["events"][number] & {
      position: number;
      description?: string;
    })[];
  };
};

export function readInvitation(w: InvitationRecord) {
  if (!Array.isArray(w.sections) || w.sections.some((s) => !s)) return null;
  const sections = w.sections;
  const content = (type: string): Partial<Draft> =>
    sections.find((s) => s?.type === type) ?? {};
  const events = w.expand?.wedding_events_via_wedding ?? [];
  const parsed = schema.safeParse({
    id: w.id,
    revision: w.revision,
    partner_one: w.partner_one,
    partner_two: w.partner_two,
    city: w.city,
    slug: w.slug,
    theme: w.theme,
    event_date: w.event_date.slice(0, 10),
    expires_at: w.expires_at.slice(0, 10),
    sections,
    captions: content("hero").captions,
    rosewater: content("hero").rosewater,
    serviceOrder: content("events").serviceOrder,
    photoLayout: content("gallery").photoLayout,
    story: content("story").story,
    venue: content("venue").venue,
    address: content("venue").address,
    map: content("venue").map,
    travel: content("travel").travel,
    faq: content("faq").faq,
    rsvp: content("rsvp").rsvp,
    events: events
      .sort(
        (a: { position: number }, b: { position: number }) =>
          a.position - b.position,
      )
      .map((row: { event_date: string }) => ({
        ...row,
        event_date: row.event_date.slice(0, 10),
      })),
  });
  return parsed.success
    ? { data: parsed.data, cover: w.cover, gallery: w.gallery ?? [] }
    : null;
}

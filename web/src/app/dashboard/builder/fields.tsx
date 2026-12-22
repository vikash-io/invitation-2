import { DateField } from "@/components/form-controls";
import { Plus, Trash2, ImagePlus } from "lucide-react";
import {
  chapelLines,
  templeLines,
  isExpired,
  mapLinkError,
  type Draft,
  type Kind,
} from "@/lib/invitation";

export type Edit = (fields: Partial<Draft>) => void;
type Props = { d: Draft; edit: Edit };
export function Field({
  label,
  value,
  change,
  max = 250,
  type = "text",
  hint,
  required = false,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  max?: number;
  type?: string;
  hint?: string;
  required?: boolean;
}) {
  if (type === "date") return <DateField label={label} required={required} value={value}
    min="1000-01-01" max="9999-12-30" onChange={change} />;
  const common = {
    value,
    required,
    maxLength: max,
    placeholder: hint,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      change(e.target.value),
  };
  return (
    <label>
      {label}
      {type === "area" ? (
        <textarea {...common} rows={4} />
      ) : (
        <input
          type={type}
          {...common}
        />
      )}
    </label>
  );
}

function slugify(a: string, b: string) {
  return [a, b]
    .map((s) =>
      s
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    )
    .filter(Boolean)
    .join("-weds-")
    .slice(0, 80)
    .replace(/-$/, "");
}
export function Details({ d, edit }: Props) {
  function name(patch: Partial<Draft>) {
    const changed = { ...d, ...patch };
    if (!d.id && d.slug === slugify(d.partner_one, d.partner_two))
      patch.slug = slugify(changed.partner_one, changed.partner_two);
    edit(patch);
  }
  return (
    <>
      <div className="field-pair">
        <Field
          label="Your name"
          required
          value={d.partner_one}
          change={(partner_one) => name({ partner_one })}
          hint="Anya"
          max={75}
        />
        <Field
          label="Partner’s name"
          required
          value={d.partner_two}
          change={(partner_two) => name({ partner_two })}
          hint="Joel"
          max={75}
        />
      </div>
      <div className="field-pair">
        <Field
          label="Wedding date"
          required
          value={d.event_date}
          type="date"
          change={(event_date) =>
            edit({
              event_date,
              ...(event_date &&
              ((!d.id && !d.event_date) ||
                (d.expires_at &&
                  (!d.event_date || d.expires_at === d.event_date)))
                ? { expires_at: event_date }
                : {}),
            })
          }
        />
        <Field
          label="City"
          required
          value={d.city}
          change={(city) => edit({ city })}
          hint="Kochi"
          max={100}
        />
      </div>
      <Field
        label="Wedding link slug"
        required
        value={d.slug}
        change={(slug) => edit({ slug: slug.toLowerCase() })}
        hint="anya-weds-joel"
        max={80}
      />
      <p className="hint">Use lowercase letters, numbers and single hyphens.</p>
    </>
  );
}
export function Expiry({ d, edit }: Props) {
  const expired = isExpired(d.expires_at);
  return (
    <>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={!d.expires_at}
          onChange={(e) =>
            edit({
              expires_at: e.target.checked
                ? ""
                : d.event_date ||
                  new Date().toLocaleDateString("sv-SE", {
                    timeZone: "Asia/Kolkata",
                  }),
            })
          }
        />
        Never expire
      </label>
      {d.expires_at && (
        <DateField label="Link expiry date" required min="1000-01-01" max="9999-12-30"
          value={d.expires_at} onChange={value => { if (value) edit({ expires_at: value }); }} />
      )}
      {expired && (
        <p className="warn">
          This link has expired. Choose a later date or turn on Never expire.
        </p>
      )}
      <p className="hint">
        The link stays active through this date and expires at midnight IST.
      </p>
    </>
  );
}
export function SectionFields({
  kind,
  d,
  edit,
  photo,
  upload,
}: Props & { kind: Kind; photo: string; upload: (file: File | null) => void }) {
  const lines = d.theme === "divine" ? templeLines : chapelLines;
  switch (kind) {
    case "hero":
      return (
        <>
          <Details d={d} edit={edit} />
          {(d.theme === "church" || d.theme === "divine") && (
            <details>
              <summary>Entrance messages</summary>
              <p className="hint">
                Leave a line blank for the default. You can use your own verse
                or a personal message.
              </p>
              {lines().map((hint, i) => (
                <Field
                  key={i}
                  label={
                    [
                      "Opening",
                      d.theme === "divine" ? "Temple path" : "Garden path",
                      "Doors",
                      d.theme === "divine"
                        ? "Pillared hall"
                        : "Aisle verse or message",
                      d.theme === "divine" ? "Mandapam" : "Altar",
                    ][i]
                  }
                  type="area"
                  value={d.captions?.[i] ?? ""}
                  max={120}
                  hint={hint}
                  change={(value) =>
                    edit({
                      captions: lines().map((_, j) =>
                        j === i ? value : (d.captions?.[j] ?? ""),
                      ),
                    })
                  }
                />
              ))}
            </details>
          )}
          {d.theme === "rosewater" && (
            <details>
              <summary>Opening message &amp; families</summary>
              <p className="hint">
                Add a personal message or verse. Enter one family member per line.
                Leave both families blank to skip the family scene.
              </p>
              {([
                ["verse", "Opening message"],
                ["citation", "Attribution (optional)"],
                ["familyOne", (d.partner_one || "Partner one") + "’s family"],
                ["familyTwo", (d.partner_two || "Partner two") + "’s family"],
              ] as const).map(([key, label]) => (
                <Field
                  key={key}
                  label={label}
                  type="area"
                  value={d.rosewater?.[key] ?? ""}
                  max={key === "citation" ? 70 : 120}
                  change={(value) =>
                    edit({ rosewater: { ...d.rosewater, [key]: value } })
                  }
                />
              ))}
            </details>
          )}
          <label className="upload">
            <ImagePlus size={18} />
            {photo ? "Replace cover" : "Add cover photo"}
            <input
              type="file"
              className="sr-only"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                e.target.value = "";
              }}
            />
          </label>
          <p className="hint">JPEG, PNG or WebP · Up to 5 MB</p>
          {photo && (
            <button
              type="button"
              className="minor"
              onClick={() => upload(null)}
            >
              Remove cover
            </button>
          )}
        </>
      );
    case "story":
      return (
        <>
          <Field
            label="Your story"
            value={d.story}
            max={5000}
            type="area"
            hint="Tell guests how it all began…"
            change={(story) => edit({ story })}
          />
          {d.theme === "storybook" && (
            <p className="hint">
              Each line becomes a memory. For a date and title, write it like
              this — 2023 | First date | We met by the lake.
            </p>
          )}
        </>
      );
    case "events":
      return (
        <>
          {d.theme === "rosewater" && (
            <>
              <p className="hint">
                The first two events appear in the chapel and reception scenes.
                All events are included in the schedule and RSVP.
              </p>
              <Field
                label="Order of service (optional)"
                type="area"
                hint={"Processional\nExchange of vows\nBlessing"}
                max={800}
                value={d.serviceOrder ?? ""}
                change={(serviceOrder) => edit({ serviceOrder })}
              />
              <p className="hint">Enter one item per line. Leave blank to use your event schedule.</p>
            </>
          )}
          {d.events.map((v, i) => {
            const update = (patch: Partial<typeof v>) =>
              edit({
                events: d.events.map((x, j) =>
                  i === j ? { ...x, ...patch } : x,
                ),
              });
            return (
              <div key={v.clientKey || v.id} className="entry">
                <div className="row">
                  <b>Event {i + 1}</b>
                  <button
                    aria-label={"Remove event " + (i + 1)}
                    type="button"
                    onClick={() =>
                      edit({ events: d.events.filter((_, j) => j !== i) })
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
                <Field
                  required
                  label="Event name"
                  max={160}
                  value={v.title}
                  hint="Muhurtham"
                  change={(title) => update({ title })}
                />
                <div className="field-pair">
                  <Field
                    required
                    label="Date"
                    value={v.event_date}
                    type="date"
                    change={(event_date) => update({ event_date })}
                  />
                  <Field
                    required
                    label="Time"
                    value={v.start_time}
                    type="time"
                    change={(start_time) => update({ start_time })}
                  />
                </div>
                <Field
                  required
                  label="Event venue"
                  value={v.venue}
                  change={(venue) => update({ venue })}
                />
              </div>
            );
          })}
          <button
            className="minor"
            type="button"
            disabled={d.events.length >= 40}
            onClick={() =>
              edit({
                events: [
                  ...d.events,
                  {
                    id: "",
                    clientKey: crypto.randomUUID(),
                    title: "",
                    event_date: d.event_date,
                    start_time: "",
                    venue: d.venue,
                  },
                ],
              })
            }
          >
            <Plus size={16} />
            Add event
          </button>
        </>
      );
    case "venue": {
      const error = mapLinkError(d.map);
      return (
        <>
          <Field
            label="Venue name"
            value={d.venue}
            change={(venue) => edit({ venue })}
          />
          <Field
            label="Address"
            max={600}
            value={d.address}
            change={(address) => edit({ address })}
          />
          <div>
            <label htmlFor="venue-map">Map link</label>
            <input
              id="venue-map"
              type="url"
              maxLength={1500}
              placeholder="https://"
              value={d.map}
              onChange={(e) => edit({ map: e.target.value })}
              aria-invalid={!!error}
              aria-describedby={error ? "venue-map-error" : undefined}
            />
            {error && (
              <p className="warn mt-1" id="venue-map-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </>
      );
    }
    case "travel":
      return (
        <Field
          label="Travel & stay details"
          type="area"
          max={5000}
          value={d.travel}
          change={(travel) => edit({ travel })}
          hint="Nearby hotels, transport and directions…"
        />
      );
    case "faq":
      return (
        <>
          {d.faq.map((v, i) => {
            const update = (patch: Partial<typeof v>) =>
              edit({
                faq: d.faq.map((x, j) => (i === j ? { ...x, ...patch } : x)),
              });
            return (
              <div className="entry" key={i}>
                <div className="row">
                  <b>FAQ {i + 1}</b>
                  <button
                    type="button"
                    aria-label={"Remove question " + (i + 1)}
                    onClick={() =>
                      edit({ faq: d.faq.filter((_, j) => j !== i) })
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
                <Field
                  required
                  label="Question"
                  max={200}
                  value={v.question}
                  change={(question) => update({ question })}
                />
                <Field
                  required
                  label="Answer"
                  max={1000}
                  type="area"
                  value={v.answer}
                  change={(answer) => update({ answer })}
                />
              </div>
            );
          })}
          <button
            type="button"
            className="minor"
            disabled={d.faq.length >= 20}
            onClick={() =>
              edit({ faq: [...d.faq, { question: "", answer: "" }] })
            }
          >
            <Plus size={16} />
            Add question
          </button>
        </>
      );
    case "rsvp":
      return (
        <>
          <Field
            label="RSVP message"
            max={500}
            type="area"
            value={d.rsvp}
            change={(rsvp) => edit({ rsvp })}
          />
          <p className="hint">Preview only. Drafts cannot receive replies.</p>
        </>
      );
  }
}

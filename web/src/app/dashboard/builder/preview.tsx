import { Fragment } from "react";
import Glow, { GlowStage } from "./glow";
import dynamic from "next/dynamic";
import Lantern from "./lantern";
import RsvpSheet from "./rsvp-sheet";
import {
  Lake,
  Opening,
  Timeline,
  Replay,
  StoryVenue,
} from "./storybook";
import ChapelVenue from "./chapel-venue";
import { ChapelRooms, Passage, Sanctuary } from "./passage";
import Scene from "./scene";
import Landscape from "./landscape";
import WeddingGallery from "./wedding-gallery";
import type { PreviewPhoto } from "@/lib/gallery";
import {
  artwork,
  labels,
  safeLink,
  type Draft,
  type Kind,
} from "@/lib/invitation";

const Rosewater = dynamic(() => import("./rosewater"));

function Bloom({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g className="bloom" transform={`translate(${x} ${y}) scale(${r})`}>
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          className="bloom-petal"
          transform={`rotate(${45 * i})`}
          d="M0 0 C-30 -30 -15 -47 0 -39 C18 -47 26 -24 0 0Z"
          fill="currentColor"
          fillOpacity=".14"
        />
      ))}
      <circle r="7" fill="currentColor" />
    </g>
  );
}
function Botanical() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 210 240"
      fill="none"
      stroke="currentColor"
      strokeWidth=".9"
      className="botanical"
    >
      <path
        className="vine"
        pathLength="1"
        d="M-8 241Q6 74 152 38M1 231Q60 183 72 80M0 226Q1 174 140 163M18 150Q54 118 33 26M40 133Q103 116 112 79"
      />
      {[
        [13, 201, -5],
        [32, 171, 49],
        [32, 168, -31],
        [61, 191, 77],
        [81, 176, 23],
        [39, 113, -22],
        [39, 110, 18],
        [65, 114, 65],
        [85, 77, 6],
        [111, 55, 76],
        [119, 52, -10],
        [70, 66, -11],
        [148, 164, 55],
      ].map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
          <path
            className="sprig"
            d="M0 0 Q-18 -25 2 -49 Q18 -18 0 0Z"
            fill="currentColor"
            fillOpacity=".18"
          />
          <path d="M0 0L2 -40" />
        </g>
      ))}
      <Bloom x={69} y={84} r={0.86} />
      <Bloom x={141} y={164} r={0.53} />
      <Bloom x={158} y={33} r={0.65} />
    </svg>
  );
}
// Which side of the screen each beach shot leaves free for its caption.
const beatSide: Record<string, string> = {
  story: "right",
  events: "left",
  venue: "right",
  travel: "left",
  faq: "right",
  rsvp: "left",
};
function day(s: string, tamil: boolean) {
  return s
    ? new Date(s + "T00:00:00Z").toLocaleDateString(tamil ? "ta-IN" : "en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Date to come";
}
export default function Preview({
  draft: d,
  photo,
  reply,
  gallery = [],
  tamil = false,
}: {
  draft: Draft;
  photo: string;
  reply?: React.ReactNode;
  gallery?: (string | PreviewPhoto)[];
  tamil?: boolean;
}) {
  const headings = tamil
    ? {
        hero: "முகப்பு",
        story: "எங்கள் கதை",
        gallery: "புகைப்படங்கள்",
        events: "நிகழ்ச்சிகள்",
        venue: "திருமண இடம்",
        travel: "பயணம் மற்றும் தங்குமிடம்",
        faq: "பொதுவான கேள்விகள்",
        rsvp: "வருகையை உறுதிசெய்யவும்",
      }
    : labels;
  const art = artwork(d.theme);
  const journey =
    d.theme === "temple" || d.theme === "church" || d.theme === "divine";
  const chapters = d.sections.filter(
    (s) => s.enabled && (s.type !== "gallery" || gallery.length),
  );
  function content(type: Kind) {
    switch (type) {
      case "hero":
        if (d.theme === "lantern_lake" || d.theme === "lantern_castle")
          return (
            <Lantern
              draft={d}
              date={day(d.event_date, false)}
              scene={d.theme === "lantern_castle" ? "castle" : "lake"}
              guest={!!reply}
            />
          );
        if (d.theme === "marigold_glow")
          return (
            <Glow
              draft={d}
              date={day(d.event_date, tamil)}
              tamil={tamil}
              guest={!!reply}
              photo={photo}
              first={chapters[0]?.type === "hero"}
            />
          );
        if (d.theme === "storybook")
          return (
            <Opening
              draft={d}
              photo={photo}
              date={day(d.event_date, tamil)}
              tamil={tamil}
              onward={chapters.at(-1)?.type !== "hero"}
              guest={!!reply}
              first={chapters[0]?.type === "hero"}
              nextStory={
                chapters[chapters.findIndex((s) => s.type === "hero") + 1]
                  ?.type === "story"
              }
              schedule={chapters.some((s) => s.type === "events")}
            />
          );
        if (
          d.theme === "temple" ||
          d.theme === "church" ||
          d.theme === "divine"
        )
          return (
            <Passage
              guest={!!reply}
              theme={d.theme}
              draft={d}
              photo={photo}
              tamil={tamil}
              date={day(d.event_date, tamil)}
              onward={chapters.at(-1)?.type !== "hero"}
            />
          );
        return (
          <div
            key={d.theme}
            className={
              "inv-hero " + (photo ? "has-photo" : art ? "painted" : "")
            }
          >
            {photo ? (
              <img src={photo} alt="Wedding cover" />
            ) : art ? (
              <div
                aria-hidden="true"
                className="painting"
                style={{ borderImageSource: "url(" + art + ")" }}
              >
                {d.theme !== "marigold" && (
                  <div className="glimmers">
                    {Array.from({ length: 16 }, (_, i) => (
                      <i
                        key={i}
                        style={{
                          left: 4 + ((i * 37) % 92) + "%",
                          top:
                            (d.theme === "moon"
                              ? i % 2
                                ? 5 + ((i * 7) % 18)
                                : 79 + (i % 11)
                              : d.theme === "lotus"
                                ? 80 + ((i * 7) % 14)
                                : 6) + "%",
                          animationDelay: i * 83 + "ms",
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                <Botanical />
                <Botanical />
                <Landscape theme={d.theme} />
              </>
            )}
            {!photo && d.theme !== "marigold" && (
              <Scene theme={d.theme} tamil={tamil} />
            )}
            <div className="inv-names">
              <small>{tamil ? "எங்கள் திருமணம்" : "We’re getting married"}</small>
              <h2>
                {d.partner_one || "Your name"} <i>&amp;</i>{" "}
                {d.partner_two || "Partner’s name"}
              </h2>
              <span className="ornament">
                {art ? (
                  <svg
                    aria-hidden="true"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path d="M12 2Q12 12 22 12Q12 12 12 22Q12 12 2 12Q12 12 12 2Z" />
                    <path d="M6 6L18 18M18 6L6 18" strokeWidth=".7" />
                  </svg>
                ) : d.theme === "sage" ? (
                  "❧"
                ) : d.theme === "blue" ? (
                  "◇"
                ) : (
                  "✧"
                )}
              </span>
              <strong>{day(d.event_date, tamil)}</strong>
              <small>{d.city || "Wedding city"}</small>
            </div>
          </div>
        );
      case "gallery":
        return <WeddingGallery photos={gallery} tamil={tamil} expandable={d.theme === "storybook"} />;
      case "story":
        if (d.theme === "storybook" && d.story.trim())
          return <Timeline story={d.story} tamil={tamil} />;
        return (
          <p>
            {d.story ||
              (tamil ? "எங்கள் கதை இங்கே தொடங்குகிறது…" : "Our story begins here…")}
          </p>
        );
      case "events":
        return d.events.length
          ? d.events.map((v, i) => (
              <div className="inv-item" key={i}>
                <strong>{v.title}</strong>
                <p>
                  {day(v.event_date, tamil)} · {v.start_time}
                </p>
                <p>{v.venue}</p>
              </div>
            ))
          : tamil
            ? "நிகழ்ச்சி நிரல் விரைவில்"
            : "Schedule to come";
      case "venue":
        if (d.theme === "storybook")
          return <StoryVenue draft={d} tamil={tamil} />;
        if (d.theme === "church" || d.theme === "divine")
          return <ChapelVenue key={d.theme} d={d} tamil={tamil} />;
        return (
          <>
            <strong>{d.venue || d.city}</strong>
            <p>{d.address}</p>
            {safeLink(d.map) && (
              <a href={d.map} target="_blank" rel="noopener noreferrer">
                {tamil ? "வரைபடம்" : "View map"} ↗
              </a>
            )}
          </>
        );
      case "travel":
        return (
          <p>
            {d.travel ||
              (tamil ? "பயண விவரங்கள் விரைவில்" : "Travel details to come")}
          </p>
        );
      case "faq":
        if (d.theme === "rosewater" && d.faq.length)
          return d.faq.map((q, i) => (
            <details key={i}>
              <summary>{q.question}</summary>
              <p>{q.answer}</p>
            </details>
          ));
        return d.faq.length
          ? d.faq.map((q, i) => (
              <div className="inv-item" key={i}>
                <strong>{q.question}</strong>
                <p>{q.answer}</p>
              </div>
            ))
          : tamil
            ? "விவரங்கள் விரைவில்"
            : "More details soon";
      case "rsvp":
        return (
          <>
            {!reply && <p>{d.rsvp}</p>}
            {reply ?? (
              <button
                type="button"
                disabled
                aria-label="RSVP preview"
                title="Preview only"
              >
                RSVP
              </button>
            )}
          </>
        );
    }
  }
  if (d.theme === "rosewater") {
    return (
      <Rosewater
        draft={d}
        photo={photo}
        guest={!!reply}
        tamil={tamil}
        chapters={chapters.map((s) => s.type)}
        section={(type) => (
          <section
            className="rw-chapter"
            data-section={type}
            id={reply && type === "rsvp" ? "rsvp" : undefined}
          >
            {!(type === "rsvp" && reply) && <h3>{headings[type]}</h3>}
            {content(type)}
          </section>
        )}
      />
    );
  }
  // Immersive invitations keep the album in the page and open RSVP over the scene.
  const immersive =
    (d.theme === "marigold_glow" ||
      d.theme === "lantern_lake" ||
      d.theme === "lantern_castle") &&
    chapters.some((s) => s.type === "hero");
  if (immersive) {
    const Wrap = d.theme === "marigold_glow" ? GlowStage : Fragment;
    return (
      <article
        aria-label={reply ? "Wedding invitation" : "Invitation preview"}
        className={
          "invitation immersive " +
          d.theme +
          (d.theme === "marigold_glow" ? " glow-journey" : "")
        }
      >
        <Wrap>
          <section data-section="hero">{content("hero")}</section>
          {/* Scroll steps carry the beach camera through its shots, each
              with a short caption opposite the couple. */}
          {d.theme === "marigold_glow" &&
            chapters
              .filter((s) => s.type !== "hero")
              .flatMap((s) =>
                s.type === "events" ? ["events", "dance"] : [s.type],
              )
              .map((shot) => (
                <div
                  key={shot}
                  className={"glow-beat " + (beatSide[shot] ?? "low")}
                  data-shot={shot}
                >
                  {shot === "gallery" ? (
                    <div className="glow-gallery" data-section="gallery">
                      <h3>{headings.gallery}</h3>{content("gallery")}
                    </div>
                  ) : (
                    <div className="glow-caption">
                      <h3>
                        {shot === "dance"
                          ? tamil
                            ? "முதல் நடனம்"
                            : "The first dance"
                          : headings[shot as Kind]}
                      </h3>
                      {shot === "dance" ? (
                        <p>
                          {tamil
                            ? "சூரியன் மறையும் வேளையில் எங்களுடன் ஆடுங்கள்."
                            : "As the sun goes down, come and dance with us."}
                        </p>
                      ) : shot === "rsvp" ? (
                        <a className="glow-details" href="#rsvp">
                          {tamil ? "அழைப்புக்குப் பதில்" : "Reply to the invitation"}
                        </a>
                      ) : (
                        content(shot as Kind)
                      )}
                    </div>
                  )}
                </div>
              ))}
          {d.theme !== "marigold_glow" && chapters.some(s => s.type === "gallery") && (
            <section data-section="gallery"><h3>{headings.gallery}</h3>{content("gallery")}</section>
          )}
        </Wrap>
        {chapters.some((s) => s.type === "rsvp") && (
          <RsvpSheet title={headings.rsvp}>
            {!reply && <h3>{headings.rsvp}</h3>}
            {content("rsvp")}
          </RsvpSheet>
        )}
      </article>
    );
  }
  return (
    <article
      aria-label={reply ? "Wedding invitation" : "Invitation preview"}
      className={
        "invitation " +
        d.theme +
        (journey ? " journey" : "")
      }
    >
      {!reply && !d.sections.some((s) => s.enabled) && (
        <p className="p-10">Turn on a section to see it here.</p>
      )}
      {d.theme === "storybook" && chapters.length > 0 && <Lake tamil={tamil} />}
      {journey &&
        chapters.some((s) => s.type !== "hero") &&
        (d.theme === "church" || d.theme === "divine" ? (
          <ChapelRooms order={chapters.map((s) => s.type).join(",")} />
        ) : (
          <Sanctuary />
        ))}
        {chapters.map(({ type }) => (
          <Fragment key={type}>
            <section
              data-section={type}
              id={reply && type === "rsvp" ? "rsvp" : undefined}
            >
              {(d.theme === "church" || d.theme === "divine") &&
              type === "events" ? (
                <div
                  className={d.theme === "divine" ? "palm-leaf" : "chapel-book"}
                >
                  <h3>{headings.events}</h3>
                  {content(type)}
                </div>
              ) : (
                <>
                  {type !== "hero" && !(type === "rsvp" && reply) && (
                    <h3>{headings[type]}</h3>
                  )}
                  {content(type)}
                </>
              )}
            </section>
          </Fragment>
        ))}
      {d.theme === "storybook" && chapters.length > 1 && (
        <Replay tamil={tamil} />
      )}
    </article>
  );
}

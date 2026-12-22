import { appOrigin } from "@/lib/app-origin";
import type { GetServerSideProps } from "next";
import { useState } from "react";
import Head from "next/head";
import Preview from "@/app/dashboard/builder/preview";
import Reply from "@/app/w/[slug]/reply";
import { invitation } from "@/lib/public-invitation";
import { arrangeGallery, type PreviewPhoto } from "@/lib/gallery";
import { blank, type Draft, type Kind } from "@/lib/invitation";

const notices = {
  missing: ["Invitation not found", "Please check the link with the couple."],
  ended: ["This invitation has ended", "Thank you for celebrating with us."],
  unavailable: [
    "Invitation temporarily unavailable",
    "Please try again in a minute.",
  ],
};

type Props =
  | { notice: keyof typeof notices }
  | {
      title: string;
      description: string;
      url: string;
      photo: string;
      gallery: PreviewPhoto[];
      draft: Draft;
    };

// Page props are serialized into the HTML. Copy only visible content, never
// the full record, hidden section text, or private file names.
function visibleDraft(d: Draft) {
  const sections = d.sections.filter((section) => section.enabled);
  const has = (type: Kind) => sections.some((s) => s.type === type);
  return {
    ...blank(),
    slug: d.slug,
    theme: d.theme,
    sections,
    partner_one: d.partner_one,
    partner_two: d.partner_two,
    city: has("hero") || has("venue") ? d.city : "",
    event_date: has("hero") ? d.event_date : "",
    ...(has("hero") &&
    (d.theme === "church" || d.theme === "divine") &&
    d.captions
      ? { captions: d.captions }
      : {}),
    ...(has("hero") && d.theme === "rosewater" && d.rosewater
      ? { rosewater: d.rosewater }
      : {}),
    ...(has("events") && d.theme === "rosewater" && d.serviceOrder
      ? { serviceOrder: d.serviceOrder }
      : {}),
    story: has("story") ? d.story : "",
    events: has("events") ? d.events : [],
    venue: has("venue") ? d.venue : "",
    address: has("venue") ? d.address : "",
    map: has("venue") ? d.map : "",
    travel: has("travel") ? d.travel : "",
    faq: has("faq") ? d.faq : [],
    rsvp: has("rsvp") ? d.rsvp : "",
  };
}

// Set the HTTP status before rendering the invitation or its sharing tags.
export const getServerSideProps: GetServerSideProps<
  Props,
  { slug: string }
> = async ({ params, res }) => {
  res.setHeader("Cache-Control", "private, no-store");
  const slug = params?.slug ?? "";
  let result;
  try {
    result = await invitation(slug);
  } catch {
    res.statusCode = 503;
    res.setHeader("Retry-After", "60");
    return { props: { notice: "unavailable" } };
  }
  if (!result) {
    res.statusCode = 404;
    return { props: { notice: "missing" } };
  }
  if (result === "ended") {
    res.statusCode = 410;
    return { props: { notice: "ended" } };
  }

  const draft = visibleDraft(result.data);
  const title =
    [draft.partner_one, draft.partner_two].filter(Boolean).join(" & ") +
    " · Wedding invitation";
  const date =
    draft.event_date &&
    new Date(draft.event_date).toLocaleDateString("en-GB", {
      dateStyle: "long",
      timeZone: "UTC",
    });
  const intro = date ? "Join us on " + date + " in " + draft.city + ". " : "";
  const description =
    intro +
    (draft.sections.some((s) => s.type === "rsvp")
      ? "View our invitation and RSVP."
      : "View our wedding invitation.");
  const url = new URL("/w/" + slug, appOrigin()).href;
  const photo =
    result.cover && draft.sections.some((s) => s.type === "hero")
      ? "/w/" + slug + "/cover"
      : "";
  return {
    props: {
      draft,
      title,
      description,
      url,
      photo,
      gallery: draft.sections.some((s) => s.type === "gallery")
        ? arrangeGallery(result.gallery, result.data.photoLayout).map(
            ({ file, frame, x, y }) => ({
              src: `/w/${slug}/cover?gallery=${result.gallery.indexOf(file)}`,
              frame,
              x,
              y,
            }),
          )
        : [],
    },
  };
};

export default function Page(props: Props) {
  const [tamil, setTamil] = useState(false);
  if ("notice" in props) {
    const [title, message] = notices[props.notice];
    return (
      <main className="guest-site guest-note">
        <Head>
          <title>{title}</title>
          <meta name="robots" content="noindex, nofollow" />
        </Head>
        <span aria-hidden>✧</span>
        <h1>{title}</h1>
        <p>{message}</p>
        {props.notice === "unavailable" && <a href="?">Try again</a>}
      </main>
    );
  }

  const { draft, title, description, url, photo } = props;
  return (
    <main className="guest-site" lang={tamil ? "ta" : "en"}>
      <nav className="invitation-actions">
        {draft.sections.some((s) => s.type === "rsvp") && (
          <a href="#rsvp">{tamil ? "வருகைப் பதிவு" : "RSVP"} ↓</a>
        )}
        <button className="language" onClick={() => setTamil(!tamil)}>
          {tamil ? "English" : "தமிழ்"}
        </button>
      </nav>
      <Head>
        <title>{title}</title>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={url + "/cover"} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:alt" content={title} />
      </Head>
      <h1 className="sr-only">Wedding invitation</h1>
      <Preview
        tamil={tamil}
        gallery={props.gallery}
        draft={draft}
        photo={photo}
        reply={<Reply tamil={tamil} draft={draft} />}
      />
    </main>
  );
}

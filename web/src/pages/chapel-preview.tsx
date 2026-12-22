import Head from "next/head";
import Preview from "@/app/dashboard/builder/preview";
import Reply from "@/app/w/[slug]/reply";
import { blank, type Draft } from "@/lib/invitation";

const draft: Draft = {
  ...blank(),
  theme: "church",
  partner_one: "Isabel",
  partner_two: "Daniel",
  event_date: "2028-01-22",
  city: "Kochi",
  venue: "St. Anne’s Chapel",
  address: "Fort Kochi, Kerala",
  sections: blank().sections.filter((s) => !["travel", "faq"].includes(s.type)),
  story:
    "We met in the choir, two rows apart. On the walk home after rehearsal, Daniel took the long way around the harbour. We’ve taken it ever since.",
  events: [
    {
      id: "ceremony",
      event_date: "2028-01-22",
      title: "Nuptial Mass",
      start_time: "16:00",
      venue: "St. Anne’s Chapel",
    },
    {
      id: "dinner",
      event_date: "2028-01-22",
      title: "Dinner & dancing",
      start_time: "18:30",
      venue: "The rose garden",
    },
  ],
  rsvp: "This is a preview. Use sample details. Nothing will be sent or saved.",
};
export default function ChapelPreview() {
  return (
    <main className="guest-site" lang="en">
      <Head>
        <title>Isabel &amp; Daniel · Chapel preview</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <nav className="invitation-actions">
        <a href="#rsvp">RSVP ↓</a>
      </nav>
      <Preview
        draft={draft}
        photo=""
        gallery={["/themes/chapel-walk.webp", "/themes/chapel-hands.webp"]}
        reply={<Reply demo draft={draft} tamil={false} />}
      />
    </main>
  );
}

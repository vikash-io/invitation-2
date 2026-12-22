import Head from "next/head";
import { useState } from "react";
import Preview from "@/app/dashboard/builder/preview";
import Reply from "@/app/w/[slug]/reply";
import { blank, type Draft } from "@/lib/invitation";

const draft: Draft = {
  ...blank(),
  theme: "marigold_glow",
  partner_one: "Vikram",
  partner_two: "Nila",
  event_date: "2027-02-14",
  city: "Goa",
  venue: "Palolem Beach",
  address: "Canacona, South Goa",
  map: "https://www.google.com/maps/search/?api=1&query=Palolem+Beach+Goa",
  sections: blank().sections.filter((s) => s.type !== "gallery"),
  story:
    "Our first walk together was on this beach. We took our shoes off, followed the tide and kept talking long after the sun went down. Seven summers later, we’re coming back to say “I do”.",
  events: [
    ["welcome", "Welcome by the sea", "16:30", "Palolem Beach"],
    ["vows", "Sunset vows", "17:30", "The flower mandap"],
    ["dinner", "Dinner and dancing", "19:00", "The beach pavilion"],
  ].map(([id, title, start_time, venue]) => ({
    id,
    title,
    start_time,
    venue,
    event_date: "2027-02-14",
  })),
  travel:
    "Stay near Palolem or Patnem and arrange a ride back before the evening begins.",
  faq: [
    {
      question: "What should I wear?",
      answer:
        "Festive Indian attire or light summer formalwear. We’ll be on the sand, so flats or sandals are best.",
    },
    {
      question: "When should I arrive?",
      answer:
        "Please arrive by 4:30 pm and take your seat by 5:15 pm for the sunset vows.",
    },
  ],
  rsvp: "This is a preview. Use sample details. Nothing will be sent or saved.",
};
export default function MarigoldPreview() {
  const [tamil, setTamil] = useState(false);
  return (
    <main className="guest-site" lang={tamil ? "ta" : "en"}>
      <Head>
        <title>Vikram &amp; Nila · Marigold Glow</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <nav className="invitation-actions">
        <a href="#rsvp">{tamil ? "வருகைப் பதிவு" : "RSVP"} ↓</a>
        <button className="language" onClick={() => setTamil(!tamil)}>
          {tamil ? "English" : "தமிழ்"}
        </button>
      </nav>
      <Preview
        draft={draft}
        photo=""
        tamil={tamil}
        reply={<Reply demo draft={draft} tamil={tamil} />}
      />
    </main>
  );
}

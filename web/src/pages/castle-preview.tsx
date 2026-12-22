import Head from "next/head";
import { useState } from "react";
import Preview from "@/app/dashboard/builder/preview";
import Reply from "@/app/w/[slug]/reply";
import { blank, type Draft } from "@/lib/invitation";

const draft: Draft = {
  ...blank(),
  theme: "lantern_castle",
  partner_one: "Meera",
  partner_two: "Arjun",
  event_date: "2027-02-14",
  city: "Jaipur",
  venue: "The Great Hall",
  address: "Amber Fort, Jaipur",
  map: "https://www.google.com/maps/search/?api=1&query=The+Great+Hall+Jaipur",
  sections: blank().sections.filter((s) => s.type !== "gallery"),
  story:
    "Ten years of friendship, one very long engagement, and a hall full of lanterns waiting for everyone we love.",
  events: [
    ["vows", "Vows in the Great Hall", "17:30", "The Great Hall"],
    ["lanterns", "Lantern release", "19:30", "Under the open roof"],
    ["dinner", "Dinner under the lanterns", "20:00", "The castle courtyard"],
  ].map(([id, title, start_time, venue]) => ({
    id,
    title,
    start_time,
    venue,
    event_date: "2027-02-14",
  })),
  travel:
    "Rooms are held at a few hotels nearby. We will share the list once you reply.",
  faq: [
    {
      question: "What should I wear?",
      answer:
        "Festive evening wear in warm colours. The castle stairs are long, so comfortable shoes help.",
    },
    {
      question: "When should I arrive?",
      answer:
        "Please arrive by 5:00 pm and take your seat by 5:15 pm for the vows.",
    },
  ],
  rsvp: "This is a preview. Use sample details. Nothing will be sent or saved.",
};
export default function CastlePreview() {
  const [tamil, setTamil] = useState(false);
  return (
    <main className="guest-site" lang={tamil ? "ta" : "en"}>
      <Head>
        <title>Meera &amp; Arjun · Lantern Castle</title>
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

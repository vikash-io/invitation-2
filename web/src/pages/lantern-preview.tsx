import Head from "next/head";
import { useState } from "react";
import Preview from "@/app/dashboard/builder/preview";
import Reply from "@/app/w/[slug]/reply";
import { blank, type Draft } from "@/lib/invitation";

const draft: Draft = {
  ...blank(),
  theme: "lantern_lake",
  partner_one: "Aria",
  partner_two: "Kabir",
  event_date: "2027-02-14",
  city: "Udaipur",
  venue: "Lakeside Castle",
  address: "Lake Pichola, Udaipur",
  map: "https://www.google.com/maps/search/?api=1&query=Lakeside+Castle+Udaipur",
  sections: blank().sections.filter((s) => s.type !== "gallery"),
  story:
    "We met at a lantern festival and promised to come back to one together. This time the lanterns are for you.",
  events: [
    ["vows", "Vows at the castle", "17:30", "The castle steps"],
    ["lanterns", "Lanterns on the lake", "19:00", "The water’s edge"],
    ["dinner", "Dinner by the water", "20:00", "The lakeside lawn"],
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
export default function LanternPreview() {
  const [tamil, setTamil] = useState(false);
  return (
    <main className="guest-site" lang={tamil ? "ta" : "en"}>
      <Head>
        <title>Aria &amp; Kabir · Lantern Night</title>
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

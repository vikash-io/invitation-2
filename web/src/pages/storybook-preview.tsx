import Head from "next/head";
import { useState } from "react";
import Preview from "@/app/dashboard/builder/preview";
import Reply from "@/app/w/[slug]/reply";
import { blank, type Draft } from "@/lib/invitation";

const draft: Draft = {
  ...blank(),
  theme: "storybook",
  partner_one: "Ira",
  partner_two: "Kabir",
  event_date: "2028-02-11",
  city: "Udaipur",
  venue: "The Lake Pavilion",
  address: "Lake Pichola, Udaipur, Rajasthan",
  map: "https://www.google.com/maps/search/?api=1&query=Lake+Pichola+Udaipur",
  travel:
    "Stay near Lake Pichola so you can walk to the east jetty. Boats leave every 15 minutes from 5 pm for the welcome dinner and from 6.30 am for the wedding. Look for the lanterns.",
  faq: [
    {
      question: "What should I wear?",
      answer:
        "Come in your favourite festive colours. Bring a shawl for the breeze off the lake.",
    },
    {
      question: "When should we arrive?",
      answer:
        "Please be at the mandap by 7.15 am. We’ll share breakfast in the courtyard after the ceremony.",
    },
    {
      question: "Can we come to just one event?",
      answer:
        "Of course. Choose the celebrations you can attend in the RSVP below.",
    },
  ],
  story: [
    "2019 | The last seat | The café was full. You asked if the chair beside me was taken. Two cold coffees later, we were still talking.",
    "2021 | Between two cities | Every second Friday, one of us would be on the night train. We kept every ticket.",
    "2026 | A little blue boat | Halfway across Lake Pichola, Kabir pulled out a ring. Ira had one in her bag, too.",
  ].join("\n"),
  events: [
    {
      id: "welcome",
      event_date: "2028-02-10",
      title: "Welcome dinner",
      start_time: "18:00",
      venue: "The courtyard",
    },
    {
      id: "ceremony",
      event_date: "2028-02-11",
      title: "Wedding ceremony",
      start_time: "07:30",
      venue: "The lakeside mandap",
    },
    {
      id: "feast",
      event_date: "2028-02-11",
      title: "Wedding feast",
      start_time: "11:30",
      venue: "The dining hall",
    },
  ],
  rsvp: "This is a preview. Use sample details. Nothing will be sent or saved.",
};
export default function StorybookPreview() {
  const [tamil, setTamil] = useState(false);
  return (
    <main className="guest-site" lang={tamil ? "ta" : "en"}>
      <Head>
        <title>Ira &amp; Kabir · Once Upon Us</title>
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
        gallery={["/themes/divine-pair.webp", "/themes/divine-garlands.webp"]}
        tamil={tamil}
        reply={<Reply demo draft={draft} tamil={tamil} />}
      />
    </main>
  );
}

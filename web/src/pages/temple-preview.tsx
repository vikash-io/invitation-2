import Head from "next/head";
import { useState } from "react";
import Preview from "@/app/dashboard/builder/preview";
import Reply from "@/app/w/[slug]/reply";
import { blank, type Draft } from "@/lib/invitation";

const draft: Draft = {
  ...blank(),
  theme: "divine",
  partner_one: "Meera",
  partner_two: "Karthik",
  event_date: "2028-02-11",
  city: "Madurai",
  venue: "Meenakshi Amman Temple",
  address: "Madurai, Tamil Nadu",
  sections: blank().sections.filter((s) => !["travel", "faq"].includes(s.type)),
  story:
    "Every Friday, we bought jasmine from the same little stall. One morning, the flower seller saved us a single string to share. We’re bringing her flowers to our wedding.",
  events: [
    {
      id: "welcome",
      event_date: "2028-02-10",
      title: "Family welcome",
      start_time: "18:00",
      venue: "The courtyard",
    },
    {
      id: "muhurtham",
      event_date: "2028-02-11",
      title: "Muhurtham",
      start_time: "07:30",
      venue: "Wedding mandapam",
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
export default function TemplePreview() {
  const [tamil, setTamil] = useState(false);
  return (
    <main className="guest-site" lang={tamil ? "ta" : "en"}>
      <Head>
        <title>Meera &amp; Karthik · Divine Temple</title>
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
        gallery={["/themes/divine-pair.webp", "/themes/divine-garlands.webp"]}
        reply={<Reply demo draft={draft} tamil={tamil} />}
      />
    </main>
  );
}

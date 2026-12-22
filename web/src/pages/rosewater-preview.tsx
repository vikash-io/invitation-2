import { DateField } from "@/components/form-controls";
import Head from "next/head";
import { useState, useRef } from "react";
import { PenLine, X } from "lucide-react";
import Preview from "@/app/dashboard/builder/preview";
import Reply from "@/app/w/[slug]/reply";
import { blank, type Draft } from "@/lib/invitation";

export default function RosewaterPreview() {
  const [tamil, setTamil] = useState(false);
  const t = (en: string, ta: string) => (tamil ? ta : en);
  const [couple, setCouple] = useState({
    partner_one: "Noel",
    partner_two: "Mira",
    event_date: "2028-01-22",
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const { partner_one: one, partner_two: two, event_date: day } = couple;
  const draft: Draft = {
    ...blank(),
    ...couple,
    theme: "rosewater",
    city: "Kochi",
    slug: "rosewater-preview",
    venue: "St. Anne’s Chapel",
    address: "Fort Kochi, Kerala",
    map: "https://www.google.com/maps/search/?api=1&query=Fort+Kochi+Kerala",
    rosewater: {
      verse: t(
        "We found a home in each other. Come celebrate the start of our life together.",
        "ஒருவரில் ஒருவர் நம் இல்லத்தைக் கண்டோம். எங்கள் புது வாழ்வின் தொடக்கத்தைக் கொண்டாட வாருங்கள்.",
      ),
      citation: one + " & " + two,
      familyOne: "Clara & Joseph",
      familyTwo: "Anna & Thomas",
    },
    story: t(
      "We met at a Sunday book market in Fort Kochi, both reaching for the same collection of poems. We took turns reading it on the ferry home.\n\nThree years later, tucked inside the same book, there was a ring.",
      "கோட்டையில் ஞாயிற்றுக்கிழமை புத்தகச் சந்தையில் ஒரே கவிதைத் தொகுப்பை எடுக்கும்போது சந்தித்தோம். மூன்று ஆண்டுகளுக்குப் பிறகு அதே புத்தகத்தில் ஒரு மோதிரம் இருந்தது.",
    ),
    events: [
      {
        id: "ceremony",
        event_date: day,
        title: t("Holy Matrimony", "திருமண விழா"),
        venue: "St. Anne’s Chapel",
        start_time: "15:00",
      },
      {
        id: "reception",
        event_date: day,
        title: t("The Reception", "வரவேற்பு"),
        venue: "The Garden House, Kochi",
        start_time: "18:30",
      },
    ],
    serviceOrder: t(
      "Processional\nOpening prayer\nReading\nExchange of vows\nBlessing of the rings\nSigning the register\nRecessional",
      "வருகை\nதொடக்க ஜெபம்\nவாசகம்\nஉறுதிமொழி\nமோதிரம் மாற்றுதல்\nபதிவு\nநிறைவு",
    ),
    travel: t(
      "Stay near the waterfront in Fort Kochi. A shuttle leaves the chapel for the reception at 5.45 pm.",
      "ஃபோர்ட் கொச்சி கடற்கரை அருகில் தங்கலாம். மாலை 5.45 மணிக்கு ஆலயத்திலிருந்து வரவேற்பு அரங்குக்குப் பேருந்து புறப்படும்.",
    ),
    faq: [
      {
        question: t("What should I wear?", "என்ன உடை அணியலாம்?"),
        answer: t(
          "Festive attire and comfortable shoes for the garden.",
          "விழா உடையும் தோட்டத்தில் நடக்க வசதியான காலணியும் அணியுங்கள்.",
        ),
      },
      {
        question: t(
          "Can I attend just one event?",
          "ஒரு நிகழ்ச்சிக்கு மட்டும் வரலாமா?",
        ),
        answer: t(
          "Of course. Reply separately for each celebration below.",
          "ஆம். ஒவ்வொரு நிகழ்ச்சிக்கும் தனித்தனியாகப் பதிலளிக்கவும்.",
        ),
      },
    ],
    rsvp: t(
      "Preview only. Use sample details. Nothing will be sent or saved.",
      "இது ஒரு முன்னோட்டம். உங்கள் பதில் அனுப்பப்படாது அல்லது சேமிக்கப்படாது.",
    ),
  };
  return (
    <main className="guest-site" lang={tamil ? "ta" : "en"}>
      <Head>
        <title>{one + " & " + two + " · Rosewater · celebratenow"}</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <nav className="invitation-actions">
        <a href="#rsvp">{t("RSVP", "பதில்")} ↓</a>
        <button className="rw-edit" onClick={() => dialog.current?.showModal()}>
          <PenLine size={15} />
          {t("Personalise", "மாற்றுக")}
        </button>
        <button className="language" onClick={() => setTamil(!tamil)}>
          {t("தமிழ்", "English")}
        </button>
      </nav>
      <dialog
        className="rw-editor"
        ref={dialog}
        aria-labelledby="rw-title"
        onClose={(e) => e.currentTarget.querySelector("form")?.reset()}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setCouple({
              partner_one: String(data.get("one")).trim(),
              partner_two: String(data.get("two")).trim(),
              event_date: String(data.get("date")),
            });
            dialog.current?.close();
          }}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <h2 id="rw-title">{t("Make it yours", "உங்கள் அழைப்பிதழ்")}</h2>
          <p>
            {t(
              "Try your names and date in this preview. Nothing is saved.",
              "பெயர்களையும் தேதியையும் மாற்றிப் பார்க்கலாம். எதுவும் சேமிக்கப்படாது.",
            )}
          </p>
          <label>
            {t("Your name", "உங்கள் பெயர்")}
            <input
              name="one"
              required
              maxLength={45}
              pattern={".*\\S.*"}
              defaultValue={couple.partner_one}
            />
          </label>
          <label>
            {t("Partner’s name", "துணையின் பெயர்")}
            <input
              name="two"
              required
              maxLength={45}
              pattern={".*\\S.*"}
              defaultValue={couple.partner_two}
            />
          </label>
          <DateField label={t("Wedding date", "திருமண நாள்")} name="date" required
            defaultValue={couple.event_date} min="1000-01-01" max="9999-12-30" />
          <button type="submit">
            {t("Preview invitation", "முன்னோட்டம்")}
          </button>
        </form>
      </dialog>

      <Preview
        key={JSON.stringify(couple)}
        draft={draft}
        photo="/themes/chapel-walk.webp"
        tamil={tamil}
        gallery={[
          "/themes/chapel-hands.webp",
          "/themes/rosewater-evening.webp",
        ]}
        reply={<Reply demo draft={draft} tamil={tamil} />}
      />
    </main>
  );
}

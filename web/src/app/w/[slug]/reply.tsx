"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  Check,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Send,
  Minus,
  Plus,
} from "lucide-react";
import type { Draft } from "@/lib/invitation";
import Landscape from "@/app/dashboard/builder/landscape";
import Diya from "./diya";
import Letter from "./letter";
import { downloadCalendar } from "./calendar";

function Choice({
  name,
  options,
  change,
}: {
  name: string;
  options: [string, string][];
  change?: (value: string) => void;
}) {
  return (
    <div className="choices">
      {options.map(([value, label]) => (
        <label key={value}>
          <input
            type="radio"
            name={name}
            value={value}
            required
            onChange={() => change?.(value)}
          />
          <span>
            <Check size={15} aria-hidden />
            {label}
          </span>
        </label>
      ))}
    </div>
  );
}

export default function Reply({
  draft,
  demo = false,
  tamil,
}: {
  draft: Draft;
  demo?: boolean;
  tamil: boolean;
}) {
  const { slug, events } = draft;
  const couple = [draft.partner_one, draft.partner_two]
    .filter(Boolean)
    .join(" & ");
  const [finale, setFinale] = useState(true);
  const [details, setDetails] = useState(false);
  const [count, setCount] = useState("1");
  const [guest, setGuest] = useState("");

  function showDetails(next: boolean) {
    setDetails(next);
    setError("");
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    });
  }
  const t = (en: string, ta: string) => (tamil ? ta : en);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [state, setState] = useState<
    "ready" | "sending" | "sent" | "closed" | "ended"
  >("ready");
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const questions = events.length
    ? events
    : [
        {
          id: "all",
          title: couple,
          event_date: "",
          start_time: "",
        },
      ];
  const dates = events.length
    ? events.filter((e) => answers[e.id] === "yes")
    : draft.event_date
      ? [
          {
            id: "wedding",
            event_date: draft.event_date,
            start_time: "",
            title: "",
            venue: draft.venue || draft.city,
          },
        ]
      : [];
  const declining = questions.every((e) => answers[e.id] === "no");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state !== "ready") return;
    if (!details) {
      showDetails(true);
      return;
    }
    const form = new FormData(event.currentTarget);
    setGuest(String(form.get("guest_name")).trim());
    const body = {
      guest_name: form.get("guest_name"),
      guest_phone: form.get("guest_phone"),
      guest_count: declining ? 0 : Number(form.get("guest_count")),
      attendance: declining ? "no" : "yes",
      food_preference: declining ? "none" : form.get("food_preference"),
      message: form.get("message"),
      website: form.get("website"),
      event_answers: events.map((e) => ({
        event_id: e.id,
        attending: answers[e.id] === "yes",
      })),
    };
    setState("sending");
    setError("");
    const res = demo
      ? { ok: true, status: 200 }
      : await fetch("/w/" + slug + "/rsvp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }).catch(() => null);
    if (res?.ok || res?.status === 410 || res?.status === 404) {
      setState(res.ok ? "sent" : res.status === 410 ? "ended" : "closed");
      requestAnimationFrame(() => {
        panel.current?.focus({ preventScroll: true });
        // Keep the confirmation below the pinned palace on small screens.
        panel.current?.scrollIntoView({
          block: draft.theme === "storybook" ? "start" : "center",
        });
      });
      return;
    }
    setState("ready");
    setError(
      res?.status === 429
        ? t("Too many replies. Please try again in a minute.", "ஒரு நிமிடம் கழித்து மீண்டும் முயற்சிக்கவும்.")
        : res?.status === 409
        ? t(
            "We already have a reply for this phone number. Contact the couple to change it.",
            "இந்த எண்ணுக்கான பதில் ஏற்கெனவே உள்ளது. மாற்ற மணமக்களைத் தொடர்புகொள்ளவும்.",
          )
        : res?.status === 400
          ? t(
              "Check your details and event choices, then try again.",
              "விவரங்களைச் சரிபார்த்து மீண்டும் முயலவும்.",
            )
          : t(
              "We couldn’t confirm your reply. Please try again shortly.",
              "மீண்டும் முயற்சிக்கவும்.",
            ),
    );
  }
  return (
    <div ref={panel} tabIndex={-1} className="guest-reply">
      {state === "closed" || state === "ended" ? (
        <p role="status">
          {state === "closed"
            ? t("Replies are closed", "பதிவு முடிந்தது")
            : t("This invitation has ended", "அழைப்பு முடிந்தது")}
        </p>
      ) : state === "sent" &&
        (draft.theme === "church" || draft.theme === "divine") &&
        finale ? (
        <div className="chapel-finale" role="status">
          <div className="night-view" aria-hidden="true" />
          {draft.theme === "divine" && (
            <div className="floating-diya">
              <Diya lit />
            </div>
          )}
          <div className="night-note">
            {draft.theme === "church" && (
              <span aria-hidden="true" className="chapel-seal">
                {draft.partner_one[0]} &amp; {draft.partner_two[0]}
              </span>
            )}
            <small>
              {demo
                ? t("Preview only · No reply sent", "முன்னோட்டம் மட்டும்")
                : t("Reply received", "பதில் கிடைத்தது")}
            </small>
            {draft.theme === "divine" ? (
              <p>
                {t("One more light on the water.", "குளத்தில் இன்னொரு தீபம்.")}
                <br />
                {t("Thank you for your wishes.", "உங்கள் வாழ்த்துகளுக்கு நன்றி.")}
              </p>
            ) : (
              <p>
                {t("Some days become memories.", "சில நாட்கள் நினைவுகளாகின்றன.")}
                <br />
                {t(
                  "Some memories become forever.",
                  "சில நினைவுகள் என்றும் நிலைக்கின்றன.",
                )}
              </p>
            )}
            <em>
              {t("With love,", "அன்புடன்,")} {couple}
            </em>
          </div>
          <button
            type="button"
            onClick={() => {
              setFinale(false);
              requestAnimationFrame(() => {
                panel.current?.focus({ preventScroll: true });
                panel.current?.scrollIntoView({ block: "center" });
              });
            }}
          >
            {t("View my reply", "என் பதில்")} <ArrowRight size={16} />
          </button>
        </div>
      ) : state === "sent" ? (
        <>
          {!declining && (
            <div className="petals" aria-hidden="true">
              {Array.from({ length: 28 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 37) % 100) + "%",
                    animationDelay: ((i * 71) % 540) + "ms",
                    animationDuration: 1450 + (i % 6) * 135 + "ms",
                  }}
                />
              ))}
            </div>
          )}
          {draft.theme === "divine" ? (
            <Diya lit />
          ) : draft.theme === "church" ? (
            <span aria-hidden="true" className="chapel-seal">
              {draft.partner_one[0]} &amp; {draft.partner_two[0]}
            </span>
          ) : (
            <Letter sent />
          )}
          <div role="status" className="keepsake-reply">
            <div className="reply-kicker">
              {demo
                ? t("Preview only · No reply sent", "முன்னோட்டம் மட்டும்")
                : declining
                  ? t("Reply received", "பதில் கிடைத்தது")
                  : t("RSVP confirmed", "வருகை உறுதி செய்யப்பட்டது")}
            </div>
            <h3>
              {t("Thank you, ", "நன்றி, ")}
              {guest}!
            </h3>
            <p>
              {declining
                ? t(
                    "We’ll miss you. Thank you for letting us know.",
                    "தகவல் அளித்ததற்கு நன்றி.",
                  )
                : t(
                    "We can’t wait to celebrate with you.",
                    "உங்களுடன் கொண்டாட ஆவலாக இருக்கிறோம்.",
                  )}
            </p>
            <p className="signature">{couple}</p>
            {!declining && (
              <>
                <strong>
                  {t("Party of ", "விருந்தினர் எண்ணிக்கை · ")}
                  {count}
                </strong>
                {dates.map((e) => (
                  <div key={e.id} className="accepted">
                    <b>{e.title}</b>{" "}
                    {new Date(e.event_date).toLocaleDateString(
                      tamil ? "ta-IN" : "en-GB",
                      { dateStyle: "long", timeZone: "UTC" },
                    )}{" "}
                    {e.start_time && " · " + e.start_time}
                  </div>
                ))}
                {dates.length > 0 && (
                  <button
                    className="send-reply"
                    type="button"
                    onClick={() => downloadCalendar(slug, couple, dates)}
                  >
                    <CalendarPlus size={18} />
                    {t("Add to calendar", "நாட்காட்டியில் சேர்க்கவும்")}
                  </button>
                )}
              </>
            )}
            <Landscape theme={draft.theme} />
          </div>
        </>
      ) : (
        <>
          {draft.theme === "divine" ? <Diya /> : <Letter sent={false} />}
          <h3>{t("Will you join us?", "நீங்கள் வருகிறீர்களா?")}</h3>
          {draft.rsvp && <p className="reply-note">{draft.rsvp}</p>}
          <form method="post" onSubmit={submit}>
            <div className="step-label">
              <span>
                {details
                  ? t("Your details", "உங்கள் விவரங்கள்")
                  : t("Your reply", "உங்கள் பதில்")}
              </span>
              <span>{details ? "02" : "01"} / 02</span>
            </div>
            <fieldset hidden={details} className="reply-fields">
              {questions.map((e) => (
                <fieldset key={e.id} className="occasion">
                  <legend>
                    {e.event_date && (
                      <small>
                        {new Date(e.event_date).toLocaleDateString(
                          tamil ? "ta-IN" : "en-GB",
                          { day: "numeric", month: "long", timeZone: "UTC" },
                        )}{" "}
                        {e.start_time && " · " + e.start_time}
                      </small>
                    )}
                    {events.length ? e.title : couple}
                  </legend>
                  <Choice
                    name={"event-" + e.id}
                    options={[
                      ["yes", t("I’ll be there", "வருகிறேன்")],
                      ["no", t("Can’t make it", "வர இயலாது")],
                    ]}
                    change={(answer) =>
                      setAnswers((old) => ({ ...old, [e.id]: answer }))
                    }
                  />
                </fieldset>
              ))}
            </fieldset>
            <fieldset
              className="reply-fields"
              hidden={!details}
              disabled={!details || state === "sending"}
            >
              <button
                type="button"
                className="edit-reply"
                onClick={() => showDetails(false)}
              >
                <ArrowLeft size={16} />
                {t("Change reply", "பதிலை மாற்றவும்")}
              </button>
              <div className="recap">
                {declining
                  ? t("Unable to attend", "வர இயலாது")
                  : dates.map((e) => e.title).join(" · ") ||
                    t("Attending", "வருகிறேன்")}
              </div>
              <label>
                {t("Full name", "முழுப் பெயர்")}
                <input
                  name="guest_name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  pattern={".*\\S.*"}
                />
              </label>
              <label>
                {t("Phone number", "தொலைபேசி எண்")}
                <input
                  name="guest_phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  maxLength={24}
                  placeholder="+91 98765 43210"
                  onChange={(e) => {
                    const phone = e.currentTarget;
                    phone.setCustomValidity(
                      /^\+?[\d ()-]+$/.test(phone.value.trim()) &&
                        /^\d{7,15}$/.test(phone.value.replace(/\D/g, ""))
                        ? ""
                        : t(
                            "Enter a phone number with 7 to 15 digits.",
                            "7 முதல் 15 இலக்கங்கள் உள்ள எண்ணை உள்ளிடவும்.",
                          ),
                    );
                  }}
                />
              </label>
              <input
                name="website"
                hidden
                tabIndex={-1}
                autoComplete="off"
                aria-label="Leave empty"
              />
              {!declining && (
                <>
                  <div className="party">
                    <label htmlFor="people">
                      {t("People, including you", "உங்களையும் சேர்த்து எத்தனை பேர்")}
                    </label>
                    <div className="stepper">
                      <button
                        type="button"
                        aria-label={t("One fewer", "ஒருவரைக் குறைக்கவும்")}
                        disabled={+count <= 1}
                        onClick={() => setCount(String(+count - 1))}
                      >
                        <Minus size={17} />
                      </button>
                      <input
                        id="people"
                        name="guest_count"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={20}
                        required
                        value={count}
                        onChange={(e) => setCount(e.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={t("One more", "ஒருவரைச் சேர்க்கவும்")}
                        disabled={+count >= 20}
                        onClick={() => setCount(String(+count + 1))}
                      >
                        <Plus size={17} />
                      </button>
                    </div>
                  </div>
                  <fieldset>
                    <legend>{t("Food preference", "உணவு விருப்பம்")}</legend>
                    <Choice
                      name="food_preference"
                      options={[
                        ["veg", t("Veg", "சைவம்")],
                        ["non-veg", t("Non-veg", "அசைவம்")],
                      ]}
                    />
                  </fieldset>
                </>
              )}
              <label>
                {t("Message for the couple", "மணமக்களுக்கு ஒரு செய்தி")}{" "}
                <small>{t("(optional)", "(விருப்பம்)")}</small>
                <textarea rows={3} name="message" maxLength={1000} />
              </label>
            </fieldset>
            {error && <p role="alert">{error}</p>}
            <button
              className="send-reply"
              disabled={!ready || state === "sending"}
              type="submit"
            >
              {!details ? (
                <>
                  {t("Continue", "தொடரவும்")}
                  <ArrowRight size={18} />
                </>
              ) : (
                <>
                  {state === "sending"
                    ? t("Sending…", "அனுப்பப்படுகிறது…")
                    : draft.theme === "church"
                      ? t("Seal my reply", "பதிலை அனுப்பவும்")
                      : draft.theme === "divine"
                        ? t(
                            "Light a diya & send RSVP",
                            "தீபம் ஏற்றி பதிலை அனுப்பவும்",
                          )
                        : t("Send RSVP", "பதிலை அனுப்பவும்")}
                  <Send size={17} />
                </>
              )}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

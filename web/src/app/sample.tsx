"use client";

import { useEffect, useRef, useState } from "react";
import { tilt, useSwipe } from "./landing/interaction";
import { Choice, DateField } from "@/components/form-controls";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MailOpen,
  X,
} from "lucide-react";
import { blank, themes, type Draft } from "@/lib/invitation";
import "./dashboard/builder/invitation.css";

const Preview = dynamic(() => import("./dashboard/builder/preview"), {
  loading: () => (
    <p className="wc-loading" role="status">
      Opening your invitation…
    </p>
  ),
});

type Theme = Draft["theme"];
const themeKeys = Object.keys(themes) as Theme[];

function initial(value: string) {
  return Array.from(
    new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value),
  )[0]?.segment.toUpperCase();
}

export default function Sample({
  theme,
  changeTheme,
  city,
}: {
  theme: Theme;
  city: string;
  changeTheme: (theme: Theme) => void;
}) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [date, setDate] = useState("");
  const [opening, setOpening] = useState(false);
  const [visible, setVisible] = useState(false);
  const [direction, setDirection] = useState(1);
  function turn(by: number) {
    setDirection(by);
    changeTheme(
      themeKeys[
        (themeKeys.indexOf(theme) + by + themeKeys.length) % themeKeys.length
      ],
    );
  }
  const swipe = useSwipe(turn);
  const envelope = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const one = first.trim() || "Maya";
  const two = second.trim() || "Arun";
  const draft: Draft = {
    ...blank(),
    theme,
    partner_one: one,
    partner_two: two,
    city,
    event_date: date || "2028-01-22",
    sections: [{ type: "hero", enabled: true }],
  };
  useEffect(() => {
    if (!opening) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce)
      envelope.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    const delay = reduce ? 0 : 1350;
    const timer = window.setTimeout(() => {
      setVisible(true);
      dialog.current?.showModal();
      setOpening(false);
    }, delay);
    return () => clearTimeout(timer);
  }, [opening]);
  return (
    <section id="personalise" className="wc-custom">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setOpening(true);
        }}
      >
        <p className="wc-kicker">Personalised preview</p>
        <h2>
          Make it <em>yours.</em>
        </h2>
        <p>
          Enter your names and wedding date for a personalised preview. No
          sign-up needed.
        </p>
        <div className="wc-names">
          <label>
            Your name
            <input
              value={first}
              maxLength={45}
              placeholder="e.g. Maya"
              onChange={(e) => setFirst(e.target.value)}
            />
          </label>
          <label>
            Partner’s name
            <input
              value={second}
              maxLength={45}
              placeholder="e.g. Arun"
              onChange={(e) => setSecond(e.target.value)}
            />
          </label>
        </div>
        <div className="wc-names">
          <DateField label="Wedding date" value={date} onChange={setDate} />
          <Choice label="Invitation theme" value={theme} options={Object.entries(themes)}
            onChange={value => changeTheme(value as Theme)} />
        </div>
        <button className="wc-pill wc-wine" type="submit" disabled={opening}>
          <MailOpen size={18} />
          Open invitation
        </button>
      </form>
      <div {...tilt} className="wc-still" data-theme={theme}>
        <button
          type="button"
          ref={envelope}
          className="wc-envelope"
          aria-label="Open personalised invitation"
          data-opening={opening}
          onClick={() => setOpening(true)}
        >
          <span className="wc-paper" aria-hidden="true">
            <span className="wc-insert">
              {one} &amp; {two}
              {date && (
                <time dateTime={date}>
                  {new Date(date + "T00:00:00").toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </time>
              )}
            </span>
            <span className="wc-pocket" />
            <span className="wc-flap" />
            <span className="wc-seal">
              <span key={initial(one) + "-" + initial(two)}>
                {initial(one)}
                <i>&amp;</i>
                {initial(two)}
              </span>
            </span>
          </span>
        </button>
      </div>
      <dialog
        className="wc-dialog"
        aria-label="Personalised invitation preview"
        ref={dialog}
        onKeyDown={(event) => {
          if (
            (event.target as Element).closest("select,input,textarea,.cn-field,.cn-popover") ||
            event.altKey ||
            event.metaKey ||
            event.ctrlKey
          )
            return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            turn(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          // Opening a menu on pointerdown can retarget the click to the dialog.
          // Only dismiss when the pointer actually lands on the backdrop.
          const rect = event.currentTarget.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX > rect.right ||
              event.clientY < rect.top || event.clientY > rect.bottom) dialog.current?.close();
        }}
        onClose={() => setVisible(false)}
      >
        <div className="wc-dialog-body">
          <div className="wc-dialog-title">
            <span className="sr-only" role="status">
              {themes[theme]}
            </span>
            <button
              type="button"
              aria-label="Previous preview theme"
              onClick={() => turn(-1)}
            >
              <ChevronLeft />
            </button>
            <Choice label="Preview theme" hideLabel value={theme} options={Object.entries(themes)}
              onChange={value => changeTheme(value as Theme)} />
            <button
              type="button"
              aria-label="Next preview theme"
              onClick={() => turn(1)}
            >
              <ChevronRight />
            </button>
            <button
              aria-label="Close preview"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <div
            className="wc-pages"
            {...swipe}
            style={{ "--direction": direction } as React.CSSProperties}
          >
            <div className="stationery" key={theme}>
              {visible && <Preview draft={draft} photo="" />}
            </div>
          </div>
          <a href="/signup" className="wc-pill wc-wine">
            Create your invitation <ArrowUpRight size={17} />
          </a>
        </div>
      </dialog>
    </section>
  );
}

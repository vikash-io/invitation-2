"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import "./rsvp-sheet.css";

// Full-screen themes keep only the scene on the page. The RSVP form opens
// over it when a guest follows #rsvp or a scene asks for it.
export function openRsvp() {
  if (location.hash === "#rsvp") dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = "rsvp";
}
export default function RsvpSheet({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const sync = () => {
      const d = sheet.current;
      if (!d) return;
      if (location.hash === "#rsvp" && !d.open) d.showModal();
      if (location.hash !== "#rsvp" && d.open) d.close();
    };
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);
  function close() {
    sheet.current?.close();
    if (location.hash === "#rsvp")
      history.replaceState(null, "", location.pathname + location.search);
  }
  return (
    <dialog
      ref={sheet}
      className="rsvp-sheet"
      aria-label={title}
      onClose={close}
      onClick={(e) => e.target === sheet.current && close()}
    >
      <button type="button" className="rsvp-close" onClick={close} aria-label="Close">
        <X size={20} />
      </button>
      <section data-section="rsvp" id="rsvp">
        {children}
      </section>
    </dialog>
  );
}

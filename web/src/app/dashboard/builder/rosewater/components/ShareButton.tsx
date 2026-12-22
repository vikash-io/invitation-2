"use client";

import { useState } from "react";
import { useWedding } from "../lib/wedding";

/** Shares the invitation link: the phone's share sheet when there is one, WhatsApp otherwise. */
export default function ShareButton({
  preview = false,
}: {
  preview?: boolean;
}) {
  const wedding = useWedding();
  const [copied, setCopied] = useState(false);
  const text = preview
    ? [
        wedding.partnerOne + " & " + wedding.partnerTwo,
        wedding.dateLabel,
        [
          wedding.ceremonyTitle,
          wedding.church.time,
          wedding.church.name,
          wedding.church.address,
        ].join(" · "),
        wedding.church.maps,
        [
          wedding.receptionTitle,
          wedding.reception.time,
          wedding.reception.name,
          wedding.reception.address,
        ].join(" · "),
        wedding.reception.maps,
      ].join("\n")
    : `You're invited to the wedding of ${wedding.partnerOne} & ${wedding.partnerTwo} on ${wedding.dateLabel}.`;

  async function share() {
    const url = window.location.origin + window.location.pathname;
    const title = `${wedding.partnerOne} & ${wedding.partnerTwo}`;
    if (navigator.share) {
      try {
        await navigator.share(preview ? { title, text } : { title, text, url });
        return;
      } catch {
        return; // the guest closed the share sheet
      }
    }
    if (!preview)
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
        "_blank",
        "noopener",
      );
    try {
      await navigator.clipboard.writeText(preview ? text : url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      if (preview)
        window.prompt(wedding.t("Copy invitation", "அழைப்பை நகலெடுக்கவும்"), text);
    }
  }

  return (
    <button type="button" className="btn" onClick={share}>
      {copied
        ? wedding.t("Copied", "நகலெடுக்கப்பட்டது")
        : preview
          ? wedding.t("Share details", "பகிரவும்")
          : wedding.t("Share the invitation", "அழைப்பைப் பகிரவும்")}
    </button>
  );
}

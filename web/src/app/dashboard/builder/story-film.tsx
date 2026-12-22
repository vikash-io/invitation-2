"use client";

import { useEffect, useRef, useState } from "react";
import { Film } from "lucide-react";

// The book settles on its right-hand page at 4.32s. The film is shared
// across weddings. Personal details are ordinary, localised HTML.
export default function StoryFilm({
  auto,
  names,
  date,
  tamil,
}: {
  auto: boolean;
  names: string;
  date: string;
  tamil: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (auto && !location.hash && !motion.matches && window.scrollY === 0)
      setOpen(true);
    const stop = () => setOpen(false);
    window.addEventListener("hashchange", stop);
    motion.addEventListener("change", stop);
    return () => {
      window.removeEventListener("hashchange", stop);
      motion.removeEventListener("change", stop);
    };
  }, [auto]);

  useEffect(() => {
    const box = dialog.current;
    const video = film.current;
    if (!open || !box || !video) return;
    let active = true;
    box.showModal();
    const stop = () => {
      if (active) setOpen(false);
    };
    // A blocked download or autoplay policy must never block the invite.
    let timeout = window.setTimeout(stop, 4500);
    const progress = () => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(stop, 4000);
      box.toggleAttribute("data-titled", video.currentTime >= 4.23);
      box.toggleAttribute("data-ending", video.currentTime >= 5.9);
    };
    video.addEventListener("timeupdate", progress);
    video.addEventListener("ended", stop);
    video.addEventListener("error", stop);
    video.muted = true;
    video.play().catch(stop);
    return () => {
      active = false;
      window.clearTimeout(timeout);
      video.removeEventListener("timeupdate", progress);
      video.removeEventListener("ended", stop);
      video.removeEventListener("error", stop);
      video.pause();
      box.close();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="story-film-trigger"
        onClick={() => setOpen(true)}
      >
        <Film size={15} aria-hidden />
        {tamil ? "தொடக்கக் காட்சி" : "Play intro"}
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="story-film"
          aria-label={tamil ? "திருமண அழைப்பிதழ்" : "Wedding invitation film"}
          onCancel={() => setOpen(false)}
        >
          <div className="story-frame">
            <video
              ref={film}
              muted
              playsInline
              aria-hidden="true"
              disablePictureInPicture
            >
              <source
                src="/themes/storybook-opening.mp4"
                type='video/mp4; codecs="avc1.64001f"'
              />
              <source
                src="/themes/storybook-opening.webm"
                type='video/webm; codecs="vp9"'
              />
            </video>
            <div className="story-inscription">
              <small>{tamil ? "எங்கள் திருமணம்" : "The wedding of"}</small>
              <strong
                style={{
                  fontSize:
                    Math.max(
                      3.2,
                      Math.min(10.5, 133 / Math.max(1, names.length)),
                    ) + "cqw",
                }}
              >
                {names}
              </strong>
              <span>{date}</span>
            </div>
          </div>
          <button
            type="button"
            className="story-skip"
            onClick={() => setOpen(false)}
          >
            {tamil ? "தவிர்க்கவும்" : "Skip intro"} <span aria-hidden>→</span>
          </button>
        </dialog>
      )}
    </>
  );
}

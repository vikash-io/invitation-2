"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { photoStyle, type PreviewPhoto } from "@/lib/gallery";
import "./wedding-gallery.css";

export default function WeddingGallery({ photos, tamil, expandable }: {
  photos: (string | PreviewPhoto)[]; tamil: boolean; expandable: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const count = photos.length;
  if (!count) return null;
  const current = Math.min(index, count - 1);
  const selected = photos[current];
  const title = tamil ? "புகைப்படங்கள்" : "Gallery";
  const photo = tamil ? "திருமணப் படம்" : "Wedding photo";
  const previous = tamil ? "முந்தைய படம்" : "Previous photo";
  const next = tamil ? "அடுத்த படம்" : "Next photo";

  function go(to: number) {
    const i = (to + count) % count;
    const strip = track.current;
    if (strip) strip.scrollLeft = i * strip.clientWidth;
    setIndex(i);
  }
  function keys(e: KeyboardEvent) {
    if (count < 2 || e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case "ArrowLeft": go(current - 1); break;
      case "ArrowRight": go(current + 1); break;
      case "Home": go(0); break;
      case "End": go(count - 1); break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
  }
  const navigation = count > 1 && <>
    <button type="button" aria-label={previous} onClick={() => go(current - 1)}><ChevronLeft size={18} /></button>
    <span aria-live="polite" aria-atomic="true">{current + 1} / {count}</span>
    <button type="button" aria-label={next} onClick={() => go(current + 1)}><ChevronRight size={18} /></button>
  </>;

  return <div className="cn-gallery" role="region" aria-label={title} onKeyDown={keys}>
    <div className="cn-photo-track" ref={track} tabIndex={count > 1 ? 0 : undefined}
      aria-label={title} role="group" onScroll={({ currentTarget: el }) => {
        if (el.clientWidth) setIndex(Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth))));
      }}>
      {photos.map((item, i) => {
        const src = typeof item === "string" ? item : item.src;
        const image = <img loading="lazy" draggable={false} src={src} alt={photo + " " + (i + 1)}
          data-frame={typeof item === "string" ? "original" : item.frame}
          style={typeof item === "string" ? undefined : photoStyle(item)} />;
        return <div className="cn-photo-slide" key={src} aria-hidden={i !== current}>
          {expandable ? <button className="cn-photo-expand" type="button" aria-haspopup="dialog"
            tabIndex={i === current ? 0 : -1} aria-label={(tamil ? "பெரிதாக்கு" : "Enlarge") + " · " + photo + " " + (i + 1)}
            onClick={() => { go(i); viewer.current?.showModal(); }}>
            {image}<Expand size={19} aria-hidden="true" />
          </button> : image}
        </div>;
      })}
    </div>
    {navigation && <div className="cn-photo-nav">{navigation}</div>}
    {expandable && <dialog ref={viewer} className="story-viewer" aria-label={title}
      onClick={e => { if (e.target === e.currentTarget) viewer.current?.close(); }}>
      <img loading="lazy" src={typeof selected === "string" ? selected : selected.src} alt={photo + " " + (current + 1)} />
      <div>{navigation}<button type="button" aria-label={tamil ? "மூடு" : "Close gallery"}
        onClick={() => viewer.current?.close()}><X /></button></div>
    </dialog>}
  </div>;
}

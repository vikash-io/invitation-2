"use client";

import { useCallback, useRef, useState, type TouchEvent } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Expand,
  Pause,
  Play,
  X,
} from "lucide-react";
import { useWedding } from "../lib/wedding";
import { useSlideshow } from "../lib/useSlideshow";
import interior from "./interior.webp";
import s from "./album.module.css";

export function Album({ couple, family }: { couple: string; family: string }) {
  const { t, partnerOne, partnerTwo } = useWedding();
  const photos = [
    { src: couple, title: partnerOne + " with " + partnerTwo },
    { src: family, title: t("Family portrait", "குடும்பப் படம்") },
    {
      src: interior.src,
      title: t("The wedding aisle", "திருமணப் பாதை"),
    },
  ];
  const [index, setIndex] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const start = useRef<React.Touch | null>(null);
  const swiped = useRef(false);
  const count = photos.length;
  const advance = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const { album, playing, setPlaying, rotating, setEnlarged, setTouching } =
    useSlideshow(true, index, advance);
  function move(delta: number) {
    setPlaying(false);
    setIndex((i) => (i + delta + count) % count);
  }
  const touch = {
    onTouchStart(e: TouchEvent) {
      swiped.current = false;
      setTouching(true);
      start.current = e.touches.length === 1 ? e.touches[0] : null;
    },
    onTouchEnd(e: TouchEvent) {
      setTouching(false);
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.clientX;
      const dy = e.changedTouches[0].clientY - start.current.clientY;
      start.current = null;
      if (Math.abs(dx) > Math.max(36, Math.abs(dy) * 1.2)) {
        swiped.current = true;
        move(dx < 0 ? 1 : -1);
      }
    },
    onTouchCancel() {
      start.current = null;
      setTouching(false);
    },
  };
  const prev = t("Previous photo", "முந்தைய படம்");
  const next = t("Next photo", "அடுத்த படம்");
  const current = photos[index];
  const controls = (
    <div className={s.controls}>
      <button aria-label={prev} onClick={() => move(-1)}>
        <ChevronLeft />
      </button>
      <span>
        0{index + 1} <i>/</i> 0{count}
      </span>
      <button aria-label={next} onClick={() => move(1)}>
        <ChevronRight />
      </button>
    </div>
  );
  return (
    <section
      id="album"
      data-section="gallery"
      className={s.album}
      ref={album}
      aria-roledescription={t("carousel", "படத் தொடர்")}
      aria-labelledby="album-title"
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <h2 id="album-title">
        <span>{t("Photographic", "புகைப்படங்களில்")}</span>
        {t("Holy Matrimony", "பரிசுத்த விவாகம்")}
      </h2>
      <div
        className={s.stage}
        onPointerDown={() => {
          swiped.current = false;
        }}
        data-wide={current.src !== couple || undefined}
        {...touch}
      >
        {photos.map(({ src, title }, i) => {
          const offset = ((i - index + count + 1) % count) - 1;
          return (
            <button
              key={src}
              className={s.print}
              data-offset={offset}
              data-wide={src !== couple || undefined}
              aria-label={
                offset
                  ? (offset < 0 ? prev : next) + " · " + title
                  : t("Enlarge photo", "பெரிதாக்கு") + " · " + title
              }
              onClick={(e) => {
                if (e.detail && swiped.current) return;
                if (offset) return move(offset);
                setEnlarged(true);
                viewer.current?.showModal();
              }}
            >
              <img loading="lazy" src={src} alt={title} draggable={false} />
              {!offset && (
                <span>
                  <Expand size={17} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className={s.caption}>
        <p aria-live={rotating ? "off" : "polite"}>{current.title}</p>
        <button
          onClick={() => setPlaying(!playing)}
          aria-label={
            playing
              ? t("Pause slideshow", "படங்களை நிறுத்து")
              : t("Play slideshow", "படங்களை இயக்கு")
          }
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
        </button>
      </div>
      {controls}
      <a href="#ceremony" className={s.details}>
        {t("Ceremony details", "திருமண விவரங்கள்")} <ChevronDown size={15} />
      </a>
      <dialog
        className={s.zoom}
        ref={viewer}
        aria-label={current.title}
        onClose={() => setEnlarged(false)}
        onClick={(e) => {
          if (e.target === viewer.current) viewer.current.close();
        }}
      >
        <button
          className={s.close}
          aria-label={t("Close", "மூடு")}
          onClick={() => viewer.current?.close()}
        >
          <X />
        </button>
        <img
          {...touch}
          src={current.src}
          alt={current.title}
          draggable={false}
        />
        {controls}
      </dialog>
    </section>
  );
}

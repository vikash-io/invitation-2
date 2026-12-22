import { useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { GildedCross } from "./Envelope";
import s from "./album.module.css";

type Props = {
  couple: string;
  family: string;
  tamil: boolean;
  verse: string;
  citation: string;
  children: ReactNode;
};

export function Album({
  couple,
  family,
  tamil,
  verse,
  citation,
  children,
}: Props) {
  const [turned, setTurned] = useState(false);
  const zoom = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const t = (en: string, ta: string) => (tamil ? ta : en);
  const captions = [t("The couple", "மணமக்கள்"), t("Family portrait", "குடும்பம்")];
  const turn = turned
    ? t("The couple", "மணமக்கள்")
    : t("Family portrait", "குடும்பம்");
  const caption = captions[+turned];
  return (
    <div className={s.album} data-turned={turned}>
      <div className={s.binding}>
        <div className={s.scripture} aria-hidden={!turned}>
          <GildedCross />
          <blockquote>
            “{verse}”<cite>{citation}</cite>
          </blockquote>
        </div>
        <div className={s.intro} inert={turned}>
          {children}
        </div>
        <button
          className={s.leaf}
          aria-label={turn}
          onClick={() => setTurned(!turned)}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (
              !drag.current ||
              !e.currentTarget.hasPointerCapture(e.pointerId)
            )
              return;
            const { x, y } = drag.current;
            if (
              Math.abs(e.clientX - x) > 40 &&
              Math.abs(e.clientX - x) > Math.abs(e.clientY - y) * 1.4
            ) {
              drag.current = null;
              setTurned((v) => !v);
            }
          }}
          onClickCapture={(e) => {
            if (e.detail > 0 && drag.current === null) e.stopPropagation();
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          {[couple, family].map((src, i) => (
            <span key={src} className={s.print} aria-hidden={turned !== !!i}>
              <img src={src} alt={captions[i]} draggable={false} />
              <span>{captions[i]}</span>
            </span>
          ))}
        </button>
      </div>
      <div className={s.tools}>
        <button onClick={() => setTurned(!turned)}>
          {turned && <ChevronLeft size={18} />} {turn}{" "}
          {!turned && <ChevronRight size={18} />}
        </button>
        <i aria-hidden />
        <button onClick={() => zoom.current?.showModal()}>
          <Expand size={15} />
          {t("Enlarge photo", "பெரிதாக்கு")}
        </button>
      </div>
      <dialog
        ref={zoom}
        className={s.zoom}
        aria-label={caption}
        onClick={() => zoom.current?.close()}
      >
        <img src={turned ? family : couple} alt={caption} />
        <button aria-label={t("Close", "மூடு")}>
          <X />
        </button>
      </dialog>
    </div>
  );
}

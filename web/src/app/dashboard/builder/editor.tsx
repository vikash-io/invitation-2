"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  Eye,
  EyeOff,
  LockKeyhole,
  Monitor,
  Smartphone,
  CalendarDays,
  Check,
  Save,
  ArrowRight,
} from "lucide-react";
import {
  isExpired,
  labels,
  themes,
  type Draft,
  type Kind,
} from "@/lib/invitation";
import { artwork } from "@/lib/invitation";
import { Details, Expiry, SectionFields } from "./fields";
import { useDraft } from "./use-draft";
import { arrangeGallery } from "@/lib/gallery";
import GalleryEditor from "./gallery-editor";
import Share from "./share";
import Preview from "./preview";
import Landscape from "./landscape";
import "@fontsource-variable/cormorant-garamond/index.css";
import "./builder.css";
import "./invitation.css";

export default function Editor({
  initial,
  owner,
  cover,
  published = false,
  gallery = [],
}: {
  initial: Draft;
  owner: string;
  cover: string;
  published?: boolean;
  gallery?: string[];
}) {
  const [open, setOpen] = useState<Kind | "expiry" | null>("hero");
  const [tab, setTab] = useState(false);
  const [phone, setPhone] = useState(false);
  const {
    needsLogin,
    publication,
    images,
    hydrated,
    d,
    dirty,
    pending,
    error,
    photo,
    upload,
    edit,
    save,
    auto,
    toggle,
    notice,
    conflict,
    discard,
  } = useDraft(initial, cover, owner, (section) => {
    setTab(false);
    setOpen(section);
  });
  const live = publication ?? published;
  const files = images ?? gallery;
  const photos = arrangeGallery(files, d.photoLayout);
  const preview = photos.map(({ file, frame, x, y }) => ({
    src: `/api/drafts/${d.id}/cover?gallery=${files.indexOf(file)}&v=${encodeURIComponent(file)}`,
    frame,
    x,
    y,
  }));
  const create = !d.id;
  function move(i: number, by: number) {
    const sections = [...d.sections];
    const [s] = sections.splice(i, 1);
    sections.splice(i + by, 0, s);
    edit({ sections });
  }
  const paper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      !open ||
      open === "expiry" ||
      !paper.current ||
      window.innerWidth <= 820
    )
      return;
    const viewport = paper.current;
    const target = viewport.querySelector('[data-section="' + open + '"]');
    if (target)
      viewport.scrollTop +=
        target.getBoundingClientRect().top -
        viewport.getBoundingClientRect().top;
  }, [open, d.sections, d.theme]);
  const expiry = d.expires_at || "Never expires";
  const expired = isExpired(d.expires_at);
  return (
    <main className="builder">
      {!hydrated && <p role="status">Opening your invitation…</p>}
      <form
        hidden={!hydrated}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void save();
        }}
        noValidate
      >
        <div className="bar">
          <div className="row">
            <a href="/dashboard" aria-label="Back to weddings">
              <ArrowLeft size={19} />
            </a>
            <h1>{create ? "Create wedding" : "Invitation builder"}</h1>
            <span className="badge">
              <LockKeyhole size={12} />
              {live ? "Published" : "Draft"}
            </span>
          </div>
          <div className="row">
            {!create && (
              <label className="auto-toggle">
                <input type="checkbox" checked={auto} onChange={toggle} />{" "}
                Autosave
              </label>
            )}
            <span role="status" className="status">
              {notice}
            </span>
            {!create && (
              <button
                aria-label={live ? "Save changes" : "Save draft"}
                className="primary"
                disabled={pending || !dirty || conflict}
              >
                <Save size={16} />
                {pending
                  ? "Saving…"
                  : dirty
                    ? live
                      ? "Save changes"
                      : "Save draft"
                    : "Saved"}
              </button>
            )}
          </div>
          {needsLogin && <a href="/login" target="_blank" rel="noopener noreferrer">Sign in again (opens a new tab)</a>}
          {error && (
            <p className="warn" role="alert">
              {error}
              {conflict && (
                <button
                  type="button"
                  className="underline font-semibold"
                  onClick={discard}
                >
                  Discard local edits and load saved version
                </button>
              )}
            </p>
          )}
        </div>
        <div className="tabs">
          {["Edit", "Preview"].map((t, i) => (
            <button
              type="button"
              key={t}
              aria-pressed={tab === !!i}
              onClick={() => setTab(!!i)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className={"workspace " + (tab ? "show-preview" : "")}>
          <fieldset disabled={create && pending} className="controls">
            {create ? (
              <div className="panel setup">
                <p className="eyebrow">Wedding details</p>
                <h2>Start your invitation</h2>
                <Details d={d} edit={edit} />
                <p className="hint">
                  Only you can see your draft. You can change these details
                  later.
                </p>
                <button className="primary">
                  {pending ? "Creating…" : "Create wedding"}
                  <ArrowRight size={17} />
                </button>
              </div>
            ) : (
              <>
                <Share
                  live={live}
                  slug={d.slug}
                  disabled={pending || dirty || conflict}
                  expired={expired}
                  save={() => save(false, live ? "unpublish" : "publish")}
                />
                <div className="panel palette">
                  <strong>Theme</strong>
                  <div className="row">
                    {(Object.keys(themes) as Draft["theme"][]).map((key) => {
                      const art = artwork(key);
                      return (
                        <button
                          type="button"
                          key={key}
                          aria-pressed={d.theme === key}
                          className={key}
                          onClick={() => {
                            edit({ theme: key });
                            if (
                              d.sections.some(
                                (s) => s.type === "hero" && s.enabled,
                              )
                            )
                              setOpen("hero");
                          }}
                        >
                          <span
                            className="art-swatch"
                            aria-hidden="true"
                            style={
                              art
                                ? { backgroundImage: "url(" + art + ")" }
                                : undefined
                            }
                          >
                            {!art && <Landscape theme={key} />}
                            {d.theme === key && <Check size={14} />}
                          </span>
                          {themes[key]}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="panel">
                  <button
                    className="expiry"
                    type="button"
                    aria-expanded={open === "expiry"}
                    onClick={() => setOpen(open === "expiry" ? null : "expiry")}
                  >
                    <CalendarDays size={17} />
                    Link expiry{" "}
                    <span>{expired ? "Expired · extend" : expiry}</span>
                    <ChevronDown size={15} />
                  </button>
                  {open === "expiry" && (
                    <div className="fields">
                      <Expiry d={d} edit={edit} />
                    </div>
                  )}
                </div>
                <h2 className="sections-title">Sections</h2>
                {d.sections.map(({ type, enabled }, i) => (
                  <div key={type} className="panel">
                    <div className="section-head">
                      <button
                        className="section-title"
                        type="button"
                        aria-expanded={open === type}
                        onClick={() => setOpen(open === type ? null : type)}
                      >
                        <ChevronDown size={16} />
                        {labels[type]}
                      </button>
                      <button
                        type="button"
                        aria-label={"Move " + labels[type] + " up"}
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={"Move " + labels[type] + " down"}
                        disabled={i === d.sections.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={
                          (enabled ? "Hide " : "Show ") + labels[type]
                        }
                        aria-pressed={enabled}
                        onClick={() =>
                          edit({
                            sections: d.sections.map((s) =>
                              s.type === type ? { ...s, enabled: !enabled } : s,
                            ),
                          })
                        }
                      >
                        {enabled ? <Eye size={17} /> : <EyeOff size={17} />}
                      </button>
                    </div>
                    {open === type && (
                      <div className="fields">
                        {!enabled && (
                          <p className="hint">Hidden from the invitation</p>
                        )}
                        {type === "gallery" ? (
                          <GalleryEditor
                            photos={photos}
                            preview={preview}
                            busy={pending}
                            locked={dirty || conflict}
                            change={(photoLayout) => edit({ photoLayout })}
                            add={(file) => save(false, "gallery", file)}
                            remove={(file) =>
                              save(false, "remove", undefined, file)
                            }
                          />
                        ) : (
                          <SectionFields
                            kind={type}
                            d={d}
                            edit={edit}
                            photo={photo}
                            upload={upload}
                          />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </fieldset>
          <div className="stage">
            <div className="row preview-bar">
              <span>Live preview</span>
              <div className="row">
                <button
                  type="button"
                  aria-label="Desktop preview"
                  aria-pressed={!phone}
                  onClick={() => setPhone(false)}
                >
                  <Monitor size={17} />
                </button>
                <button
                  type="button"
                  aria-label="Phone preview"
                  aria-pressed={phone}
                  onClick={() => setPhone(true)}
                >
                  <Smartphone size={17} />
                </button>
              </div>
            </div>
            <div ref={paper} className={"paper " + (phone ? "narrow" : "")}>
              <Preview gallery={preview} draft={d} photo={photo} />
            </div>
          </div>
        </div>
      </form>
    </main>
  );
}

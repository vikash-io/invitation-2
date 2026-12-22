import { Choice } from "@/components/form-controls";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Crop,
  GripVertical,
  ImagePlus,
  Trash2,
} from "lucide-react";
import {
  frames,
  photoStyle,
  type Framing,
  type GalleryPhoto,
  type PreviewPhoto,
} from "@/lib/gallery";
import "./gallery-editor.css";

type Props = {
  photos: GalleryPhoto[];
  preview: PreviewPhoto[];
  busy: boolean;
  locked: boolean;
  change: (photos: GalleryPhoto[]) => void;
  add: (file: File) => void;
  remove: (file: string) => void;
};

export default function GalleryEditor({
  photos,
  preview,
  busy,
  locked,
  change,
  add,
  remove,
}: Props) {
  const [editing, setEditing] = useState("");
  const [dragging, setDragging] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const full = photos.length >= 10;
  const disabled = locked || busy || full;

  function upload(files: FileList | null) {
    if (disabled || !files?.length) return;
    if (files.length !== 1) return setError("Add one photo at a time.");
    const file = files[0];
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5242880
    )
      return setError("Choose a JPEG, PNG or WebP up to 5 MB.");
    setError("");
    add(file);
  }

  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= photos.length || from === to) return;
    const next = [...photos];
    next.splice(to, 0, ...next.splice(from, 1));
    change(next);
    setAnnouncement(`Photo ${from + 1} moved to position ${to + 1}.`);
  }

  function adjust(index: number, patch: Partial<Framing>) {
    change(
      photos.map((photo, i) => (i === index ? { ...photo, ...patch } : photo)),
    );
  }

  return (
    <div className="photo-editor">
      <label
        className="upload photo-drop"
        data-over={target === "upload"}
        aria-disabled={disabled}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && e.dataTransfer.types.includes("Files"))
            setTarget("upload");
        }}
        onDragLeave={() => setTarget("")}
        onDrop={(e) => {
          e.preventDefault();
          setTarget("");
          upload(e.dataTransfer.files);
        }}
      >
        <ImagePlus size={22} aria-hidden />
        {full ? "Gallery full" : "Add a photo"}
        <span>{photos.length} / 10</span>
        <input
          type="file"
          className="sr-only"
          aria-label="Add gallery photo"
          disabled={disabled}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <p className="hint">
        {busy
          ? "Saving…"
          : locked
            ? "Save your edits before adding or removing photos."
            : full
              ? "Remove a photo to add another."
              : "Choose or drop one JPEG, PNG or WebP up to 5 MB."}
      </p>
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
      {photos.length > 1 && (
        <p className="hint">Drag photos or use the arrows to reorder.</p>
      )}
      <span className="sr-only" role="status">
        {announcement}
      </span>
      {photos.map((photo, i) => {
        const open = editing === photo.file;
        return (
          <div
            key={photo.file}
            className="photo-card"
            data-over={target === photo.file}
            onDragOver={(e) => {
              if (!dragging) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setTarget(photo.file);
            }}
            onDragLeave={() => setTarget("")}
            onDrop={(e) => {
              e.preventDefault();
              move(
                photos.findIndex((p) => p.file === dragging),
                i,
              );
              setDragging("");
              setTarget("");
            }}
          >
            <div
              className="photo-grip"
              draggable={photos.length > 1}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", String(i + 1));
                e.dataTransfer.effectAllowed = "move";
                setDragging(photo.file);
              }}
              onDragEnd={() => {
                setDragging("");
                setTarget("");
              }}
            >
              {photos.length > 1 && <GripVertical size={18} aria-hidden />}
              <img
                src={preview[i].src}
                alt={"Gallery photo " + (i + 1)}
                data-frame={photo.frame}
                draggable={false}
                style={photoStyle(photo)}
              />
            </div>
            <div className="photo-tools">
              <strong>{i + 1}</strong>
              <button
                type="button"
                aria-label={`Move photo ${i + 1} up`}
                disabled={!i}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp size={17} />
              </button>
              <button
                type="button"
                aria-label={`Move photo ${i + 1} down`}
                disabled={i === photos.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown size={17} />
              </button>
              <button
                type="button"
                aria-label={`Frame photo ${i + 1}`}
                aria-expanded={open}
                onClick={() => setEditing(open ? "" : photo.file)}
              >
                <Crop size={16} />
                Frame
              </button>
              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                disabled={locked || busy}
                onClick={() => remove(photo.file)}
              >
                <Trash2 size={16} />
              </button>
            </div>
            {open && (
              <div className="photo-frame">
                <Choice label="Photo frame" value={photo.frame} options={Object.entries(frames)}
                  onChange={frame => adjust(i, { frame: frame as Framing["frame"], x: 50, y: 50 })} />
                {photo.frame !== "original" && (
                  <>
                    {(["x", "y"] as const).map((axis) => (
                      <label key={axis}>
                        {axis === "x" ? "Horizontal" : "Vertical"} position
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={photo[axis]}
                          onChange={(e) =>
                            adjust(i, { [axis]: e.target.valueAsNumber })
                          }
                        />
                      </label>
                    ))}
                    <button
                      className="minor"
                      type="button"
                      onClick={() =>
                        adjust(i, { frame: "original", x: 50, y: 50 })
                      }
                    >
                      Show full photo
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

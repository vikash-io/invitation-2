import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type Draft, type Kind, mapLinkError } from "@/lib/invitation";

function validate(d: Draft): [Kind, string] | null {
  if (
    !d.partner_one.trim() ||
    !d.partner_two.trim() ||
    !d.city.trim() ||
    !d.event_date
  )
    return ["hero", "Enter both names, a date and city."];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug))
    return ["hero", "Use a slug like anya-weds-joel."];
  const mapError = mapLinkError(d.map);
  if (mapError) return ["venue", mapError];
  if (
    d.events.some(
      (v) =>
        !v.title.trim() || !v.venue.trim() || !v.start_time || !v.event_date,
    )
  )
    return ["events", "Complete each event or remove unfinished ones."];
  if (d.faq.some((v) => !v.question.trim() || !v.answer.trim()))
    return ["faq", "Complete each question and answer or remove it."];
  return null;
}

// A File is a replacement, null removes the cover, undefined leaves it alone.
type Changes = { draft: Draft; cover?: File | null };
type Saved = {
  id: string;
  revision: number;
  ids: string[];
  cover: string;
  gallery: string[];
};
const conflictMessage =
  "A newer version exists. Your local edits are shown here. Copy anything you want to keep before loading the saved version.";

// A save may finish after the user has edited, removed or inserted events.
// Attach server IDs only to the rows that were in that request.
function acknowledge(current: Changes, sent: Changes, result: Saved): Changes {
  const ids = new Map(
    sent.draft.events.map((event, i) => [
      event.clientKey || event.id,
      result.ids[i],
    ]),
  );
  return {
    draft: {
      ...current.draft,
      id: result.id,
      revision: result.revision,
      photoLayout: current.draft.photoLayout?.filter((photo) =>
        result.gallery.includes(photo.file),
      ),
      events: current.draft.events.map((event) => ({
        ...event,
        id: ids.get(event.clientKey || event.id) ?? event.id,
      })),
    },
    cover: current.cover === sent.cover ? undefined : current.cover,
  };
}

function restorePhoto(data: string) {
  const [header, encoded] = data.split(",");
  if (!/^data:image\/(png|jpeg|webp);base64$/.test(header))
    throw new Error("Invalid cached image");
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  return new File([bytes], "cover", { type: header.slice(5, -7) });
}

// Reload can interrupt the response after the server has committed the edit.
// Match editable values only. New event IDs and revisions come from the server.
function sameContent(a: Draft, b: Draft) {
  const comparable = (d: Draft) =>
    JSON.stringify(d, (key, value) => {
      if (key === "id" || key === "clientKey" || key === "revision")
        return undefined;
      if (value && typeof value === "object" && !Array.isArray(value))
        return Object.fromEntries(
          Object.entries(value).sort(([x], [y]) => x.localeCompare(y)),
        );
      return value;
    });
  return comparable(a) === comparable(b);
}

export function useDraft(
  initial: Draft,
  originalCover: string,
  owner: string,
  focus: (kind: Kind) => void,
) {
  const [hydrated, setHydrated] = useState(false);
  const [current, setCurrent] = useState<Changes>({ draft: initial });
  const { draft: d, cover } = current;
  const [stored, setStored] = useState(originalCover);
  const [local, setLocal] = useState("");
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [auto, setAuto] = useState(true);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [recoverable, setRecoverable] = useState(true);
  const [offline, setOffline] = useState(false);
  const [retry, setRetry] = useState(0);
  const key = "wed:builder:" + owner + ":" + (d.id || "new");
  const preference = "wed:autosave:" + owner;
  const active = useRef(false);
  const latest = useRef(current);
  const restored = useRef(false);
  const issue = validate(d);
  const [publication, setPublication] = useState<boolean>();
  const [images, setImages] = useState<string[]>();
  const unconfirmed = useRef<{ sent: Changes; body: FormData } | null>(null);
  const photo =
    local ||
    (stored && cover !== null
      ? "/api/drafts/" + d.id + "/cover?v=" + encodeURIComponent(stored)
      : "");

  useLayoutEffect(() => {
    if (restored.current) return;
    restored.current = true;
    setHydrated(true);
    try {
      setAuto(sessionStorage.getItem(preference) !== "off");
      const cache = sessionStorage.getItem(key);
      if (!cache) return;
      const { draft, remove, hasPhoto } = JSON.parse(cache);
      if (
        draft.id !== initial.id ||
        !Array.isArray(draft.sections) ||
        !Array.isArray(draft.events) ||
        !Array.isArray(draft.faq)
      )
        return;
      if (
        draft.revision !== initial.revision &&
        !hasPhoto &&
        (!remove || !originalCover) &&
        sameContent(initial, draft)
      ) {
        sessionStorage.removeItem(key);
        sessionStorage.removeItem(key + ":cover");
        return;
      }
      const image = hasPhoto && sessionStorage.getItem(key + ":cover");
      const restoredDraft = {
        draft,
        cover: image ? restorePhoto(image) : remove ? null : undefined,
      };
      latest.current = restoredDraft;
      setCurrent(restoredDraft);
      setDirty(true);
      const incomplete = validate(draft);
      if (incomplete) focus(incomplete[0]);
      if (draft.revision !== initial.revision) {
        setConflict(true);
        setError(conflictMessage);
      } else if (hasPhoto && !image)
        setError("Select the cover photo again to finish saving.");
    } catch {
      setRecoverable(false);
    }
  }, [key, preference, initial, focus, originalCover]);

  // Keep unfinished fields in this tab even before the server accepts them.
  // Cache a photo separately so typing doesn't serialize megabytes per key.
  const cachedFile = useRef<File | undefined>(undefined);
  useLayoutEffect(() => {
    if (!dirty) return;
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ draft: d, remove: cover === null, hasPhoto: !!cover }),
      );
    } catch {
      setRecoverable(false);
    }
  }, [d, cover, dirty, key]);
  useLayoutEffect(() => {
    if (!dirty) return;
    try {
      if (cover && cachedFile.current === cover) return;
      sessionStorage.removeItem(key + ":cover");
      cachedFile.current = undefined;
      setRecoverable(!cover);
      if (!cover) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          sessionStorage.setItem(key + ":cover", String(reader.result));
          cachedFile.current = cover;
          setRecoverable(true);
        } catch {
          setRecoverable(false);
        }
      };
      reader.readAsDataURL(cover);
      return () => reader.abort();
    } catch {
      setRecoverable(false);
    }
  }, [cover, dirty, key]);

  useEffect(() => {
    if (!cover) {
      setLocal("");
      return;
    }
    const url = URL.createObjectURL(cover);
    setLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  useEffect(() => {
    if (!dirty || recoverable) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, recoverable]);

  useEffect(() => {
    function online() {
      setOffline(false);
      setRetry(0);
    }
    function offline() {
      setOffline(true);
    }
    if (!navigator.onLine) offline();
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, []);

  function toggle() {
    setAuto(!auto);
    try {
      sessionStorage.setItem(preference, auto ? "off" : "on");
    } catch {
      /* In-memory preference still works. */
    }
  }
  function clear() {
    try {
      sessionStorage.removeItem(key);
      sessionStorage.removeItem(key + ":cover");
    } catch {
      /* Storage may be unavailable in private browsing. */
    }
  }
  function discard() {
    if (
      window.confirm(
        "Discard your unsaved edits and load the latest saved version?",
      )
    ) {
      clear();
      location.reload();
    }
  }
  function edit(change: Partial<Draft>, replacement?: File | null) {
    const previous = latest.current;
    const next = {
      draft: { ...previous.draft, ...change },
      cover: replacement === undefined ? previous.cover : replacement,
    };
    latest.current = next;
    setCurrent(next);
    setDirty(true);
    setRetry(0);
    if (!conflict) setError("");
  }
  function upload(f: File | null) {
    if (
      f &&
      (f.size > 5242880 ||
        !["image/png", "image/webp", "image/jpeg"].includes(f.type))
    ) {
      setError("Choose a JPEG, WebP or PNG up to 5 MB.");
      return;
    }
    edit({}, f);
  }

  async function save(
    background = false,
    action = "",
    file?: File,
    remove = "",
  ) {
    if (active.current || conflict) return;
    if (issue) {
      if (!background) {
        focus(issue[0]);
        setError(issue[1]);
      }
      return;
    }
    const sent = unconfirmed.current?.sent ?? latest.current;
    active.current = true;
    setPending(true);
    setError("");
    try {
      const body = unconfirmed.current?.body ?? new FormData();
      if (!unconfirmed.current) {
        body.set(
          "requestId",
          Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
        );
        body.set("action", action);
        body.set("editingAccount", owner);
        if (file) body.set("cover", file);
        if (remove) body.set("deletePhoto", remove);
        const draft = remove && sent.draft.photoLayout
          ? {
              ...sent.draft,
              photoLayout: sent.draft.photoLayout.filter((p) => p.file !== remove),
            }
          : sent.draft;
        body.set("draft", JSON.stringify(draft));
        if (sent.cover) body.set("cover", sent.cover);
        if (sent.cover === null) body.set("removeCover", "true");
        unconfirmed.current = { sent, body };
      }
      const res = await fetch("/api/drafts", {
        method: "POST",
        body,
        signal: AbortSignal.timeout(30000),
      });
      if (res.status < 500 && !res.ok) unconfirmed.current = null;
      if (res.status === 401) {
        setNeedsLogin(true);
        setError("Sign in with the same account in another tab, then return here and retry.");
        return;
      }
      setNeedsLogin(false);
      if (res.status === 413) {
        setError("Choose an image up to 5 MB.");
        return;
      }
      if (res.status === 409) {
        setConflict(true);
        setError(conflictMessage);
        return;
      }
      if (res.status >= 500) throw new Error("Service unavailable");
      const result = await res.json();
      if (!res.ok) {
        if (sent !== latest.current) return;
        if (res.status === 422 && !background) focus("hero");
        setError(result.error || "Could not save your draft.");
        return;
      }
      unconfirmed.current = null;
      setPublication(result.published);
      setImages(result.gallery);
      const clean = latest.current === sent;
      const next = acknowledge(latest.current, sent, result);
      latest.current = next;
      setCurrent(next);
      setStored(result.cover);
      setDirty(!clean);
      setRetry(0);
      if (clean) clear();
      if (!sent.draft.id) {
        window.history.replaceState(
          null,
          "",
          "/dashboard/builder/" + result.id,
        );
        window.scrollTo(0, 0);
      }
    } catch {
      if (auto && d.id && retry < 3) setRetry((n) => n + 1);
      else
        setError(
          "Save could not be confirmed. Check your connection and retry.",
        );
    } finally {
      active.current = false;
      setPending(false);
    }
  }

  const autosave = useEffectEvent(() => void save(true));
  const ready =
    !!d.id &&
    auto &&
    dirty &&
    !pending &&
    !needsLogin &&
    !error &&
    !issue &&
    !conflict &&
    !offline;
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(autosave, retry ? 1000 * 2 ** retry : 850);
    return () => window.clearTimeout(timer);
  }, [ready, current, retry]);

  const notice = pending
    ? "Saving…"
    : !dirty
      ? d.id
        ? "Saved"
        : ""
      : !recoverable
        ? "Wait before reloading"
        : offline
          ? "Offline · kept in tab"
          : error
            ? "Unsaved changes"
            : retry
              ? "Retrying…"
              : issue || !auto || !d.id
                ? "Kept in this tab"
                : "Autosave pending";
  return {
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
  };
}

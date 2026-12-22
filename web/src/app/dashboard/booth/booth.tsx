"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, QrCode, RefreshCcw } from "lucide-react";
import QRCode from "qrcode";
import { capture, frame, loadModel, palace } from "./portrait";

import { automatic, facesIn, guidance, height, loadFaces, loadPose, shouldersIn, width } from "./framing";
import { useDrag } from "./adjust";

type Shot = {
  source: HTMLCanvasElement;
  faces: ReturnType<typeof facesIn>;
  royal?: ReturnType<typeof palace>;
};

// demo: the public landing-page booth. Photos stay on the device and no
// QR link is created, since that needs a signed-in couple.
export default function Booth({ demo = false }: { demo?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const art = useRef<HTMLImageElement>(null);
  const model = useRef<ReturnType<typeof loadModel> | null>(null);
  const generation = useRef(0);
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const detector = useRef<ReturnType<typeof loadFaces> | null>(null);
  const pose = useRef<ReturnType<typeof loadPose> | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const [photo, setPhoto] = useState<Shot | null>(null);
  const [hint, setHint] = useState("");
  const [positions, setPositions] = useState({ palace: automatic, frame: automatic });
  const [theme, setTheme] = useState<"palace" | "frame">("palace");
  const [delivery, setDelivery] = useState({ qr: "", url: "" });
  const position = positions[theme];
  const drag = useDrag(!!photo && !busy && !delivery.qr, update =>
    setPositions(old => ({ ...old, [theme]: update(old[theme]) })));

  useLayoutEffect(() => {
    if (!photo || !preview.current) return;
    const context = preview.current.getContext("2d")!;
    if (theme === "palace" && photo.royal) {
      try {
        photo.royal.draw(context, position);
        return;
      } catch {
        setTheme("frame");
        setError("Graphics unavailable. Using Wedding Edition.");
      }
    }
    frame(context, photo.source, photo.faces, position);
  }, [photo, theme, position]);

  useEffect(() => {
    if (!photo) return;
    return () => {
      photo.royal?.close();
      photo.source.width = 0;
    };
  }, [photo]);

  useEffect(() => {
    if (!live) return;
    let active = true;
    let timer: ReturnType<typeof setInterval>;
    detector.current?.then(engine => {
      if (!active) return;
      timer = setInterval(() => {
        const camera = video.current;
        if (!camera || camera.readyState < 2 || !camera.srcObject) return;
        try {
          const sample = capture(camera, 512);
          setHint(guidance(facesIn(sample, engine), sample));
        } catch {
          clearInterval(timer);
          setHint("");
        }
      }, 300);
    }).catch(() => {});
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [live]);

  function stop() {
    const element = video.current;
    if (!element) return;
    (element.srcObject as MediaStream | null)?.getTracks().forEach(track => track.stop());
    element.srcObject = null;
  }

  function reset() {
    generation.current++;
    stop();
    setLive(false);
    setPhoto(null);
    setHint("");
    setPositions({ palace: automatic, frame: automatic });
    setDelivery({ qr: "", url: "" });
    setTheme("palace");
    setError("");
    setBusy("");
  }

  useEffect(() => {
    const element = video.current!;
    window.addEventListener("pagehide", reset);
    return () => {
      generation.current++;
      window.removeEventListener("pagehide", reset);
      (element.srcObject as MediaStream | null)?.getTracks().forEach(track => track.stop());
      model.current?.then(engine => engine.close()).catch(() => {});
      detector.current?.then(engine => engine.close()).catch(() => {});
      pose.current?.then(engine => engine.close()).catch(() => {});
      detector.current = null;
      pose.current = null;
      model.current = null;
    };
  }, []);

  useEffect(() => {
    if (!photo && !live) return;
    const timer = setTimeout(reset, delivery.qr ? 60_000 : 120_000);
    return () => clearTimeout(timer);
  }, [photo, live, delivery.qr]);

  async function start() {
    reset();
    const id = generation.current;
    setBusy("Opening camera…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      if (generation.current !== id) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      video.current!.srcObject = stream;
      await video.current!.play();
      if (generation.current !== id) return;
      if (!detector.current) {
        detector.current = loadFaces();
        detector.current.catch(() => { detector.current = null; });
      }
      if (!pose.current) {
        pose.current = loadPose();
        pose.current.catch(() => { pose.current = null; });
      }
      setLive(true);
      if (!model.current) {
        model.current = loadModel();
        model.current.catch(() => { model.current = null; });
      }
    } catch {
      if (generation.current !== id) return;
      stop();
      setError("Camera unavailable. Allow camera access and use HTTPS or localhost.");
    } finally {
      if (generation.current === id) setBusy("");
    }
  }

  async function shoot() {
    const id = generation.current;
    const source = video.current!;
    if (source.readyState < 2 || !(source.srcObject as MediaStream)?.active) {
      reset();
      setError("Camera disconnected. Reconnect and try again.");
      return;
    }
    const original = capture(source);
    stop();
    setLive(false);
    setBusy("Preparing your portrait…");
    const shot: Shot = { source: original, faces: [] };
    const timeout = new Promise<null>(resolve => setTimeout(resolve, 4500, null));
    const [engine, faceModel, poseModel] = await Promise.all([
      Promise.race([model.current, timeout]).catch(() => null),
      Promise.race([detector.current, timeout]).catch(() => null),
      Promise.race([pose.current, timeout]).catch(() => null),
    ]);
    if (id !== generation.current) {
      original.width = 0;
      return;
    }
    let shoulders;
    try {
      shot.faces = facesIn(original, faceModel);
      if (shot.faces.length <= 1) shoulders = shouldersIn(original, poseModel);
    } catch {
      // Segmentation can still fit the subject without landmarks.
    }
    try {
      if (!engine || !art.current?.naturalWidth) throw new Error();
      shot.royal = palace(original, art.current, engine, shot.faces, shoulders);
    } catch {
      setError("We couldn’t separate the background. Your full photo is ready in Wedding Edition.");
    }
    setPhoto(shot);
    setTheme(shot.royal && shot.faces.length <= 1 ? "palace" : "frame");
    setBusy("");
  }

  function exportPhoto() {
    return preview.current!.toDataURL("image/jpeg", 0.94);
  }

  async function share() {
    const id = generation.current;
    setBusy("Creating link…");
    setError("");
    try {
      const jpeg = await (await fetch(exportPhoto())).blob();
      const response = await fetch("/api/cameo", {
        method: "PUT", body: jpeg, signal: AbortSignal.timeout(8000),
      });
      if (response.headers.has("Retry-After") && [429, 503].includes(response.status)) {
        const minutes = Math.ceil(Number(response.headers.get("Retry-After")) / 60);
        if (id === generation.current) setError(`Photo links are at capacity. Save this portrait directly or try again in ${minutes} min.`);
        return;
      }
      if (!response.ok) throw new Error();
      const { token } = await response.json();
      const url = location.origin + "/cameo#" + token;
      const qr = await QRCode.toDataURL(url, { width: 280, margin: 4 });
      if (id === generation.current) setDelivery({ qr, url });
    } catch {
      if (id === generation.current) setError("Couldn’t create a link. Check the connection and booth login, then retry.");
    } finally {
      if (id === generation.current) setBusy("");
    }
  }

  return <main className="mx-auto grid w-full max-w-4xl flex-1 items-center gap-7 pb-10 md:grid-cols-2 md:gap-14">
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[min(420px,54vh)] overflow-hidden rounded-[1.5rem] bg-stone-900 shadow-xl">
      <img ref={art} src="/cameo/palace.png" alt="Royal Balcony at dusk" className={live ? "invisible" : "absolute inset-0 h-full w-full object-cover"} />
      <video ref={video} muted playsInline className={live ? "absolute inset-0 h-full w-full -scale-x-100 object-contain" : "invisible"} />
      {live && hint && <p role="status" className="absolute inset-x-0 bottom-4 bg-black/70 p-3 text-center text-lg font-semibold text-white">{hint}</p>}
      {photo && <canvas ref={preview} width={width} height={height} aria-label="Portrait preview"
        className="absolute inset-0 w-full touch-none cursor-grab active:cursor-grabbing"
        {...drag} />}
    </div>
    <section className="mx-auto flex w-full max-w-sm flex-col gap-5">
      <p className="eyebrow">WEDCAMEO</p>
      <h1 className="font-serif text-4xl leading-tight md:text-5xl">
        {delivery.qr ? "Scan to save" : photo ? "Choose your portrait" : live ? "Strike a pose" : "The Royal Balcony"}
      </h1>
      {busy ? <p role="status">{busy}</p> : delivery.qr ? <>
        <a href={delivery.url} target="_blank" rel="noreferrer">
          <img width="220" src={delivery.qr} alt="Open your portrait download" />
        </a>
        <p>Anyone with this link can save the photo for 15 minutes. This screen clears after one minute.</p>
        {["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) &&
          <p>Local preview only. Click the code here. Phone scanning needs a reachable HTTPS address.</p>}
      </> : photo ? <>
        <div className="flex flex-wrap gap-2">
          {(["palace", "frame"] as const).map(key => <button key={key}
            className="cursor-pointer rounded-full border border-rose-200 px-4 py-3 text-sm aria-pressed:bg-[#402332] aria-pressed:text-white disabled:opacity-40"
            disabled={key === "palace" && !photo.royal} aria-pressed={theme === key} onClick={() => setTheme(key)}>
            {key === "palace" ? "Royal Balcony" : "Wedding Edition"}
          </button>)}
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <label htmlFor="size">Size · {Math.round(position.zoom * 100)}%</label>
            <button className="cursor-pointer underline" onClick={() => setPositions({ ...positions, [theme]: automatic })}>Reset framing</button>
          </div>
          <input className="w-full accent-[#993350]" id="size" type="range" min="60" max="180"
            value={Math.round(position.zoom * 100)} onChange={event => setPositions({
              ...positions, [theme]: { ...position, zoom: Number(event.target.value) / 100 },
            })} />
          <p className="text-sm">Drag to reposition or pinch to resize.</p>
        </div>
        {demo ? <p>Demo booth: your photo stays on this device. At the wedding, guests scan a QR code to take it home.</p> : <>
          <p>Creating a link sends this portrait to celebratenow for 15 minutes.</p>
          <button className="primary flex justify-center gap-2" onClick={share}><QrCode /> Create QR code</button>
        </>}
        <div className="flex justify-between font-semibold">
          <button className="flex cursor-pointer gap-2" onClick={start}><RefreshCcw size={20} /> Retake</button>
          <button className="cursor-pointer underline" onClick={() => {
            const link = document.createElement("a");
            link.download = "wedcameo.jpg";
            link.href = exportPhoto();
            link.click();
          }}>Save on this device</button>
        </div>
      </> : <>
        <p>{live ? "Centre yourself in the frame. Keep your head and shoulders in view." :
          "Take a portrait and choose a palace backdrop or a classic wedding frame. Ask everyone in the shot before you start."}</p>
        <button className="primary flex justify-center gap-2" onClick={live ? shoot : start}>
          <Camera /> {live ? "Take photo" : "Start camera"}
        </button>
      </>}
      {error && <p role="alert" className="text-[#993350]">{error}</p>}
      {live || photo || busy ? <button className="cursor-pointer self-start underline" onClick={reset}>
        {delivery.qr ? "Next guest" : "Cancel"}
      </button> : <Link className="flex items-center gap-2" href={demo ? "/#demos" : "/dashboard"}><ArrowLeft size={17} /> {demo ? "All demos" : "Dashboard"}</Link>}
    </section>
  </main>;
}

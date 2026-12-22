import { useEffect, useRef, useState } from "react";
import { templeLines, chapelLines, type Draft } from "@/lib/invitation";
import { Bell, BellRing, ChevronDown } from "lucide-react";

function ChapelBell({ tamil, divine }: { tamil: boolean; divine: boolean }) {
  const audio = useRef<AudioContext | null>(null);
  const [active, setActive] = useState(false);
  useEffect(
    () => () => {
      const c = audio.current;
      audio.current = null;
      void c?.close();
    },
    [],
  );
  const toggle = async () => {
    if (audio.current) {
      void audio.current.close();
      audio.current = null;
      setActive(false);
      return;
    }
    if (!window.AudioContext) return;
    const context = new AudioContext();
    audio.current = context;
    setActive(true);
    try {
      await context.resume();
      if (context !== audio.current) return;
      // Inharmonic partials with progressively shorter decays model a distant bell.
      const start = context.currentTime;
      for (const [index, note] of (divine
        ? [523.25, 523.25]
        : [392, 329.63, 261.63]
      ).entries()) {
        const time = start + index * 1.35;
        for (const [ratio, volume, decay] of [
          [0.5, 0.026, 5],
          [1, 0.048, 4.8],
          [1.19, 0.012, 3],
          [2.01, 0.013, 2.5],
          [2.73, 0.007, 1.4],
          [4.12, 0.006, 0.7],
        ]) {
          const tone = context.createOscillator(),
            level = context.createGain();
          tone.frequency.value = note * ratio;
          level.gain.setValueAtTime(0, time);
          level.gain.linearRampToValueAtTime(volume, time + 0.022);
          level.gain.exponentialRampToValueAtTime(0.00001, time + decay);
          tone.connect(level).connect(context.destination);
          tone.start(time);
          tone.stop(time + decay);
          if (index === (divine ? 1 : 2) && ratio === 0.5)
            tone.onended = () => {
              if (audio.current !== context) return;
              audio.current = null;
              void context.close();
              setActive(false);
            };
        }
      }
    } catch {
      if (audio.current === context) {
        audio.current = null;
        setActive(false);
        void context.close();
      }
    }
  };
  const label = active
    ? tamil
      ? "மணியோசையை நிறுத்து"
      : "Stop bells"
    : tamil
      ? "மணி ஒலி"
      : divine
        ? "Ring temple bells"
        : "Ring chapel bells";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={toggle}
      className="chapel-bell"
    >
      {active ? <BellRing size={18} /> : <Bell size={18} />}
    </button>
  );
}

export function ChapelRooms({ order }: { order: string }) {
  const backdrop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const room = backdrop.current;
    if (!room) return;
    const paper = room.closest<HTMLElement>(".paper");
    const root = paper ?? window;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sections = Array.from(
      room.parentElement!.querySelectorAll<HTMLElement>(":scope > section"),
    );
    const layers = Array.from(room.children) as HTMLElement[];
    let raf = 0;
    function schedule() {
      if (!raf) raf = requestAnimationFrame(draw);
    }
    const draw = () => {
      raf = 0;
      const height = room.clientHeight;
      if (!height) return;
      const top = paper?.getBoundingClientRect().top ?? 0;
      const weights = [1, 0, 0];
      const bounds = sections.map((s) => s.getBoundingClientRect());
      const travel = Math.max(
        0,
        top -
          (bounds.find((_, i) => sections[i].dataset.section !== "hero")?.top ??
            top),
      );
      sections.forEach((section, i) => {
        const name = section.dataset.section!;
        const amount = (top + height - bounds[i].top) / height;
        const enter = reduced.matches
          ? Number(amount > 0.5)
          : ease(amount, 0.08, 0.8);
        const dest = ["story", "gallery"].includes(name)
          ? 1
          : ["hero", "events"].includes(name)
            ? 0
            : 2;
        weights.forEach((w, j) => {
          weights[j] = w * (1 - enter) + (j === dest ? enter : 0);
        });
        section.style.setProperty(
          "--unfold",
          String(reduced.matches ? 1 : ease(amount, 0.06, 0.68)),
        );
      });
      layers.forEach((layer, i) => {
        layer.style.opacity = String(
          i === 0
            ? 1
            : i === 1
              ? weights[1] / Math.max(0.001, 1 - weights[2])
              : weights[2],
        );
        layer.style.transform = reduced.matches
          ? "none"
          : "scale(" +
            (1 + 0.09 * (1 - Math.cos((travel / height) * 1.1))) +
            ")";
      });
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(room);
    sections.forEach((s) => observer.observe(s));
    root.addEventListener("scroll", schedule, { passive: true });
    reduced.addEventListener("change", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      root.removeEventListener("scroll", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, [order]);
  return (
    <div ref={backdrop} className="sanctuary chapel-rooms" aria-hidden="true">
      <div className="chapel-altar" />
      <div className="chapel-cloister" />
      <div className="chapel-garden" />
    </div>
  );
}

export function Sanctuary() {
  return <div className="sanctuary" aria-hidden="true" />;
}

function ease(x: number, from: number, to: number) {
  const p = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return p * p * (3 - 2 * p);
}

export function Passage({
  theme,
  draft,
  photo,
  date,
  tamil,
  onward,
  guest,
}: {
  theme: "temple" | "church" | "divine";
  draft: Draft;
  photo: string;
  date: string;
  tamil: boolean;
  onward: boolean;
  guest: boolean;
}) {
  const divine = theme === "divine";
  const cinematic = theme !== "temple";
  const lines = divine ? templeLines(tamil) : chapelLines(tamil);
  const guide = useRef<AbortController | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const gate = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const frame = stage.current,
      canvas = gate.current;
    const section = frame?.parentElement;
    if (!frame || !canvas || !section || !onward) return;
    const paper = frame.closest<HTMLElement>(".paper");
    const scroll = paper ?? window;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let allowGate = true;
    let raf = 0,
      disposed = false,
      loading = false;
    let doors: ReturnType<typeof import("./gates").gates> | undefined;
    function update() {
      if (!disposed && !raf) raf = requestAnimationFrame(render);
    }

    let position: number | undefined,
      last = 0;
    const render = (time: number) => {
      raf = 0;
      const bounds = section.getBoundingClientRect();
      const distance = bounds.height - frame.offsetHeight;
      const top = paper?.getBoundingClientRect().top ?? 0;
      if (cinematic) {
        const leaving = reduced.matches
          ? 0
          : Math.max(0, top - bounds.top - distance);
        frame.style.setProperty(
          "--depart",
          String(1 - ease(leaving / frame.offsetHeight, 0, 0.58)),
        );
        frame.style.setProperty(
          "--lift",
          Math.min(leaving, frame.offsetHeight * 0.6) + "px",
        );
        if (bounds.bottom < top || bounds.top > top + frame.offsetHeight)
          return;
      }
      const target =
        reduced.matches || distance <= 0
          ? 0
          : Math.max(0, Math.min(1, (top - bounds.top) / distance));
      const elapsed = Math.min(64, time - last);
      last = time;
      if (
        !cinematic ||
        position === undefined ||
        reduced.matches ||
        Math.abs(target - position) > 0.35
      )
        position = target;
      position += (target - position) * (1 - Math.exp(-elapsed / 78));
      if (Math.abs(target - position) > 0.0002) update();
      else position = target;
      const step = position;
      const p = cinematic ? Math.max(0, (step - 0.24) / 0.76) : step;
      if (
        !loading &&
        !reduced.matches &&
        bounds.top < top + frame.offsetHeight * 1.5
      ) {
        loading = true;
        import("./gates")
          .then(({ gates }) => {
            if (!disposed) doors = gates(canvas, theme, update);
          })
          .catch(() => {
            /* The photographic dissolve also works without WebGL. */
          });
      }
      // If assets arrive mid-transition, complete this pass with the dissolve.
      if (p <= 0.16 || p >= (cinematic ? 0.52 : 0.96)) allowGate = true;
      const opening = cinematic ? ease(p, 0.31, 0.49) : ease(p, 0.39, 0.93);
      const visible =
        (cinematic ? p > 0 : p > 0.16) &&
        (cinematic || p < 0.96) &&
        allowGate &&
        doors?.draw(opening, frame.clientWidth, frame.clientHeight, p);
      if (p > 0.16 && p < (cinematic ? 0.52 : 0.96) && !visible)
        allowGate = false;
      const style = frame.style;
      style.setProperty(
        "--gate",
        String(
          !visible
            ? 0
            : cinematic
              ? p < 0.17
                ? ease(p, 0.002, 0.035) * (1 - ease(p, 0.13, 0.17))
                : ease(p, 0.17, 0.31)
              : ease(p, 0.16, 0.4) * (1 - ease(p, 0.78, 0.96)),
        ),
      );
      if (cinematic) {
        const intro = reduced.matches ? 1 : ease(step, 0.06, 0.16);
        style.setProperty("--sky", String(1 - intro));
        style.setProperty("--descent", String((1 - intro) * 42) + "%");
        style.setProperty(
          "--monogram",
          String(reduced.matches ? 0 : 1 - ease(step, 0.04, 0.115)),
        );
        style.setProperty("--can-enter", step < 0.25 ? "auto" : "none");
        style.setProperty("--button", String(1 - ease(step, 0.215, 0.25)));
        const moments = [
          [0.25, 0.373],
          [0.38, 0.549],
          [0.55, 0.765],
          [0.77, 0.904],
        ];
        moments.forEach(([a, b], i) => {
          const weight =
            ease(step, a, a + 0.027) * (1 - ease(step, b - 0.027, b));
          style.setProperty("--line" + i, String(weight));
        });
        style.setProperty(
          "--beam",
          String(ease(step, 0.47, 0.61) * (1 - ease(step, 0.72, 0.84))),
        );
        style.setProperty("--angle", String((step - 0.55) * 32) + "deg");
        style.setProperty("--outside", String(1 - ease(p, 0.3, 0.39)));
        style.setProperty(
          "--title",
          String(intro * (1 - ease(step, 0.211, 0.253))),
        );
        style.setProperty("--approach", String(1 + 1.65 * ease(p, 0, 0.36)));
        style.setProperty("--altar", String(ease(p, 0.69, 0.89)));
        style.setProperty("--nave", String(1 + 0.64 * ease(p, 0.37, 0.84)));
        style.setProperty("--dedication", String(ease(p, 0.86, 0.98)));
        return;
      }
      style.setProperty("--outside", String(1 - ease(p, 0.36, 0.58)));
      style.setProperty("--title", String(1 - ease(p, 0, 0.24)));
      style.setProperty("--approach", String(1 + 0.46 * ease(p, 0, 0.55)));
    };
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    observer.observe(section);
    scroll.addEventListener("scroll", update, { passive: true });
    reduced.addEventListener("change", update);
    canvas.addEventListener("webglcontextlost", update);
    update();
    return () => {
      guide.current?.abort();
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      scroll.removeEventListener("scroll", update);
      reduced.removeEventListener("change", update);
      canvas.removeEventListener("webglcontextlost", update);
      doors?.dispose();
    };
  }, [theme, onward]);
  return (
    <div ref={stage} className={"passage" + (onward ? " onward" : "")}>
      {cinematic && onward && (
        <div className="chapel-depth" aria-hidden="true">
          <div className="chapel-nave" />
          <div className="chapel-altar" />
        </div>
      )}
      <div className={"arrival" + (cinematic && onward ? " sunrise" : "")}>
        <picture className={photo ? "personal" : ""}>
          {!photo && guest && (
            <source
              media="(min-aspect-ratio: 1/1) and (min-width: 821px)"
              srcSet={
                theme === "church" && onward
                  ? "/themes/chapel-morning-wide.webp"
                  : "/themes/" + theme + "-wide.webp"
              }
            />
          )}
          <img
            alt={photo ? "Wedding cover" : ""}
            src={
              photo ||
              (theme === "church" && onward
                ? "/themes/chapel-morning.webp"
                : "/themes/" + theme + ".webp")
            }
            fetchPriority="high"
          />
        </picture>
        {cinematic && onward && (
          <>
            <div aria-hidden="true" className="cloudbank" />
            <div className="prelude">
              {divine && <TempleLotus />}
              <div aria-hidden="true" className="cipher">
                <span>{draft.partner_one[0] || "A"}</span>
                <i>&amp;</i>
                <span>{draft.partner_two[0] || "B"}</span>
              </div>
              <em>{draft.captions?.[0]?.trim() || lines[0]}</em>
            </div>
          </>
        )}
        <div className="vows">
          <small>{tamil ? "எங்கள் திருமணம்" : "The wedding of"}</small>
          <h2>
            {draft.partner_one || "Your name"} <i>&amp;</i>{" "}
            {draft.partner_two || "Partner’s name"}
          </h2>
          <p>
            {date} <span aria-hidden="true"></span>{" "}
            {draft.city || "Wedding city"}
          </p>
        </div>
        {cinematic && onward && <ChapelBell divine={divine} tamil={tamil} />}
        {onward && (
          <button
            type="button"
            className="enter"
            onClick={() => {
              const next = stage.current?.parentElement?.nextElementSibling;
              if (
                next &&
                cinematic &&
                !matchMedia("(prefers-reduced-motion: reduce)").matches
              ) {
                guide.current?.abort();
                const controller = new AbortController();
                guide.current = controller;
                const paper = stage.current?.closest<HTMLElement>(".paper");
                const viewport = paper ?? window;
                const start = paper?.scrollTop ?? window.scrollY;
                const distance =
                  next.getBoundingClientRect().top -
                  (paper?.getBoundingClientRect().top ?? 0);
                const begin = performance.now();
                for (const key of [
                  "wheel",
                  "pointerdown",
                  "touchstart",
                  "keydown",
                ])
                  window.addEventListener(key, () => controller.abort(), {
                    signal: controller.signal,
                    passive: true,
                  });
                const advance = (now: number) => {
                  if (controller.signal.aborted) return;
                  const t = Math.min(1, (now - begin) / 25500);
                  viewport.scrollTo(
                    0,
                    start + distance * (t * 0.82 + ease(t, 0, 1) * 0.18),
                  );
                  if (t < 1) requestAnimationFrame(advance);
                  else controller.abort();
                };
                requestAnimationFrame(advance);
                return;
              }
              next?.scrollIntoView({
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              });
            }}
          >
            {tamil
              ? "உள்ளே செல்ல"
              : divine
                ? "Enter the temple"
                : theme === "church"
                  ? "Walk the aisle"
                  : "Enter"}
            <ChevronDown size={18} />
          </button>
        )}
      </div>
      {onward && <canvas key={theme} ref={gate} aria-hidden="true" />}
      {cinematic && onward && (
        <div className="chapel-date" aria-hidden="true">
          <span>{date}</span>
        </div>
      )}
      {onward && cinematic && (
        <div className="aisle-words">
          {lines.slice(1).map((line, i) => (
            <div key={i} style={{ opacity: "var(--line" + i + ",0)" }}>
              <em>
                {!divine && !draft.captions?.[i + 1]?.trim() && i === 2 ? (
                  <>
                    {line.split("\n")[0]}
                    <cite>{line.split("\n")[1]}</cite>
                  </>
                ) : (
                  draft.captions?.[i + 1]?.trim() || line
                )}
              </em>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TempleLotus() {
  return (
    <svg
      className="temple-lotus"
      aria-hidden="true"
      viewBox="-75 -80 150 93"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      {[-72, -48, -24, 0, 24, 48, 72].map((angle) => (
        <path
          key={angle}
          transform={"rotate(" + angle + ")"}
          d="M0 0Q-24 -29 0 -66Q24 -29 0 0Z"
          fill="#fff8d944"
        />
      ))}
      <path d="M-62 4H62M-32 10H32" />
    </svg>
  );
}

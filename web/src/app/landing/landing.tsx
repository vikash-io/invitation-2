"use client";

import {
  useCallback,
  useLayoutEffect,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  MapPin,
  LayoutGrid,
  GalleryHorizontalEnd,
  Menu,
  Pause,
  Play,
  X,
} from "lucide-react";
import { themes } from "@/lib/invitation";
import Sample from "../sample";
import { tilt, useSwipe } from "./interaction";
import Petals from "./petals";

type Demo = {
  key: keyof typeof themes;
  city: string;
  photo: string;
  href: string;
};

const scenes = [
  {
    key: "marigold_glow",
    backdrop: "/landing/goa.webp",
    petals: ["#ffb548", "#ee6420", "#ffcf61"],
  },
  {
    key: "church",
    backdrop: "/landing/kochi.webp",
    petals: ["#fff0ce", "#ffb8a9", "#ffddcc"],
  },
  {
    key: "rosewater",
    backdrop: "/themes/rosewater-chapel.webp",
    petals: ["#f9ac99", "#ffeab3", "#fff3e8"],
  },
  {
    key: "divine",
    backdrop: "/themes/divine-wide.webp",
    petals: ["#ffbf65", "#ffc4a7", "#ffec99"],
  },
] satisfies { key: Demo["key"]; backdrop: string; petals: string[] }[];

function Brand() {
  return (
    <a className="wc-brand" href="#home" aria-label="celebratenow home">
      <svg
        width="47"
        height="40"
        viewBox="0 0 50 42"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        aria-hidden="true"
      >
        <circle cx="16" cy="24" r="13.8" />
        <circle cx="33" cy="24" r="13.8" />
        <path
          d="m10 7 3-4h6l3 4-6 4zM10 7h12M14 3l2 7 2-7M39 1v8M35 5h8"
          strokeWidth="1.3"
        />
      </svg>
      celebratenow
    </a>
  );
}

function Navigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header
      className="wc-header"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <Brand />
      <nav
        id="wc-menu"
        aria-label="Main"
        data-open={open}
        onClick={() => setOpen(false)}
      >
        <a href="#demos">Themes</a>
        <a href="#personalise">Personalise</a>
        <a href="#how">How it works</a>
        <a href="#photo-booth">Photo booth</a>
      </nav>
      <div className="wc-account">
        <a href="/login">Sign in</a>
        <a className="wc-pill wc-outline" href="/signup">
          Get started <ArrowUpRight size={17} />
        </a>
        <button
          ref={toggle}
          className="wc-menu-button"
          aria-controls="wc-menu"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => {
            toggle.current?.focus();
            setOpen(!open);
          }}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

function Hero({
  collection,
  selectTheme,
}: {
  collection: Demo[];
  selectTheme: (key: Demo["key"]) => void;
}) {
  const destinations = scenes
    .flatMap((scene) => {
      const demo = collection.find((item) => item.key === scene.key);
      return demo ? [{ ...scene, ...demo }] : [];
    })
    .slice(0, 3);
  const hero = useRef<HTMLElement>(null);
  const [index, choose] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const current = destinations[index];
  function move(by: number) {
    setPaused(true);
    choose((i) => (i + by + destinations.length) % destinations.length);
  }
  const swipe = useSwipe(move);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(hero.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <section
      ref={hero}
      id="home"
      className="wc-hero"
      aria-label="Featured wedding destinations"
      data-paused={paused || !visible}
      {...swipe}
    >
      <div className="wc-landscapes" aria-hidden="true">
        {destinations.map(({ backdrop }, i) => (
          <img
            key={backdrop}
            alt=""
            className="wc-landscape"
            data-active={index === i}
            src={backdrop}
            fetchPriority={i === 0 ? "high" : "low"}
          />
        ))}
      </div>
      {!paused && <Petals colors={current.petals} />}
      <Navigation />
      <div className="wc-intro">
        <p className="wc-kicker">Digital wedding invitations</p>
        <h1>
          Your wedding,
          <br />
          <em>
            <span className="wc-script">
              in motion.
              <svg viewBox="0 0 320 24" aria-hidden="true">
                <path d="M3 19 Q142 -4 316 9 Q251 7 198 20" />
              </svg>
            </span>
          </em>
        </h1>
        <p className="wc-description">
          Turn your photos, story and celebrations into an interactive
          invitation with built-in RSVPs.
        </p>
        <div className="wc-actions">
          <a
            href="#personalise"
            className="wc-pill wc-light"
            onClick={() => selectTheme(current.key)}
          >
            Create your invitation <ArrowUpRight size={18} />
          </a>
          <a
            href="#demos"
            className="wc-play"
            onClick={() => selectTheme(current.key)}
          >
            <span>
              <Play size={14} fill="currentColor" />
            </span>
            View live demo
          </a>
        </div>
      </div>
      <div className="wc-dock">
        <div className="wc-reel">
          <button
            className="wc-circle wc-motion"
            aria-label={paused ? "Resume motion" : "Pause motion"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <span aria-hidden="true">0{index + 1}</span>
          <div className="wc-track" aria-hidden="true">
            <i
              key={current.key}
              onAnimationEnd={() => {
                if (!paused) choose((index + 1) % destinations.length);
              }}
            />
          </div>
          <span aria-hidden="true">0{destinations.length}</span>
        </div>
        <div className="wc-caption">
          <a
            href={current.href}
            onFocus={() => setPaused(true)}
            aria-live={paused ? "polite" : "off"}
          >
            <span key={current.key}>
              <MapPin size={12} /> {current.city}, India
            </span>
            {themes[current.key]} <ArrowUpRight size={15} />
          </a>
          <div className="wc-switch">
            <button
              className="wc-circle"
              aria-label="Previous setting"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="wc-circle"
              aria-label="Next setting"
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// Use the shortest path around the ring, even when a gesture reverses mid-turn.
function slot(distance: number, count: number) {
  return distance - count * Math.floor(distance / count + 0.5);
}

type Glide = (position: number, tracking?: boolean) => void;

function useDeckMotion(selected: number) {
  const deck = useRef<HTMLDivElement>(null);
  const position = useRef(selected);
  const frame = useRef(0);

  const glide = useCallback<Glide>((target, tracking = false) => {
    cancelAnimationFrame(frame.current);
    const cards = deck.current!.children;
    const from = position.current;
    const travel = slot(target - from, cards.length);
    const start = performance.now() - (tracking ? 12 : 0);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = tracking ? 80 : 490;

    // Only the card transforms change during a gesture. React owns the
    // settled selection, links and keyboard focus.
    function draw(now: number) {
      const t = reduce ? 1 : Math.min(1, Math.max(0, now - start) / duration);
      position.current = t === 1 ? target : from + travel * (1 - (1 - t) ** 3);
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i] as HTMLElement;
        card.style.setProperty(
          "--slot",
          String(slot(i - position.current, cards.length)),
        );
      }
      if (t < 1) frame.current = requestAnimationFrame(draw);
    }
    if (reduce || !travel) draw(start + duration + 1);
    else frame.current = requestAnimationFrame(draw);
  }, []);

  useLayoutEffect(() => {
    glide(selected);
    return () => cancelAnimationFrame(frame.current);
  }, [selected, glide]);
  return { deck, glide };
}

function useThemeWheel(
  move: (by: number) => void,
  selected: number,
  glide: Glide,
) {
  const gallery = useRef<HTMLElement>(null);
  const advance = useEffectEvent(move);
  const preview = useEffectEvent((delta: number) =>
    glide(selected + delta, delta !== 0),
  );
  useEffect(() => {
    const element = gallery.current!;
    let last = 0;
    let distance = 0;
    let turned = false;
    let settle: number | undefined;
    function finish() {
      if (Math.abs(distance) >= 32) advance(Math.sign(distance));
      else preview(0);
      distance = 0;
    }
    function wheel(event: WheelEvent) {
      if (element.dataset.grid === "true" || event.ctrlKey || event.metaKey)
        return;
      const { deltaX, deltaY, shiftKey } = event;
      const horizontal = Math.abs(deltaX) > Math.abs(deltaY);
      if (!horizontal && !shiftKey) return;
      const delta = horizontal ? deltaX : deltaY;
      if (!delta) return;
      event.preventDefault();
      // Group trackpad momentum into one turn. A reversal starts a new gesture.
      if (event.timeStamp - last > 160 || distance * delta < 0) {
        distance = 0;
        turned = false;
      }
      last = event.timeStamp;
      if (turned) return;
      clearTimeout(settle);
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? element.clientWidth
            : 1;
      distance += delta * unit;
      if (Math.abs(distance) >= 100) {
        turned = true;
        advance(Math.sign(distance));
      } else {
        preview(distance / 160);
        settle = window.setTimeout(finish, 100);
      }
    }
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      clearTimeout(settle);
      element.removeEventListener("wheel", wheel);
    };
  }, []);
  return gallery;
}

function useDeckDrag(
  move: (by: number) => void,
  selected: number,
  glide: Glide,
) {
  const start = useRef<{
    id: number;
    x: number;
    y: number;
    stride: number;
  } | null>(null);
  const dragged = useRef(false);

  function finish(e: React.PointerEvent<HTMLDivElement>) {
    const origin = start.current;
    if (!origin || origin.id !== e.pointerId) return;
    start.current = null;
    const deck = e.currentTarget;
    delete deck.dataset.dragging;
    const dx = origin.x - e.clientX;
    if (!dragged.current) return;
    if (e.type === "pointerup" && Math.abs(dx) >= 40) move(Math.sign(dx));
    else glide(selected);
  }
  return {
    onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
      if (!e.isPrimary || e.button !== 0) return;
      dragged.current = false;
      const card = e.currentTarget.firstElementChild as HTMLElement;
      start.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        stride: card.offsetWidth * 0.86,
      };
    },
    onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
      const origin = start.current;
      if (!origin || origin.id !== e.pointerId || !e.buttons) return;
      const dx = e.clientX - origin.x;
      const dy = e.clientY - origin.y;
      const deck = e.currentTarget;
      if (!dragged.current) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          start.current = null;
          return;
        }
        dragged.current = true;
        deck.setPointerCapture(e.pointerId);
        deck.dataset.dragging = "true";
      }
      glide(selected - Math.max(-1, Math.min(1, dx / origin.stride)), true);
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onDragStart(e: React.DragEvent) {
      e.preventDefault();
    },
    onClickCapture(e: React.MouseEvent) {
      if (dragged.current && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };
}

function Gallery({
  collection,
  grid,
  setGrid,
  selected,
  select,
}: {
  collection: Demo[];
  selected: number;
  select: (index: number) => void;
  grid: boolean;
  setGrid: (open: boolean) => void;
}) {
  const count = collection.length;
  const move = (by: number) => select((selected + count + by) % count);
  const { deck, glide } = useDeckMotion(selected);
  const gallery = useThemeWheel(move, selected, glide);
  const drag = useDeckDrag(move, selected, glide);
  const current = collection[selected];
  return (
    <section
      ref={gallery}
      id="demos"
      className="wc-gallery"
      aria-label="Invitation themes"
      aria-roledescription={grid ? undefined : "carousel"}
      data-grid={grid}
      onKeyDown={(e) => {
        if (!grid && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
          const gallery = e.currentTarget;
          requestAnimationFrame(() =>
            gallery
              .querySelector<HTMLAnchorElement>("[data-current=true]")
              ?.focus({ preventScroll: true }),
          );
        }
      }}
    >
      <div className="wc-collection-head">
        <div>
          <p className="wc-kicker">The collection</p>
          <h2>
            Find your <em>setting.</em>
          </h2>
          <a className="wc-link wc-rosewater-example" href="/elaine-and-joel">
            View Elaine &amp; Joel’s Rosewater invitation <ArrowUpRight size={16} />
          </a>
        </div>
        <button
          type="button"
          className="wc-mode"
          onClick={() => setGrid(!grid)}
          aria-controls="wc-themes"
        >
          {grid ? (
            <>
              <GalleryHorizontalEnd />
              Carousel
            </>
          ) : (
            <>
              <LayoutGrid />
              View all {count}
            </>
          )}
        </button>
      </div>
      <div id="wc-themes">
        {grid && (
          <ul className="wc-grid">
            {collection.map(({ key, photo, city, href }, i) => (
              <li key={key} style={{ animationDelay: i * 55 + "ms" }}>
                <a
                  className="wc-cover"
                  {...tilt}
                  href={href}
                  aria-label={"Open " + themes[key] + " invitation"}
                >
                  <img src={photo} alt="" loading="lazy" />
                  <span>{city}</span>
                  <strong>
                    {themes[key]} <ArrowUpRight size={20} />
                  </strong>
                </a>
                <a
                  href="#personalise"
                  aria-label={"Try " + themes[key] + " with your names"}
                  className="wc-link"
                  onClick={() => select(i)}
                >
                  Try your names <ArrowRight size={15} />
                </a>
              </li>
            ))}
          </ul>
        )}
        <div hidden={grid}>
          <div ref={deck} className="wc-deck" {...drag}>
            {collection.map(({ key, photo, href, city }, i) => {
              const offset = slot(i - selected, count);
              const front = offset === 0;
              return (
                <div
                  key={key}
                  className="wc-card"
                  {...tilt}
                  data-offset={offset}
                  style={{ "--rest": offset } as React.CSSProperties}
                  aria-hidden={Math.abs(offset) > 2}
                >
                  <img src={photo} alt="" loading="lazy" />
                  <div className="wc-title">
                    <span>{city}</span>
                    <strong>{themes[key]}</strong>
                  </div>
                  <a
                    href={href}
                    data-current={front}
                    aria-hidden={!front}
                    tabIndex={front ? 0 : -1}
                    aria-label={"Open " + themes[key] + " invitation"}
                  >
                    Open invitation <ArrowUpRight size={16} />
                  </a>
                  {!front && (
                    <button
                      tabIndex={-1}
                      onClick={() => select(i)}
                      aria-label={"Select " + themes[key]}
                    />
                  )}
                  <div className="wc-shade" aria-hidden="true" />
                </div>
              );
            })}
          </div>
          <div className="wc-controls">
            <button
              className="wc-circle"
              aria-label="Previous theme"
              onClick={() => move(-1)}
            >
              <ArrowLeft />
            </button>
            <div aria-live="polite">
              <span className="sr-only">{themes[current.key]}</span>
              {collection.map(({ key }, i) => (
                <button
                  aria-label={themes[key]}
                  aria-pressed={i === selected}
                  key={key}
                  onClick={() => select(i)}
                />
              ))}
            </div>
            <button
              className="wc-circle"
              aria-label="Next theme"
              onClick={() => move(1)}
            >
              <ArrowRight />
            </button>
          </div>
          <a
            href="#personalise"
            className="wc-link"
            onClick={() => select(selected)}
          >
            Try {themes[current.key]} with your names <ArrowRight size={18} />
          </a>
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    title: "Choose your setting",
    text: "Open a live invitation to see how your guests will experience it, from the first frame to the RSVP.",
    href: "#demos",
    label: "Explore themes",
    image: "/themes/chapel-morning-wide.webp",
  },
  {
    title: "Tell your story",
    text: "Add your names, favourite photographs and the details of each celebration. Preview it all before you share.",
    href: "#personalise",
    label: "Try your names",
    image: "/landing/kochi.webp",
  },
  {
    title: "Invite your guests",
    text: "Share a single link on WhatsApp. Guests can get directions and reply to each event, and you can check attendance in your dashboard.",
    href: "/signup",
    label: "Get started",
    image: "/themes/divine-wide.webp",
  },
];

function Guide() {
  const [active, setActive] = useState(0);
  return (
    <section id="how" className="wc-guide">
      <div className="wc-guide-visual" aria-hidden="true">
        {steps.map(({ image }, i) => (
          <img
            key={image}
            data-active={active === i}
            src={image}
            alt=""
            loading="lazy"
          />
        ))}
        <span>0{active + 1}</span>
      </div>
      <div>
        <p className="wc-kicker">How it works</p>
        <h2>
          From yes to <em>“I do.”</em>
        </h2>
        <ol>
          {steps.map(({ title, text, href, label }, i) => (
            <li
              key={title}
              data-active={i === active}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <h3>
                <span aria-hidden="true">0{i + 1}</span>
                {title}
              </h3>
              <p>{text}</p>
              <a href={href} className="wc-link">
                {label} <ArrowRight size={16} />
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function Landing({
  collection,
  booth,
}: {
  collection: Demo[];
  booth: { theme: string; photo: string; href: string };
}) {
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-arrived", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -40px" },
    );
    page.current
      ?.querySelectorAll(
        ".wc-collection-head, .wc-deck, .wc-custom form, .wc-still, .wc-guide > div, .wc-booth > figure, .wc-booth > div",
      )
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  const [grid, setGrid] = useState(false);
  const [selection, setSelection] = useState(0);
  const [theme, setTheme] = useState<keyof typeof themes>(collection[0].key);
  function select(i: number) {
    setSelection(i);
    setTheme(collection[i].key);
  }
  return (
    <main className="wc" ref={page}>
      <Hero
        collection={collection}
        selectTheme={(key) => {
          setGrid(false);
          select(collection.findIndex((item) => item.key === key));
        }}
      />
      <Gallery
        collection={collection}
        grid={grid}
        setGrid={setGrid}
        selected={selection}
        select={select}
      />
      <Sample
        theme={theme}
        city={collection.find((item) => item.key === theme)?.city ?? "Udaipur"}
        changeTheme={setTheme}
      />
      <Guide />
      <section id="photo-booth" className="wc-booth">
        <figure {...tilt}>
          <img
            src={booth.photo}
            alt="The Royal Balcony photo booth"
            loading="lazy"
          />
          <figcaption>The Royal Balcony</figcaption>
        </figure>
        <div>
          <p className="wc-kicker">{booth.theme}</p>
          <h2>
            A portrait <em>to keep.</em>
          </h2>
          <p>
            Step onto the Royal Balcony with your camera and take home a
            souvenir of the celebration.
          </p>
          <a className="wc-pill wc-light" href={booth.href}>
            <Camera size={18} />
            Try the photo booth
          </a>
        </div>
      </section>
      <footer>
        <div className="wc-footer-row">
          <Brand />
          <nav aria-label="Footer">
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <a href="#demos">Themes</a>
            <a href="#personalise">Personalise</a>
            <a href="#how">How it works</a>
            <a href="/login">Sign in</a>
          </nav>
          <a href="/signup" className="wc-link">
            Get started <ArrowUpRight size={17} />
          </a>
        </div>
        <small className="wc-health">
          celebratenow · Reflex Labs / CAREALL Labs
        </small>
      </footer>
    </main>
  );
}

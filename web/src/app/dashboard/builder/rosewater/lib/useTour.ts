import { useEffect, useRef, useState, type RefObject } from "react";

const chapelDuration = 3350;

// Manual input interrupts the guided tour.
export function useTour(root: RefObject<HTMLElement | null>) {
  const [playing, setPlaying] = useState(false);
  const start = useRef<() => void>(() => {});
  useEffect(() => {
    const main = root.current!;
    const royal = main.hasAttribute("data-royal");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      running = false;
    let dwell = 0;
    let unfolding: HTMLElement | null = null;
    const finishCard = () => {
      unfolding?.removeAttribute("data-unfolding");
      unfolding = null;
    };
    const stop = () => {
      finishCard();
      window.clearTimeout(dwell);
      cancelAnimationFrame(frame);
      frame = 0;
      if (running) setPlaying(false);
      running = false;
    };
    const offset = (el: HTMLElement) =>
      el.getBoundingClientRect().top + window.scrollY;
    const end = (el: HTMLElement) =>
      offset(el) + Math.max(0, el.offsetHeight - window.innerHeight);
    const move = (y: number) =>
      window.scrollTo({ top: y, behavior: "instant" });
    const landing = (el: HTMLElement, fraction = el.dataset.landing) =>
      offset(el) + (end(el) - offset(el)) * Number(fraction);
    // Resolve the deep link after the scroll scenes have their full heights.
    if (location.hash === "#reception" && !motion.matches) {
      frame = requestAnimationFrame(() => {
        const reception = main.querySelector<HTMLElement>(
          ".reception[data-landing]",
        );
        if (reception) move(landing(reception));
      });
    }
    function glide(
      target: number | (() => number),
      duration: number,
      done?: () => void,
    ) {
      let y = typeof target === "number" ? target : target();
      let width = innerWidth,
        height = innerHeight;
      const a = scrollY;
      let before = performance.now(),
        elapsed = 0;
      function tick(now: number) {
        elapsed += Math.max(0, Math.min(64, now - before));
        before = now;
        const p = Math.min(1, elapsed / duration);
        // Mobile toolbars can resize the viewport during the glide.
        if (
          typeof target === "function" &&
          (width !== innerWidth || height !== innerHeight)
        ) {
          width = innerWidth;
          height = innerHeight;
          y = target();
        }
        move(a + (y - a) * p * p * (3 - 2 * p));
        if (p < 1) frame = requestAnimationFrame(tick);
        else {
          frame = 0;
          done?.();
        }
      }
      frame = requestAnimationFrame(tick);
    }
    const paper = main
      .querySelector<HTMLElement>(".rw-stationery[data-chapel]")
      ?.closest("section");
    // The pop-up has its own stop before the illustrated announcement.
    const paperStop = () => {
      const fraction =
        paper?.querySelector<HTMLElement>(".cue")?.dataset.stopAt;
      return paper && fraction ? landing(paper, fraction) : undefined;
    };
    const stops = () => {
      const list: number[] = [];
      main
        .querySelectorAll<HTMLElement>(
          ".opening,.couple,.families,#verse,#vows,#album,.holy,.order,.reception,#celebration,#travel,#faq,.invite-env,#rsvp,.closing,#blessing",
        )
        .forEach((el) => {
          const top = offset(el),
            bottom = end(el);
          const popUp = el === paper ? paperStop() : undefined;
          if (popUp !== undefined) list.push(popUp);
          if (el.dataset.landing) list.push(landing(el));
          else if (!royal && el.matches(".holy,.reception,.invite-env"))
            list.push(top);
          if (
            royal ||
            el.matches("#vows,#album,#celebration,#travel,#faq,#rsvp")
          ) {
            list.push(top);
            const count =
              bottom - top < 0.12 * innerHeight
                ? 0
                : Math.ceil((bottom - top) / (0.8 * innerHeight));
            for (let i = 1; i <= count; i++)
              list.push(top + ((bottom - top) * i) / count);
          } else list.push(bottom);
        });
      return list;
    };
    // Leave normal scrolling to the browser. Briefly catch wheel momentum
    // only when it crosses a chapter boundary, and allow immediate reversal.
    const chapters = main.querySelectorAll<HTMLElement>(
      ".opening, #verse, #vows, .couple, .families, #album, .holy, .reception, #rsvp, #blessing",
    );
    let pauseUntil = 0;
    let pauseDirection = 0;
    function wheel(event: WheelEvent) {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        event.defaultPrevented ||
        !event.cancelable ||
        (event.target instanceof Element &&
          event.target.closest(
            "dialog, nav, textarea, select, input, [contenteditable]",
          ))
      )
        return;

      stop();
      const now = performance.now();
      const direction = Math.sign(event.deltaY);
      if (direction !== pauseDirection) pauseUntil = 0;
      if (now < pauseUntil) {
        event.preventDefault();
        return;
      }

      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? innerHeight
          : event.deltaMode === WheelEvent.DOM_DELTA_LINE
            ? 16
            : 1;
      const distance = Math.abs(event.deltaY) * unit;
      let nearest = Infinity;
      for (const chapter of chapters) {
        const ahead = chapter.getBoundingClientRect().top * direction;
        if (ahead > 1 && ahead <= distance) nearest = Math.min(nearest, ahead);
      }
      if (!Number.isFinite(nearest)) return;
      event.preventDefault();
      move(scrollY + nearest * direction);
      pauseDirection = direction;
      pauseUntil = now + 180;
    }

    function next() {
      if (!running) return;
      const y = stops().find((value) => value > scrollY + 8);
      if (y === undefined) {
        stop();
        return;
      }
      glide(
        y,
        y === paperStop()
          ? chapelDuration
          : Math.max(
              1400,
              Math.min(4200, (2200 * (y - scrollY)) / innerHeight),
            ),
        () => {
          dwell = window.setTimeout(next, 2800);
        },
      );
    }
    start.current = () => {
      if (running) {
        stop();
        return;
      }
      if (motion.matches) return;
      stop();
      if (scrollY >= end(main.querySelector<HTMLElement>("#blessing")!) - 8)
        move(0);
      running = true;
      setPlaying(true);
      next();
    };
    function cancel(e: Event) {
      // A second tap must not strand the card between its closed and open states.
      // Guests can still take over by dragging, scrolling or navigating elsewhere.
      if (
        unfolding &&
        (e.type === "pointerdown" ||
          e.type === "touchstart" ||
          (e instanceof KeyboardEvent && e.repeat))
      )
        return;
      if (
        e.target instanceof Element &&
        e.target.closest("[data-playing]") &&
        (e.type === "pointerdown" ||
          e.type === "touchstart" ||
          (e instanceof KeyboardEvent && ["Enter", " "].includes(e.key)))
      )
        return;
      stop();
    }
    function navigate(e: MouseEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        e.button !== 0 ||
        motion.matches ||
        !(e.target instanceof Element)
      )
        return;
      const button = e.target.closest<HTMLElement>(
        ".cue,.rw-read,.hook,a[href^='#'],[data-unseal]",
      );
      if (!button) return;
      const section = button.closest("section");
      const anchor = button.getAttribute("href");
      let dest: HTMLElement | null = null;
      if (anchor) dest = document.getElementById(anchor.slice(1));
      else if (section && button.matches(".hook")) {
        const sections = Array.from(
          main.querySelectorAll<HTMLElement>("section"),
        );
        dest = sections[sections.indexOf(section) + 1];
      } else dest = section;
      if (!dest) return;
      e.preventDefault();
      e.stopPropagation();
      const card = button.matches(".cue,[data-unseal]");
      if (card && unfolding === dest) return;
      stop();
      if (card) {
        unfolding = dest;
        dest.setAttribute("data-unfolding", "");
      }
      const reveal =
        !royal &&
        (dest.matches(".couple,.families,.holy,.order,.reception,.closing") ||
          (!anchor && dest.matches(".opening,.invite-env")));
      const stopAt = button.dataset.stopAt;
      const target = () =>
        button.matches(".cue") || dest.matches(".reception[data-landing]")
          ? landing(dest, stopAt)
          : reveal
            ? end(dest)
            : offset(dest);
      const distance = Math.abs(target() - scrollY) / innerHeight;
      glide(
        target,
        stopAt && paper === dest
          ? chapelDuration
          : button.matches(".cue")
            ? Math.min(2450, 850 + distance * 1200)
            : Math.min(1750, 670 + distance * 400),
        () => {
          finishCard();
          if (anchor && location.hash !== anchor)
            history.replaceState(history.state, "", anchor);
          if (stopAt) {
            button.focus({ preventScroll: true });
            return;
          }
          if (!dest.hasAttribute("tabindex")) dest.tabIndex = -1;
          dest.focus({ preventScroll: true });
        },
      );
    }
    // Intercept only the original next-scene buttons. Let menu links
    // hide their menu through React before handling the jump.
    const click = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest("nav a")) return;
      navigate(e);
    };
    const menuClick = (e: MouseEvent) => {
      if (
        e.target instanceof Element &&
        main.contains(e.target) &&
        e.target.closest("nav a")
      )
        navigate(e);
    };
    main.addEventListener("click", click, true);
    document.addEventListener("click", menuClick);
    const events = ["pointerdown", "touchstart", "touchmove", "keydown"];
    events.forEach((name) =>
      window.addEventListener(name, cancel, { passive: true }),
    );
    if (main.hasAttribute("data-concise"))
      window.addEventListener("wheel", wheel, { passive: false });
    else window.addEventListener("wheel", cancel, { passive: true });
    document.addEventListener("visibilitychange", stop);
    motion.addEventListener("change", stop);
    return () => {
      finishCard();
      cancelAnimationFrame(frame);
      window.clearTimeout(dwell);
      main.removeEventListener("click", click, true);
      document.removeEventListener("click", menuClick);
      events.forEach((name) => window.removeEventListener(name, cancel));
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("wheel", cancel);
      document.removeEventListener("visibilitychange", stop);
      motion.removeEventListener("change", stop);
    };
  }, [root]);
  return { playing, toggleTour: () => start.current() };
}

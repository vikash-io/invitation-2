import { useEffect, useRef, useState } from "react";

export const photoDuration = 5000;

export function useSlideshow(
  enabled: boolean,
  index: number,
  advance: () => void,
) {
  const album = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const [touching, setTouching] = useState(false);
  const rotating = playing && visible && !enlarged && !touching;

  useEffect(() => {
    if (!enabled || !album.current) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setPlaying(!motion.matches);
    updateMotion();
    motion.addEventListener("change", updateMotion);
    let inView = false;
    const updateVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.intersectionRatio >= 0.5;
        updateVisibility();
      },
      { threshold: 0.5 },
    );
    observer.observe(album.current);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, [enabled]);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => advance(), photoDuration);
    return () => window.clearTimeout(timer);
  }, [index, rotating, advance]);

  return { album, playing, setPlaying, rotating, setEnlarged, setTouching };
}

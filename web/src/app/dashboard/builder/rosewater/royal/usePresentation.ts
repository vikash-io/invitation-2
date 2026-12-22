"use client";

import { useEffect, type RefObject } from "react";

// Observe the stationary sections, not the transforming faces. Re-arm only
// when fully off screen so a small scroll reversal cannot restart a scene.
export function usePresentation(root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const site = root.current?.closest("[data-royal]");
    if (!site) return;
    const subjects = site.querySelectorAll<HTMLElement>(
      "#verse,#vows,#families,#families figure,#album,#ceremony,#reception,#blessing",
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const item of entries) {
          if (!item.isIntersecting) item.target.removeAttribute("data-present");
          else if (
            item.intersectionRatio >= 0.25 ||
            item.intersectionRect.height >= innerHeight * 0.55
          )
            item.target.setAttribute("data-present", "");
        }
      },
      { threshold: [0, 0.12, 0.25, 0.55] },
    );
    subjects.forEach((node) => {
      node.setAttribute("data-staged", "");
      observer.observe(node);
    });
    return () => {
      observer.disconnect();
      subjects.forEach((node) => {
        node.removeAttribute("data-staged");
        node.removeAttribute("data-present");
      });
    };
  }, [root]);
}

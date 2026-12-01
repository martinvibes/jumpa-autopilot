"use client";

import { useCallback } from "react";

// Plays each below-the-fold `.reveal*` element as it scrolls in. Only JS hides anything,
// so with JS off the page renders at rest; elements that can never intersect are skipped.

const TARGETS =
  ".reveal, .reveal-left, .reveal-right, .reveal-zoom, .reveal-bar";

/** Hold the reveal until the element's top edge is a little way onto the screen. */
const ROOT_MARGIN = "0px 0px -12% 0px";

function watch(node: HTMLElement): () => void {
  const doc = node.ownerDocument;
  const view = doc.defaultView;
  if (!view) return () => {};

  const fold = view.innerHeight;
  const waiting = new Set<HTMLElement>();

  function show(el: HTMLElement) {
    waiting.delete(el);
    delete el.dataset.revealWait;
    el.dataset.revealIn = "";
    observer.unobserve(el);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) show(entry.target as HTMLElement);
      }
    },
    { rootMargin: ROOT_MARGIN },
  );

  // At the foot of the page nothing is below the fold any more, so release the rest.
  const flush = () => {
    const end = doc.documentElement.scrollHeight - view.innerHeight;
    if (view.scrollY < end - 2) return;
    for (const el of [...waiting]) show(el);
    view.removeEventListener("scroll", flush);
  };

  for (const el of doc.querySelectorAll<HTMLElement>(TARGETS)) {
    if (!el.getClientRects().length) continue;
    const box = el.getBoundingClientRect();
    if (box.top < fold) continue;
    // Clipped sideways by a horizontal scroller, so it never intersects.
    if (box.right <= 0 || box.left >= view.innerWidth) continue;
    el.dataset.revealWait = "";
    waiting.add(el);
    observer.observe(el);
  }

  view.addEventListener("scroll", flush, { passive: true });

  return () => {
    observer.disconnect();
    view.removeEventListener("scroll", flush);
  };
}

export function RevealObserver() {
  const attach = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    return watch(node);
  }, []);

  return <span ref={attach} hidden />;
}

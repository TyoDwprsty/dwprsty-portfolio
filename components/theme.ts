"use client";

import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

function read(): Theme {
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

/** The current theme, kept in sync with the class on <html>. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => "dark");
}

let switching = false;

const ORIGIN_NAME = "theme-origin";

/**
 * Center of the origin element in the view transition's own coordinate space.
 *
 * On mobile the transition layer (the "snapshot containing block") starts under
 * the browser's URL bar, while getBoundingClientRect() starts below it, so a
 * circle placed at the button's client position lands a URL bar too high. The
 * button is captured as its own view-transition group, and the browser places
 * that group in the right space, so its position is read from there.
 */
function centerInSnapshot(root: HTMLElement): { x: number; y: number } | null {
  try {
    const s = getComputedStyle(root, `::view-transition-group(${ORIGIN_NAME})`);
    const w = parseFloat(s.width);
    const h = parseFloat(s.height);
    if (!s.transform || s.transform === "none" || !(w > 0) || !(h > 0)) return null;
    const m = new DOMMatrixReadOnly(s.transform);
    return { x: m.e + w / 2, y: m.f + h / 2 };
  } catch {
    return null;
  }
}

/** Size of the view transition layer; taller than the viewport while the URL bar shows. */
function snapshotSize(root: HTMLElement): { w: number; h: number } {
  const s = getComputedStyle(root, "::view-transition");
  const w = parseFloat(s.width);
  const h = parseFloat(s.height);
  return {
    w: w > 0 ? w : window.innerWidth,
    h: h > 0 ? Math.max(h, window.innerHeight) : window.innerHeight,
  };
}

/**
 * Switches theme with a feathered circular reveal that grows from `originEl`
 * (usually the toggle button). Falls back to a color cross-fade.
 */
export function switchTheme(originEl?: HTMLElement | null) {
  if (switching) return;
  const root = document.documentElement;
  const next: Theme = read() === "dark" ? "light" : "dark";

  const apply = () => {
    root.classList.remove("light", "dark");
    root.classList.add(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {}
  };

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canTransition = typeof document.startViewTransition === "function";

  if (reduced || !canTransition) {
    root.classList.add("theme-fade");
    apply();
    window.setTimeout(() => root.classList.remove("theme-fade"), 750);
    return;
  }

  switching = true;
  const rect = originEl?.getBoundingClientRect();
  // Client position; only a fallback for browsers where the snapshot read below fails.
  let x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  let y = rect ? rect.top + rect.height / 2 : 0;

  // Named only for this one transition: two elements with the same name abort it,
  // and there is a toggle in both the desktop and the mobile navbar.
  originEl?.style.setProperty("view-transition-name", ORIGIN_NAME);
  root.classList.add("theme-switching");
  const transition = document.startViewTransition(apply);
  transition.ready
    .then(() => {
      const center = originEl ? centerInSnapshot(root) : null;
      if (center) ({ x, y } = center);
      const { w, h } = snapshotSize(root);
      // The mask is a feathered circle; it must end large enough to cover the far corner.
      const r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) * 1.45;

      root.animate(
        {
          maskSize: ["0px 0px", `${r * 2}px ${r * 2}px`],
          maskPosition: [`${x}px ${y}px`, `${x - r}px ${y - r}px`],
        },
        {
          duration: 1100,
          easing: "cubic-bezier(0.65, 0, 0.25, 1)",
          // Hold the last frame until the transition tears down; otherwise the mask
          // snaps back to its CSS default and the corners show the old theme for a frame.
          fill: "both",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    .catch(() => {});
  transition.finished.finally(() => {
    originEl?.style.removeProperty("view-transition-name");
    root.classList.remove("theme-switching");
    switching = false;
  });
}

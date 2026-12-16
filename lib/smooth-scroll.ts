// Eased in-page scrolling. Native `behavior: "smooth"` is short and linear and
// differs per browser; this glides with an ease-in-out curve whose duration grows
// with the distance, and lets go as soon as the visitor scrolls on their own.

/**
 * Dispatched on window when a glide starts and when it ends, whoever started it,
 * so the navbar can move its highlight straight to the target instead of
 * flickering through every section the page passes.
 */
export const GLIDE_EVENT = "glide";
export type GlideDetail =
  | { phase: "start"; id: string }
  /** `arrived` is false when the visitor took over, or another glide started, on the way. */
  | { phase: "end"; id: string; arrived: boolean };

const emit = (detail: GlideDetail) =>
  window.dispatchEvent(new CustomEvent<GlideDetail>(GLIDE_EVENT, { detail }));

let frame = 0;
let cancel: (() => void) | null = null;

// Cubic rather than quartic: gets moving sooner, so the glide feels quick, not sluggish.
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Scrolls to the element with this id. Returns false if there is no such element. */
export function smoothScrollTo(id: string, { offset = 0 }: { offset?: number } = {}): boolean {
  const el = document.getElementById(id);
  if (!el) return false;

  cancel?.();
  const start = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const target = Math.min(max, Math.max(0, el.getBoundingClientRect().top + start - offset));
  const distance = target - start;
  emit({ phase: "start", id });

  if (Math.abs(distance) < 2) {
    emit({ phase: "end", id, arrived: true });
    return true;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo({ top: target, behavior: "instant" });
    emit({ phase: "end", id, arrived: true });
    return true;
  }

  // ~0.45s for a screen's worth, never more than 0.85s however far.
  const duration = Math.min(850, 320 + Math.abs(distance) * 0.18);
  const t0 = performance.now();

  const stop = (arrived: boolean) => {
    cancelAnimationFrame(frame);
    window.removeEventListener("wheel", interrupt);
    window.removeEventListener("touchstart", interrupt);
    window.removeEventListener("keydown", interrupt);
    cancel = null;
    emit({ phase: "end", id, arrived });
  };
  const interrupt = () => stop(false);
  // The visitor takes over: wheel, touch or keys stop the glide where it is.
  window.addEventListener("wheel", interrupt, { passive: true });
  window.addEventListener("touchstart", interrupt, { passive: true });
  window.addEventListener("keydown", interrupt);
  cancel = interrupt;

  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / duration);
    // "instant" so a global `scroll-behavior: smooth` can't smooth every frame.
    window.scrollTo({ top: start + distance * easeInOutCubic(t), behavior: "instant" });
    if (t < 1) frame = requestAnimationFrame(step);
    else stop(true);
  };
  frame = requestAnimationFrame(step);
  return true;
}

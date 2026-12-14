"use client";

import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/context/language-context";
import type { GalleryImage } from "@/lib/projects";

const EASE = [0.22, 1, 0.36, 1] as const;
const SWIPE_DISTANCE = 80;
const SWIPE_VELOCITY = 500;

const noop = () => () => {};

const slide = {
  enter: (dir: number) => ({ x: dir >= 0 ? "100%" : "-100%", opacity: 0.4 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir >= 0 ? "-100%" : "100%", opacity: 0.4 }),
};

/** The case study slides: swipe, arrow keys, dots, thumbnails, and full screen. */
export function GallerySlider({ images, title }: { images: GalleryImage[]; title: string }) {
  const { t } = useLanguage();
  const [[index, dir], setState] = useState<[number, number]>([0, 0]);
  const [fullscreen, setFullscreen] = useState(false);
  const dragged = useRef(false);
  // The full-screen view is portalled to <body>, which only exists after hydration.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const count = images.length;
  const current = images[index];

  const go = useCallback(
    (d: number) => setState(([i]) => [(i + d + count) % count, d]),
    [count]
  );
  const goTo = (i: number) => setState(([cur]) => [i, i >= cur ? 1 : -1]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) go(1);
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) go(-1);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  };

  // Full screen: arrows and Esc anywhere, and the page behind it doesn't scroll.
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen, go]);

  if (count === 0) return null;

  const stage = (inFullscreen: boolean) => (
    <AnimatePresence initial={false} custom={dir} mode="popLayout">
      <motion.div
        key={index}
        custom={dir}
        variants={slide}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ duration: 0.6, ease: EASE }}
        drag={count > 1 ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.18}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={onDragEnd}
        onClick={() => {
          if (dragged.current) {
            dragged.current = false;
            return;
          }
          if (!inFullscreen) setFullscreen(true);
        }}
        className={`absolute inset-0 touch-pan-y ${inFullscreen ? "" : "cursor-zoom-in"}`}
      >
        {/* Soft blurred copy fills the frame behind images that aren't 16:9. */}
        {!inFullscreen && (
          <Image
            src={current.url}
            alt=""
            aria-hidden="true"
            fill
            unoptimized
            className="scale-110 object-cover opacity-40 blur-2xl"
            sizes="10vw"
          />
        )}
        <Image
          src={current.url}
          alt={current.caption || `${title} — ${index + 1}/${count}`}
          fill
          unoptimized
          draggable={false}
          priority={index === 0 && !inFullscreen}
          className="pointer-events-none object-contain select-none"
          sizes={inFullscreen ? "100vw" : "(min-width: 1152px) 1104px, 100vw"}
        />
      </motion.div>
    </AnimatePresence>
  );

  const arrows = (big: boolean) =>
    count > 1 && (
      <>
        <ArrowBtn label={t("cs_prev_slide")} side="left" big={big} onClick={() => go(-1)}>
          <ChevronLeft size={big ? 26 : 22} />
        </ArrowBtn>
        <ArrowBtn label={t("cs_next_slide")} side="right" big={big} onClick={() => go(1)}>
          <ChevronRight size={big ? 26 : 22} />
        </ArrowBtn>
      </>
    );

  const counter = (
    <span className="rounded-full bg-black/60 px-3 py-1 font-mono text-xs font-semibold tracking-wider text-white backdrop-blur">
      {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
    </span>
  );

  return (
    <div className="flex flex-col gap-4">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={title}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="group relative aspect-video overflow-hidden rounded-3xl border border-muted bg-card shadow-[0_30px_80px_-40px_rgba(203,41,87,0.45)] outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {stage(false)}
        {arrows(false)}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between p-4">
          {counter}
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            aria-label={t("cs_fullscreen")}
            title={t("cs_fullscreen")}
            className="pointer-events-auto grid size-9 cursor-pointer place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-primary"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {current.caption && (
          <motion.p
            key={current.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3 }}
            className="text-center text-sm text-secondary"
          >
            {current.caption}
          </motion.p>
        )}
      </AnimatePresence>

      {count > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-1 py-1">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`${i + 1} / ${count}`}
              aria-current={i === index}
              className={`relative h-12 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-[border-color,opacity] duration-300 sm:h-14 sm:w-24 ${
                i === index ? "border-primary opacity-100" : "border-transparent opacity-50 hover:opacity-90"
              }`}
            >
              <Image src={img.url} alt="" fill unoptimized className="object-cover" sizes="96px" />
            </button>
          ))}
        </div>
      )}

      {mounted &&
        createPortal(
          <AnimatePresence>
            {fullscreen && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 z-[100] flex flex-col bg-black/95 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between p-4">
                  {counter}
                  <button
                    type="button"
                    onClick={() => setFullscreen(false)}
                    aria-label={t("cs_close")}
                    title={t("cs_close")}
                    autoFocus
                    className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-primary"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="relative flex-1 overflow-hidden">
                  {stage(true)}
                  {arrows(true)}
                </div>
                <p className="min-h-14 px-6 py-4 text-center text-sm text-white/80">{current.caption}</p>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

function ArrowBtn({
  children,
  label,
  side,
  big,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  side: "left" | "right";
  big: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`absolute top-1/2 z-10 grid -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-black/55 text-white backdrop-blur transition-[background-color,opacity] duration-300 hover:bg-primary ${
        side === "left" ? "left-3 sm:left-4" : "right-3 sm:right-4"
      } ${big ? "size-12" : "size-10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"}`}
    >
      {children}
    </button>
  );
}

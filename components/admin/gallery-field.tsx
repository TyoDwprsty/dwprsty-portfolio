"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ImagePlus, Star, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Spinner } from "@/components/ui/spinner";
import { MAX_GALLERY_IMAGES, shortId, type GalleryImage } from "@/lib/projects";
import { inputClass } from "./fields";
import { ACCEPT_ATTR, uploadImage } from "./image-upload";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The slides of a case study. Images upload as soon as they are picked; the
 * list itself is saved with the project. The first image is the cover.
 */
export function GalleryField({
  images,
  onChange,
}: {
  images: GalleryImage[];
  onChange: (images: GalleryImage[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  // Uploads finish one by one; keep appending to the latest list, not a stale one.
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  }, [images]);

  const room = MAX_GALLERY_IMAGES - images.length - uploading;

  const addFiles = async (files: File[]) => {
    setErrors([]);
    const picked = files.slice(0, Math.max(0, room));
    const skipped = files.length - picked.length;
    if (skipped > 0) setErrors([`Only ${MAX_GALLERY_IMAGES} images per project; ${skipped} skipped.`]);

    setUploading((n) => n + picked.length);
    for (const file of picked) {
      try {
        const url = await uploadImage(file);
        const next = [...latest.current, { id: shortId(), url, caption: "" }];
        latest.current = next;
        onChange(next);
      } catch (err) {
        setErrors((e) => [...e, err instanceof Error ? err.message : `Uploading "${file.name}" failed.`]);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const update = (i: number, patch: Partial<GalleryImage>) =>
    onChange(images.map((img, j) => (j === i ? { ...img, ...patch } : img)));
  const move = (i: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [item] = next.splice(i, 1);
    next.splice(to, 0, item);
    onChange(next);
  };
  const remove = (i: number) => onChange(images.filter((_, j) => j !== i));

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
    if (files.length) void addFiles(files);
  };

  return (
    <div className="flex flex-col gap-4">
      {images.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {images.map((img, i) => (
              <motion.div
                key={img.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.4, ease: EASE }}
                className={`group overflow-hidden rounded-2xl border bg-background ${
                  i === 0 ? "border-primary/50 shadow-[0_0_28px_-16px_var(--primary)]" : "border-muted"
                }`}
              >
                <div className="relative aspect-video bg-muted/40">
                  <Image src={img.url} alt={img.caption || `Slide ${i + 1}`} fill unoptimized className="object-cover" sizes="400px" />
                  <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur">
                    {i === 0 ? "Cover" : String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="absolute top-2 right-2 flex gap-1 opacity-100 transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    {i !== 0 && (
                      <OverlayBtn label="Use as cover" onClick={() => move(i, 0)}>
                        <Star size={14} />
                      </OverlayBtn>
                    )}
                    <OverlayBtn label="Move left" onClick={() => move(i, i - 1)} disabled={i === 0}>
                      <ArrowLeft size={14} />
                    </OverlayBtn>
                    <OverlayBtn label="Move right" onClick={() => move(i, i + 1)} disabled={i === images.length - 1}>
                      <ArrowRight size={14} />
                    </OverlayBtn>
                    <OverlayBtn label="Remove image" danger onClick={() => remove(i)}>
                      <X size={14} />
                    </OverlayBtn>
                  </div>
                </div>
                <div className="p-3">
                  <input
                    value={img.caption}
                    onChange={(e) => update(i, { caption: e.target.value })}
                    placeholder="Caption (optional)"
                    aria-label={`Caption for slide ${i + 1}`}
                    className={`${inputClass} h-10 text-[13.5px]`}
                  />
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        disabled={room <= 0}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center transition-[border-color,background-color] duration-500 disabled:cursor-not-allowed disabled:opacity-50 ${
          dragging ? "border-primary bg-primary/10" : "border-muted hover:border-primary/60 hover:bg-primary/5"
        }`}
      >
        {uploading > 0 ? (
          <>
            <Spinner className="size-5 text-primary" />
            <span className="text-sm font-semibold text-foreground">
              Uploading {uploading} {uploading === 1 ? "image" : "images"}…
            </span>
          </>
        ) : (
          <>
            <ImagePlus size={22} className="text-primary" />
            <span className="text-sm font-semibold text-foreground">
              {images.length === 0 ? "Add photos" : "Add more photos"}
            </span>
          </>
        )}
        <span className="text-[12.5px] text-muted-foreground">
          Click or drop images here. JPG, PNG, WebP, AVIF or GIF. Compressed automatically. {images.length}/
          {MAX_GALLERY_IMAGES}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void addFiles(files);
        }}
      />

      {errors.length > 0 && (
        <ul className="flex flex-col gap-1">
          {errors.map((err, i) => (
            <li key={i} className="text-[12.5px] font-medium text-destructive">
              {err}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OverlayBtn({
  children,
  label,
  onClick,
  disabled,
  danger,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-8 cursor-pointer place-items-center rounded-full bg-black/65 text-white backdrop-blur transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? "hover:bg-destructive" : "hover:bg-primary"
      }`}
    >
      {children}
    </button>
  );
}

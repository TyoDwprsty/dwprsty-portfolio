"use client";

const MAX_WIDTH = 2400;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

export const ACCEPT_ATTR = ACCEPTED.join(",");

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Scales the image down to MAX_WIDTH and re-encodes it as WebP (JPEG where the
 * browser can't encode WebP), so uploads stay small. GIFs are sent as they are
 * to keep their animation.
 */
async function compress(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_WIDTH / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    let blob = await canvasToBlob(canvas, "image/webp", 0.9);
    if (!blob || blob.type !== "image/webp") blob = await canvasToBlob(canvas, "image/jpeg", 0.9);
    if (!blob) return file;

    // Already-small originals can come out larger; keep whichever is smaller.
    return blob.size < file.size || scale < 1 ? blob : file;
  } finally {
    bitmap.close();
  }
}

/** Compresses and uploads one image; resolves to its public URL. */
export async function uploadImage(file: File): Promise<string> {
  if (!ACCEPTED.includes(file.type)) {
    throw new Error(`"${file.name}" is not a JPG, PNG, WebP, AVIF or GIF image.`);
  }

  const blob = await compress(file);
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      file.type === "image/gif"
        ? `"${file.name}" is over 4 MB. GIFs are not compressed; use a shorter or smaller one.`
        : `"${file.name}" is still over 4 MB after compression.`
    );
  }

  const form = new FormData();
  form.append("file", blob, file.name);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error || `Uploading "${file.name}" failed.`);
  return data.url;
}

import { createHash } from "node:crypto";
import { isAuthenticated } from "@/lib/auth";
import { IMAGE_TYPES, publicUrl, storage } from "@/lib/storage";

// Keeps uploads small and predictable behind any reverse proxy; the admin compresses images in the
// browser first, so real uploads are far below this.
const MAX_BYTES = 4 * 1024 * 1024;

/** Stores one project image and returns its public URL. */
export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return Response.json({ error: "Your session has expired. Please log in again." }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file received." }, { status: 400 });

  const ext = IMAGE_TYPES[file.type];
  if (!ext) {
    return Response.json({ error: "Unsupported format. Use JPG, PNG, WebP, AVIF or GIF." }, { status: 415 });
  }
  if (file.size === 0) return Response.json({ error: "The file is empty." }, { status: 400 });
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "The image is larger than 4 MB, even after compression." }, { status: 413 });
  }

  const body = new Uint8Array(await file.arrayBuffer());
  const key = `projects/${createHash("sha256").update(body).digest("hex").slice(0, 24)}.${ext}`;

  try {
    await storage().put(key, body, file.type);
  } catch (err) {
    console.error("Image upload failed:", err);
    return Response.json({ error: "Couldn't store the image. Check the storage settings." }, { status: 500 });
  }

  return Response.json({ url: publicUrl(key) });
}

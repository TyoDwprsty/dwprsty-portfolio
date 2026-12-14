import { GetObjectCommand, PutObjectCommand, S3Client, S3ServiceException } from "@aws-sdk/client-s3";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Where uploaded project images live.
 *
 * - A folder on disk: <STORAGE_DIR or ./storage>/uploads. In Docker, mount a
 *   volume at /app/storage so uploads survive redeploys.
 * - S3-compatible object storage (Cloudflare R2, MinIO, ...) instead, when the
 *   S3_* variables are set.
 *
 * Visitors load files from S3_PUBLIC_URL when the bucket is public; otherwise
 * through this app at /files/<key> (app/files/[...path]/route.ts).
 */
export type StoredFile = { body: Uint8Array; contentType: string };

interface Storage {
  driver: "s3" | "local";
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<StoredFile | null>;
}

/** Keys are content hashes, so a file never changes: it can be cached forever. */
export const IMMUTABLE = "public, max-age=31536000, immutable";

export const IMAGE_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/avif": "avif",
};
const MIME_BY_EXT = Object.fromEntries(Object.entries(IMAGE_TYPES).map(([mime, ext]) => [ext, mime]));

/** Upload keys look like "projects/<24 hex chars>.webp". */
export const KEY_PATTERN = /^projects\/[a-f0-9]{24}\.(webp|jpg|png|gif|avif)$/;

export function mimeOf(key: string) {
  return MIME_BY_EXT[key.split(".").pop() ?? ""] ?? "application/octet-stream";
}

export function publicUrl(key: string) {
  const base = process.env.S3_PUBLIC_URL?.replace(/\/+$/, "");
  return base ? `${base}/${key}` : `/files/${key}`;
}

function s3Storage(): Storage | null {
  const { S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_BUCKET } = process.env;
  if (!S3_ENDPOINT || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY || !S3_BUCKET) return null;

  const Bucket = S3_BUCKET;
  const s3 = new S3Client({
    endpoint: S3_ENDPOINT,
    region: S3_REGION || "auto",
    credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
    forcePathStyle: true,
    // S3-compatible stores don't all accept the SDK's default checksum headers.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  return {
    driver: "s3",
    async put(key, body, contentType) {
      await s3.send(
        new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: contentType, CacheControl: IMMUTABLE })
      );
    },
    async get(key) {
      try {
        const res = await s3.send(new GetObjectCommand({ Bucket, Key: key }));
        if (!res.Body) return null;
        return { body: await res.Body.transformToByteArray(), contentType: res.ContentType || mimeOf(key) };
      } catch (err) {
        if (err instanceof S3ServiceException && (err.$metadata.httpStatusCode === 404 || err.name === "NoSuchKey")) {
          return null;
        }
        throw err;
      }
    },
  };
}

// STORAGE_DIR lets a deployment point this at a mounted volume. The
// turbopackIgnore hints keep the build from tracing the whole project because
// of this runtime path.
const LOCAL_DIR = path.join(
  /*turbopackIgnore: true*/ process.env.STORAGE_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "storage"),
  "uploads"
);

function localPath(key: string) {
  const file = path.join(/*turbopackIgnore: true*/ LOCAL_DIR, key);
  if (!file.startsWith(LOCAL_DIR + path.sep)) throw new Error("Invalid key");
  return file;
}

function diskStorage(): Storage {
  return {
    driver: "local",
    async put(key, body) {
      const file = localPath(key);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, body);
    },
    async get(key) {
      try {
        const file = localPath(key);
        await stat(file);
        return { body: new Uint8Array(await readFile(file)), contentType: mimeOf(key) };
      } catch {
        return null;
      }
    },
  };
}

let instance: Storage | null = null;

export function storage() {
  instance ??= s3Storage() ?? diskStorage();
  return instance;
}

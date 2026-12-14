import type { Project } from "@prisma/client";

export type GalleryImage = { id: string; url: string; caption: string };
export type Metric = { id: string; value: string; label: string; label_id: string };

/**
 * A project as the admin editor and the public pages hold it: no nulls and
 * parsed JSON, so it can be passed straight to client components.
 */
export type ProjectDraft = {
  /** Real id, or `new-…` for a project that has not been saved yet. */
  id: string;
  slug: string;
  title: string;
  description: string;
  description_id: string;
  project_details: string;
  project_details_id: string;
  challenge: string;
  challenge_id: string;
  solution: string;
  solution_id: string;
  impact: string;
  impact_id: string;
  metrics: Metric[];
  gallery: GalleryImage[];
  role: string;
  client: string;
  timeline: string;
  techstack: string;
  project_url: string;
  repo_url: string;
  published: boolean;
};

export type ProjectField = Exclude<keyof ProjectDraft, "id">;

export const NEW_ID_PREFIX = "new-";
export const MAX_GALLERY_IMAGES = 20;
export const MAX_METRICS = 8;

export function isNewProject(id: string) {
  return id.startsWith(NEW_ID_PREFIX);
}

export function shortId() {
  return crypto.randomUUID().slice(0, 8);
}

const str = (v: unknown, max = 5000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Only images uploaded through the admin (or a plain https URL) are accepted. */
export function isSafeImageUrl(url: string) {
  return /^\/files\/[a-z0-9/_.-]+$/i.test(url) || /^https:\/\/[^\s"'<>]+$/i.test(url);
}

export function parseGallery(value: unknown): GalleryImage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((v) => ({ id: str(v.id, 40) || shortId(), url: str(v.url, 1000), caption: str(v.caption, 300) }))
    .filter((img) => isSafeImageUrl(img.url))
    .slice(0, MAX_GALLERY_IMAGES);
}

export function parseMetrics(value: unknown): Metric[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((v) => ({
      id: str(v.id, 40) || shortId(),
      value: str(v.value, 40),
      label: str(v.label, 200),
      label_id: str(v.label_id, 200),
    }))
    .filter((m) => m.value || m.label)
    .slice(0, MAX_METRICS);
}

export function toDraft(p: Project): ProjectDraft {
  return {
    id: p.id,
    slug: p.slug ?? "",
    title: p.title,
    description: p.description,
    description_id: p.description_id ?? "",
    project_details: p.project_details,
    project_details_id: p.project_details_id ?? "",
    challenge: p.challenge,
    challenge_id: p.challenge_id ?? "",
    solution: p.solution,
    solution_id: p.solution_id ?? "",
    impact: p.impact,
    impact_id: p.impact_id ?? "",
    metrics: parseMetrics(p.metrics),
    gallery: parseGallery(p.gallery),
    role: p.role,
    client: p.client,
    timeline: p.timeline,
    techstack: p.techstack,
    project_url: p.project_url,
    repo_url: p.repo_url,
    published: p.published,
  };
}

export function splitTechstack(techstack: string) {
  return techstack
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/** "My Cool App!" -> "my-cool-app" */
export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Adds https:// to links typed without a scheme. */
export function externalUrl(url: string) {
  const u = url.trim();
  if (!u) return "";
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

/** Indonesian text when the visitor reads Indonesian and it exists, else English. */
export function pick(lang: "en" | "id", en: string, id: string) {
  return lang === "id" && id.trim() ? id : en;
}

/** What the home page needs per project; keeps the full story out of its payload. */
export type ProjectCardData = Pick<
  ProjectDraft,
  "id" | "slug" | "title" | "description" | "description_id" | "techstack" | "role" | "timeline"
> & { cover: string | null };

export function toCardData(p: Project): ProjectCardData {
  return {
    id: p.id,
    slug: p.slug ?? p.id,
    title: p.title,
    description: p.description,
    description_id: p.description_id ?? "",
    techstack: p.techstack,
    role: p.role,
    timeline: p.timeline,
    cover: parseGallery(p.gallery)[0]?.url ?? null,
  };
}

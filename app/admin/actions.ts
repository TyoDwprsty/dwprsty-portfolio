"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth";
import {
  isNewProject,
  parseGallery,
  parseMetrics,
  slugify,
  toDraft,
  type ProjectDraft,
  type ProjectField,
} from "@/lib/projects";

export type SaveIssue = { id: string; field: ProjectField; message: string };

export type SaveResult =
  | { ok: true; projects: ProjectDraft[] }
  | { ok: false; error: string; issues?: SaveIssue[] };

const text = (v: unknown, max = 20000) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function clean(p: ProjectDraft): ProjectDraft {
  const title = text(p.title, 200);
  return {
    id: text(p.id, 64),
    slug: slugify(text(p.slug, 200) || title),
    title,
    description: text(p.description, 500),
    description_id: text(p.description_id, 500),
    project_details: text(p.project_details),
    project_details_id: text(p.project_details_id),
    challenge: text(p.challenge),
    challenge_id: text(p.challenge_id),
    solution: text(p.solution),
    solution_id: text(p.solution_id),
    impact: text(p.impact),
    impact_id: text(p.impact_id),
    metrics: parseMetrics(p.metrics),
    gallery: parseGallery(p.gallery),
    role: text(p.role, 120),
    client: text(p.client, 120),
    timeline: text(p.timeline, 120),
    techstack: text(p.techstack, 500),
    project_url: text(p.project_url, 500),
    repo_url: text(p.repo_url, 500),
    published: p.published !== false,
  };
}

/**
 * Saves every change made in the admin editor in one transaction:
 * `upserts` are new or edited projects (in the order shown, newest first),
 * `deletedIds` are projects removed from the list.
 */
export async function saveProjects(changes: {
  upserts: ProjectDraft[];
  deletedIds: string[];
}): Promise<SaveResult> {
  if (!(await isAuthenticated())) {
    return { ok: false, error: "Your session has expired. Please log in again." };
  }

  const upserts = changes.upserts.map(clean);
  const deletedIds = changes.deletedIds.map(String).filter((id) => !isNewProject(id));

  const issues: SaveIssue[] = [];
  for (const p of upserts) {
    if (!p.title) issues.push({ id: p.id, field: "title", message: "Title is required." });
    if (!p.description)
      issues.push({ id: p.id, field: "description", message: "Short description (EN) is required." });
    if (!p.slug && p.title)
      issues.push({ id: p.id, field: "slug", message: "Use at least one letter or number in the URL." });
  }

  // Slugs must be unique: within this save, and against projects not being changed.
  const seen = new Map<string, string>();
  for (const p of upserts) {
    if (!p.slug) continue;
    if (seen.has(p.slug)) issues.push({ id: p.id, field: "slug", message: "Another project already uses this URL." });
    else seen.set(p.slug, p.id);
  }
  const taken = await prisma.project.findMany({
    where: { slug: { in: [...seen.keys()] } },
    select: { id: true, slug: true },
  });
  const changing = new Set([...upserts.map((p) => p.id), ...deletedIds]);
  for (const row of taken) {
    if (changing.has(row.id)) continue;
    const id = seen.get(row.slug!);
    if (id) issues.push({ id, field: "slug", message: "Another project already uses this URL." });
  }

  if (issues.length > 0) {
    return { ok: false, error: "Some fields need attention before saving.", issues };
  }

  const data = (p: ProjectDraft) => ({
    slug: p.slug,
    title: p.title,
    description: p.description,
    description_id: p.description_id || null,
    project_details: p.project_details,
    project_details_id: p.project_details_id || null,
    challenge: p.challenge,
    challenge_id: p.challenge_id || null,
    solution: p.solution,
    solution_id: p.solution_id || null,
    impact: p.impact,
    impact_id: p.impact_id || null,
    metrics: p.metrics,
    gallery: p.gallery,
    role: p.role,
    client: p.client,
    timeline: p.timeline,
    techstack: p.techstack,
    project_url: p.project_url,
    repo_url: p.repo_url,
    published: p.published,
  });

  // The site lists projects newest first, so the new project at the top of the
  // editor gets the latest timestamp.
  const created = upserts.filter((p) => isNewProject(p.id));
  const existing = upserts.filter((p) => !isNewProject(p.id));
  const now = Date.now();

  try {
    await prisma.$transaction([
      prisma.project.deleteMany({ where: { id: { in: deletedIds } } }),
      // Free the slugs of edited projects first, so two projects can swap URLs.
      ...existing.map((p) => prisma.project.update({ where: { id: p.id }, data: { slug: null } })),
      ...existing.map((p) => prisma.project.update({ where: { id: p.id }, data: data(p) })),
      ...created.map((p, i) =>
        prisma.project.create({ data: { ...data(p), created_at: new Date(now - i) } })
      ),
    ]);
  } catch (err) {
    console.error("Failed to save projects:", err);
    return { ok: false, error: "Couldn't save. Reload the page and try again." };
  }

  // Home page and every case study page.
  revalidatePath("/", "layout");

  const projects = await prisma.project.findMany({ orderBy: { created_at: "desc" } });
  return { ok: true, projects: projects.map(toDraft) };
}

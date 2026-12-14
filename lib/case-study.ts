import { cache } from "react";
import type { Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseGallery } from "@/lib/projects";
import type { NextProject } from "@/components/case-study/case-study";

/** A published project by its URL (or, for older links, by its id). */
export const getPublishedProject = cache(async (slug: string) => {
  try {
    return await prisma.project.findFirst({
      where: { published: true, OR: [{ slug }, { id: slug }] },
    });
  } catch (error) {
    console.error("Failed to load case study:", error);
    return null;
  }
});

/** The published project listed after this one on the home page (wrapping around). */
export async function getNextProject(current: Project): Promise<NextProject | null> {
  try {
    const list = await prisma.project.findMany({
      where: { published: true },
      orderBy: { created_at: "desc" },
      select: { id: true, slug: true, title: true, gallery: true },
    });
    if (list.length < 2) return null;
    const i = list.findIndex((p) => p.id === current.id);
    const next = list[(i + 1) % list.length];
    if (next.id === current.id) return null;
    return { slug: next.slug ?? next.id, title: next.title, cover: parseGallery(next.gallery)[0]?.url ?? null };
  } catch {
    return null;
  }
}

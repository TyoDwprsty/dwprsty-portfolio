import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseStudy from "@/components/case-study/case-study";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toDraft } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Preview — Dprasetyo",
  robots: { index: false, follow: false },
};

/** Admin-only view of a case study, published or not. */
export default async function PreviewPage({ params }: PageProps<"/preview/[id]">) {
  await requireAdmin();

  const project = await prisma.project.findUnique({ where: { id: (await params).id } });
  if (!project) notFound();

  return <CaseStudy project={toDraft(project)} next={null} preview />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseStudy from "@/components/case-study/case-study";
import { getNextProject, getPublishedProject } from "@/lib/case-study";
import { toDraft } from "@/lib/projects";

// Rendered on the first visit, then cached; saving in the admin refreshes it.
export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const project = await getPublishedProject((await params).slug);
  if (!project) return {};
  const cover = toDraft(project).gallery[0]?.url;
  return {
    title: `${project.title} — Case study · Dprasetyo`,
    description: project.description,
    openGraph: {
      title: project.title,
      description: project.description,
      type: "article",
      // Relative /files/ URLs aren't usable by link previews; only absolute ones are listed.
      images: cover?.startsWith("https://") ? [cover] : undefined,
    },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const project = await getPublishedProject((await params).slug);
  if (!project) notFound();

  return <CaseStudy project={toDraft(project)} next={await getNextProject(project)} />;
}

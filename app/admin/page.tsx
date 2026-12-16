import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { toDraft } from "@/lib/projects";
import { PageHeader } from "@/components/admin/fields";
import { ProjectsEditor } from "@/components/admin/projects-editor";
import { DbUnavailable } from "@/components/admin/db-unavailable";

export default async function AdminPage() {
  await requireAdmin();

  let projects = null;
  try {
    projects = await prisma.project.findMany({
      orderBy: { created_at: "desc" },
    });
  } catch (error) {
    console.error("Failed to load projects:", error);
  }

  return (
    <>
      <PageHeader
        title="Projects"
        description="Everything here shows up in the Projects section of the website as soon as you save. Newest projects appear first."
      />
      {projects ? <ProjectsEditor initial={projects.map(toDraft)} /> : <DbUnavailable />}
    </>
  );
}

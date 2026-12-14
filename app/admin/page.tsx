import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { toDraft } from "@/lib/projects";
import { PageHeader } from "@/components/admin/fields";
import { ProjectsEditor } from "@/components/admin/projects-editor";

export default async function AdminPage() {
  await requireAdmin();

  const projects = await prisma.project.findMany({
    orderBy: { created_at: "desc" },
  });

  return (
    <>
      <PageHeader
        title="Projects"
        description="Everything here shows up in the Projects section of the website as soon as you save. Newest projects appear first."
      />
      <ProjectsEditor initial={projects.map(toDraft)} />
    </>
  );
}

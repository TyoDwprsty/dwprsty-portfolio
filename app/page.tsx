import PortfolioClient from "@/components/portfolio-client";
import { prisma } from "@/lib/prisma";
import { toCardData, type ProjectCardData } from "@/lib/projects";

// Rendered per request: the Docker build has no database to prerender from,
// and a single small query is cheap on a self-hosted Postgres.
export const dynamic = "force-dynamic";

export default async function Home() {
  // Gracefully handle DB connection errors — site stays up even if DB isn't configured yet
  let projects: ProjectCardData[] = [];
  try {
    const rows = await prisma.project.findMany({
      where: { published: true },
      orderBy: { created_at: "desc" },
    });
    projects = rows.map(toCardData);
  } catch (error) {
    console.error("Failed to fetch projects from DB:", error);
  }

  return <PortfolioClient projects={projects} />;
}

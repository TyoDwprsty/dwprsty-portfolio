-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "slug" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "description_id" TEXT,
    "project_details" TEXT NOT NULL,
    "project_details_id" TEXT,
    "challenge" TEXT NOT NULL DEFAULT '',
    "challenge_id" TEXT,
    "solution" TEXT NOT NULL DEFAULT '',
    "solution_id" TEXT,
    "impact" TEXT NOT NULL DEFAULT '',
    "impact_id" TEXT,
    "metrics" JSONB NOT NULL DEFAULT '[]',
    "gallery" JSONB NOT NULL DEFAULT '[]',
    "role" TEXT NOT NULL DEFAULT '',
    "client" TEXT NOT NULL DEFAULT '',
    "timeline" TEXT NOT NULL DEFAULT '',
    "techstack" TEXT NOT NULL,
    "project_url" TEXT NOT NULL,
    "repo_url" TEXT NOT NULL DEFAULT '',
    "published" BOOLEAN NOT NULL DEFAULT true,
    "image_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "projects_slug_key" ON "projects"("slug");

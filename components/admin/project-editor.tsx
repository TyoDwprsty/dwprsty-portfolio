"use client";

import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { slugify, splitTechstack, type ProjectDraft, type ProjectField } from "@/lib/projects";
import { Field, Tabs, TextArea, TextField, Toggle } from "./fields";
import { GalleryField } from "./gallery-field";
import { MetricsField } from "./metrics-field";
import { TranslateAssist } from "./translate-assist";

type Tab = "basics" | "gallery" | "story" | "impact";

const WRITING_HINT = "Blank line = new paragraph. Lines starting with “- ” become a bullet list.";

/** Everything about one project, split into tabs. */
export function ProjectEditor({
  project,
  update,
  issue,
}: {
  project: ProjectDraft;
  update: (patch: Partial<ProjectDraft>) => void;
  issue: (field: ProjectField) => string | undefined;
}) {
  const [tab, setTab] = useState<Tab>("basics");
  // Every required field lives on Basics; flag the tab when a save failed there.
  const basicsIssue = Boolean(issue("title") || issue("description") || issue("slug"));
  const tech = splitTechstack(project.techstack);
  const storyFilled = [project.project_details, project.challenge, project.solution].filter((t) => t.trim()).length;
  const impactFilled = project.metrics.length + (project.impact.trim() ? 1 : 0);

  return (
    <div className="flex flex-col gap-6">
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        layoutId={`project-tabs-${project.id}`}
        options={[
          {
            value: "basics",
            label: (
              <>
                Basics
                {basicsIssue && <span aria-label="has errors" className="size-2 rounded-full bg-destructive" />}
              </>
            ),
          },
          { value: "gallery", label: <>Gallery <Count n={project.gallery.length} /></> },
          { value: "story", label: <>Story <Count n={storyFilled} of={3} /></> },
          { value: "impact", label: <>Impact <Count n={impactFilled} /></> },
        ]}
      />

      {tab === "basics" && (
        <div className="flex flex-col gap-5">
          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Title"
              value={project.title}
              onChange={(title) => update({ title })}
              error={issue("title")}
            />
            <TextField
              label="Page URL"
              value={project.slug}
              onChange={(slug) => update({ slug: slug.toLowerCase().replace(/\s+/g, "-") })}
              placeholder={slugify(project.title) || "my-project"}
              error={issue("slug")}
              hint={`/projects/${slugify(project.slug || project.title) || "…"} (filled from the title when empty)`}
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <TextArea
              label="Short description (EN)"
              value={project.description}
              onChange={(description) => update({ description })}
              rows={2}
              hint="One or two sentences. Shown on the project card and under the title."
              error={issue("description")}
            />
            <TextArea
              label="Short description (ID)"
              value={project.description_id}
              onChange={(description_id) => update({ description_id })}
              rows={2}
              hint="Optional. Falls back to English when empty."
            />
          </div>
          <TranslateAssist
            id={project.description_id}
            en={project.description}
            onId={(description_id) => update({ description_id })}
            onEn={(description) => update({ description })}
            short
          />

          <div className="grid gap-5 md:grid-cols-3">
            <TextField label="Role" value={project.role} onChange={(role) => update({ role })} placeholder="Fullstack Developer" />
            <TextField label="Client" value={project.client} onChange={(client) => update({ client })} placeholder="Personal project" />
            <TextField label="Timeline" value={project.timeline} onChange={(timeline) => update({ timeline })} placeholder="Jan – Mar 2026" />
          </div>

          <div className="flex flex-col gap-2">
            <TextField
              label="Tech stack"
              value={project.techstack}
              onChange={(techstack) => update({ techstack })}
              placeholder="Next.js, Prisma, Tailwind CSS"
              hint="Separate with commas. The first four show on the card."
            />
            {tech.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tech.map((t, j) => (
                  <span
                    key={`${t}-${j}`}
                    className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-xs text-primary"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Live URL"
              value={project.project_url}
              onChange={(project_url) => update({ project_url })}
              placeholder="https://"
              hint={<LinkHint url={project.project_url} empty="Leave empty if there is no public site." />}
            />
            <TextField
              label="Source code URL"
              value={project.repo_url}
              onChange={(repo_url) => update({ repo_url })}
              placeholder="https://github.com/…"
              hint={<LinkHint url={project.repo_url} empty="Leave empty for private repositories." />}
            />
          </div>

          <Toggle
            label="Published"
            checked={project.published}
            onChange={(published) => update({ published })}
            hint={
              project.published
                ? "Visible on the website."
                : "Hidden from the website. Use Preview to check it while you write."
            }
          />
        </div>
      )}

      {tab === "gallery" && (
        <Field
          label="Slides"
          hint="Shown as a slider at the top of the case study. The first image is the cover on the project card. Wide screenshots (16:9) look best."
        >
          <GalleryField images={project.gallery} onChange={(gallery) => update({ gallery })} />
        </Field>
      )}

      {tab === "story" && (
        <div className="flex flex-col gap-6">
          <Pair
            title="Overview"
            hint="What the project is, who it is for, and your part in it."
            en={project.project_details}
            id={project.project_details_id}
            onEn={(project_details) => update({ project_details })}
            onId={(project_details_id) => update({ project_details_id })}
          />
          <Pair
            title="The challenge"
            hint="The problem to solve, and the constraints."
            en={project.challenge}
            id={project.challenge_id}
            onEn={(challenge) => update({ challenge })}
            onId={(challenge_id) => update({ challenge_id })}
          />
          <Pair
            title="The solution"
            hint="How you approached it: key decisions, architecture, process."
            en={project.solution}
            id={project.solution_id}
            onEn={(solution) => update({ solution })}
            onId={(solution_id) => update({ solution_id })}
          />
          <p className="text-[12.5px] text-muted-foreground">
            {WRITING_HINT} Empty sections are hidden on the website.
          </p>
        </div>
      )}

      {tab === "impact" && (
        <div className="flex flex-col gap-6">
          <Field
            label="Key metrics"
            hint="Big numbers at the top of the Impact section, e.g. “40%” faster page loads, “3×” more sign-ups."
          >
            <MetricsField metrics={project.metrics} onChange={(metrics) => update({ metrics })} />
          </Field>
          <Pair
            title="Results"
            hint="What changed because of the project: for users, the business, or you."
            en={project.impact}
            id={project.impact_id}
            onEn={(impact) => update({ impact })}
            onId={(impact_id) => update({ impact_id })}
          />
          <p className="text-[12.5px] text-muted-foreground">{WRITING_HINT}</p>
        </div>
      )}
    </div>
  );
}

function Count({ n, of }: { n: number; of?: number }) {
  return (
    <span className="rounded-full bg-current/15 px-1.5 text-[11px] tabular-nums opacity-80">
      {of ? `${n}/${of}` : n}
    </span>
  );
}

function LinkHint({ url, empty }: { url: string; empty: string }) {
  if (!url.trim()) return <>{empty}</>;
  const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-primary">
      Open link <ExternalLink size={12} />
    </a>
  );
}

function Pair({
  title,
  hint,
  en,
  id,
  onEn,
  onId,
}: {
  title: string;
  hint: string;
  en: string;
  id: string;
  onEn: (v: string) => void;
  onId: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-[15px] font-bold text-foreground">{title}</h3>
        <p className="text-[12.5px] text-muted-foreground">{hint}</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <TextArea label="English" value={en} onChange={onEn} rows={6} />
        <TextArea label="Indonesian (optional)" value={id} onChange={onId} rows={6} hint="Falls back to English when empty." />
      </div>
      <TranslateAssist id={id} en={en} onId={onId} onEn={onEn} />
    </div>
  );
}

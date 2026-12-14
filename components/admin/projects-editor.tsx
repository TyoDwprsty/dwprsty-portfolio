"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Eye, ImageIcon, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { saveProjects, type SaveResult } from "@/app/admin/actions";
import {
  NEW_ID_PREFIX,
  isNewProject,
  shortId,
  type ProjectDraft,
  type ProjectField,
} from "@/lib/projects";
import { Card } from "./fields";
import { ProjectEditor } from "./project-editor";

const EASE = [0.22, 1, 0.36, 1] as const;

const ghostBtn =
  "border border-muted bg-transparent transition-[border-color,color,box-shadow] duration-500 hover:border-primary hover:text-primary";
const primaryBtn =
  "bg-primary text-primary-foreground shadow-[0_0_28px_-10px_var(--primary)] transition-[opacity,box-shadow] duration-500 hover:shadow-[0_0_36px_-8px_var(--primary)]";

function emptyProject(): ProjectDraft {
  return {
    id: NEW_ID_PREFIX + shortId(),
    slug: "",
    title: "",
    description: "",
    description_id: "",
    project_details: "",
    project_details_id: "",
    challenge: "",
    challenge_id: "",
    solution: "",
    solution_id: "",
    impact: "",
    impact_id: "",
    metrics: [],
    gallery: [],
    role: "",
    client: "",
    timeline: "",
    techstack: "",
    project_url: "",
    repo_url: "",
    // New projects start hidden, so a half-written case study never goes live.
    published: false,
  };
}

const sameProject = (a: ProjectDraft, b: ProjectDraft) => JSON.stringify(a) === JSON.stringify(b);

export function ProjectsEditor({ initial }: { initial: ProjectDraft[] }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [result, setResult] = useState<SaveResult | null>(null);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [pending, start] = useTransition();

  const savedById = useMemo(() => new Map(saved.map((p) => [p.id, p])), [saved]);
  const upserts = draft.filter((p) => {
    const before = savedById.get(p.id);
    return !before || !sameProject(before, p);
  });
  const draftIds = new Set(draft.map((p) => p.id));
  const deletedIds = saved.filter((p) => !draftIds.has(p.id)).map((p) => p.id);
  const changeCount = upserts.length + deletedIds.length;
  const dirty = changeCount > 0;

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const toggleOpen = (id: string, force?: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (force ?? !next.has(id)) next.add(id);
      else next.delete(id);
      return next;
    });

  const update = (id: string, patch: Partial<ProjectDraft>) =>
    setDraft((items) => items.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const remove = (project: ProjectDraft) => {
    if (!confirm(`Delete "${project.title || "Untitled project"}"? It is removed from the site when you save.`)) return;
    setDraft((items) => items.filter((p) => p.id !== project.id));
  };

  const add = () => {
    const project = emptyProject();
    setDraft((items) => [project, ...items]);
    toggleOpen(project.id, true);
  };

  const save = () =>
    start(async () => {
      const res = await saveProjects({ upserts, deletedIds });
      setResult(res);
      if (res.ok) {
        setSaved(res.projects);
        setDraft(res.projects);
        setOpen(new Set());
      } else if (res.issues) {
        setOpen((prev) => new Set([...prev, ...res.issues!.map((i) => i.id)]));
      }
    });

  const reset = () => {
    setDraft(saved);
    setResult(null);
  };

  const issue = (id: string, field: ProjectField) =>
    result && !result.ok
      ? result.issues?.find((i) => i.id === id && i.field === field)?.message
      : undefined;

  const published = draft.filter((p) => p.published).length;
  const withPhotos = draft.filter((p) => p.gallery.length > 0).length;
  const stats = [
    { label: "Published", value: `${published}/${draft.length}` },
    { label: "With photos", value: `${withPhotos}/${draft.length}` },
    { label: "Unsaved changes", value: changeCount, highlight: dirty },
  ];

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-3xl border border-muted bg-card/85 p-5 backdrop-blur-sm last:max-md:col-span-2"
          >
            <div
              className={`text-[34px] leading-none font-extrabold tracking-[-0.03em] tabular-nums transition-colors duration-500 ${
                s.highlight ? "text-primary" : "text-foreground"
              }`}
            >
              {s.value}
            </div>
            <div className="mt-2 text-[13px] font-medium text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      <Card
        title="All projects"
        description="Click a project to edit its case study. Changes stay here until you press Save changes. New projects start as drafts."
        actions={
          <button
            type="button"
            onClick={add}
            disabled={pending}
            className={`${primaryBtn} inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Plus size={16} /> Add project
          </button>
        }
      >
        <fieldset disabled={pending} className="flex min-w-0 flex-col gap-3 disabled:opacity-70">
          <AnimatePresence initial={false}>
            {draft.map((project, i) => {
              const isOpen = open.has(project.id);
              const isNew = isNewProject(project.id);
              const before = savedById.get(project.id);
              const edited = !isNew && before !== undefined && !sameProject(before, project);
              const hasIssue = result && !result.ok && result.issues?.some((x) => x.id === project.id);
              const cover = project.gallery[0]?.url;

              return (
                <motion.div
                  key={project.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className={`rounded-2xl border bg-background/60 transition-[border-color,box-shadow] duration-500 ${
                    hasIssue
                      ? "border-destructive/70"
                      : isOpen
                        ? "border-primary/45 shadow-[0_0_32px_-18px_var(--primary)]"
                        : "border-muted hover:border-muted-foreground/50"
                  }`}
                >
                  <div className="flex items-center gap-2 p-4 md:px-5">
                    <button
                      type="button"
                      onClick={() => toggleOpen(project.id)}
                      aria-expanded={isOpen}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <span className="font-mono text-sm font-bold text-primary">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="relative hidden h-11 w-[72px] shrink-0 overflow-hidden rounded-lg border border-muted bg-muted/40 sm:block">
                        {cover ? (
                          <Image src={cover} alt="" fill unoptimized className="object-cover" sizes="72px" />
                        ) : (
                          <ImageIcon size={16} className="absolute inset-0 m-auto text-muted-foreground" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={`truncate text-sm font-bold ${project.title ? "text-foreground" : "text-muted-foreground italic"}`}>
                            {project.title || "Untitled project"}
                          </span>
                          {!project.published && <Badge muted>Draft</Badge>}
                          {isNew && <Badge>New</Badge>}
                          {edited && <Badge>Edited</Badge>}
                        </span>
                        {!isOpen && project.description && (
                          <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
                            {project.description}
                          </span>
                        )}
                      </span>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-muted-foreground transition-transform duration-500 ${isOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                    {!isNew && (
                      <a
                        href={`/preview/${project.id}`}
                        target="_blank"
                        aria-label="Preview case study"
                        title={edited ? "Preview (shows the last saved version)" : "Preview case study"}
                        className={`${ghostBtn} grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground`}
                      >
                        <Eye size={15} />
                      </a>
                    )}
                    <button
                      type="button"
                      aria-label="Delete project"
                      title="Delete project"
                      onClick={() => remove(project)}
                      className={`${ghostBtn} grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:!border-destructive hover:!text-destructive`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-muted p-4 md:p-5">
                          <ProjectEditor
                            project={project}
                            update={(patch) => update(project.id, patch)}
                            issue={(field) => issue(project.id, field)}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {draft.length === 0 && (
            <p className="rounded-2xl border border-dashed border-muted p-6 text-center text-sm text-muted-foreground">
              No projects yet. Press Add project to create the first one.
            </p>
          )}
        </fieldset>
      </Card>

      <SaveBar
        dirty={dirty}
        pending={pending}
        result={result}
        changeCount={changeCount}
        onSave={save}
        onReset={reset}
      />
    </>
  );
}

function Badge({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-bold tracking-wide uppercase ${
        muted ? "border-muted bg-muted/40 text-muted-foreground" : "border-primary/40 bg-primary/10 text-primary"
      }`}
    >
      {children}
    </span>
  );
}

function SaveBar({
  dirty,
  pending,
  result,
  changeCount,
  onSave,
  onReset,
}: {
  dirty: boolean;
  pending: boolean;
  result: SaveResult | null;
  changeCount: number;
  onSave: () => void;
  onReset: () => void;
}) {
  const failed = result !== null && !result.ok && !pending;
  const status = pending
    ? "Saving…"
    : result && !result.ok
      ? result.error
      : result?.ok && !dirty
        ? "Saved. The website is up to date."
        : dirty
          ? `${changeCount} unsaved ${changeCount === 1 ? "change" : "changes"}.`
          : "All changes saved.";

  return (
    <div className="sticky bottom-4 z-30 mt-8">
      <div className="mx-auto flex max-w-3xl flex-col items-stretch justify-between gap-3 rounded-full border border-muted bg-card/85 py-2 pr-2 pl-5 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.45)] backdrop-blur-xl max-sm:rounded-3xl max-sm:p-3 sm:flex-row sm:items-center">
        <AnimatePresence mode="wait">
          <motion.span
            key={status}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3 }}
            role="status"
            className={`text-[13px] font-medium ${failed ? "text-destructive" : dirty ? "text-primary" : "text-muted-foreground"}`}
          >
            {status}
          </motion.span>
        </AnimatePresence>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onReset}
            disabled={!dirty || pending}
            className={`${ghostBtn} h-11 flex-1 cursor-pointer rounded-full px-5 text-sm font-semibold text-muted-foreground disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none`}
          >
            Discard
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!dirty || pending}
            className={`${primaryBtn} h-11 flex-1 cursor-pointer rounded-full px-6 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none`}
          >
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandImage } from "@/components/brand";
import { LanguageToggle } from "@/components/navbar";
import GithubIcon from "@/components/social-icon/GitHub";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageProvider, useLanguage } from "@/context/language-context";
import type { TranslationKey } from "@/lib/i18n";
import { externalUrl, pick, splitTechstack, type ProjectDraft } from "@/lib/projects";
import { GallerySlider } from "./gallery-slider";
import { RichText } from "./rich-text";

export type NextProject = { slug: string; title: string; cover: string | null };

const EASE = [0.22, 1, 0.36, 1] as const;

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.7, ease: EASE },
};

export default function CaseStudy(props: {
  project: ProjectDraft;
  next: NextProject | null;
  preview?: boolean;
}) {
  return (
    <LanguageProvider>
      <CaseStudyContent {...props} />
    </LanguageProvider>
  );
}

function CaseStudyContent({
  project: p,
  next,
  preview,
}: {
  project: ProjectDraft;
  next: NextProject | null;
  preview?: boolean;
}) {
  const { t, lang } = useLanguage();
  const tech = splitTechstack(p.techstack);
  const description = pick(lang, p.description, p.description_id);
  const live = externalUrl(p.project_url);
  const repo = externalUrl(p.repo_url);

  const meta: { key: TranslationKey; value: string }[] = [
    { key: "cs_role", value: p.role },
    { key: "cs_client", value: p.client },
    { key: "cs_timeline", value: p.timeline },
  ].filter((m): m is { key: TranslationKey; value: string } => Boolean(m.value));

  const sections = [
    { id: "overview", key: "cs_overview", text: pick(lang, p.project_details, p.project_details_id) },
    { id: "challenge", key: "cs_challenge", text: pick(lang, p.challenge, p.challenge_id) },
    { id: "solution", key: "cs_solution", text: pick(lang, p.solution, p.solution_id) },
    { id: "impact", key: "cs_impact", text: pick(lang, p.impact, p.impact_id) },
  ].filter((s) => s.text.trim() || (s.id === "impact" && p.metrics.length > 0)) as {
    id: string;
    key: TranslationKey;
    text: string;
  }[];

  const active = useActiveSection(sections.map((s) => s.id));

  return (
    <div className="min-h-screen text-foreground">
      {/* Header */}
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="fixed inset-x-0 top-0 z-50 px-4 pt-4 md:pt-6"
      >
        <div className="relative mx-auto flex h-14 max-w-3xl items-center justify-between rounded-full border border-muted bg-background/80 px-3 pl-4 shadow-lg backdrop-blur">
          <Link
            href="/#projects"
            className="group flex items-center gap-2 text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-0.5" />
            {/* Below 360px only the arrow shows, so the centered mark has room. */}
            <span className="hidden min-[360px]:inline">{t("cs_back")}</span>
          </Link>
          {/* Truly centered, whatever the widths on either side: the mark on phones, the full logo from sm up. */}
          <Link
            href="/"
            aria-label="Dprasetyo home"
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 hover:scale-105"
          >
            <span className="flex sm:hidden">
              <BrandImage asset="mark" className="h-7" priority />
            </span>
            <span className="hidden sm:flex">
              <BrandImage asset="logo" className="h-8" priority />
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle iconSize={18} />
          </div>
        </div>
      </motion.header>

      <main className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6 md:pt-32 lg:px-8">
        {preview && (
          <div className="mb-8 rounded-2xl border border-primary/40 bg-primary/10 px-5 py-3 text-sm text-foreground">
            <strong className="text-primary">Preview.</strong> This is the last saved version
            {p.published ? "." : ", and it is not published yet: visitors can't see it."} Unsaved changes in the
            admin don&apos;t show here.
          </div>
        )}

        {/* Hero */}
        <section className="max-w-4xl">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="font-mono text-xs font-medium tracking-[0.2em] text-primary uppercase"
          >
            {t("cs_label")}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
            className="mt-4 text-4xl leading-[1.05] font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            {p.title}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
            className="mt-6 max-w-3xl text-lg leading-relaxed text-secondary sm:text-xl"
          >
            {description}
          </motion.p>

          {(live || repo) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
              className="mt-8 flex flex-wrap gap-3"
            >
              {live && (
                <a
                  href={live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_28px_-10px_var(--primary)] transition-shadow hover:shadow-[0_0_36px_-6px_var(--primary)]"
                >
                  {t("cs_live")} <ArrowUpRight size={16} />
                </a>
              )}
              {repo && (
                <a
                  href={repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-muted px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  <GithubIcon size={16} /> {t("cs_code")}
                </a>
              )}
            </motion.div>
          )}
        </section>

        {/* Meta */}
        {(meta.length > 0 || tech.length > 0) && (
          <motion.dl
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45, ease: EASE }}
            className="mt-12 grid gap-6 border-y border-muted py-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {meta.map((m) => (
              <div key={m.key}>
                <dt className="font-mono text-[11px] tracking-wider text-secondary uppercase">{t(m.key)}</dt>
                <dd className="mt-1.5 font-semibold text-foreground">{m.value}</dd>
              </div>
            ))}
            {tech.length > 0 && (
              <div className={meta.length < 3 ? "sm:col-span-2" : ""}>
                <dt className="font-mono text-[11px] tracking-wider text-secondary uppercase">{t("cs_stack")}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {tech.map((name) => (
                    <span
                      key={name}
                      className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                    >
                      {name}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </motion.dl>
        )}

        {/* Slides */}
        {p.gallery.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
            className="mt-12"
          >
            <GallerySlider images={p.gallery} title={p.title} />
          </motion.div>
        )}

        {/* Story */}
        {sections.length > 0 && (
          <div className="mt-20 grid gap-12 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
            <nav aria-label={t("cs_contents")} className="hidden lg:block">
              <div className="sticky top-32">
                <p className="mb-4 font-mono text-[11px] tracking-wider text-secondary uppercase">{t("cs_contents")}</p>
                <ol className="space-y-1 border-l border-muted">
                  {sections.map((s, i) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        className={`-ml-px flex gap-3 border-l-2 py-1.5 pl-4 text-sm transition-colors duration-300 ${
                          active === s.id
                            ? "border-primary font-semibold text-primary"
                            : "border-transparent text-secondary hover:text-foreground"
                        }`}
                      >
                        <span className="font-mono text-xs opacity-70">{String(i + 1).padStart(2, "0")}</span>
                        {t(s.key)}
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            </nav>

            <article className="max-w-3xl space-y-20">
              {sections.map((s, i) => (
                <motion.section key={s.id} id={s.id} {...reveal} className="scroll-mt-32">
                  <div className="mb-6 flex items-baseline gap-4">
                    <span className="font-mono text-sm font-semibold text-primary">{String(i + 1).padStart(2, "0")}</span>
                    <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{t(s.key)}</h2>
                  </div>

                  {s.id === "impact" && p.metrics.length > 0 && (
                    <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {p.metrics.map((m, j) => (
                        <motion.div
                          key={m.id}
                          initial={{ opacity: 0, y: 16 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.6, delay: j * 0.08, ease: EASE }}
                          className="rounded-2xl border border-muted bg-card/80 p-5 backdrop-blur-sm"
                        >
                          <div className="text-4xl font-bold tracking-tight text-primary">{m.value}</div>
                          <div className="mt-2 text-sm leading-snug text-secondary">{pick(lang, m.label, m.label_id)}</div>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {s.text.trim() && <RichText text={s.text} />}
                </motion.section>
              ))}
            </article>
          </div>
        )}

        {/* Next project */}
        {next && (
          <motion.div {...reveal} className="mt-28">
            <Link
              href={`/projects/${next.slug}`}
              className="group relative block overflow-hidden rounded-3xl border border-muted bg-card transition-[border-color,box-shadow] duration-500 hover:border-primary hover:shadow-[0_0_50px_-20px_var(--primary)]"
            >
              {next.cover && (
                <Image
                  src={next.cover}
                  alt=""
                  fill
                  unoptimized
                  sizes="(min-width: 1152px) 1104px, 100vw"
                  className="object-cover opacity-25 transition-[opacity,transform] duration-700 group-hover:scale-[1.03] group-hover:opacity-35"
                />
              )}
              <div className="relative flex items-end justify-between gap-6 bg-gradient-to-t from-card via-card/70 to-transparent p-8 sm:p-12">
                <div>
                  <p className="font-mono text-xs tracking-[0.2em] text-primary uppercase">{t("cs_next")}</p>
                  <p className="mt-3 text-2xl font-bold text-foreground sm:text-4xl">{next.title}</p>
                </div>
                <span className="grid size-12 shrink-0 place-items-center rounded-full border border-muted text-foreground transition-colors duration-500 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                  <ArrowRight size={20} />
                </span>
              </div>
            </Link>
          </motion.div>
        )}
      </main>

      <footer className="border-t border-muted bg-muted/40 py-8">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-sm text-secondary">{t("footer_text")}</p>
        </div>
      </footer>
    </div>
  );
}

/** The story section currently being read, for the table of contents. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    for (const id of key.split(",")) {
      const el = id && document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [key]);

  return active ?? ids[0] ?? null;
}

"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MessageSquareText, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import type { AssistResponse } from "@/app/api/admin/assist/route";
import BrandGrokIcon from "@/components/ui/brand-grok-icon";
import { Spinner } from "@/components/ui/spinner";
import type { AnimatedIconHandle } from "@/components/ui/types";

const EASE = [0.22, 1, 0.36, 1] as const;

type Result = Exclude<AssistResponse, { error: string }>;
type Review = { source: string; notes: string[]; suggestion: string; english: string };

async function callAssist(text: string, mode: "review" | "translate", short: boolean): Promise<Result> {
  const res = await fetch("/api/admin/assist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, mode, short }),
  });
  const data = (await res.json().catch(() => ({ error: "Unexpected response from the server." }))) as AssistResponse;
  if ("error" in data) throw new Error(data.error);
  return data;
}

/**
 * Indonesian -> English helper under a bilingual field pair.
 * "Check & translate" reviews the Indonesian once; suggestions are optional and the
 * writer can always translate their own text as is. A text that was already reviewed
 * (kept, ignored or rewritten) is not reviewed again.
 */
export function TranslateAssist({
  id,
  en,
  onId,
  onEn,
  short = false,
}: {
  id: string;
  en: string;
  onId: (v: string) => void;
  onEn: (v: string) => void;
  short?: boolean;
}) {
  const [busy, setBusy] = useState<"review" | "translate" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  // Indonesian text the writer already went through a review for.
  const [settled, setSettled] = useState<string | null>(null);
  const icon = useRef<AnimatedIconHandle>(null);

  const source = id.trim();
  // A review only applies to the text it was made for; editing the Indonesian closes it.
  const openReview = review && review.source === source ? review : null;

  const fillEnglish = (english: string, message: string) => {
    const previous = en;
    onEn(english);
    toast.success(message, previous.trim() ? { action: { label: "Undo", onClick: () => onEn(previous) } } : undefined);
  };

  const run = async (mode: "review" | "translate", text: string, then: (r: Result) => void) => {
    setBusy(mode);
    setError(null);
    try {
      then(await callAssist(text, mode, short));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const translate = (text: string) => run("translate", text, (r) => fillEnglish(r.english, "English translation filled in."));

  const checkAndTranslate = () => {
    if (source === settled) return translate(source);
    run("review", source, (r) => {
      if (r.verdict === "suggest") {
        setReview({ source, notes: r.notes, suggestion: r.suggestion, english: r.english });
      } else {
        setSettled(source);
        fillEnglish(r.english, "Reads clearly. English translation filled in.");
      }
    });
  };

  const applySuggestion = () => {
    if (!openReview) return;
    const next = openReview.suggestion.trim();
    onId(next);
    setSettled(next);
    setReview(null);
    translate(next);
  };

  const keepMine = () => {
    if (!openReview) return;
    setSettled(openReview.source);
    setReview(null);
    fillEnglish(openReview.english, "English translation filled in.");
  };

  const dismiss = () => {
    if (openReview) setSettled(openReview.source);
    setReview(null);
  };

  const disabled = busy !== null || !source;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={checkAndTranslate}
          disabled={disabled}
          onMouseEnter={() => icon.current?.startAnimation()}
          onMouseLeave={() => icon.current?.stopAnimation()}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-muted px-4 text-[13px] font-semibold text-foreground transition-[border-color,color,box-shadow] duration-500 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-muted disabled:hover:text-foreground"
        >
          {busy === "review" ? <Spinner /> : <BrandGrokIcon ref={icon} size={16} className="pointer-events-none" />}
          Check &amp; translate to English
        </button>
        <button
          type="button"
          onClick={() => translate(source)}
          disabled={disabled}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-muted-foreground transition-colors duration-500 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-muted-foreground"
        >
          {busy === "translate" ? <Spinner /> : <ArrowRight size={14} />}
          Translate without checking
        </button>
        {!source && <span className="text-[12.5px] text-muted-foreground">Write the Indonesian text first.</span>}
      </div>

      {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}

      <AnimatePresence initial={false}>
        {openReview && (
          <motion.div
            key="review"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="rounded-2xl border border-primary/30 bg-primary/5 p-4"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <h4 className="inline-flex items-center gap-2 text-[13px] font-bold text-foreground">
                <MessageSquareText size={15} className="text-primary" /> Writing suggestions
              </h4>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Close suggestions"
                title="Close"
                className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-500 hover:text-foreground"
              >
                <X size={14} />
              </button>
            </div>

            <ul className="mb-3 flex list-disc flex-col gap-1 pl-5 text-[13px] leading-relaxed text-foreground">
              {openReview.notes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>

            {openReview.suggestion && (
              <div className="mb-4 rounded-xl border border-muted bg-background/70 p-3">
                <p className="mb-1 text-[11.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Suggested Indonesian
                </p>
                <p className="text-[13.5px] leading-[1.55] whitespace-pre-wrap text-foreground">{openReview.suggestion}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {openReview.suggestion && (
                <button
                  type="button"
                  onClick={applySuggestion}
                  className="inline-flex h-10 cursor-pointer items-center rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_0_28px_-10px_var(--primary)] transition-shadow duration-500 hover:shadow-[0_0_36px_-8px_var(--primary)]"
                >
                  Use suggestion &amp; translate
                </button>
              )}
              <button
                type="button"
                onClick={keepMine}
                className="inline-flex h-10 cursor-pointer items-center rounded-full border border-muted px-4 text-[13px] font-semibold text-foreground transition-colors duration-500 hover:border-primary hover:text-primary"
              >
                Keep mine &amp; translate
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

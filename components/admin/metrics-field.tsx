"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { MAX_METRICS, shortId, type Metric } from "@/lib/projects";
import { inputClass } from "./fields";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Headline numbers of the Impact section, e.g. "40%" + "faster page loads". */
export function MetricsField({ metrics, onChange }: { metrics: Metric[]; onChange: (m: Metric[]) => void }) {
  const update = (i: number, patch: Partial<Metric>) =>
    onChange(metrics.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const move = (i: number, to: number) => {
    if (to < 0 || to >= metrics.length) return;
    const next = [...metrics];
    [next[i], next[to]] = [next[to], next[i]];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <AnimatePresence initial={false}>
        {metrics.map((m, i) => (
          <motion.div
            key={m.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="grid gap-2 rounded-2xl border border-muted bg-background/60 p-3 md:grid-cols-[120px_1fr_1fr_auto] md:items-center"
          >
            <input
              value={m.value}
              onChange={(e) => update(i, { value: e.target.value })}
              placeholder="40%"
              aria-label={`Metric ${i + 1} value`}
              className={`${inputClass} h-11 font-bold text-primary`}
            />
            <input
              value={m.label}
              onChange={(e) => update(i, { label: e.target.value })}
              placeholder="faster page loads (EN)"
              aria-label={`Metric ${i + 1} label, English`}
              className={`${inputClass} h-11`}
            />
            <input
              value={m.label_id}
              onChange={(e) => update(i, { label_id: e.target.value })}
              placeholder="halaman lebih cepat (ID, optional)"
              aria-label={`Metric ${i + 1} label, Indonesian`}
              className={`${inputClass} h-11`}
            />
            <div className="flex justify-end gap-1">
              <IconBtn label="Move up" onClick={() => move(i, i - 1)} disabled={i === 0}>
                <ArrowUp size={14} />
              </IconBtn>
              <IconBtn label="Move down" onClick={() => move(i, i + 1)} disabled={i === metrics.length - 1}>
                <ArrowDown size={14} />
              </IconBtn>
              <IconBtn label="Remove metric" danger onClick={() => onChange(metrics.filter((_, j) => j !== i))}>
                <X size={14} />
              </IconBtn>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => onChange([...metrics, { id: shortId(), value: "", label: "", label_id: "" }])}
        disabled={metrics.length >= MAX_METRICS}
        className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-dashed border-muted text-sm font-semibold text-foreground transition-colors duration-500 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus size={15} /> Add metric
        <span className="text-muted-foreground">
          ({metrics.length}/{MAX_METRICS})
        </span>
      </button>
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  disabled,
  danger,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-9 cursor-pointer place-items-center rounded-full border border-muted text-muted-foreground transition-colors duration-500 disabled:cursor-not-allowed disabled:opacity-30 ${
        danger ? "hover:border-destructive hover:text-destructive" : "hover:border-primary hover:text-primary"
      }`}
    >
      {children}
    </button>
  );
}

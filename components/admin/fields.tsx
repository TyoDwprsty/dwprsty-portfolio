"use client";

import { motion } from "framer-motion";
import { useId, type ReactNode } from "react";

export const inputClass =
  "w-full rounded-[14px] border border-muted bg-background px-4 text-[15px] font-medium text-foreground placeholder:text-muted-foreground/70 outline-none transition-[border-color,box-shadow] duration-500 hover:border-muted-foreground/60 focus:border-primary focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_14%,transparent),0_0_28px_-8px_color-mix(in_oklab,var(--primary)_55%,transparent)] aria-invalid:border-destructive";

export function Field({
  label,
  hint,
  error,
  children,
  id,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[13px] font-semibold text-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <span className="text-[12.5px] font-medium text-destructive">{error}</span>
      ) : (
        hint && <span className="text-[12.5px] text-muted-foreground">{hint}</span>
      )}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: ReactNode;
  error?: string;
  type?: string;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={`${inputClass} h-12`}
      />
    </Field>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: ReactNode;
  error?: string;
  rows?: number;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={`${inputClass} resize-y py-3 leading-[1.55]`}
      />
    </Field>
  );
}

export function Card({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-muted bg-card/85 p-5 backdrop-blur-sm md:p-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-[-0.01em] text-foreground">{title}</h2>
          {description && (
            <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>
        {actions}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-6 md:mb-8">
      <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.03em] text-foreground md:text-[40px]">
        {title}
      </h1>
      {description && (
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{description}</p>
      )}
    </header>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-3 text-[13px] font-semibold text-foreground">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative h-6 w-10 rounded-full border border-muted bg-background transition-colors duration-300 peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary after:absolute after:top-0.5 after:left-0.5 after:size-[18px] after:rounded-full after:bg-muted-foreground after:transition-transform after:duration-300 peer-checked:after:translate-x-4 peer-checked:after:bg-primary-foreground"
        />
        {label}
      </label>
      {hint && <span className="text-[12.5px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

/** Pill tabs; `layoutId` must be unique per tab group on the page. */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
  layoutId,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  layoutId: string;
}) {
  return (
    <div
      role="tablist"
      className="flex w-full gap-1 overflow-x-auto rounded-full border border-muted bg-background p-1 sm:w-fit"
    >
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`relative h-9 shrink-0 cursor-pointer rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors duration-500 ${
              active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full bg-primary shadow-[0_0_20px_-6px_var(--primary)]"
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

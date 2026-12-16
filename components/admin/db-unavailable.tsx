import { DatabaseZap } from "lucide-react";

/** Shown instead of an admin page when the database can't be reached. */
export function DbUnavailable() {
  return (
    <section className="rounded-3xl border border-destructive/40 bg-card/85 p-6 backdrop-blur-sm md:p-8">
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <DatabaseZap size={20} />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-foreground">Can&apos;t reach the database</h2>
          <p className="max-w-xl text-[14px] leading-relaxed text-muted-foreground">
            Check <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px]">DATABASE_URL</code>.
            Locally, start the Docker database with{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px]">npm run db:up</code> and put its
            URL in <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px]">.env.local</code>: the
            Dokploy internal hostname only works inside Dokploy.
          </p>
        </div>
      </div>
    </section>
  );
}

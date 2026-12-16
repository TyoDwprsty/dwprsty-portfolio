"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogOut } from "lucide-react";
import { logout } from "@/app/login/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandImage } from "@/components/brand";

const ITEMS = [
  { href: "/admin", label: "Projects" },
  { href: "/admin/messages", label: "Messages" },
] as const;

export function AdminNav({ user, unread = 0 }: { user: string; unread?: number }) {
  const path = usePathname();

  return (
    <aside className="flex flex-col gap-4 md:sticky md:top-10 md:h-[calc(100dvh-80px)]">
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-muted bg-card/85 px-5 py-4 backdrop-blur-sm">
        <div>
          <BrandImage asset="logo" className="-ml-1 h-8" />
          <div className="mt-0.5 font-mono text-[13px] text-primary">Admin panel</div>
        </div>
        <ThemeToggle />
      </div>

      <nav
        aria-label="Admin menu"
        className="flex gap-1 overflow-x-auto rounded-3xl border border-muted bg-card/85 p-2 backdrop-blur-sm md:flex-col md:overflow-visible"
      >
        {ITEMS.map((item) => {
          const active = item.href === "/admin" ? path === "/admin" : path.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex h-11 shrink-0 items-center gap-3 rounded-2xl px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-500 ${
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-nav"
                  className="absolute inset-0 rounded-2xl border border-primary/45 bg-primary/10 shadow-[0_0_24px_-10px_var(--primary)]"
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                />
              )}
              <span className="relative">{item.label}</span>
              {item.href === "/admin/messages" && unread > 0 && (
                <span
                  aria-label={`${unread} unread`}
                  className="relative ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground tabular-nums shadow-[0_0_14px_-2px_var(--primary)]"
                >
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-2 rounded-3xl border border-muted bg-card/85 p-2 backdrop-blur-sm max-md:flex-row">
        <a
          href="/"
          target="_blank"
          className="flex h-11 flex-1 items-center justify-between rounded-2xl px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          View website <ArrowUpRight size={16} />
        </a>
        <form action={logout} className="flex-1">
          <button
            type="submit"
            className="flex h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-destructive"
          >
            <span className="flex items-center gap-2">
              <LogOut size={15} /> Log out
            </span>
            <span className="max-w-24 truncate text-xs font-medium">{user}</span>
          </button>
        </form>
      </div>
    </aside>
  );
}

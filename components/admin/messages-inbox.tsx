"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Inbox, Mail, MailOpen, MailWarning, Reply, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  deleteMessage,
  markAllMessagesRead,
  setMessageRead,
  type MessageActionResult,
} from "@/app/admin/messages/actions";
import { Tabs } from "./fields";

const EASE = [0.22, 1, 0.36, 1] as const;

export type InboxMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  read: boolean;
  email_sent: boolean;
  created_at: string;
};

type Filter = "all" | "unread";

const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return fullDate.format(new Date(iso));
}

/** Contact form messages: expand to read (marks it read), reply by email, delete. */
export function MessagesInbox({ initial }: { initial: InboxMessage[] }) {
  const [messages, setMessages] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);

  const unread = messages.filter((m) => !m.read).length;
  const shown = filter === "unread" ? messages.filter((m) => !m.read || m.id === open) : messages;

  /** Applies a change at once, and puts the old list back if the server refuses it. */
  const optimistic = async (next: InboxMessage[], action: () => Promise<MessageActionResult>) => {
    const before = messages;
    setMessages(next);
    const res = await action();
    if (!res.ok) {
      setMessages(before);
      toast.error(res.error);
    }
    return res.ok;
  };

  const setRead = (id: string, read: boolean) =>
    optimistic(
      messages.map((m) => (m.id === id ? { ...m, read } : m)),
      () => setMessageRead(id, read)
    );

  const toggle = (m: InboxMessage) => {
    const opening = open !== m.id;
    setOpen(opening ? m.id : null);
    if (opening && !m.read) setRead(m.id, true);
  };

  const remove = async (m: InboxMessage) => {
    if (!window.confirm(`Delete the message from ${m.name}? This can't be undone.`)) return;
    if (await optimistic(messages.filter((x) => x.id !== m.id), () => deleteMessage(m.id))) {
      toast.success("Message deleted.");
    }
  };

  if (messages.length === 0) {
    return (
      <section className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-muted bg-card/60 px-6 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Inbox size={22} />
        </span>
        <p className="text-[15px] font-semibold text-foreground">No messages yet</p>
        <p className="max-w-sm text-[13.5px] text-muted-foreground">
          When someone uses the contact form on the website, their message shows up here.
        </p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<Filter>
          value={filter}
          onChange={setFilter}
          layoutId="messages-filter"
          options={[
            { value: "all", label: <>All <Count n={messages.length} /></> },
            { value: "unread", label: <>Unread <Count n={unread} /></> },
          ]}
        />
        {unread > 0 && (
          <button
            type="button"
            onClick={() =>
              optimistic(
                messages.map((m) => ({ ...m, read: true })),
                markAllMessagesRead
              )
            }
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-muted px-4 text-[13px] font-semibold text-muted-foreground transition-colors duration-500 hover:border-primary hover:text-primary"
          >
            <MailOpen size={15} /> Mark all as read
          </button>
        )}
      </div>

      {shown.length === 0 && (
        <p className="rounded-3xl border border-dashed border-muted px-6 py-10 text-center text-[13.5px] text-muted-foreground">
          All caught up: no unread messages.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {shown.map((m) => {
            const isOpen = open === m.id;
            return (
              <motion.li
                key={m.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.35, ease: EASE }}
                className={`overflow-hidden rounded-3xl border bg-card/85 backdrop-blur-sm transition-colors duration-500 ${
                  m.read ? "border-muted" : "border-primary/40 shadow-[0_0_28px_-14px_var(--primary)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(m)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-start gap-4 px-5 py-4 text-left md:px-6"
                >
                  <span
                    aria-label={m.read ? undefined : "Unread"}
                    className={`mt-2 size-2 shrink-0 rounded-full ${m.read ? "bg-transparent" : "bg-primary shadow-[0_0_10px_var(--primary)]"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <span className={`text-[15px] text-foreground ${m.read ? "font-semibold" : "font-bold"}`}>{m.name}</span>
                      <span className="truncate text-[13px] text-muted-foreground">{m.email}</span>
                    </span>
                    {!isOpen && (
                      <span className="mt-1 line-clamp-1 block text-[13.5px] text-muted-foreground">{m.message}</span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {!m.email_sent && (
                      <span title="The email notification for this message didn't go out" className="text-amber-500">
                        <MailWarning size={15} />
                      </span>
                    )}
                    <time
                      dateTime={m.created_at}
                      title={fullDate.format(new Date(m.created_at))}
                      suppressHydrationWarning
                      className="text-[12.5px] whitespace-nowrap text-muted-foreground tabular-nums"
                    >
                      {ago(m.created_at)}
                    </time>
                    <ChevronDown
                      size={16}
                      className={`text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                    />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: EASE }}
                    >
                      <div className="flex flex-col gap-4 px-5 pb-5 md:px-6 md:pl-12">
                        <p className="text-[14.5px] leading-[1.65] whitespace-pre-wrap text-foreground">{m.message}</p>
                        {!m.email_sent && (
                          <p className="flex items-center gap-2 text-[12.5px] text-amber-500">
                            <MailWarning size={14} /> The email notification didn&apos;t go out; this is the only copy.
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message on dprasetyo.com")}`}
                            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_0_28px_-10px_var(--primary)] transition-shadow duration-500 hover:shadow-[0_0_36px_-8px_var(--primary)]"
                          >
                            <Reply size={15} /> Reply
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setRead(m.id, false);
                              setOpen(null);
                            }}
                            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-muted px-4 text-[13px] font-semibold text-foreground transition-colors duration-500 hover:border-primary hover:text-primary"
                          >
                            <Mail size={15} /> Mark as unread
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(m)}
                            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-muted px-4 text-[13px] font-semibold text-muted-foreground transition-colors duration-500 hover:border-destructive hover:text-destructive"
                          >
                            <Trash2 size={15} /> Delete
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}

function Count({ n }: { n: number }) {
  return <span className="rounded-full bg-current/15 px-1.5 text-[11px] tabular-nums opacity-80">{n}</span>;
}

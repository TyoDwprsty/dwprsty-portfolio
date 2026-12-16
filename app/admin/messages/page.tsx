import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/fields";
import { DbUnavailable } from "@/components/admin/db-unavailable";
import { MessagesInbox, type InboxMessage } from "@/components/admin/messages-inbox";

export const metadata: Metadata = { title: "Messages — Dprasetyo" };

export default async function MessagesPage() {
  await requireAdmin();

  let messages: InboxMessage[] | null = null;
  try {
    const rows = await prisma.contactMessage.findMany({ orderBy: { created_at: "desc" } });
    messages = rows.map((m) => ({ ...m, created_at: m.created_at.toISOString() }));
  } catch (error) {
    console.error("Failed to load messages:", error);
  }

  return (
    <>
      <PageHeader
        title="Messages"
        description="Everything sent through the contact form, newest first. Each one is saved here even when the email notification fails."
      />
      {messages ? <MessagesInbox initial={messages} /> : <DbUnavailable />}
    </>
  );
}

"use server";

import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type MessageActionResult = { ok: true } | { ok: false; error: string };

async function run(work: () => Promise<unknown>): Promise<MessageActionResult> {
  if (!(await isAuthenticated())) return { ok: false, error: "Your session has expired. Please log in again." };
  try {
    await work();
  } catch (err) {
    console.error("Message action failed:", err);
    return { ok: false, error: "Couldn't update the message. Check the database connection." };
  }
  // The layout shows the unread count in the menu.
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function setMessageRead(id: string, read: boolean): Promise<MessageActionResult> {
  return run(() => prisma.contactMessage.update({ where: { id }, data: { read } }));
}

export async function markAllMessagesRead(): Promise<MessageActionResult> {
  return run(() => prisma.contactMessage.updateMany({ where: { read: false }, data: { read: true } }));
}

export async function deleteMessage(id: string): Promise<MessageActionResult> {
  return run(() => prisma.contactMessage.delete({ where: { id } }));
}

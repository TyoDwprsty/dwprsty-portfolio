import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

// Brute-force protection for the admin login: 3 wrong attempts from one IP lock
// that IP out for 30 minutes. Kept in the database (table login_attempts), so it
// holds across restarts and redeploys.

export const MAX_FAILURES = 3;
export const LOCK_MS = 30 * 60 * 1000;
/** A lone mistake is forgotten after this long without another one. */
const FORGET_MS = LOCK_MS;

/**
 * The visitor's IP. In production Dokploy's Traefik sets X-Real-IP and rewrites
 * X-Forwarded-For (it does not trust the client's own); CF-Connecting-IP comes
 * first for when the domain is proxied through Cloudflare.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("cf-connecting-ip")?.trim() ||
    h.get("x-real-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export type Attempt =
  | { allowed: false; lockedUntil: Date }
  | { allowed: true; failures: number };

/**
 * Call before checking the password. Counts this attempt as a failure up front,
 * so parallel requests can't slip extra guesses in before the lock: a correct
 * password clears it again with `loginSucceeded`.
 */
export async function beginAttempt(key: string): Promise<Attempt> {
  const now = new Date();
  const current = await prisma.loginAttempt.findUnique({ where: { key } });

  if (current?.locked_until && current.locked_until > now) {
    return { allowed: false, lockedUntil: current.locked_until };
  }
  // The lock ran out, or the last mistake is old: start over.
  if (current && (current.locked_until || now.getTime() - current.last_failure.getTime() > FORGET_MS)) {
    await prisma.loginAttempt.update({ where: { key }, data: { failures: 0, locked_until: null } });
  }

  const row = await prisma.loginAttempt.upsert({
    where: { key },
    create: { key, failures: 1, last_failure: now },
    update: { failures: { increment: 1 }, last_failure: now },
  });

  if (row.failures > MAX_FAILURES) {
    // More attempts arrived at once than are allowed: lock without checking this one.
    const lockedUntil = new Date(now.getTime() + LOCK_MS);
    await prisma.loginAttempt.update({ where: { key }, data: { locked_until: lockedUntil } });
    return { allowed: false, lockedUntil };
  }
  return { allowed: true, failures: row.failures };
}

/** Wrong password. Returns the lock end when this was the last allowed attempt. */
export async function loginFailed(key: string, failures: number): Promise<Date | null> {
  if (failures < MAX_FAILURES) return null;
  const lockedUntil = new Date(Date.now() + LOCK_MS);
  await prisma.loginAttempt.update({ where: { key }, data: { locked_until: lockedUntil } });
  return lockedUntil;
}

export async function loginSucceeded(key: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { key } });
  // Housekeeping: rows of IPs that have long stopped trying.
  await prisma.loginAttempt
    .deleteMany({ where: { last_failure: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } })
    .catch(() => {});
}

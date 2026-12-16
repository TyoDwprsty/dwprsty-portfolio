"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  isAuthConfigured,
  verifyCredentials,
} from "@/lib/session";
import {
  MAX_FAILURES,
  beginAttempt,
  clientIp,
  loginFailed,
  loginSucceeded,
  type Attempt,
} from "@/lib/login-limit";

/** `lockedUntil` (ISO time) is set while this IP is locked out after too many wrong attempts. */
export type LoginState = { error: string; lockedUntil?: string } | undefined;

const lockedState = (until: Date): LoginState => ({
  error: `Too many failed attempts. Try again in ${Math.ceil((until.getTime() - Date.now()) / 60000)} minutes.`,
  lockedUntil: until.toISOString(),
});

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!isAuthConfigured()) {
    console.error("Login: ADMIN_USERNAME, ADMIN_PASSWORD or AUTH_SECRET is not configured.");
    return { error: "Login is not configured on the server." };
  }

  if (!username || !password) {
    return { error: "Username and password are required." };
  }

  const ip = await clientIp();
  let attempt: Attempt;
  try {
    attempt = await beginAttempt(ip);
  } catch (err) {
    // Without the database the attempt limit can't be enforced, so don't let anyone try.
    console.error("Login: attempt limit unavailable:", err);
    return { error: "Login is unavailable: can't reach the database." };
  }
  if (!attempt.allowed) return lockedState(attempt.lockedUntil);

  if (!(await verifyCredentials(username, password))) {
    // Slow down guessing a little more.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const lockedUntil = await loginFailed(ip, attempt.failures).catch((err) => {
      console.error("Login: couldn't record the lock:", err);
      return null;
    });
    if (lockedUntil) {
      console.warn(`Login: ${ip} locked out for 30 minutes after ${MAX_FAILURES} failed attempts.`);
      return lockedState(lockedUntil);
    }
    const left = MAX_FAILURES - attempt.failures;
    return { error: `Invalid username or password. ${left} ${left === 1 ? "attempt" : "attempts"} left.` };
  }

  await loginSucceeded(ip).catch((err) => console.error("Login: couldn't clear attempts:", err));

  const token = await createSessionToken();
  if (!token) return { error: "Login is not configured on the server." };

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  redirect("/admin");
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/login");
}

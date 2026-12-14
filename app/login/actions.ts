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

export type LoginState = { error: string } | undefined;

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

  if (!(await verifyCredentials(username, password))) {
    // Slow down brute-force attempts a little.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "Invalid username or password." };
  }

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

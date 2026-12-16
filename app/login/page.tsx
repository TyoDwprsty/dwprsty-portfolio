"use client";

import { useActionState, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { login } from "./actions";

const inputClass =
  "w-full px-3 py-2 bg-background border border-muted rounded focus:outline-none focus:ring-2 focus:ring-primary";

/** mm:ss until the lockout ends, ticking every second; null when not locked. */
function useCountdown(until?: string): string | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!until) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [until]);
  if (!until || now === null) return null;
  const left = Math.ceil((new Date(until).getTime() - now) / 1000);
  if (left <= 0) return null;
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
}

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, undefined);
  const countdown = useCountdown(state?.lockedUntil);
  // Counting down from the server's answer; once it runs out the form opens again.
  const locked = Boolean(state?.lockedUntil) && countdown !== null;

  return (
    <div className="min-h-screen flex items-center justify-center text-foreground">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full p-8 bg-card border border-muted rounded-xl shadow-lg"
      >
        <h1 className="text-3xl font-bold text-primary mb-6 text-center">
          Admin Login
        </h1>
        <p className="text-secondary text-center mb-8">
          Sign in to access the dashboard.
        </p>

        <form action={formAction} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="username" className="text-sm font-medium">
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={inputClass}
            />
          </div>

          {locked ? (
            <p role="alert" className="text-sm text-red-500">
              Too many failed attempts. Try again in{" "}
              <span className="font-mono font-semibold tabular-nums">{countdown}</span>.
            </p>
          ) : (
            state?.error &&
            !state.lockedUntil && (
              <p role="alert" className="text-sm text-red-500">
                {state.error}
              </p>
            )
          )}

          <button
            type="submit"
            disabled={pending || locked}
            className="w-full px-4 py-3 bg-primary text-primary-foreground font-semibold rounded hover:bg-accent transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {pending ? "Signing in..." : locked ? "Locked" : "Sign in"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

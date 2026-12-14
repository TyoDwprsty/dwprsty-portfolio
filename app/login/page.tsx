"use client";

import { useActionState } from "react";
import { motion } from "framer-motion";
import { login } from "./actions";

const inputClass =
  "w-full px-3 py-2 bg-background border border-muted rounded focus:outline-none focus:ring-2 focus:ring-primary";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, undefined);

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

          {state?.error && (
            <p role="alert" className="text-sm text-red-500">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full px-4 py-3 bg-primary text-primary-foreground font-semibold rounded hover:bg-accent transition-colors disabled:opacity-60"
          >
            {pending ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

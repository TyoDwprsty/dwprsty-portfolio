"use client";

import type { MouseEvent } from "react";
import { Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { switchTheme, useTheme } from "@/components/theme";

export function ThemeToggle({
  iconSize = 18,
  className = "",
}: {
  iconSize?: number;
  className?: string;
}) {
  const theme = useTheme();
  const isDark = theme === "dark";

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    switchTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={`relative grid place-items-center overflow-hidden p-2 rounded-lg text-primary hover:bg-primary/10 transition-colors cursor-pointer ${className}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={theme}
          initial={{ opacity: 0, rotate: -90, scale: 0.4 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 90, scale: 0.4 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="grid place-items-center"
        >
          {isDark ? <Sun size={iconSize} /> : <Moon size={iconSize} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

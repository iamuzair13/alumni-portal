"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { BarChart3, X } from "lucide-react";
import { ccAccent } from "./theme";

const accentIconBg = {
  emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/12 dark:text-emerald-400",
  violet: "bg-violet-50 text-violet-600 dark:bg-violet-500/12 dark:text-violet-400",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/12 dark:text-amber-400",
} as const;

const accentTopBar = {
  emerald: "bg-emerald-500/80",
  violet: "bg-violet-500/80",
  amber: "bg-amber-500/80",
} as const;

export function ExpandDrawer({
  open,
  title,
  onClose,
  children,
  accent = "emerald",
  maxWidthClass = "max-w-3xl",
  presentation = "center",
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  accent?: "emerald" | "violet" | "amber";
  maxWidthClass?: string;
  presentation?: "center" | "slide-right";
}) {
  const slideRight = presentation === "slide-right";
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div
          className={`fixed inset-0 z-[700] ${slideRight ? "flex justify-end" : "flex items-center justify-center p-4 sm:p-6"}`}
          role="presentation"
        >
          <motion.button
            type="button"
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-black/20 backdrop-blur-sm dark:bg-black/40"
            onClick={onClose}
            aria-label="Close dialog"
            tabIndex={-1}
          />

          <motion.div
            key="modal"
            role="dialog"
            aria-modal
            aria-label={title}
            initial={slideRight ? { x: "100%" } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={slideRight ? { x: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={slideRight ? { x: "100%" } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={
              slideRight
                ? { duration: 0.3, ease: [0.32, 0.72, 0, 1] }
                : { type: "spring", stiffness: 420, damping: 34 }
            }
            className={`relative z-[710] flex h-full max-h-[100dvh] w-full flex-col overflow-hidden border border-gray-100 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900 ${slideRight ? `max-w-[min(100vw,560px)] rounded-none sm:rounded-l-md` : `max-h-[min(88vh,820px)] rounded-md border-gray-200/80 dark:border-gray-700/60 ring-1 ${ccAccent[accent].ring}`} ${!slideRight ? maxWidthClass : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`h-[3px] w-full ${accentTopBar[accent]}`} aria-hidden />

            <div
              className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 bg-white/95 px-5 py-4 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded ${accentIconBg[accent]}`}
                >
                  <BarChart3 className="h-5 w-5" aria-hidden />
                </div>
                <div className="min-w-0 pt-0.5">
                  <h2 className="truncate font-display text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-50">
                    {title}
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    Detailed breakdown. Click outside or press Esc to close.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                autoFocus
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/50 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5">
              {children}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

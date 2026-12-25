"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import { Icon, InlineSpinner, MiniCard } from "@/components/shared";
import { cn } from "@/lib/utils";
import type { UndoToastProps } from "@/types/undo";

const toastVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
};

/**
 * What a result on a rotation court led to, and the offer to take it back:
 * who won, who plays there next, Undo, and an X, on an ink bar. The bar is
 * yellow, with a card that says 1st, when the winner is now champion. On a
 * phone it hangs at the top, where it covers the page's name and not the
 * court to start next. From a tablet up it floats at the foot. It renders
 * outside the page, on <body>, so it sets the body font itself.
 */
export const UndoToast = memo(
  ({
    entry,
    additionalUndos,
    onUndo,
    onDismiss,
    isUndoing = false,
  }: UndoToastProps) => {
    if (!entry) return null;

    const handleUndo = () => {
      if (!isUndoing) {
        onUndo();
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleUndo();
      }
    };

    // Show how many can be taken back when there are additional undos available
    const undoButtonText =
      additionalUndos > 0 ? `Undo (${additionalUndos + 1})` : "Undo";

    const champion = entry.news?.champion ?? false;

    return (
      <motion.div
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={toastVariants}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="fixed inset-x-0 bottom-[calc(var(--tab-bar-space)+env(safe-area-inset-bottom)+0.75rem)] z-50 mx-auto w-full max-w-md px-3 font-sans lg:bottom-6"
        role="alert"
        aria-live="polite"
      >
        <div
          className={cn(
            "lift rounded-card py-1.5 pl-4 pr-1.5",
            champion ? "bg-mark text-ink [--focus:var(--ink)]" : "ink-bar",
          )}
        >
          <div className="flex items-center gap-2">
          {champion && (
            <MiniCard className="mr-1.5 mt-1 w-13" hidden>
              1st
            </MiniCard>
          )}
          {/* A long team name is cut at two rows, so the bar stays shorter than the header it covers. */}
          <span className="line-clamp-2 min-w-0 flex-1 text-title font-extrabold leading-tight wrap-break-word">
            {entry.description}
          </span>

          <button
            type="button"
            onClick={handleUndo}
            onKeyDown={handleKeyDown}
            disabled={isUndoing}
            className={cn("btn shrink-0 px-3.5", champion ? "btn-fill" : "btn-action")}
            aria-label={`Undo action${additionalUndos > 0 ? `, ${additionalUndos} more available` : ""}`}
            tabIndex={0}
          >
            {isUndoing && <InlineSpinner />}
            <span>{undoButtonText}</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-tile transition-colors hover:bg-white/15"
            aria-label="Dismiss notification and clear undo history"
            tabIndex={0}
          >
            <Icon id="close" size={20} />
          </button>
          </div>
          {/* Who plays there next has the bar's whole width, so both names are read. */}
          {(champion || entry.news?.next) && (
            <p className="line-clamp-2 pb-1 pr-3 pt-1 font-semibold leading-snug">
              {champion && "Champions! "}
              {entry.news?.next && `Next: ${entry.news.next}`}
            </p>
          )}
        </div>
      </motion.div>
    );
  }
);

UndoToast.displayName = "UndoToast";

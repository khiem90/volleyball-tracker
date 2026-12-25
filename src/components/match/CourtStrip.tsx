"use client";

import type { ReactNode } from "react";
import { TeamMark } from "@/components/shared/TeamMark";
import type { Team } from "@/lib/teamShapes";
import { cn } from "@/lib/utils";
import { FlipCard } from "./FlipCard";

/** What a side of the strip carries beside its team's name. */
interface StripSide {
  note?: string;
  action?: ReactNode;
}

interface CourtStripProps {
  label: string;
  home: Team | null;
  away: Team | null;
  homeSide?: StripSide;
  awaySide?: StripSide;
  /** Starts the match. Left out for a visitor who may only watch. */
  onStart?: () => void;
  startClass?: string;
  /** A further control under the start, such as recording a winner without a score. */
  children?: ReactNode;
  className?: string;
}

/**
 * The same waiting court unfolded: both cards on nought, with each side's
 * note and controls under its card, and the start across the foot. It is for
 * the match to score next, and for a court on a screen with room for it.
 */
export const CourtBoard = ({
  label,
  home,
  away,
  homeSide = {},
  awaySide = {},
  onStart,
  startClass = "btn-action",
  heightClass = "h-48 sm:h-60",
  headClass,
  labelClass,
  children,
  className,
}: CourtStripProps & {
  /** The height of the two cards. */
  heightClass?: string;
  /** The height of the head, where the scorer beside this one has to line up. */
  headClass?: string;
  /** Hides the label where the button above already names the court. */
  labelClass?: string;
}) => {
  const side = (team: Team | null, { action }: StripSide) => (
    <div className="flex min-w-0 flex-col">
      <FlipCard name={team?.name ?? "To be decided"} color={team?.color} score={0} className={heightClass} />
      {action && <div className="mt-5 flex min-h-12 items-center justify-center">{action}</div>}
    </div>
  );
  const notes = [
    [home, homeSide] as const,
    [away, awaySide] as const,
  ].flatMap(([team, { note }]) => (team && note ? [`${team.name}: ${note.toLowerCase()}`] : []));
  return (
    <section aria-label={label} className={cn("scorer px-3.5 pb-4 pt-2.5", className)}>
      {/* The same head, cards and foot as a match being played, so two courts side by side line up. */}
      <h2 className={cn("flex min-h-11 flex-col pl-1 text-title font-extrabold leading-tight", headClass)}>
        <span className={labelClass}>{label}</span>
        <span className="text-label font-bold leading-snug">{onStart ? "Ready to start" : "Not started"}</span>
        {notes.length > 0 && (
          <span className="text-label font-medium leading-snug">{notes.join(". ")}</span>
        )}
      </h2>
      <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4">
        {side(home, homeSide)}
        {side(away, awaySide)}
      </div>
      {onStart && (
        <button type="button" onClick={onStart} className={cn("btn min-h-11 w-full", homeSide.action ? "mt-3" : "mt-6", startClass)}>
          Start scoring
        </button>
      )}
      {children}
    </section>
  );
};

/**
 * A court whose match has not started: the scorer folded down to a strip,
 * with the two teams and the button that starts their match. Once started
 * the strip gives way to the cards. Each side can carry a note under its
 * name and a control at its end, such as its swap.
 */
export const CourtStrip = ({
  label,
  home,
  away,
  homeSide = {},
  awaySide = {},
  onStart,
  startClass = "btn-fill",
  children,
  className,
}: CourtStripProps) => {
  const wide = Boolean(homeSide.action || awaySide.action);
  const side = (team: Team | null, { note, action }: StripSide) => (
    <div className="flex min-w-0 items-center gap-2">
      {team ? (
        <TeamMark name={team.name} color={team.color} size={32} />
      ) : (
        <span aria-hidden="true" className="size-8 shrink-0 rounded-chip bg-line" />
      )}
      <span className="min-w-0 flex-1 text-title font-extrabold leading-snug wrap-anywhere">
        {team?.name ?? "To be decided"}
        {note && <span className="block text-caption font-medium text-ink-soft">{note}</span>}
      </span>
      {action}
    </div>
  );
  return (
    <section aria-label={label} className={cn("scorer px-4 pb-4 pt-2.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", wide && "basis-full gap-2.5")}>
          <h2 className="font-semibold text-ink-soft">{label}</h2>
          {side(home, homeSide)}
          {side(away, awaySide)}
        </div>
        {onStart && (
          <button
            type="button"
            onClick={onStart}
            className={cn("btn min-h-11", startClass, wide && "w-full")}
          >
            Start scoring
          </button>
        )}
      </div>
      {children}
    </section>
  );
};

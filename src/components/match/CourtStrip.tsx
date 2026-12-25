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
  className,
}: CourtStripProps) => {
  const side = (team: Team | null, { action }: StripSide) => (
    <div className="flex min-w-0 flex-col">
      <FlipCard name={team?.name ?? "To be decided"} color={team?.color} score={0} className="h-48 xl:h-60" />
      {action && <div className="mt-6 flex min-h-11 justify-center">{action}</div>}
    </div>
  );
  const notes = [
    [home, homeSide] as const,
    [away, awaySide] as const,
  ].flatMap(([team, { note }]) => (team && note ? [`${team.name}: ${note.toLowerCase()}`] : []));
  return (
    <section aria-label={label} className={cn("scorer px-3.5 pb-5 pt-3.5", className)}>
      <h2 className="min-h-8 pl-1 text-title font-extrabold">{label}</h2>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
        {side(home, homeSide)}
        {side(away, awaySide)}
      </div>
      {/* The notes share one line, so a note on one side does not push that side's controls down. */}
      {notes.length > 0 && (
        <p className={cn("text-center text-ink-soft", homeSide.action ? "mt-3" : "mt-6")}>{notes.join(". ")}</p>
      )}
      {onStart && (
        <button type="button" onClick={onStart} className={cn("btn w-full", homeSide.action ? "mt-3" : "mt-6", startClass)}>
          Start scoring
        </button>
      )}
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
    </section>
  );
};

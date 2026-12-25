"use client";

import { Icon } from "@/components/shared";
import { FORMATS } from "@/lib/formats";
import { cn } from "@/lib/utils";
import type { TournamentFormat } from "@/types/game";
import { FormatPicture } from "./FormatPicture";

/** The five formats in the order the page offers them, each with a line on how it plays. */
const OPTIONS: { format: TournamentFormat; how: string }[] = [
  { format: "round_robin", how: "Every team plays every other team once." },
  { format: "single_elimination", how: "Lose once and you are out." },
  { format: "double_elimination", how: "Out after a second loss." },
  {
    format: "win2out",
    how: "Winner stays on. Two wins in a row makes a champion.",
  },
  {
    format: "two_match_rotation",
    how: "Two matches on the court, then back to the queue.",
  },
];

/**
 * One tile per format, with a drawing of how it plays. The chosen one turns to
 * the teal tint with a teal edge and a tick, so the choice does not rest on color alone.
 */
export const FormatPicker = ({
  value,
  onChange,
  problem,
}: {
  value: TournamentFormat | null;
  onChange: (format: TournamentFormat) => void;
  problem?: string;
}) => (
  <div className="flex flex-col gap-2 p-4">
    <div
      role="radiogroup"
      aria-label="Format"
      aria-describedby={problem ? "format-problem" : undefined}
      className="grid grid-cols-1 gap-2"
    >
      {OPTIONS.map(({ format, how }) => {
        const selected = format === value;
        return (
          <button
            key={format}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(format)}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-tile border-2 relative px-3 py-2 text-left sm:py-2.5 transition-colors ${
              selected
                ? "border-action bg-action-tint"
                : "border-control-line bg-surface hover:border-ink"
            }`}
          >
            <FormatPicture format={format} className="w-16 sm:w-20" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-title font-semibold">{FORMATS[format].label}</span>
              {/* A phone keeps the list short: a format says how it plays once it is tapped. */}
              <span
                className={cn("text-pretty text-caption leading-snug text-ink-soft", !selected && "max-sm:sr-only")}
              >
                {how} At least {FORMATS[format].minTeams} teams.
              </span>
            </span>
            {selected && <Icon id="check" size={24} className="shrink-0 text-action" />}
          </button>
        );
      })}
    </div>
    {problem && (
      <p id="format-problem" role="alert" className="text-caption font-medium text-danger">
        {problem}
      </p>
    )}
  </div>
);

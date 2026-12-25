import type { ReactNode } from "react";
import Link from "next/link";
import type { Pad } from "@/lib/pads";
import { fallbackColor, monogram } from "@/lib/teamColors";
import type { Score } from "@/lib/scoreLine";
import { cn } from "@/lib/utils";
import { MiniCard } from "./MiniCard";

const colorOf = (team: { name: string; color?: string }) => team.color ?? fallbackColor(team.name);
/** Two letters are wider than two figures, so they are set a size down on the same card. */
const cardClass = (score: Score) =>
  score == null ? "w-12 justify-between text-score" : "w-12 text-[2.75rem]";

/** The pad's cards: the score being played, the next two teams, or the winner. */
export const PadCards = ({ pad }: { pad: Pad }) => {
  if (pad.champion) {
    return (
      <MiniCard color={colorOf(pad.champion)} tone="won" className="w-14" hidden>
        1st
      </MiniCard>
    );
  }
  if (!pad.match) return null;
  const { home, away, line } = pad.match;
  return (
    <span className="flex shrink-0 gap-1.5">
      <MiniCard color={colorOf(home)} className={cardClass(line.homeScore)} hidden={line.homeScore == null}>
        {line.homeScore ?? monogram(home.name)}
      </MiniCard>
      <MiniCard color={colorOf(away)} className={cardClass(line.awayScore)} hidden={line.awayScore == null}>
        {line.awayScore ?? monogram(away.name)}
      </MiniCard>
    </span>
  );
};

/**
 * One tournament as a pad lying on the table. Its name comes first, then its
 * facts and what is happening now, with the score being played on two small
 * cards, and every team's color in a strip along the foot. The whole pad
 * opens the tournament. `menu` is a control of its own beside the name, such
 * as the bin on a draft.
 */
export const TournamentPad = ({
  pad,
  menu,
  preview = false,
}: {
  pad: Pad;
  menu?: ReactNode;
  /** A tournament still being set up: the pad as it will look, opening nothing. */
  preview?: boolean;
}) => (
  <article
    className={cn(
      "stack relative flex h-full flex-col rounded-card bg-surface text-ink [--focus:var(--ink)]",
      !preview && "transition-transform motion-safe:hover:-translate-y-0.5",
      pad.status === "draft" && "bg-[#e6ebe5]",
    )}
  >
    <div className="flex flex-1 flex-col px-4 pb-4 pt-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-section font-extrabold leading-tight wrap-anywhere">
          {preview ? (
            pad.name
          ) : (
            // The link covers the whole pad.
            <Link href={`/competitions/${pad.id}`} className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-(--focus) focus-visible:after:outline-offset-2">
              {pad.name}
            </Link>
          )}
        </h3>
        {menu && <div className="relative z-10">{menu}</div>}
      </div>
      <p className="mt-1 text-pretty text-ink-soft">{pad.facts}</p>
      <div className="mt-auto flex items-end justify-between gap-4 pt-4">
        <p className="min-w-0 text-title font-bold leading-snug wrap-anywhere">{pad.now}</p>
        <PadCards pad={pad} />
      </div>
    </div>
    <div aria-hidden="true" className="flex h-2 overflow-hidden rounded-b-card">
      {pad.colors.map((color, i) => (
        <span key={i} className="flex-1" style={{ background: color }} />
      ))}
    </div>
  </article>
);

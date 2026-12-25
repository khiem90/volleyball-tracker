"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/shared/Icon";
import { useMatchScoring } from "@/hooks/useMatchScoring";
import { gameWonBy, looksFinished, scoringHref, seriesInfo, standingLine, type Side } from "@/lib/scoring";
import { fallbackColor } from "@/lib/teamColors";
import type { Team } from "@/lib/teamShapes";
import { cn } from "@/lib/utils";
import type { Match } from "@/types/game";
import { FlipCard, PointKeys } from "./FlipCard";
import { MatchCompleteDialog } from "./MatchCompleteDialog";
import { finishWords } from "./finishWords";

/**
 * The scorer standing on the table: a match being played, on a grey body
 * with a card a side. A tap on a card adds a point where it stands, on Home
 * and on a tournament's court alike, and the keys under each card add one or take one off. The same
 * body finishes the match and opens it full screen. A visitor who cannot score
 * sees the cards and no controls.
 */
export const MatchScorer = ({
  match,
  home,
  away,
  label,
  canScore,
  note,
  heightClass = "h-60",
  headClass,
  labelClass,
  children,
  className,
}: {
  match: Match;
  home: Team;
  away: Team;
  /** Where it is being played, such as "Court 1". */
  label: string;
  canScore: boolean;
  /** A line under the court's name, such as a team one win from champion. */
  note?: ReactNode;
  /** The height of the two cards. */
  heightClass?: string;
  /** The height of the head, where the scorer beside this one has to line up. */
  headClass?: string;
  /** Hides the label where the button above already names the court. */
  labelClass?: string;
  /** Further controls under the scorer's own, such as the instant wins. */
  children?: ReactNode;
  className?: string;
}) => {
  const scoring = useMatchScoring(match, canScore);
  const score = { home: match.homeScore, away: match.awayScore };
  const series = seriesInfo(match);
  const words = finishWords(series.isSeries);
  const card = (side: Side, team: Team) => (
    <div className="flex min-w-0 flex-col gap-5">
      <FlipCard
        name={team.name}
        color={team.color}
        score={score[side]}
        ahead={gameWonBy(score) === side}
        onAdd={canScore ? () => scoring.addPoint(side) : undefined}
        plus={false}
        className={heightClass}
      />
      {canScore && (
        <PointKeys
          name={team.name}
          score={score[side]}
          onAdd={() => scoring.addPoint(side)}
          onTakeOff={() => scoring.deductPoint(side)}
        />
      )}
    </div>
  );

  return (
    <section
      aria-label={`${label}: ${home.name} against ${away.name}`}
      className={cn("scorer px-3.5 pb-4 pt-2.5", className)}
    >
      <header className={cn("flex items-start justify-between gap-3 pl-1", headClass)}>
        <div className="min-w-0">
          <h2 className={cn("text-title font-extrabold leading-tight wrap-anywhere", labelClass)}>{label}</h2>
          {series.isSeries && (
            <span className="block text-caption font-medium text-ink-soft">
              Game {series.gameNumber} of {series.seriesLength}, games {series.homeWins} to{" "}
              {series.awayWins}
            </span>
          )}
          {/* How the match stands, and what it decides. */}
          <p className="text-caption leading-snug text-ink-soft">
            <span aria-live="polite" className="text-label font-bold text-ink">
              {standingLine(score, { home: home.name, away: away.name })}
            </span>
            {note && <span className="block text-label text-ink">{note}</span>}
          </p>
        </div>
        <Link href={scoringHref(match)} title="Full screen" className={cn("btn btn-fill shrink-0", headClass ? "size-11 p-0" : "max-sm:size-11 max-sm:p-0")}>
          <Icon id="maximize" size={18} />
          {/* Beside another court the note needs the width, so the sign stands alone. */}
          <span className={headClass ? "sr-only" : "max-sm:sr-only"}>Full screen</span>
        </Link>
      </header>
      <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4">
        {card("home", home)}
        {card("away", away)}
      </div>
      {canScore && (
        <button
          type="button"
          onClick={scoring.openFinish}
          disabled={score.home === score.away}
          className={cn("btn mt-3 w-full", looksFinished(score) ? "btn-action min-h-11" : "btn-fill")}
        >
          {words.button}
        </button>
      )}
      {children}
      <MatchCompleteDialog
        open={scoring.dialogOpen}
        onOpenChange={scoring.setDialogOpen}
        homeTeamName={home.name}
        awayTeamName={away.name}
        homeScore={score.home}
        awayScore={score.away}
        homeColor={home.color ?? fallbackColor(home.name)}
        awayColor={away.color ?? fallbackColor(away.name)}
        title={words.title}
        description={words.description}
        confirmLabel={words.confirm}
        isBusy={scoring.isCompleting}
        error={scoring.completeError}
        onConfirm={() => void scoring.finish()}
      />
    </section>
  );
};

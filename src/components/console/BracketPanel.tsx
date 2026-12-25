"use client";

import { useState, type ReactNode } from "react";
import { BracketTile } from "@/components/shared/BracketTile";
import { Card, CardEmpty } from "@/components/shared/Card";
import { isCorrectable, type BracketView, type ConsoleAccess } from "@/lib/console";
import { matchLine } from "@/lib/scoreLine";
import { cn } from "@/lib/utils";
import type { Match, Tournament } from "@/types/game";
import { scoringLink } from "./MatchRow";
import { toggleClass } from "@/components/shared/classes";
import type { TeamLookup } from "./teamRefs";

/**
 * How a round's matches lead into the next one's: two into one, one into
 * one, or not in a way a line could show.
 */
const joins = (count: number, next: number | undefined): "pair" | "straight" | undefined =>
  next === undefined ? undefined : count === next * 2 ? "pair" : count === next ? "straight" : undefined;

type Round = BracketView["sections"][number]["rounds"][number];

/** The side of a double elimination a round is on, which its heading already says. */
const SIDE = /^(Winners|Losers) /;

/** A round's name on a phone's round button: "Winners Quarter-Finals" is "Quarters". */
const shortRound = (label: string): string =>
  label.replace(SIDE, "").replace(/(Quarter|Semi)-Finals$/, "$1s");

/** The round to look at: the first with a match still to play, or the last. */
const currentRound = (rounds: Round[]): number => {
  const next = rounds.findIndex((round) => round.matches.some((m) => m.status !== "completed"));
  return next === -1 ? rounds.length - 1 : next;
};

/** "Winner plays Kiss My Ace in the Finals": where a match leads, when its round's line would show it. */
const leadsTo = (rounds: Round[], round: number, at: number, team: TeamLookup): string | null => {
  const next = rounds[round + 1];
  const joined = joins(rounds[round].matches.length, next?.matches.length);
  if (!next || !joined) return null;
  const name = next.label.replace(SIDE, "");
  const place = name.startsWith("Round") ? name : `the ${name}`;
  const other = joined === "pair" ? rounds[round].matches[at ^ 1] : undefined;
  if (other?.winnerId) return `Winner plays ${team(other.winnerId).name} in ${place}`;
  if (other?.homeTeamId && other.awayTeamId) {
    return `Winner plays ${team(other.homeTeamId).name} or ${team(other.awayTeamId).name} in ${place}`;
  }
  return `Winner goes on to ${place}`;
};

/**
 * One side of the bracket. From a tablet up its rounds are columns joined by
 * lines, scrolling sideways when they do not fit. A phone shows one round at
 * a time under a row of round buttons, with the edge of the next beside it,
 * and opens on the one being played.
 */
const Rounds = ({
  rounds,
  label,
  team,
  tile,
}: {
  rounds: Round[];
  label: string;
  team: TeamLookup;
  tile: (match: Match) => ReactNode;
}) => {
  const [picked, setPicked] = useState<number | null>(null);
  const shown = picked ?? currentRound(rounds);
  // Three rounds fit a tablet side by side. More than that waits for a desktop.
  const many = rounds.length > 3;
  return (
    <>
      {rounds.length > 1 && (
        <div role="group" aria-label={`${label} rounds`} className={cn("mb-3 flex gap-2", many ? "lg:hidden" : "sm:hidden")}>
          {rounds.map((round, i) => (
            <button
              key={round.label}
              type="button"
              onClick={() => setPicked(i)}
              aria-pressed={i === shown}
              className={cn(toggleClass(i === shown), "min-w-0 flex-1 px-1.5 text-center text-caption")}
            >
              {shortRound(round.label)}
            </button>
          ))}
        </div>
      )}
      <div className={cn("-mx-4 flex items-stretch overflow-x-auto px-4 pb-2", many ? "max-lg:gap-3" : "max-sm:gap-3",
          // The edge of the next round fades, so it reads as further along and not as cut off.
          shown < rounds.length - 1 &&
            (many
              ? "max-lg:[mask-image:linear-gradient(to_right,#000_86%,transparent)]"
              : "max-sm:[mask-image:linear-gradient(to_right,#000_86%,transparent)]"))}>
        {rounds.map((round, i) => (
          <div
            key={round.label}
            className={cn(
              "flex min-w-48 max-w-96 flex-1 shrink-0 flex-col",
              many ? "max-lg:max-w-none" : "max-sm:max-w-none",
              // The edge of the next round shows beside this one, so it is plain that it goes on.
              i === shown && i === rounds.length - 1
                ? many ? "max-lg:min-w-full" : "max-sm:min-w-full"
                : many ? "max-lg:min-w-[88%]" : "max-sm:min-w-[88%]",
              i !== shown && i !== shown + 1 && (many ? "max-lg:hidden" : "max-sm:hidden"),
            )}
          >
            <p className={cn(
                "mx-3.5 border-b-2 border-ink pb-1.5 font-extrabold max-sm:mx-0",
                // The grand final is a side of one match, and its heading has said so.
                label === "Grand Final" && "hidden",
                many ? "max-lg:hidden" : rounds.length > 1 && "max-sm:hidden",
              )}>
              {round.label.replace(SIDE, "")}
            </p>
            <div className="flex flex-1 flex-col">
              {round.matches.map((match, at) => (
                <div
                  key={match.id}
                  className="bracket-cell"
                  data-many={many || undefined}
                  data-joins={joins(round.matches.length, rounds[i + 1]?.matches.length)}
                  data-joined={i > 0 || undefined}
                >
                  <div className="w-full min-w-0">
                    {tile(match)}
                    {/* One round shows no lines, so a match still to play says where it leads. */}
                    {match.status !== "completed" && leadsTo(rounds, i, at, team) && (
                      <p className={cn("mt-1 px-1 text-caption text-ink-soft", many ? "lg:hidden" : "sm:hidden")}>
                        {leadsTo(rounds, i, at, team)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

/**
 * The Bracket tab: each round as a column of bracket tiles, joined by lines
 * to the round they lead to, and one at a time on a phone. A pending or live match opens scoring for an
 * owner or scorer. With `onCorrect`, a completed match opens the correction
 * of its result, which the head of the card says. A bye or a forfeit has no score to
 * correct and stays as it is.
 */
export const BracketPanel = ({
  tournament,
  view,
  team,
  access,
  onCorrect,
}: {
  tournament: Tournament;
  view: BracketView;
  team: TeamLookup;
  access: ConsoleAccess;
  /** Offered when completed results can be corrected: the owner of a live bracket. */
  onCorrect?: (match: Match) => void;
}) => {
  const drawn = view.sections.some((section) =>
    section.rounds.some((round) => round.matches.length > 0),
  );
  return (
    <Card
      title="Bracket"
      meta={onCorrect && drawn ? "Tap a result to correct it" : undefined}
      className="h-auto"
    >
      {tournament.status === "draft" || !drawn ? (
        <CardEmpty message="The bracket is drawn when the tournament starts." />
      ) : (
        <div className="flex flex-col divide-y divide-line">
          {view.sections.map((section) => (
            <div key={section.title ?? "bracket"} className="p-4">
              {section.title && <p className="mb-3 text-section font-extrabold">{section.title}</p>}
              {section.rounds.length === 0 ? (
                <p className="text-label text-ink-soft">Not drawn yet.</p>
              ) : (
                <Rounds
                  rounds={section.rounds}
                  label={section.title ?? "Bracket"}
                  team={team}
                  tile={(match) => {
                    const correctable = onCorrect && isCorrectable(tournament, match);
                    const href = scoringLink(match, access);
                    return (
                      <BracketTile
                        home={match.homeTeamId ? team(match.homeTeamId) : null}
                        away={match.awayTeamId ? team(match.awayTeamId) : null}
                        {...matchLine(match)}
                        href={href}
                        onClick={correctable ? () => onCorrect(match) : undefined}
                        action={href ? "Score this match" : undefined}
                      />
                    );
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

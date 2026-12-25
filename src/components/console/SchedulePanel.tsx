"use client";

import { Card, CardEmpty } from "@/components/shared/Card";
import {
  isCorrectable,
  takesInstantWin,
  type ConsoleAccess,
  type ScheduleRow,
} from "@/lib/console";
import { plural } from "@/lib/utils";
import type { Match, Tournament } from "@/types/game";
import { MatchRow, scoringLink } from "./MatchRow";
import type { TeamLookup } from "./teamRefs";

/**
 * The Schedule tab: the matches being played, those still to play
 * in order, then the results,
 * the latest first. A pending or
 * live match opens scoring for an owner or scorer. With `onCorrect`, a
 * completed match opens the correction of its result. With `onInstantWin`,
 * a match still to be played carries a button per team that records that
 * team as the winner.
 */
export const SchedulePanel = ({
  tournament,
  rows,
  team,
  access,
  onCorrect,
  onInstantWin,
}: {
  tournament: Tournament;
  rows: ScheduleRow[];
  team: TeamLookup;
  access: ConsoleAccess;
  /** Offered when completed results can be corrected: the owner of a live round robin or bracket. */
  onCorrect?: (match: Match) => void;
  /** Offered when a Round Robin with Instant win on is live and the role may score. */
  onInstantWin?: (match: Match, winnerId: string) => void;
}) => {
  if (rows.length === 0) {
    return (
      <Card title="Schedule" className="h-auto">
        <CardEmpty
          message={
            tournament.status === "draft"
              ? "The schedule is made when the tournament starts."
              : "No matches yet."
          }
        />
      </Card>
    );
  }
  const over = ({ match }: ScheduleRow) => match.status === "completed";
  const live = ({ match }: ScheduleRow) => match.status === "in_progress";
  const toPlay = [...rows.filter(live), ...rows.filter((row) => !over(row) && !live(row))];
  // The latest result is the one somebody opens this tab to check or put right.
  const played = rows.filter(over).reverse();
  const list = (shown: ScheduleRow[]) => (
    <div className="divide-y divide-line">
      {shown.map(({ match, label }) => (
        <MatchRow
          key={match.id}
          match={match}
          team={team}
          label={label}
          href={scoringLink(match, access)}
          onCorrect={
            onCorrect && isCorrectable(tournament, match) ? () => onCorrect(match) : undefined
          }
          onInstantWin={
            onInstantWin && takesInstantWin(match)
              ? (winnerId) => onInstantWin(match, winnerId)
              : undefined
          }
        />
      ))}
    </div>
  );
  return (
    <div className="grid items-start gap-x-6 gap-y-8 lg:grid-cols-2">
      {toPlay.length > 0 && (
        <Card title="To play" meta={plural(toPlay.length, "match", "matches")} className="h-auto">
          {list(toPlay)}
        </Card>
      )}
      {played.length > 0 && (
        <Card title="Played" meta={plural(played.length, "match", "matches")} className="h-auto">
          {list(played)}
        </Card>
      )}
    </div>
  );
};

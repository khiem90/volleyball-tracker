"use client";

import { Card, CardEmpty } from "@/components/shared/Card";
import { MiniCard } from "@/components/shared/MiniCard";
import { courtLabel, type ScheduleRow, type StandingsView } from "@/lib/console";
import type { Tournament } from "@/types/game";
import { LatestResults } from "./LatestResults";
import { NOTE, TEAM_CELL, TeamLabel } from "./parts";
import type { TeamLookup } from "./teamRefs";

/** A team's place in the table, on a small hung card. The leader's card is yellow. */
const Place = ({ index }: { index: number }) => (
  <td className="w-12 pl-4 pr-0">
    <MiniCard tone={index === 0 ? "won" : "lead"} className="mini-card-small">
      {index + 1}
    </MiniCard>
  </td>
);

/**
 * A column of figures in the round robin table. They have to fit a
 * phone, which leaves out two of them, so these give up a little of the table's padding between them.
 */
const FIGURE = "px-1 text-center tabular-nums sm:px-3 xl:px-5";

/** A column's name: in full where there is room, a letter or two on a phone. */
const Head = ({ short, full }: { short: string; full: string }) => (
  <>
    <span aria-hidden="true" className="sm:hidden">
      {short}
    </span>
    <span className="max-sm:sr-only">{full}</span>
  </>
);

const TeamCell = ({
  teamId,
  team,
  withdrawn,
  where = "",
}: {
  teamId: string;
  team: TeamLookup;
  withdrawn: boolean;
  /** What a phone has no column for: its court or place in the queue, or nothing. */
  where?: string;
}) => (
  <td className={`${TEAM_CELL} ${withdrawn ? "opacity-60" : ""}`}>
    <TeamLabel team={team(teamId)}>
      {withdrawn && <span className={`${NOTE} font-medium`}>Withdrawn</span>}
      {where && <span className={`${NOTE} sm:hidden`}>{where}</span>}
    </TeamLabel>
  </td>
);

/**
 * A win or loss count with, when some of it came by forfeit, how many did.
 * The legend above the standings says what the mark means.
 */
const Tally = ({ count, byForfeit }: { count: number; byForfeit: number }) => (
  <td className={`figure ${FIGURE}`}>
    {count}
    {byForfeit > 0 && (
      <sup
        className="ml-0.5 text-tab font-bold text-ink-soft"
        title={`${byForfeit} by forfeit`}
      >
        {byForfeit}F
      </sup>
    )}
  </td>
);

/** Where a rotation team is: its court, its place in the queue, or nothing. */
const where = (
  tournament: Tournament,
  row: { court?: number; queuePosition?: number },
): string =>
  row.court !== undefined
    ? courtLabel(tournament, row.court)
    : row.queuePosition !== undefined
      ? `Queue ${row.queuePosition}`
      : "";

/**
 * The Standings tab. Round Robin gets the points table, with wins and
 * losses by forfeit marked; Win 2 & Out ranks by times champion; Two Match
 * Rotation ranks by wins. Withdrawn teams stay in the table, marked.
 */
export const StandingsPanel = ({
  tournament,
  view,
  results,
  team,
  withdrawn,
}: {
  tournament: Tournament;
  view: StandingsView;
  /** The latest results, beside the table where there is room. */
  results: ScheduleRow[];
  team: TeamLookup;
  withdrawn: ReadonlySet<string>;
}) => {
  const empty =
    tournament.status === "draft" || view.kind === "bracket" || view.rows.length === 0;
  const hasForfeits =
    view.kind === "round_robin" && view.rows.some((row) => row.forfeitWins + row.forfeitLosses > 0);
  return (
    <div className="grid grid-cols-1 items-start gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
    <Card
      title="Standings"
      meta={!empty && view.kind === "win2out" ? "Most times champion first" : undefined}
      className="h-auto"
    >
      {empty ? (
        <CardEmpty message="Standings fill in once the tournament starts." />
      ) : (
        <>
          {hasForfeits && (
            <p className={`border-b border-line px-4 py-2.5 ${NOTE}`}>
              <span className="font-bold">F</span> marks wins and losses by forfeit. They count in
              the record and the points column, and leave points for, against, and difference
              untouched.
            </p>
          )}
          {/* A table too wide for its card scrolls here. */}
          <div className="overflow-x-auto">
            <table className="data-table data-table-compact w-full border-collapse">
              {view.kind === "round_robin" && (
                <>
                  <thead>
                    <tr>
                      <th className="w-12 pl-4 pr-0">
                        <span className="sr-only">Place</span>
                      </th>
                      <th>Team</th>
                      <th className={FIGURE}><Head short="P" full="Played" /></th>
                      <th className={FIGURE}><Head short="W" full="Won" /></th>
                      <th className={FIGURE}><Head short="L" full="Lost" /></th>
                      <th className={`${FIGURE} max-sm:hidden`}>For</th>
                      <th className={`${FIGURE} max-sm:hidden`}>Against</th>
                      <th className={FIGURE}><Head short="+/−" full="Difference" /></th>
                      <th className="pl-1 pr-4 text-center"><Head short="Pts" full="Points" /></th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.rows.map((row, i) => (
                      <tr key={row.teamId}>
                        <Place index={i} />
                        <TeamCell teamId={row.teamId} team={team} withdrawn={withdrawn.has(row.teamId)} />
                        <td className={`figure ${FIGURE}`}>{row.played}</td>
                        <Tally count={row.won} byForfeit={row.forfeitWins} />
                        <Tally count={row.lost} byForfeit={row.forfeitLosses} />
                        <td className={`figure ${FIGURE} max-sm:hidden`}>{row.pointsFor}</td>
                        <td className={`figure ${FIGURE} max-sm:hidden`}>{row.pointsAgainst}</td>
                        <td className={`figure ${FIGURE}`}>
                          {row.pointsDiff > 0 ? "+" : ""}
                          {row.pointsDiff}
                        </td>
                        <td className="figure pl-1 pr-4 text-center font-bold tabular-nums">
                          {row.competitionPoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {view.kind === "win2out" && (
                <>
                  <thead>
                    <tr>
                      <th className="w-12 pl-4 pr-0">
                        <span className="sr-only">Place</span>
                      </th>
                      <th>Team</th>
                      <th className="text-center">Champion</th>
                      <th className="text-center"><Head short="W" full="Won" /></th>
                      <th className="text-center max-sm:pr-4"><Head short="P" full="Played" /></th>
                      <th className="pr-4 text-right max-sm:hidden">Where</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.rows.map((row, i) => (
                      <tr key={row.teamId}>
                        <Place index={i} />
                        <TeamCell teamId={row.teamId} team={team} withdrawn={withdrawn.has(row.teamId)} where={where(tournament, row)} />
                        <td className="figure text-center font-bold tabular-nums">
                          {row.championCount}
                        </td>
                        <td className="figure text-center tabular-nums">{row.won}</td>
                        <td className="figure text-center tabular-nums max-sm:pr-4">{row.matchesPlayed}</td>
                        <td className="pr-4 text-right text-caption text-ink-soft max-sm:hidden">
                          {where(tournament, row)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {view.kind === "two_match" && (
                <>
                  <thead>
                    <tr>
                      <th className="w-12 pl-4 pr-0">
                        <span className="sr-only">Place</span>
                      </th>
                      <th>Team</th>
                      <th className="text-center"><Head short="P" full="Played" /></th>
                      <th className="text-center"><Head short="W" full="Won" /></th>
                      <th className="text-center max-sm:pr-4"><Head short="L" full="Lost" /></th>
                      <th className="pr-4 text-right max-sm:hidden">Where</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.rows.map((row, i) => (
                      <tr key={row.teamId}>
                        <Place index={i} />
                        <TeamCell teamId={row.teamId} team={team} withdrawn={withdrawn.has(row.teamId)} where={where(tournament, row)} />
                        <td className="figure text-center tabular-nums">{row.played}</td>
                        <td className="figure text-center font-bold tabular-nums">
                          {row.won}
                        </td>
                        <td className="figure text-center tabular-nums max-sm:pr-4">{row.lost}</td>
                        <td className="pr-4 text-right text-caption text-ink-soft max-sm:hidden">
                          {where(tournament, row)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
            </table>
          </div>
        </>
      )}
    </Card>
    <LatestResults results={results} team={team} />
    </div>
  );
};

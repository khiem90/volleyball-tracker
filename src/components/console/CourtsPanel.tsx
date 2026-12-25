"use client";

import { useState } from "react";
import { UndoSlot } from "@/components/GlobalUndoToast";
import { CourtBoard, MatchScorer, teamPaint } from "@/components/match";
import { Card, CardEmpty } from "@/components/shared/Card";
import { Icon } from "@/components/shared/Icon";
import {
  capitalize,
  courtLabel,
  courtsWord,
  matchLabel,
  type ConsoleAccess,
  type CourtView,
  type CourtsView,
  type ScheduleRow,
} from "@/lib/console";
import { looksFinished, type Side } from "@/lib/scoring";
import type { Team } from "@/lib/teamShapes";
import { getChampionCount } from "@/lib/win2out";
import { cn } from "@/lib/utils";
import type { Match, Tournament } from "@/types/game";
import { LatestResults } from "./LatestResults";
import { MatchRow, WinButton, scoringLink } from "./MatchRow";
import { ROW_BUTTON } from "./parts";
import type { TeamLookup } from "./teamRefs";

/** The court and queue controls an owner or scorer gets while a rotation tournament is live. */
export interface CourtControls {
  /** The team a swap has started from, if one has. */
  swapping: string | null;
  /** Start a swap from a team on a court, or finish one by naming the team to trade places with. */
  onSwap: (teamId: string) => void;
  onCancelSwap: () => void;
  /** Move a waiting team to a place in the queue, counted from the front. */
  onMove: (teamId: string, position: number) => void;
  /** True while a court or queue edit is being saved. */
  busy: boolean;
}

/** A 44px square button that holds one glyph. */
/** Quiet, because every row has two and the team's name comes first. */
const ROUND_BUTTON =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-tile bg-surface text-ink hover:bg-line disabled:cursor-default disabled:bg-transparent disabled:opacity-35";

/** What a court card says under each team: streaks, titles, or where it is in its two-match run. */
const teamNotes = (tournament: Tournament, court: CourtView, teamId: string): string[] => {
  const notes: string[] = [];
  const win2out = tournament.win2outState;
  if (win2out) {
    const status = win2out.teamStatuses.find((s) => s.teamId === teamId);
    const championCount = getChampionCount(win2out, teamId);
    if (status && status.winStreak > 0) notes.push("One win from champion");
    // How often it has been champion only when nothing hangs on this match.
    else if (championCount > 0) notes.push(championCount === 1 ? "Champion once" : `Champion ${championCount} times`);
  }
  const twoMatch = tournament.twoMatchRotationState;
  if (twoMatch) {
    const state = twoMatch.courts.find((c) => c.courtNumber === court.court);
    const status = twoMatch.teamStatuses.find((s) => s.teamId === teamId);
    notes.push(state?.isFirstMatch ? "First match" : `${status?.sessionMatches ?? 0} of 2 matches`);
  }
  return notes;
};

/**
 * The Swap button under a team on a court. It starts a swap, finishes one
 * by naming this team as the one to trade places with, or cancels the swap
 * it started. The team a swap started from holds the ink button until the
 * swap ends.
 */
const SwapButton = ({
  teamId,
  name,
  controls,
}: {
  teamId: string;
  name: string;
  controls: CourtControls;
}) => {
  const starting = controls.swapping === teamId;
  return (
    <button
      type="button"
      onClick={() => (starting ? controls.onCancelSwap() : controls.onSwap(teamId))}
      disabled={controls.busy}
      aria-pressed={starting}
      aria-label={controls.swapping ? undefined : `Swap ${name}`}
      title={controls.swapping ? undefined : "Swap with another team"}
      className={
        controls.swapping
          ? `${ROW_BUTTON} ${starting ? "btn-ink" : "btn-fill"}`
          : `${ROW_BUTTON} btn-fill`
      }
    >
      {starting ? "Cancel" : controls.swapping ? "Swap here" : "Swap"}
    </button>
  );
};

/**
 * The two "Reds won" buttons under a match being scored, folded away behind
 * a line of text, since most matches being scored end with Finish.
 */
const SkipTheScore = ({
  home,
  away,
  onWin,
}: {
  home: Team;
  away: Team;
  onWin: (side: Side) => void;
}) => (
  <details className="group -mb-2 mt-1 open:mb-1">
    <summary className="mx-auto flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 px-2 text-caption font-semibold text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden">
      Record the winner without a score
      <Icon id="chevron-down" size={14} className="group-open:rotate-180" />
    </summary>
    <div className="mt-1 grid grid-cols-2 gap-2.5">
      <WinButton name={home.name} onClick={() => onWin("home")} />
      <WinButton name={away.name} onClick={() => onWin("away")} />
    </div>
  </details>
);

/**
 * One court. While its match is being played it is the scorer itself, with a
 * card a side to tap. Until then both cards stand on nought, with each
 * team's swap under its card and the button that starts the match. When
 * the tournament takes instant wins, each team has a button that records it.
 */
const CourtCard = ({
  tournament,
  court,
  team,
  access,
  onInstantWin,
  onStart,
  controls,
  first,
  alone,
}: {
  tournament: Tournament;
  /** The only court, which has the room for taller cards. */
  alone: boolean;
  /** The first court with a match to start. Only its button is yellow. */
  first: boolean;
  court: CourtView;
  team: TeamLookup;
  access: ConsoleAccess;
  onInstantWin: (match: Match, winnerId: string) => void;
  onStart: (match: Match) => void;
  controls: CourtControls | null;
}) => {
  const match = court.match;
  const heightClass = cn(alone ? "h-48 sm:h-60 lg:h-80" : "h-44 sm:h-60", "short:h-32");
  const [homeId, awayId] = match ? [match.homeTeamId, match.awayTeamId] : court.teamIds;
  const label = courtLabel(tournament, court.court);
  const instantWin = tournament.settings.instantWin && access.canScore && match && (
    <SkipTheScore key={match.id} home={team(homeId)} away={team(awayId)} onWin={(side) => onInstantWin(match, side === "home" ? homeId : awayId)} />
  );

  if (match?.status === "in_progress") {
    const winner = looksFinished({ home: match.homeScore, away: match.awayScore })
      ? match.homeScore > match.awayScore ? homeId : awayId
      : null;
    const notes = winner
      // Once the game looks won, only what finishing it would do.
      ? teamNotes(tournament, court, winner)[0] === "One win from champion"
        ? [`Finish to make ${team(winner).name} champion`]
        : []
      : [homeId, awayId].flatMap((id) =>
      // Only what this match decides. How often a team has been champion is in the standings.
      teamNotes(tournament, court, id).slice(0, 1).filter((note) => !note.startsWith("Champion")).map((note) => `${team(id).name}: ${note.toLowerCase()}`),
    );
    return (
      <MatchScorer
        match={match}
        home={team(homeId)}
        away={team(awayId)}
        label={label}
        canScore={access.canScore}
        note={notes.length > 0 ? notes.join(". ") : undefined}
        heightClass={heightClass}
        headClass="md:min-h-17"
        labelClass={alone ? undefined : "max-md:sr-only"}
      >
        {instantWin}
      </MatchScorer>
    );
  }

  // Teams can be swapped while the court's match is still waiting. A swap
  // started from one side of a court cannot end on the other side of it.
  const sideOf = (teamId: string, otherId: string) => {
    const notes = teamNotes(tournament, court, teamId);
    const canSwap =
      controls !== null && match?.status === "pending" && controls.swapping !== otherId;
    return {
      note: notes.join(", ").toLowerCase().replace(/^./, (first) => first.toUpperCase()),
      action: (
        <span className="flex shrink-0 gap-1.5">
          {canSwap && <SwapButton teamId={teamId} name={team(teamId).name} controls={controls} />}
        </span>
      ),
    };
  };
  const waiting = {
    label: match ? label : `${label}, no match yet`,
    home: team(homeId),
    away: team(awayId),
    homeSide: sideOf(homeId, awayId),
    awaySide: sideOf(awayId, homeId),
    onStart: access.canScore && match ? () => onStart(match) : undefined,
    startClass: first ? "btn-action" : "btn-fill",
    children: !controls?.swapping && instantWin,
  };
  // Lower cards on a phone, which keep the queue in sight.
  return (
    <CourtBoard
      {...waiting}
      headClass="md:min-h-17"
        labelClass={alone ? undefined : "max-md:sr-only"}
      heightClass={cn(heightClass, "max-sm:h-36")}
    />
  );
};

/**
 * On a phone, a button per court with its score on it. One court shows at a
 * time, so its scorer and the queue under it stay near each other.
 */
const CourtSwitcher = ({
  tournament,
  courts,
  shown,
  onShow,
}: {
  tournament: Tournament;
  courts: CourtView[];
  shown: number | undefined;
  onShow: (court: number) => void;
}) => (
  <div role="group" aria-label="Court shown" className="-mb-4 flex gap-2 overflow-x-auto md:hidden">
    {courts.map(({ court, match }) => {
      const on = court === shown;
      return (
        <button
          key={court}
          type="button"
          aria-pressed={on}
          onClick={() => onShow(court)}
          className={cn(
            "flex min-h-13 min-w-fit flex-1 cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-card px-3 font-bold",
            on ? "bg-surface text-ink [--focus:var(--ink)]" : "bg-ground-deep text-on-ground",
          )}
        >
          {courtLabel(tournament, court)}
          {match?.status === "in_progress" ? (
            <span className="font-numeral text-section font-black tabular-nums">
              {match.homeScore}–{match.awayScore}
            </span>
          ) : (
            <span className={cn("text-caption", on ? "text-ink-soft" : "text-on-ground-soft")}>
              {match ? "Ready" : "Empty"}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

/** The strip that says a swap is under way and how to finish or cancel it. */
const SwapNotice = ({ teamName, onCancel }: { teamName: string; onCancel: () => void }) => (
  <div
    role="status"
    className="flex items-center justify-between gap-3 rounded-card bg-mark py-2 pl-4 pr-2 text-ink [--focus:var(--ink)]"
  >
    <p className="min-w-0 text-label text-ink">
      Swapping <span className="font-semibold">{teamName}</span>. Tap Swap here on the team to
      trade places with.
    </p>
    <button
      type="button"
      onClick={onCancel}
      className={`${ROW_BUTTON} btn-fill`}
    >
      Cancel
    </button>
  </div>
);

/**
 * The teams waiting for a court as a card of numbered rows, first to play
 * at the top. With controls, each row has up and down buttons that move the
 * team one place, and while a swap is under way a button that brings the
 * team onto that court.
 */
const Queue = ({
  queue,
  team,
  controls,
}: {
  queue: string[];
  team: TeamLookup;
  controls: CourtControls | null;
}) => (
  <Card title="Up next" meta={queue.length > 0 ? `${queue.length} waiting` : undefined} className="h-auto">
    {queue.length === 0 ? (
      <p className="px-4 py-3 text-label text-ink-soft">Every team is on a court.</p>
    ) : (
      <ol className="flex flex-col gap-2 p-3">
        {queue.map((teamId, i) => {
          const ref = team(teamId);
          return (
            <li
              key={teamId}
              className="flex min-h-15 items-center gap-3 rounded-tile border-l-8 border-(--team) bg-fill py-1.5 pl-2.5 pr-2"
              style={teamPaint(ref.name, ref.color)}
            >
              <span className="w-7 shrink-0 text-center font-numeral text-score font-black tabular-nums">
                {i + 1}
              </span>
              <span className="line-clamp-2 min-w-0 flex-1 text-title font-bold leading-tight wrap-break-word">
                {ref.name}
              </span>
              {controls &&
                (controls.swapping ? (
                  <button
                    type="button"
                    onClick={() => controls.onSwap(teamId)}
                    disabled={controls.busy}
                    className={`${ROW_BUTTON} btn-fill`}
                  >
                    <Icon id="swap" size={14} />
                    Swap here
                  </button>
                ) : (
                  <span className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => controls.onMove(teamId, i - 1)}
                      disabled={controls.busy || i === 0}
                      aria-label={`Move ${ref.name} up`}
                      className={ROUND_BUTTON}
                    >
                      <Icon id="chevron-down" size={16} className="rotate-180" />
                    </button>
                    <button
                      type="button"
                      onClick={() => controls.onMove(teamId, i + 1)}
                      disabled={controls.busy || i === queue.length - 1}
                      aria-label={`Move ${ref.name} down`}
                      className={ROUND_BUTTON}
                    >
                      <Icon id="chevron-down" size={16} />
                    </button>
                  </span>
                ))}
            </li>
          );
        })}
      </ol>
    )}
  </Card>
);

/**
 * The Courts tab. Rotation formats show each court as a scorer to tap, and
 * the teams waiting beside them, with controls to swap teams and reorder the
 * queue for anyone who may arrange the courts. The other formats show every
 * match being played as a scorer, the next one ready to start, and the rest
 * in a list where a tap opens scoring.
 */
export const CourtsPanel = ({
  tournament,
  view,
  team,
  access,
  results,
  onInstantWin,
  onStart,
  controls: offered,
  isOpen = true,
}: {
  /** False while another tab of the tournament is open, when a result is told at the foot of the page. */
  isOpen?: boolean;
  tournament: Tournament;
  view: CourtsView;
  team: TeamLookup;
  access: ConsoleAccess;
  onInstantWin: (match: Match, winnerId: string) => void;
  /** The latest results, under the queue or what is up next. */
  results: ScheduleRow[];
  /** Starts a match where it is, so its scorer opens in place. */
  onStart: (match: Match) => void;
  controls: CourtControls;
}) => {
  const [picked, setPicked] = useState<number | null>(null);
  const inPlay = view.kind === "rotation" ? view.courts : [];
  // The court a phone shows: the one picked while it is open, or the one being scored.
  const shown = (
    inPlay.find((court) => court.court === picked) ??
    inPlay.find((court) => court.match?.status === "in_progress") ??
    inPlay[0]
  )?.court;
  const courts = courtsWord(tournament, 2);
  const title = capitalize(courts);
  const draft = tournament.status === "draft";
  const controls = access.canEditCourts ? offered : null;

  if (view.kind === "rotation") {
    if (draft) {
      return (
        <Card title={title}>
          <CardEmpty message={`Start the tournament to open the ${courts}.`} />
        </Card>
      );
    }
    const toStart = view.courts.find((court) => court.match?.status === "pending");
    return (
      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        {isOpen && <UndoSlot className="lg:col-span-2" />}
        {controls?.swapping && (
          <div className="lg:col-span-2">
            <SwapNotice teamName={team(controls.swapping).name} onCancel={controls.onCancelSwap} />
          </div>
        )}
        {view.courts.length > 1 && (
          <CourtSwitcher tournament={tournament} courts={view.courts} shown={shown} onShow={setPicked} />
        )}
        {view.courts.length === 0 ? (
          <Card title={title} className="h-auto">
            <CardEmpty message={`No ${courts} are in play.`} />
          </Card>
        ) : (
          // A court needs about a phone's width to keep its names whole, so two sit side by side from a tablet up.
          <div className="grid items-start gap-x-6 gap-y-9 md:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))]">
            {view.courts.map((court) => (
              <div key={court.court} className={cn("min-w-0", court.court !== shown && "max-md:hidden")}>
              <CourtCard
                first={court === toStart}
                alone={view.courts.length === 1}
                tournament={tournament}
                court={court}
                team={team}
                access={access}
                onInstantWin={onInstantWin}
                onStart={onStart}
                controls={controls}
              />
              </div>
            ))}
          </div>
        )}
        <div className="grid gap-8">
          <Queue queue={view.queue} team={team} controls={controls} />
          <LatestResults results={results} team={team} />
        </div>
      </div>
    );
  }

  if (view.live.length === 0 && view.pending.length === 0) {
    return (
      <Card title={title} className="h-auto">
        <CardEmpty
          message={
            draft
              ? "Start the tournament to schedule its matches."
              : tournament.status === "completed"
                ? "Every match has been played."
                : "Nothing is waiting to be played."
          }
        />
      </Card>
    );
  }

  // With nothing being played the first match waiting stands ready, so there is always a scorer to start.
  const ready = view.live.length === 0 && access.canScore ? view.pending[0] : undefined;
  const waiting = ready ? view.pending.slice(1) : view.pending;
  const hasBoard = view.live.length > 0 || ready !== undefined;
  return (
    <div className="grid grid-cols-1 items-start gap-x-6 gap-y-9 lg:grid-cols-2">
      {hasBoard && (
        <div className="grid gap-9">
          {view.live.map((match) => (
            <MatchScorer
              key={match.id}
              match={match}
              home={team(match.homeTeamId)}
              away={team(match.awayTeamId)}
              label={matchLabel(tournament, match)}
              canScore={access.canScore}
              heightClass="h-48 sm:h-60 short:h-32 xl:h-72"
            >
              {tournament.settings.instantWin && access.canScore && (
                <SkipTheScore
                  home={team(match.homeTeamId)}
                  away={team(match.awayTeamId)}
                  onWin={(side) =>
                    onInstantWin(match, side === "home" ? match.homeTeamId : match.awayTeamId)
                  }
                />
              )}
            </MatchScorer>
          ))}
          {ready && (
            <CourtBoard
              label={matchLabel(tournament, ready)}
              home={team(ready.homeTeamId)}
              away={team(ready.awayTeamId)}
              onStart={() => onStart(ready)}
              startClass="btn-action"
              heightClass="h-48 sm:h-60 short:h-32"
            />
          )}
          {/* Under the court where there are two columns, so neither runs on alone. */}
          {waiting.length > 0 && <LatestResults results={results} team={team} className="h-auto max-lg:hidden" />}
        </div>
      )}
      <div className="grid gap-8">
      {waiting.length > 0 && (
        <Card title="Up next" meta={`${waiting.length} to play`} className="h-auto">
          <div className="flex flex-col divide-y divide-line">
            {waiting.map((match) => (
              <MatchRow
                key={match.id}
                match={match}
                team={team}
                label={matchLabel(tournament, match)}
                href={scoringLink(match, access)}
              />
            ))}
          </div>
        </Card>
      )}
      <LatestResults results={results} team={team} className={cn("h-auto", hasBoard && waiting.length > 0 && "lg:hidden")} />
      </div>
    </div>
  );
};

"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useHomeLists } from "@/context/useHomeLists";
import {
  CARD_FOOT_LINK,
  Card,
  CardEmpty,
  CardError,
  Icon,
  CannotConnect, PageLoadingSpinner,
  ResultRow,
  TournamentRow,
} from "@/components/shared";
import { UndoSlot } from "@/components/GlobalUndoToast";
import { CourtBoard, CourtStrip, FlipCard, MatchScorer, teamPaint } from "@/components/match";
import { AccountListsCard } from "@/components/rsvpList/AccountListsCard";
import { PageHeader } from "@/components/shell/PageHeader";
import { GUEST_AWAY_TEAM, GUEST_HOME_TEAM } from "@/constants/guestTeams";
import { shortDate, todayLine } from "@/lib/dates";
import { playedIn } from "@/lib/history";
import {
  homeTable,
  liveTournaments,
  recentResults,
  type HomeTable,
  type RecentResult,
  type TableMatch,
} from "@/lib/home";
import { padOf, type Pad } from "@/lib/pads";
import { signInHref } from "@/lib/shell";
import type { Team } from "@/lib/teamShapes";
import { plural } from "@/lib/utils";

/** "7:42 PM" for a result today, "Sep 27" for one before. */
const whenLabel = (ts: number | undefined) => {
  if (!ts) return "";
  const date = new Date(ts);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : shortDate(ts);
};

/** A heading written on the table, over a group of cards. */
const SECTION = "text-section font-extrabold";

/* -------------------------------- The table ------------------------------- */

/** The queue of a rotation tournament as numbered tags, first to play on the left. */
const NextTags = ({ teams, more }: { teams: Team[]; more: number }) => (
  <section aria-label="Up next">
    <h2 className={SECTION}>Up next</h2>
    <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {teams.map((team, i) => (
        <li
          key={team.name + i}
          className="flex min-w-0 items-center gap-2.5 rounded-card border-b-8 border-(--team) bg-surface px-3 pb-1.5 pt-2 text-ink sm:flex-col sm:items-start sm:gap-0.5"
          style={teamPaint(team.name, team.color)}
        >
          <span className="font-numeral text-[2.5rem] font-black leading-none">{i + 1}</span>
          <span className="line-clamp-2 text-label font-bold leading-tight wrap-break-word">
            {team.name}
          </span>
        </li>
      ))}
    </ol>
    {more > 0 && (
      <p className="mt-2 text-caption text-on-ground-soft">
        {plural(more, "more team")} waiting
      </p>
    )}
  </section>
);

/** A match on the table that is not the main one: a scorer of its own once it starts, a strip until then. */
const SideMatch = ({ item, onStart }: { item: TableMatch; onStart: () => void }) =>
  item.match.status === "in_progress" ? (
    <MatchScorer
      match={item.match}
      home={item.home}
      away={item.away}
      label={item.label}
      canScore={item.canScore}
      heightClass="h-44"
    />
  ) : (
    <CourtStrip
      label={item.label}
      home={item.home}
      away={item.away}
      onStart={item.canScore ? onStart : undefined}
    />
  );

/** In place of a match when there is none to score: what to do instead. */
const NothingOn = ({
  message,
  href,
  action,
}: {
  message: string;
  href: string;
  action: string;
}) => (
  <section className="scorer grid items-center gap-x-8 gap-y-6 px-5 pb-8 pt-9 sm:grid-cols-2">
    {/* The scorer at rest: two cards still on nought. */}
    <div className="grid grid-cols-2 gap-3" aria-hidden="true">
      <FlipCard name="Home" color={GUEST_HOME_TEAM.color} score={0} className="h-44" />
      <FlipCard name="Away" color={GUEST_AWAY_TEAM.color} score={0} className="h-44" />
    </div>
    <div className="flex flex-col items-start gap-4">
      <p className="max-w-md text-section font-bold leading-snug">{message}</p>
      <Link href={href} className="btn btn-action">
        {action}
      </Link>
    </div>
  </section>
);

/* ----------------------------- Recent results ----------------------------- */

const ResultsCard = ({ results, error }: { results: RecentResult[]; error: string | null }) => (
  <Card title="Latest results" className="h-auto">
    {error ? (
      <CardError message={error} />
    ) : results.length > 0 ? (
      <ul className="divide-y divide-line">
        {results.map((result) => (
          <li key={result.match.id}>
            <ResultRow match={result.match} home={result.home} away={result.away} href={result.href}>
              <span className="line-clamp-1 font-semibold wrap-anywhere">{playedIn(result)}</span>
              {whenLabel(result.match.completedAt)}
            </ResultRow>
          </li>
        ))}
      </ul>
    ) : (
      <CardEmpty message="No results yet. Finished matches show here." />
    )}
    {results.length > 0 && (
      <Link href="/summaries" className={CARD_FOOT_LINK}>
        All results
      </Link>
    )}
  </Card>
);

const LiveCard = ({ title, pads }: { title: string; pads: Pad[] }) => (
  <Card title={title} className="h-auto">
    <ul className="divide-y divide-line">
      {pads.map((pad) => (
        <li key={pad.id}>
          <TournamentRow pad={pad} />
        </li>
      ))}
    </ul>
  </Card>
);

const ToolsLink = () => (
  <Link
    href="/tools"
    className="flex min-h-11 items-center gap-2 self-start font-bold underline decoration-2 underline-offset-4 hover:decoration-mark"
  >
    <Icon id="court" size={18} />
    Volleyball rotations
  </Link>
);

/* ---------------------------------- Page ---------------------------------- */

/**
 * What Home opens on. A match being played stands first, under the name of
 * its tournament, ready to tap. Then come its other courts and its queue.
 * With nothing being played, the next match stands on nought, ready to start.
 */
const Table = ({ table, onStart }: { table: HomeTable; onStart: (id: string) => void }) => {
  const { main, others, queue } = table;
  return main.match.status === "in_progress" ? (
    <MatchScorer
      match={main.match}
      home={main.home}
      away={main.away}
      label={main.label}
      canScore={main.canScore}
      heightClass="h-52 sm:h-72 short:h-36 lg:h-[min(46vh,27rem)]"
    />
  ) : (
    <div className="flex flex-col gap-8">
      <CourtBoard
        label={main.label}
        home={main.home}
        away={main.away}
        onStart={main.canScore ? () => onStart(main.match.id) : undefined}
      />
      {(queue.length > 0 ? others : []).map((item) => (
        <CourtStrip
          key={item.match.id}
          label={item.label}
          home={item.home}
          away={item.away}
          onStart={item.canScore ? () => onStart(item.match.id) : undefined}
        />
      ))}
    </div>
  );
};

/**
 * Home: the match being played, ready to score without opening anything.
 * Beside it are the tournament's other courts, who is next, and the lists
 * the account is on, and under it the other live tournaments and the latest
 * results. Everything here is a real tournament or match.
 */
export default function HomePage() {
  const { user, isGuest, isLoading } = useAuth();
  const {
    roster,
    tournaments,
    matches,
    isRosterLoading,
    isTournamentsLoading,
    isUnread,
    tournamentsError,
    startMatch,
  } = useApp();
  // Only a real account has RSVPs; a guest and a scorer link's silent
  // identity have no user, so they read nothing and see no card.
  const uid = user?.uid ?? null;
  const listRows = useHomeLists(uid);

  const live = useMemo(() => liveTournaments(tournaments, matches), [tournaments, matches]);
  const table = useMemo(
    () => homeTable(live.map((row) => row.tournament), matches, roster, uid),
    [live, matches, roster, uid],
  );
  const results = useMemo(
    () => recentResults(tournaments, matches, roster),
    [tournaments, matches, roster],
  );

  if (isLoading || (!isGuest && (isRosterLoading || isTournamentsLoading))) {
    return <PageLoadingSpinner />;
  }
  if (isUnread) return <CannotConnect what="Your tournaments" />;

  const alsoLive = live
    .filter((row) => row.tournament.id !== table?.tournament?.id)
    .map((row) => padOf(row.tournament, matches, roster));
  const drafts = tournaments.filter((t) => t.status === "draft").length;

  if (isGuest) {
    return (
      <>
        <PageHeader title="Score a match" line="Two teams, no account, one tap a point." />
        <div className="grid items-start gap-x-8 gap-y-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <NothingOn
            message="Flip the score as you play. A guest match is not saved."
            href="/match/guest"
            action="Start a quick match"
          />
          <div className="flex flex-col gap-6">
            <Card title="Run a tournament" className="h-auto">
              <div className="flex flex-col items-start gap-4 p-4">
                <p>Sign in to keep your teams, run tournaments, and see every result.</p>
                <Link href={signInHref("/")} className="btn btn-fill">
                  Sign in
                </Link>
              </div>
            </Card>
            <ToolsLink />
          </div>
        </div>
      </>
    );
  }

  // The scorer is the thing to tap while a match is on, so quick match steps back to a white button.
  const quickMatch = (
    <Link href="/quick-match" className={`btn min-h-12 ${table ? "btn-fill" : "btn-action"}`}>
      Start a quick match
    </Link>
  );

  return (
    <>
      <PageHeader
        title={
          table?.tournament ? (
            <Link href={`/competitions/${table.tournament.id}`} className="hover:underline">
              {table.tournament.name}
            </Link>
          ) : table ? (
            "Quick match"
          ) : (
            todayLine()
          )
        }
        line={table ? todayLine() : undefined}
        action={<div className="max-sm:hidden">{quickMatch}</div>}
      />

      {tournamentsError && <CardError message={tournamentsError} className="mb-6" />}

      <div className="grid grid-cols-1 items-start gap-x-8 gap-y-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <UndoSlot className="lg:col-span-2" />
        {/* Two columns that each pack on their own, so neither waits on the other. */}
        <div className="flex min-w-0 flex-col gap-9">
        {table ? (
          <Table table={table} onStart={startMatch} />
        ) : (
          <NothingOn
            message={
              drafts > 0
                ? `Nothing is being played. ${drafts === 1 ? "A draft is" : `${drafts} drafts are`} ready to start.`
                : "Nothing is being played. Set up a tournament, or start a quick match."
            }
            href={drafts > 0 ? "/competitions" : "/competitions/new"}
            action={drafts > 0 ? "Open tournaments" : "New tournament"}
          />
        )}
        {alsoLive.length > 0 && (
          <div className="max-lg:hidden">
            <LiveCard title={table ? "Also live" : "Live"} pads={alsoLive} />
          </div>
        )}
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          {table &&
            table.main.match.status === "in_progress" &&
            table.others.map((item) => (
              <SideMatch key={item.match.id} item={item} onStart={() => startMatch(item.match.id)} />
            ))}
          {table && table.queue.length > 0 && (
            <NextTags teams={table.queue.slice(0, 4)} more={table.queue.length - 4} />
          )}
          <div className="flex flex-col sm:hidden">{quickMatch}</div>
          {listRows.length > 0 && <AccountListsCard title="Your RSVPs" lists={listRows} />}
          {alsoLive.length > 0 && (
            <div className="lg:hidden">
              <LiveCard title={table ? "Also live" : "Live"} pads={alsoLive} />
            </div>
          )}
          <ResultsCard results={results} error={tournamentsError} />
          <ToolsLink />
        </div>
      </div>
    </>
  );
}

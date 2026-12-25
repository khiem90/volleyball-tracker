"use client";

import type { CSSProperties, ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useQuickMatchData } from "@/hooks/useQuickMatchData";
import { useQuickMatchPage } from "@/hooks/useQuickMatchPage";
import { ConfirmDialog } from "@/components/console/ConfirmDialog";
import { FlipCard, teamPaint } from "@/components/match";
import {
  CARD_FOOT_LINK,
  Card,
  CardEmpty,
  CardError,
  FormLetters,
  Icon,
  CannotConnect, PageLoadingSpinner,
  ScoreLine,
} from "@/components/shared";
import { PageHeader } from "@/components/shell/PageHeader";
import { GUEST_AWAY_TEAM, GUEST_HOME_TEAM } from "@/constants/guestTeams";
import type { AbandonedMatchRow, TeamFormSummary } from "@/lib/quickMatchData";
import { signInHref } from "@/lib/shell";

/* ------------------------------- The scorer ------------------------------ */

/** A side of the scorer before a team is picked: a blank card with a question mark on a grey strip. */
const BlankCard = ({ className }: { className: string }) => (
  <div
    aria-hidden="true"
    className={`flip-card flip-card-still rings stack ${className}`}
    style={{ "--team": "var(--line)", "--team-ink": "var(--ink)" } as CSSProperties}
  >
    <span className="flip-leaf">
      <span className="flip-score text-line">?</span>
      <span className="flip-name">Pick team</span>
    </span>
  </div>
);

/**
 * One side: its card at 0 with the picked team on it. The whole card is the
 * picker, a native select laid over it, so a tap anywhere opens the list.
 */
const Side = ({
  label,
  value,
  disabledId,
  teams,
  onChange,
}: {
  label: string;
  value: string;
  disabledId: string;
  teams: { id: string; name: string; color?: string }[];
  onChange: (id: string) => void;
}) => {
  const picked = teams.find((team) => team.id === value);
  // The chevron at the end of the strip keeps clear of a long name.
  const height = "flip-card-picker h-52 sm:h-72 xl:h-80";
  return (
    <div className="relative min-w-0 rounded-card has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-(--focus)">
      {picked ? (
        <FlipCard name={picked.name} color={picked.color} score={0} className={height} />
      ) : (
        <BlankCard className={height} />
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-2"
        style={{ color: picked ? teamPaint(picked.name, picked.color)["--team-ink" as keyof CSSProperties] as string : "var(--ink)" }}
      >
        <Icon id="chevron-down" size={20} />
      </span>
      <select
        className="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
      >
        <option value="">Pick a team</option>
        {teams.map((team) => (
          <option key={team.id} value={team.id} disabled={team.id === disabledId}>
            {team.name}
          </option>
        ))}
      </select>
    </div>
  );
};

/** The two teams' records side by side, once both are picked. */
const Comparison = ({ home, away }: { home: TeamFormSummary; away: TeamFormSummary }) => {
  const row = (label: string, left: ReactNode, right: ReactNode) => (
    <tr>
      <td className="pl-4">{left}</td>
      <th scope="row" className="border-b border-line! py-2.5! text-center! font-medium!">
        {label}
      </th>
      <td className="pr-4 text-right">{right}</td>
    </tr>
  );
  const number = (value: number) => (
    <span className="font-numeral text-[1.75rem] font-black leading-none">{value}</span>
  );
  return (
    <Card title="How they compare" className="h-auto">
      <table className="data-table w-full table-fixed">
        <thead>
          <tr>
            <th className="pl-4 text-ink! wrap-anywhere">{home.team.name}</th>
            <th className="w-28">
              <span className="sr-only">Fact</span>
            </th>
            <th className="pr-4 text-right! text-ink! wrap-anywhere">{away.team.name}</th>
          </tr>
        </thead>
        <tbody>
          {row("Won", number(home.won), number(away.won))}
          {row("Lost", number(home.lost), number(away.lost))}
          {row("Points for", number(home.pointsFor), number(away.pointsFor))}
          {row("Last matches", <FormLetters form={home.form} />, <FormLetters form={away.form} />)}
        </tbody>
      </table>
    </Card>
  );
};

/** A quick match left midway: the score so far, and Resume or Discard. */
const LeftMatch = ({ match, onDiscard }: { match: AbandonedMatchRow; onDiscard: () => void }) => (
  <li className="flex flex-col gap-3.5 px-4 py-4">
    <p className="text-center text-caption text-ink-soft">Started {match.started}</p>
    <ScoreLine
      home={match.home}
      away={match.away}
      homeScore={match.homeScore}
      awayScore={match.awayScore}
    />
    <div className="flex justify-center gap-2.5">
      <button type="button" onClick={onDiscard} className="btn btn-danger-quiet">
        Discard
      </button>
      {match.resumable && (
        <Link href={`/match/${match.id}`} className="btn btn-fill">
          Resume
        </Link>
      )}
    </div>
  </li>
);

/* --------------------------------- Page ---------------------------------- */

/**
 * Quick match: the scorer with its two cards at nothing, waiting for teams.
 * Tap a card to pick its team, and start. Beside it are the matches left
 * midway, how the two teams compare, and the last quick matches. A guest
 * gets two stock teams and no choice to make.
 */
export default function QuickMatchPage() {
  const router = useRouter();
  const { isGuest, isLoading } = useAuth();
  const data = useQuickMatchData();
  const {
    availableTeams,
    awayTeamId,
    canStart,
    discardingId,
    error,
    handleAwayTeamSelect,
    handleConfirmDiscard,
    handleHomeTeamSelect,
    handleQuickCreateTeam,
    handleRandomSelect,
    handleStartMatch,
    handleSwapTeams,
    homeTeamId,
    isRosterLoading,
    isUnread,
    setDiscardingId,
  } = useQuickMatchPage();

  if (isLoading || (!isGuest && isRosterLoading)) {
    return <PageLoadingSpinner />;
  }
  if (isUnread) return <CannotConnect what="Your teams" />;

  if (isGuest) {
    return (
      <>
        <PageHeader title="Quick match" line="Two teams, no sign-in. The match is not saved." />
        <section className="scorer max-w-2xl px-4 pb-5 pt-9">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <FlipCard name="Team A" color={GUEST_HOME_TEAM.color} score={0} className="h-52 sm:h-64" />
            <FlipCard name="Team B" color={GUEST_AWAY_TEAM.color} score={0} className="h-52 sm:h-64" />
          </div>
          <button
            type="button"
            onClick={() => router.push("/match/guest")}
            className="btn btn-action mt-7 w-full"
          >
            Start match
          </button>
        </section>
        <p className="mt-8 max-w-2xl">
          Want your own teams, and the result kept?{" "}
          <Link
            href={signInHref("/quick-match")}
            className="font-bold underline decoration-2 underline-offset-4 hover:decoration-mark"
          >
            Sign in
          </Link>
        </p>
      </>
    );
  }

  const home = data.summaryFor(homeTeamId || null);
  const away = data.summaryFor(awayTeamId || null);
  const discarding = data.abandonedQuickMatches.find((m) => m.id === discardingId);

  return (
    <>
      <PageHeader title="Quick match" />

      <div className="grid grid-cols-1 items-start gap-x-8 gap-y-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col gap-9">
        {availableTeams.length < 2 ? (
          <section className="scorer flex flex-col items-start gap-4 px-5 pb-7 pt-6">
            <p className="text-section font-bold leading-snug">
              {availableTeams.length === 0
                ? "A quick match needs two teams, and you have none yet."
                : "A quick match needs two teams, and you have one."}
            </p>
            <button type="button" onClick={handleQuickCreateTeam} className="btn btn-action">
              Add a team
            </button>
          </section>
        ) : (
          <section aria-label="Set up the match" className="scorer px-3.5 pb-5 pt-9 sm:px-5">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <Side
                label="Home team"
                value={homeTeamId}
                disabledId={awayTeamId}
                teams={availableTeams}
                onChange={handleHomeTeamSelect}
              />
              <Side
                label="Away team"
                value={awayTeamId}
                disabledId={homeTeamId}
                teams={availableTeams}
                onChange={handleAwayTeamSelect}
              />
            </div>
            {error && <CardError message={error} className="mt-3" />}
            <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={handleSwapTeams}
                disabled={!homeTeamId && !awayTeamId}
                className="btn btn-fill px-2"
              >
                Swap sides
              </button>
              <button type="button" onClick={handleRandomSelect} className="btn btn-fill px-2">
                Pick at random
              </button>
              <button
                type="button"
                onClick={handleStartMatch}
                disabled={!canStart}
                className="btn btn-action col-span-2"
              >
                Start match
              </button>
            </div>
          </section>
        )}
          {data.abandonedQuickMatches.length > 0 && (
            <Card title="Left midway" className="h-auto">
              <ul className="divide-y divide-line">
                {data.abandonedQuickMatches.map((m) => (
                  <LeftMatch key={m.id} match={m} onDiscard={() => setDiscardingId(m.id)} />
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-9">
          {home && away && <Comparison home={home} away={away} />}
          <Card title="Last quick matches" className="h-auto">
            {data.recentQuickMatches.length === 0 ? (
              <CardEmpty message="No quick matches yet. Finished ones show here." />
            ) : (
              <>
                <ul className="divide-y divide-line">
                  {data.recentQuickMatches.map((m) => (
                    <li key={m.id} className="flex flex-col gap-2.5 px-4 pb-4 pt-3">
                      <p className="text-center text-caption text-ink-soft">{m.date}</p>
                      <ScoreLine
                        home={m.home}
                        away={m.away}
                        homeScore={m.homeScore}
                        awayScore={m.awayScore}
                        winner={m.winner}
                      />
                    </li>
                  ))}
                </ul>
                <Link href="/summaries" className={CARD_FOOT_LINK}>
                  All results
                </Link>
              </>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={discarding !== undefined}
        onOpenChange={(open) => {
          if (!open) setDiscardingId(null);
        }}
        title="Discard this match?"
        description={
          discarding
            ? `${discarding.home.name} ${discarding.homeScore}–${discarding.awayScore} ${discarding.away.name}. The score so far is lost, and the match will not count toward either team's record.`
            : ""
        }
        confirmLabel="Discard"
        busyLabel="Discarding..."
        isBusy={false}
        onConfirm={handleConfirmDiscard}
        icon="trash"
      />
    </>
  );
}

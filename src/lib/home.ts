import { courtLabel, courtsView, matchLabel, roleFor } from "@/lib/console";
import { entryTeams } from "@/lib/entries";
import { isRotationFormat } from "@/lib/formats";
import { ledgerRows, type LedgerRow } from "@/lib/history";
import { scoringAccess } from "@/lib/scoring";
import type { Team } from "@/lib/teamShapes";
import type { Match, PersistentTeam, Tournament } from "@/types/game";

/**
 * Home, the pure part: the live tournaments to resume and the latest
 * results, worked out from the account's tournaments and matches. Nothing
 * in here touches the database or React.
 */

// ============================================
// Live tournaments
// ============================================

export interface LiveTournament {
  tournament: Tournament;
  /** Teams still in it. A team that withdrew is out, though its results stay. */
  teams: number;
  /** Matches with a result. A bye is not a match played. */
  played: number;
  /**
   * Every match the tournament will play, byes left out. Null for the
   * rotation formats, which keep scheduling until the owner ends them.
   */
  total: number | null;
  /** Matches being scored right now. */
  inPlay: number;
}

const startedAt = (tournament: Tournament) => tournament.startedAt ?? tournament.createdAt;

/** The live tournaments, the most recently started first, so rows stay put while courts score. */
export const liveTournaments = (tournaments: Tournament[], matches: Match[]): LiveTournament[] => {
  const byTournament = new Map<string, Match[]>();
  for (const match of matches) {
    if (!match.tournamentId || match.isBye) continue;
    const list = byTournament.get(match.tournamentId) ?? [];
    list.push(match);
    byTournament.set(match.tournamentId, list);
  }

  return tournaments
    .filter((tournament) => tournament.status === "live")
    .sort((a, b) => startedAt(b) - startedAt(a))
    .map((tournament) => {
      const own = byTournament.get(tournament.id) ?? [];
      return {
        tournament,
        teams: tournament.entries.filter((entry) => entry.withdrawnAt === undefined).length,
        played: own.filter((m) => m.status === "completed").length,
        total: isRotationFormat(tournament.format) ? null : own.length,
        inPlay: own.filter((m) => m.status === "in_progress").length,
      };
    });
};

// ============================================
// The match on the table
// ============================================

/** A match Home can score or start where it stands. */
export interface TableMatch {
  match: Match;
  home: Team;
  away: Team;
  /** Where it is played: its court, or its round. */
  label: string;
  canScore: boolean;
}

/** What Home opens on: one tournament's matches with the one to score first, or a quick match. */
export interface HomeTable {
  /** Null for a quick match. */
  tournament: Tournament | null;
  main: TableMatch;
  /** The tournament's other courts, or its next match. */
  others: TableMatch[];
  /** The teams waiting for a court, first to play first. Empty outside the rotation formats. */
  queue: Team[];
}

/** One tournament's matches that are being played or could start, the ones being played first. */
const tableOf = (
  tournament: Tournament,
  matches: Match[],
  roster: PersistentTeam[],
  uid: string | null,
): HomeTable | null => {
  const teams = entryTeams(tournament, roster);
  const teamOf = (id: string) => teams.find((team) => team.id === id);
  const role = roleFor(tournament.ownerId, uid);
  const view = courtsView(
    tournament,
    matches.filter((match) => match.tournamentId === tournament.id),
  );
  const seat = (match: Match, label: string): TableMatch[] => {
    const home = teamOf(match.homeTeamId);
    const away = teamOf(match.awayTeamId);
    if (!home || !away) return [];
    return [
      { match, home, away, label, canScore: scoringAccess(role, match, tournament).canScore },
    ];
  };
  const seats =
    view.kind === "rotation"
      ? view.courts.flatMap((court) =>
          court.match ? seat(court.match, courtLabel(tournament, court.court)) : [],
        )
      : [...view.live, ...view.pending.slice(0, 1)].flatMap((match) =>
          seat(match, matchLabel(tournament, match)),
        );
  const main = seats.find((item) => item.match.status === "in_progress") ?? seats[0];
  if (!main) return null;
  return {
    tournament,
    main,
    others: seats.filter((item) => item !== main),
    queue:
      view.kind === "rotation"
        ? view.queue.flatMap((id) => teamOf(id) ?? [])
        : [],
  };
};

/** When a tournament last moved: its latest result, or its start. */
const movedAt = (tournament: Tournament, matches: Match[]): number =>
  matches.reduce(
    (latest, match) =>
      match.tournamentId === tournament.id ? Math.max(latest, match.completedAt ?? 0) : latest,
    startedAt(tournament),
  );

/**
 * The match Home opens on. A match being played in a live tournament comes
 * first. After that it is whichever moved last: a quick match left open, or
 * a live tournament with a match ready to start. So the tournament stays on
 * Home between two of its matches, and last week's quick match does not
 * push it off. Null when there is nothing to score.
 */
export const homeTable = (
  live: Tournament[],
  matches: Match[],
  roster: PersistentTeam[],
  uid: string | null,
): HomeTable | null => {
  const tables = [...live]
    .sort((a, b) => movedAt(b, matches) - movedAt(a, matches))
    .flatMap((tournament) => tableOf(tournament, matches, roster, uid) ?? []);
  const playing = tables.find((table) => table.main.match.status === "in_progress");
  if (playing) return playing;

  const quick = matches
    .filter((match) => !match.tournamentId && match.status === "in_progress")
    .sort((a, b) => b.createdAt - a.createdAt)
    .flatMap((match): TableMatch[] => {
      const home = roster.find((team) => team.id === match.homeTeamId);
      const away = roster.find((team) => team.id === match.awayTeamId);
      if (!home || !away) return [];
      return [{ match, home, away, label: "Quick match", canScore: true }];
    })[0];
  const next = tables[0] ?? null;
  if (quick && !(next?.tournament && movedAt(next.tournament, matches) > quick.match.createdAt)) {
    return { tournament: null, main: quick, others: [], queue: [] };
  }
  return next;
};

// ============================================
// Recent results
// ============================================

/** A result on Home: a ledger row a tap can open. */
export type RecentResult = LedgerRow & { href: string };

/**
 * The latest matches played, newest first, at most `limit` of them: the
 * ledger's rows, less the ones Home leaves out. Forfeits go, because one
 * withdrawal forfeits every match a round robin had left for the team at
 * once. So does a row nothing could open: a quick match whose team has
 * left the roster, which the scoring page cannot show.
 */
export const recentResults = (
  tournaments: Tournament[],
  matches: Match[],
  roster: PersistentTeam[],
  limit = 5,
): RecentResult[] =>
  ledgerRows(tournaments, matches, roster)
    .filter(
      (row): row is RecentResult => row.href !== undefined && row.match.forfeitedBy === undefined,
    )
    .slice(0, limit);

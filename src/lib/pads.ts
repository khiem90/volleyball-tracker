import { byPlayOrder, isPlayable } from "@/lib/console";
import { shortDate } from "@/lib/dates";
import { entryTeams } from "@/lib/entries";
import { formatLabel, isRotationFormat, minimumTeams } from "@/lib/formats";
import { matchLine, type MatchLine } from "@/lib/scoreLine";
import { fallbackColor } from "@/lib/teamColors";
import type { Team } from "@/lib/teamShapes";
import { plural } from "@/lib/utils";
import type { Match, PersistentTeam, Tournament, TournamentFormat } from "@/types/game";

/** The line of a match nobody has started. */
const NOT_PLAYED: MatchLine = {
  homeScore: null,
  awayScore: null,
  winner: null,
  decidedBy: null,
  live: false,
};

/**
 * A tournament as a pad on the table: its name, its facts, and the one
 * thing worth knowing about it now. Home and the Tournaments tab both draw
 * from this. Nothing in here touches the database or React.
 */
export interface Pad {
  id: string;
  name: string;
  status: Tournament["status"];
  /** The format, the teams, and how far it has got, in a sentence. */
  facts: string;
  /** What is happening: who is playing, who is next, or who won. */
  now: string;
  /** The match on the pad's two cards: the one being played, or the next one. */
  match: { home: Team; away: Team; line: MatchLine } | null;
  /** The winner, once it is over. */
  champion: Team | null;
  /** Every team's color, for the strip along the foot. */
  colors: string[];
}

export const padOf = (
  tournament: Tournament,
  matches: Match[],
  roster: PersistentTeam[],
): Pad => {
  const teams = entryTeams(tournament, roster);
  const teamOf = (id: string): Team | null => teams.find((team) => team.id === id) ?? null;
  const own = matches
    .filter((match) => match.tournamentId === tournament.id && !match.isBye)
    .sort(byPlayOrder);
  const played = own.filter((match) => match.status === "completed").length;

  const facts = [formatLabel(tournament.format), plural(tournament.entries.length, "team")];
  if (tournament.status !== "draft") {
    facts.push(
      isRotationFormat(tournament.format)
        ? `${plural(played, "match", "matches")} played`
        : `${played} of ${own.length} played`,
    );
  }

  const shown =
    tournament.status === "live"
      ? (own.find((match) => match.status === "in_progress") ??
        own.find((match) => match.status === "pending" && isPlayable(match)))
      : undefined;
  const home = shown ? teamOf(shown.homeTeamId) : null;
  const away = shown ? teamOf(shown.awayTeamId) : null;
  const champion =
    tournament.status === "completed" && tournament.winnerId ? teamOf(tournament.winnerId) : null;

  const now = (): string => {
    if (tournament.status === "draft") {
      return tournament.entries.length < 2 ? "Waiting for teams" : "Ready to start";
    }
    if (tournament.status === "completed") {
      const when = tournament.completedAt ? ` on ${shortDate(tournament.completedAt)}` : "";
      return champion ? `${champion.name} won${when}` : `Finished${when}`;
    }
    if (!shown || !home || !away) return "Every match has been played";
    return shown.status === "in_progress"
      ? `${home.name} v ${away.name}, playing now`
      : `Next: ${home.name} v ${away.name}`;
  };

  return {
    id: tournament.id,
    name: tournament.name,
    status: tournament.status,
    facts: facts.join(", "),
    now: now(),
    match: shown && home && away ? { home, away, line: matchLine(shown) } : null,
    champion,
    colors: teams.map((team) => team.color ?? fallbackColor(team.name)),
  };
};

/**
 * The pad a tournament will have, while it is being set up: the name and the
 * format as they are filled in, and a stripe for every team ticked so far.
 */
export const setupPad = (
  { name, format }: { name: string; format: TournamentFormat | null },
  teams: { name: string; color?: string }[],
): Pad => {
  const missing = format ? minimumTeams(format) - teams.length : 0;
  return {
    id: "setup",
    name: name.trim() || "Your tournament",
    status: "completed",
    facts: `${format ? formatLabel(format) : "No format yet"}, ${plural(teams.length, "team")}`,
    now: !format
      ? "Pick a format"
      : missing > 0
        ? `Needs ${missing} more ${missing === 1 ? "team" : "teams"}`
        : name.trim()
          ? "Ready to start"
          : "Give it a name",
    match: teams.length >= 2 ? { home: teams[0], away: teams[1], line: NOT_PLAYED } : null,
    champion: null,
    colors: teams.map((team) => team.color ?? fallbackColor(team.name)),
  };
};

/** The account's tournaments as pads on three shelves, the newest first on each. */
export const shelves = (
  tournaments: Tournament[],
  matches: Match[],
  roster: PersistentTeam[],
): { live: Pad[]; drafts: Pad[]; completed: Pad[] } => {
  const shelf = (status: Tournament["status"], when: (tournament: Tournament) => number) =>
    tournaments
      .filter((tournament) => tournament.status === status)
      .sort((a, b) => when(b) - when(a))
      .map((tournament) => padOf(tournament, matches, roster));
  return {
    live: shelf("live", (tournament) => tournament.createdAt),
    drafts: shelf("draft", (tournament) => tournament.createdAt),
    completed: shelf("completed", (tournament) => tournament.completedAt ?? tournament.createdAt),
  };
};

import type { Tournament } from "@/types/game";
import { getChampionCount } from "./win2out";

/** What a result on a rotation court led to, for the line that reports it. */
export interface ResultNews {
  /** The winner has just become champion of a Win 2 & Out. */
  champion: boolean;
  /** Who plays on that court now, as "Aces v Blockers", or null when nobody does. */
  next: string | null;
}

/**
 * What a result changed on its court, read off the tournament before and
 * after it: whether the winner is champion, and which two teams are on next.
 */
export const resultNews = (
  before: Tournament,
  after: Tournament,
  court: number | undefined,
  winnerId: string,
): ResultNews => {
  const count = (tournament: Tournament) =>
    tournament.win2outState ? getChampionCount(tournament.win2outState, winnerId) : 0;
  const courts = after.win2outState?.courts ?? after.twoMatchRotationState?.courts ?? [];
  const nameOf = (id: string) => after.entries.find((entry) => entry.teamId === id)?.name;
  const names = courts.find((c) => c.courtNumber === court)?.teamIds.map(nameOf) ?? [];
  return {
    champion: count(after) > count(before),
    next: names.length === 2 && names.every(Boolean) ? names.join(" v ") : null,
  };
};

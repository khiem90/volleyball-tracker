import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useMatchScoring } from "@/hooks/useMatchScoring";
import { roleFor } from "@/lib/console";
import { entryTeams } from "@/lib/entries";
import {
  backHref,
  backLabel,
  blockMessage,
  matchKind,
  scoringAccess,
  seriesInfo,
  winnerSide,
  type ScoringAccess,
} from "@/lib/scoring";

const NOT_SCORING: ScoringAccess = { canScore: false, reason: "watch_only" };

/**
 * Everything the scoring page needs for one match: the match and its
 * tournament from the provider, the two teams, what the visitor may do and
 * why not, the point-by-point handlers with their undo history, and the
 * confirm that records the result through the engine.
 */
export const useMatchPage = () => {
  const params = useParams();
  const router = useRouter();
  const matchId = params.id as string;

  const { user } = useAuth();
  const {
    roster,
    getMatchById,
    getTournamentById,
    startMatch,
    isTournamentsLoading,
    isLinkedLoading,
    holdsScorerLink,
    isStaleLink,
  } = useApp();

  const match = getMatchById(matchId);
  const tournament = (match?.tournamentId && getTournamentById(match.tournamentId)) || null;

  // The tournament this page last saw the match in. When a scorer's link is
  // replaced and the spectator link is off, the match goes away, and this
  // says why instead of "not found".
  const [seenTournamentId, setSeenTournamentId] = useState<string | null>(null);
  if (match?.tournamentId && match.tournamentId !== seenTournamentId) {
    setSeenTournamentId(match.tournamentId);
  }

  // A tournament match shows its entries; a quick match shows roster teams.
  const teams = tournament ? entryTeams(tournament, roster) : roster;
  const homeTeam = teams.find((t) => t.id === match?.homeTeamId);
  const awayTeam = teams.find((t) => t.id === match?.awayTeamId);

  // A phone that opened the tournament's scorer link scores it; the record
  // of that link outlives the console, so the page knows after a reload.
  const role = roleFor(
    tournament?.ownerId ?? match?.ownerId,
    user?.uid,
    tournament ? holdsScorerLink(tournament.id) : false,
  );
  const access = match ? scoringAccess(role, match, tournament) : NOT_SCORING;
  const canScore = access.canScore;
  const notice = match && !access.canScore ? blockMessage(access.reason, matchKind(match)) : null;

  // Opening a match a scorer may play starts it.
  const matchStatus = match?.status;
  useEffect(() => {
    if (matchStatus === "pending" && canScore) startMatch(matchId);
  }, [matchStatus, canScore, matchId, startMatch]);

  const scoring = useMatchScoring(match, canScore);

  // Once the match is over the page goes back where it came from, as soon as
  // this phone has applied the result: the server answers later, and a result
  // it refuses or another phone recorded first is reported on the console's
  // error line, not here.
  const { finish } = scoring;
  const handleCompleteMatch = useCallback(async () => {
    if (match && (await finish())) router.push(backHref(match));
  }, [match, finish, router]);

  return {
    match,
    homeTeam,
    awayTeam,
    access,
    notice,
    series: match ? seriesInfo(match) : null,
    winner: match ? winnerSide(match) : null,
    backHref: match ? backHref(match) : "/",
    backLabel: tournament?.name ?? (match ? backLabel(match) : "Home"),
    canUndo: scoring.canUndo,
    // A scorer's phone has no account lists; its match arrives by link.
    isLoading: isTournamentsLoading || (match === undefined && isLinkedLoading),
    /** True once the match has gone because the owner replaced this phone's scorer link. */
    staleLink: match === undefined && seenTournamentId !== null && isStaleLink(seenTournamentId),
    handleAddPoint: scoring.addPoint,
    handleDeductPoint: scoring.deductPoint,
    handleUndo: scoring.takeBack,
    handleOpenCompleteDialog: scoring.openFinish,
    handleCompleteMatch,
    showCompleteDialog: scoring.dialogOpen,
    setShowCompleteDialog: scoring.setDialogOpen,
    isCompleting: scoring.isCompleting,
    completeError: scoring.completeError,
  };
};

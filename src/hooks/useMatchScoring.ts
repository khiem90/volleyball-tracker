"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useUndo } from "@/components/GlobalUndoToast";
import { useApp } from "@/context/AppContext";
import { emptyBook, scorebook, type ScoreBook } from "@/lib/scorebook";
import {
  latestScore,
  NO_SCORE,
  sameScore,
  tapped,
  type Score,
  type Side,
} from "@/lib/scoring";
import { messageOf } from "@/lib/utils";
import type { Match } from "@/types/game";

/**
 * Scoring one match: a point to a side, a point off it, taking back the last
 * change, and recording the result. The scoring page, Home, and a court on
 * the tournament's page all score with this, and they share one book per
 * match, so a point added on one can be taken back on another.
 */
export const useMatchScoring = (match: Match | undefined, canScore: boolean) => {
  const { updateMatchScore, completeMatch } = useApp();
  const { pushUndo, resultFailed } = useUndo();
  const matchId = match?.id ?? "";
  const shownHome = match?.homeScore;
  const shownAway = match?.awayScore;

  const book: ScoreBook = useSyncExternalStore(
    scorebook.subscribe,
    () => scorebook.read(matchId),
    () => emptyBook,
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  useEffect(() => {
    if (shownHome === undefined || shownAway === undefined) return;
    scorebook.shown(matchId, { home: shownHome, away: shownAway });
  }, [matchId, shownHome, shownAway]);

  /** The score as the scorer last left it, whether or not it has come back yet. */
  const current = useCallback(
    (): Score | null =>
      shownHome === undefined || shownAway === undefined
        ? null
        : latestScore(scorebook.read(matchId).pending, { home: shownHome, away: shownAway }),
    [matchId, shownHome, shownAway],
  );

  const write = useCallback(
    (next: (score: Score) => Score) => {
      const before = current();
      if (!canScore || !before) return;
      const written = next(before);
      if (sameScore(written, before)) return;
      scorebook.wrote(matchId, before, written);
      updateMatchScore(matchId, written.home, written.away);
    },
    [canScore, current, matchId, updateMatchScore],
  );

  const addPoint = useCallback((side: Side) => write((score) => tapped(score, side, 1)), [write]);
  const deductPoint = useCallback(
    (side: Side) => write((score) => tapped(score, side, -1)),
    [write],
  );

  const takeBack = useCallback(() => {
    if (!canScore) return;
    const previous = scorebook.takeBack(matchId);
    if (previous) updateMatchScore(matchId, previous.home, previous.away);
  }, [canScore, matchId, updateMatchScore]);

  const openFinish = useCallback(() => {
    const score = current();
    if (!canScore || !score || score.home === score.away) return;
    setCompleteError(null);
    setDialogOpen(true);
  }, [canScore, current]);

  // The engine decides what a result means: the next game of a series, the
  // next match on a court, a slot in the bracket, or the end of the
  // tournament. Only a result the engine refuses outright, such as a tie,
  // keeps the dialog open.
  const finish = useCallback(async (): Promise<boolean> => {
    const score = current();
    if (!canScore || !score || isCompleting) return false;
    setIsCompleting(true);
    setCompleteError(null);
    try {
      const outcome = await completeMatch(matchId, {
        homeScore: score.home,
        awayScore: score.away,
      });
      setDialogOpen(false);
      // On to the next game of a series: the engine has written a clean
      // board, which counts as the last write until the subscription shows it.
      scorebook.clear(matchId, outcome.completed ? [] : [NO_SCORE]);
      if (outcome.undo) {
        const { tournamentId, winnerId, winnerName, news, done } = outcome.undo;
        const entryId = pushUndo({
          actionType: "match_complete",
          description: `${winnerName} won ${Math.max(score.home, score.away)}\u2060–\u2060${Math.min(score.home, score.away)}`,
          news,
          tournamentId,
          matchId,
          winnerId,
        });
        done.catch(() => resultFailed(entryId));
      }
      return outcome.completed;
    } catch (error) {
      console.error("Failed to complete the match:", error);
      setCompleteError(messageOf(error, "The result could not be saved."));
      return false;
    } finally {
      setIsCompleting(false);
    }
  }, [canScore, current, matchId, completeMatch, isCompleting, pushUndo, resultFailed]);

  return {
    canUndo: canScore && book.history.length >= 2,
    addPoint,
    deductPoint,
    takeBack,
    openFinish,
    finish,
    dialogOpen,
    setDialogOpen,
    isCompleting,
    completeError,
  };
};

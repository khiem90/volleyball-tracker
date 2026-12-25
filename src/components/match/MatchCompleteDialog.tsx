"use client";

import { memo } from "react";
import { CardError, InlineSpinner } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { looksFinished, type Side } from "@/lib/scoring";
import { FlipCard } from "./FlipCard";
import type { Team } from "@/lib/teamShapes";

type MatchCompleteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  homeTeamName: string;
  awayTeamName: string;
  homeScore: number;
  awayScore: number;
  homeColor: string;
  awayColor: string;
  title: string;
  description: string;
  confirmLabel: string;
  /** True while the result is being saved. */
  isBusy: boolean;
  /** Why the last confirm did not go through, if it did not. */
  error: string | null;
  onConfirm: () => void;
};

/**
 * A final score inside a dialog: the scorer with the winner's card in yellow,
 * and who won under it. The guest's result dialog shows the
 * same thing, so it imports this and draws none of its own.
 */
export const FinalScore = ({
  home,
  away,
  homeScore,
  awayScore,
  winner,
}: {
  home: Team;
  away: Team;
  homeScore: number;
  awayScore: number;
  /** The side that won. With none, neither card is marked. */
  winner: Side | null;
}) => (
  <div className="scorer scorer-flat mb-3 px-4 pb-5 pt-7">
    <div className="grid grid-cols-2 gap-3">
      <FlipCard
        name={home.name}
        color={home.color}
        score={homeScore}
        result={winner && (winner === "home" ? "won" : "lost")}
        className="h-40"
      />
      <FlipCard
        name={away.name}
        color={away.color}
        score={awayScore}
        result={winner && (winner === "away" ? "won" : "lost")}
        className="h-40"
      />
    </div>
    {winner && (
      <p className="mt-6 text-center text-section font-extrabold wrap-anywhere">
        {winner === "home" ? home.name : away.name} won
      </p>
    )}
  </div>
);

/**
 * The frame of both result dialogs. A phone on its side is 390px tall and the
 * guest's result is taller, so the dialog stops 16px short of each edge and
 * scrolls inside.
 */
export const RESULT_DIALOG = "sm:max-w-md";

/** The confirm before a result is recorded: the score, the winner, and a way back to playing. */
export const MatchCompleteDialog = memo(function MatchCompleteDialog({
  open,
  onOpenChange,
  homeTeamName,
  awayTeamName,
  homeScore,
  awayScore,
  homeColor,
  awayColor,
  title,
  description,
  confirmLabel,
  isBusy,
  error,
  onConfirm,
}: MatchCompleteDialogProps) {
  const finished = looksFinished({ home: homeScore, away: awayScore });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={RESULT_DIALOG}>
        <DialogHeader>
          <DialogTitle>
            {title}
          </DialogTitle>
          <DialogDescription>
            {finished
              ? description
              : "Nobody has reached 21 with two clear yet. Finish now only if the game is over."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <FinalScore
            home={{ name: homeTeamName, color: homeColor }}
            away={{ name: awayTeamName, color: awayColor }}
            homeScore={homeScore}
            awayScore={awayScore}
            winner={homeScore > awayScore ? "home" : "away"}
          />
          {error && <CardError message={error} className="text-center" />}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isBusy}
            className="sm:flex-1"
          >
            Keep playing
          </Button>
          <Button onClick={onConfirm} disabled={isBusy} className="sm:flex-1">
            {isBusy && <InlineSpinner />}
            {isBusy ? "Saving..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

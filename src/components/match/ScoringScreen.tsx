"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Chip } from "@/components/shared/Chip";
import { Icon } from "@/components/shared/Icon";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useWakeLock } from "@/hooks/useWakeLock";
import {
  canComplete as resultCanBeConfirmed,
  keepsScreenAwake,
  gameWonBy,
  looksFinished,
  standingLine,
  statusLabel,
  type ScoringAccess,
  type SeriesInfo,
  type Side,
} from "@/lib/scoring";
import type { MatchStatus } from "@/types/game";
import { UpdateBanner } from "@/components/shell/UpdateBanner";
import { cn } from "@/lib/utils";
import { finishWords } from "./finishWords";
import { FlipCard } from "./FlipCard";
import { MatchCompleteDialog } from "./MatchCompleteDialog";

export interface ScoringSide {
  name: string;
  /** The team's color; a team without one gets the side's stock color. */
  color?: string;
  score: number;
}

/** The color of a side whose team has none: the roster palette's blue and orange. */
export const STOCK_COLOR: Record<Side, string> = { home: "#3b82f6", away: "#f97316" };

export interface CompleteDialogState {
  open: boolean;
  isBusy: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export interface ScoringScreenProps {
  home: ScoringSide;
  away: ScoringSide;
  status: MatchStatus;
  series: SeriesInfo;
  /** Who won, once the match is over. */
  winner: Side | null;
  access: ScoringAccess;
  /** Why taps do nothing, shown under the cards. */
  notice: string | null;
  /** A button beside the notice, such as the guest's Play again. */
  noticeAction?: { label: string; onClick: () => void };
  backHref: string;
  backLabel: string;
  /** A word beside the status, such as Guest. */
  tag?: string;
  canUndo: boolean;
  onAddPoint: (side: Side) => void;
  onDeductPoint: (side: Side) => void;
  onUndo: () => void;
  onOpenCompleteDialog: () => void;
  complete: CompleteDialogState;
  /** Any further dialog the page needs, such as the guest's result. */
  children?: ReactNode;
}

/**
 * The scoring page: the scorer filling the screen. Two cards stand on the
 * table, stacked in portrait and side by side in landscape, each one big
 * button that adds a point. Under them are how the match stands, a point to
 * take back, and the finish. It keeps the screen awake while the match is
 * still to be played, and offers fullscreen only where the device has it.
 * The tournament page and the guest page both render it.
 */
export const ScoringScreen = ({
  home,
  away,
  status,
  series,
  winner,
  access,
  notice,
  noticeAction,
  backHref,
  backLabel,
  tag,
  canUndo,
  onAddPoint,
  onDeductPoint,
  onUndo,
  onOpenCompleteDialog,
  complete,
  children,
}: ScoringScreenProps) => {
  const { isSupported: fullscreenSupported, isFullscreen, toggleFullscreen } = useFullscreen();
  useWakeLock(keepsScreenAwake({ status }));

  const [asking, setAsking] = useState(false);
  const canScore = access.canScore;
  const score = { home: home.score, away: away.score };
  const canComplete = resultCanBeConfirmed(score, access);
  const homeColor = home.color ?? STOCK_COLOR.home;
  const awayColor = away.color ?? STOCK_COLOR.away;
  const words = finishWords(series.isSeries);
  const winnerName = winner && (winner === "home" ? home.name : away.name);

  const side = (which: Side, team: ScoringSide, color: string) => (
    <FlipCard
      name={team.name}
      color={color}
      score={team.score}
      ahead={status !== "completed" && gameWonBy(score) === which}
      onAdd={canScore ? () => onAddPoint(which) : undefined}
      onTakeOff={canScore ? () => onDeductPoint(which) : undefined}
      result={status !== "completed" || !winner ? null : winner === which ? "won" : "lost"}
      className="min-h-0 flex-1 [--ring-inset:16%] [--ring-width:16px]"
    />
  );

  return (
    <div className="flex h-dvh min-h-[22rem] flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      <header className="flex min-h-14 items-center justify-between gap-3 px-3 sm:px-5">
        <Link
          href={backHref}
          className="-ml-1 flex min-h-11 min-w-0 items-center gap-1 pr-2 font-bold"
        >
          <Icon id="chevron-left" size={20} className="shrink-0" />
          <span className="truncate">{backLabel}</span>
        </Link>
        <div className="flex min-w-0 items-center gap-2.5">
          {series.isSeries && (
            <p className="truncate text-caption font-medium text-on-ground-soft">
              Game {series.gameNumber} of {series.seriesLength}, games {series.homeWins} to{" "}
              {series.awayWins}
            </p>
          )}
          {tag && <Chip>{tag}</Chip>}
          <Chip live={status === "in_progress"}>{statusLabel({ status })}</Chip>
          {fullscreenSupported && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Leave full screen" : "Fill the screen"}
              className="grid size-11 cursor-pointer place-items-center rounded-tile hover:bg-ground-deep"
            >
              <Icon id={isFullscreen ? "minimize" : "maximize"} size={20} />
            </button>
          )}
        </div>
      </header>
      {!isFullscreen && <UpdateBanner />}

      <div className="flex min-h-0 flex-1 flex-col gap-9 px-4 pb-5 pt-5 sm:px-6 landscape:flex-row landscape:gap-5">
        {side("home", home, homeColor)}
        {side("away", away, awayColor)}
      </div>

      <footer className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 pb-4 sm:px-6 [@media(orientation:landscape)_and_(max-height:480px)]:flex-row [@media(orientation:landscape)_and_(max-height:480px)]:items-center [@media(orientation:landscape)_and_(max-height:480px)]:pb-2">
        <div className="min-w-0 flex-1 text-center">
          <p aria-live="polite" className="text-section font-extrabold">
            {winnerName
              ? `${winnerName} won`
              : canScore && score.home + score.away === 0
                ? "Tap a card to add a point"
                : standingLine(score, { home: home.name, away: away.name })}
          </p>
          {notice && (
            <p role="status" className="mt-1 text-caption text-on-ground-soft">
              {notice}
            </p>
          )}
        </div>
        {canScore && asking && !canUndo ? (
          // Scored on another phone, so this one cannot know whose point was last.
          <div role="group" aria-label="Whose point to take back" className="flex flex-1 gap-3">
            {(["home", "away"] as const).map((which) => (
              <button
                key={which}
                type="button"
                onClick={() => {
                  onDeductPoint(which);
                  setAsking(false);
                }}
                disabled={score[which] === 0}
                className="btn btn-fill min-h-12 min-w-0 flex-1 px-2"
              >
                <span className="truncate">From {which === "home" ? home.name : away.name}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAsking(false)}
              aria-label="Keep the score"
              className="btn btn-fill size-12 shrink-0 p-0"
            >
              <Icon id="close" size={20} />
            </button>
          </div>
        ) : canScore ? (
          <div className="flex flex-1 gap-3 *:flex-1">
            {/* Both keep their place from the first point on, so nothing moves under a thumb. */}
            <button
              type="button"
              onClick={canUndo ? onUndo : () => setAsking(true)}
              disabled={!canUndo && score.home + score.away === 0}
              className="btn btn-fill min-h-12 px-2"
            >
              Take back point
            </button>
            <button
              type="button"
              onClick={onOpenCompleteDialog}
              disabled={!canComplete}
              className={cn("btn min-h-12 px-2", looksFinished(score) ? "btn-action" : "btn-ground")}
            >
              {words.button}
            </button>
          </div>
        ) : (
          noticeAction && (
            <button type="button" onClick={noticeAction.onClick} className="btn btn-action">
              {noticeAction.label}
            </button>
          )
        )}
      </footer>

      <MatchCompleteDialog
        open={complete.open}
        onOpenChange={complete.onOpenChange}
        homeTeamName={home.name}
        awayTeamName={away.name}
        homeScore={home.score}
        awayScore={away.score}
        homeColor={homeColor}
        awayColor={awayColor}
        title={words.title}
        description={words.description}
        confirmLabel={words.confirm}
        isBusy={complete.isBusy}
        error={complete.error}
        onConfirm={complete.onConfirm}
      />

      {children}
    </div>
  );
};

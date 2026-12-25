"use client";

import { useState, type CSSProperties } from "react";
import { Icon } from "@/components/shared/Icon";
import { fallbackColor, letterColor, printedColor } from "@/lib/teamColors";
import { cn } from "@/lib/utils";

/** A team's color and the letter that reads on it, as the custom properties a card paints with. */
export const teamPaint = (name: string, color?: string): CSSProperties => {
  const team = printedColor(color || fallbackColor(name));
  return {
    "--team": team,
    "--team-ink": letterColor(team) === "ink" ? "var(--ink)" : "#fff",
  } as CSSProperties;
};

/** A turn under way: the score it left, and whether the sheet goes over or comes back down. */
interface Turn {
  from: number;
  over: boolean;
  key: number;
}

const Leaf = ({
  score,
  name,
  className = "",
  onDone,
}: {
  score: number;
  name: string;
  className?: string;
  onDone?: () => void;
}) => (
  <span
    className={`flip-leaf ${className}`}
    onAnimationEnd={(event) => {
      if (event.target === event.currentTarget) onDone?.();
    }}
  >
    <span className="flip-score">{score}</span>
    <span className="flip-name" style={{ "--letters": Math.max(name.length, 6) } as CSSProperties}>
      <span className="line-clamp-2 max-w-full wrap-anywhere">{name}</span>
    </span>
  </span>
);

/** The key that takes a point off a team. */
export const TakeOffKey = ({
  name,
  score,
  onTakeOff,
}: {
  name: string;
  score: number;
  onTakeOff: () => void;
}) => (
  <button
    type="button"
    onClick={onTakeOff}
    disabled={score === 0}
    aria-label={`Take a point from ${name}`}
    className="minus-key"
  >
    <Icon id="minus" size={24} />
  </button>
);

/**
 * The two keys under a card: the minus, and beside it the wider yellow plus.
 * The whole card adds a point as well and is the one a keyboard and a screen
 * reader find, so the plus here is for a thumb only.
 */
export const PointKeys = ({
  name,
  score,
  onAdd,
  onTakeOff,
}: {
  name: string;
  score: number;
  onAdd: () => void;
  onTakeOff: () => void;
}) => (
  <div className="flex gap-2">
    <TakeOffKey name={name} score={score} onTakeOff={onTakeOff} />
    <button type="button" tabIndex={-1} aria-hidden="true" onClick={onAdd} className="plus-key">
      <Icon id="plus" size={24} />
    </button>
  </div>
);

/**
 * One side of the tabletop scorer: a card hung from two rings, the score in
 * the largest numeral it can hold over a strip in the team's color. With
 * `onAdd` the whole card is one button that adds a point, and the sheet
 * turns over the rings to the next number. A point taken back drops the
 * last sheet down again. The caller sets the height.
 */
export const FlipCard = ({
  name,
  color,
  score,
  onAdd,
  onTakeOff,
  result = null,
  ahead = false,
  plus = true,
  className,
}: {
  name: string;
  color?: string;
  score: number;
  /** Adds a point. Left out, the card only shows the score. */
  onAdd?: () => void;
  /** Takes a point off, on a minus at the end of the name strip. */
  onTakeOff?: () => void;
  /** Draws the plus on the strip. Off where a key of its own stands under the card. */
  plus?: boolean;
  /** The side has enough to win and the match is still open: its sheet turns yellow. */
  ahead?: boolean;
  /** How the match ended for this side, once it has. */
  result?: "won" | "lost" | null;
  className?: string;
}) => {
  const [shown, setShown] = useState(score);
  const [turn, setTurn] = useState<Turn | null>(null);
  // A new score starts a turn from the one on show. A tap during a turn starts the next one from there.
  if (score !== shown) {
    setShown(score);
    setTurn({ from: shown, over: score > shown, key: (turn?.key ?? 0) + 1 });
  }
  const done = () => setTurn(null);

  const sheets = (
    <>
      <Leaf score={turn && !turn.over ? turn.from : score} name={name} />
      {turn && (
        <Leaf
          key={turn.key}
          score={turn.over ? turn.from : score}
          name={name}
          className={turn.over ? "flip-leaf-over" : "flip-leaf-back"}
          onDone={done}
        />
      )}
    </>
  );
  // With a minus beside it the card fills a box of the caller's size.
  const boxed = onAdd !== undefined && onTakeOff !== undefined;
  const look = cn(
    "flip-card rings stack",
    (result === "won" || ahead) && "flip-card-won",
    result === "lost" && "flip-card-lost",
    (!onAdd || !plus) && "flip-card-still",
    boxed ? "h-full" : className,
  );
  const style = teamPaint(name, color);

  if (!onAdd) {
    return (
      <div role="group" aria-label={`${name}: ${score}`} className={look} style={style}>
        <span aria-hidden="true">{sheets}</span>
      </div>
    );
  }
  const card = (
    <button
      type="button"
      onClick={onAdd}
      aria-label={`Add a point to ${name}, now on ${score}`}
      className={cn(look, "cursor-pointer select-none touch-manipulation")}
      style={style}
    >
      <span aria-hidden="true">{sheets}</span>
      {plus && (
        <span aria-hidden="true" className="flip-plus">
          <Icon id="plus" size={22} />
        </span>
      )}
    </button>
  );
  if (!onTakeOff) return card;
  // The minus lies over the card and not in it, since a button cannot hold another.
  return (
    <div className={cn("flip-strip-tall relative [container-type:size]", className)} style={style}>
      {card}
      <TakeOffKey name={name} score={score} onTakeOff={onTakeOff} />
    </div>
  );
};

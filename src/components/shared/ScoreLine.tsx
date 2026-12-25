import { boldSide, type DecidedBy, type Score, type ScoreSide } from "@/lib/scoreLine";
import { fallbackColor, monogram } from "@/lib/teamColors";
import type { Team } from "@/lib/teamShapes";
import { cn } from "@/lib/utils";
import { MiniCard } from "./MiniCard";

/** What a side with no team yet reads, such as a bracket slot waiting on an earlier round. */
export const EMPTY_SLOT = "To be decided";

/** A side's name: ink and bold for the winner or leader, soft for the side behind. */
const nameTone = (side: ScoreSide, bold: ScoreSide | null): string =>
  bold === null
    ? "font-semibold text-ink"
    : bold === side
      ? "font-extrabold text-ink"
      : "font-medium text-ink-soft";

/**
 * One match on one line: a team, the score on two small flip cards, the
 * other team. Every place that shows a match draws it with this. It is built
 * from spans, so it can sit inside a link or a button.
 *
 * Each card has its team's color along the foot, so the names need no mark
 * of their own. The winner's card turns yellow. Pass `winner` once the match
 * has one, because a forfeit or an instant win ends with no points played.
 * A result recorded without a score shows
 * W and L. With no score yet the cards carry the teams' two letters. The two sides are
 * equal, so the cards stay in the middle whatever the names' lengths, and a
 * long name takes a second line before it is cut.
 *
 * `matchLine()` in src/lib/scoreLine.ts turns a stored match into the
 * scores, `winner`, `decidedBy`, and `live` this takes.
 */
export const ScoreLine = ({
  home,
  away,
  homeScore,
  awayScore,
  winner,
  decidedBy = null,
  className,
}: {
  /** A side's team, or null for a side nobody holds yet. */
  home: Team | null;
  away: Team | null;
  /** Leave both scores out, or pass null, while the match has no score to show. */
  homeScore?: Score;
  awayScore?: Score;
  /** The side that won. Without it the side ahead on the score is the bold one. */
  winner?: ScoreSide | null;
  /** A result with no score: a bye, or one side's forfeit. */
  decidedBy?: DecidedBy | null;
  /** True while the match is being scored. The row around the line says so in words. */
  live?: boolean;
  className?: string;
}) => {
  const bold = boldSide(homeScore, awayScore, winner);

  const name = (side: ScoreSide, team: Team | null) => (
    <span
      className={cn(
        "line-clamp-2 min-w-0 text-body leading-tight wrap-break-word",
        side === "home" ? "text-right" : "text-left",
        team ? nameTone(side, bold) : "text-ink-soft",
      )}
    >
      {team ? team.name : decidedBy === "bye" ? "Bye" : EMPTY_SLOT}
    </span>
  );

  const card = (side: ScoreSide, team: Team | null, score: Score) => {
    const won = winner === side;
    const text =
      score != null
        ? score
        : decidedBy === "forfeit" || decidedBy === "tap"
          ? won
            ? "W"
            : decidedBy === "tap"
              ? "L"
              : "F"
          : team
            ? monogram(team.name)
            : "";
    return (
      <MiniCard
        color={team ? (team.color ?? fallbackColor(team.name)) : undefined}
        tone={won && decidedBy !== "bye" ? "won" : score != null && bold !== null && bold !== side ? "plain" : "lead"}
        // The letters say nothing a screen reader has not read in the name.
        className={text.toString().length > 1 && score == null ? "justify-between text-[1.75rem]" : undefined}
        hidden={score == null && decidedBy !== "forfeit" && decidedBy !== "tap"}
      >
        {text}
      </MiniCard>
    );
  };

  return (
    <span
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3",
        className,
      )}
    >
      {name("home", home)}
      <span className="flex gap-1.5">
        {card("home", home, homeScore)}
        {card("away", away, awayScore)}
      </span>
      {name("away", away)}
    </span>
  );
};

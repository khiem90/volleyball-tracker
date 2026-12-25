import type { ReactNode } from "react";
import Link from "next/link";
import { matchLine, type ScoreSide } from "@/lib/scoreLine";
import type { Team } from "@/lib/teamShapes";
import { cn } from "@/lib/utils";
import type { Match } from "@/types/game";
import { TeamMark } from "./TeamMark";

/**
 * One result in a long list, as a line a team with the score at its end, and
 * beside them where it was played and when. It is half as tall as a score
 * line with its cards. The winner is bold on yellow. With `href` the row
 * opens that page, and with `onClick` it is a button.
 */
export const ResultRow = ({
  match,
  home,
  away,
  children,
  href,
  onClick,
  narrow = false,
}: {
  match: Match;
  home: Team;
  away: Team;
  /** What stands at the row's end, such as its tournament and the time. */
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  /** What stands at the end is a word or two, such as "Court 1", so the names get the room. */
  narrow?: boolean;
}) => {
  const { homeScore, awayScore, winner, decidedBy } = matchLine(match);
  const side = (which: ScoreSide, team: Team) => {
    const points = which === "home" ? homeScore : awayScore;
    const won = winner === which;
    const letter = decidedBy === "tap" ? (won ? "W" : "L") : decidedBy === "forfeit" ? (won ? "W" : "F") : "";
    return (
      <span className="flex items-center gap-2.5">
        <TeamMark name={team.name} color={team.color} size={26} />
        <span className={`min-w-0 flex-1 truncate ${won ? "font-extrabold" : "text-ink-soft"}`}>
          {team.name}
        </span>
        <span
          className={`w-10 shrink-0 rounded-chip text-center font-numeral text-section font-black leading-[1.625rem] tabular-nums ${
            won ? "bg-mark" : "text-ink-soft"
          }`}
        >
          {points ?? letter}
        </span>
      </span>
    );
  };
  const body = (
    <>
      <span className="flex min-w-0 flex-col gap-1.5">
        {side("home", home)}
        {side("away", away)}
      </span>
      <span className="min-w-0 text-caption leading-snug text-ink-soft sm:text-right">{children}</span>
    </>
  );
  const look = cn(
    "grid w-full items-center justify-between gap-3 px-4 py-3 text-left",
    narrow
      ? "grid-cols-[minmax(0,1fr)_6.25rem] sm:grid-cols-[minmax(0,19rem)_6.25rem]"
      : "grid-cols-[minmax(0,1fr)_7.75rem] sm:grid-cols-[minmax(0,19rem)_minmax(0,14rem)]",
  );
  const tappable = `${look} cursor-pointer transition-colors hover:bg-fill focus-visible:-outline-offset-2`;
  if (href) {
    return (
      <Link href={href} className={tappable}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={tappable}>
        {body}
      </button>
    );
  }
  return <div className={look}>{body}</div>;
};

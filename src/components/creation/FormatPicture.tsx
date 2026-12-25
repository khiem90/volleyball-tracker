import { TEAM_COLORS } from "@/lib/teamColors";
import type { TournamentFormat } from "@/types/game";

/** A team's card in the picture: a white sheet with the team's color along its foot. */
const Sheet = ({ x, y, team, won = false }: { x: number; y: number; team: number; won?: boolean }) => (
  <g>
    <rect x={x} y={y} width="16" height="20" rx="2" className={won ? "fill-mark" : "fill-surface"} />
    <path d={`M${x} ${y + 15}h16v3a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2z`} fill={TEAM_COLORS[team]} />
    <rect x={x} y={y} width="16" height="20" rx="2" fill="none" className="stroke-ink" strokeWidth="1.5" />
  </g>
);

/** The lines of a bracket. */
const Lines = ({ d }: { d: string }) => (
  <path d={d} fill="none" className="stroke-ink" strokeWidth="1.5" />
);

/** The grey floor a match stands on. */
const Floor = ({ x, y }: { x: number; y: number }) => (
  <rect x={x} y={y} width="50" height="34" rx="4" className="fill-line" />
);

const PICTURES: Record<TournamentFormat, React.ReactNode> = {
  // The grid of who plays whom: every pair has a square, and nobody plays themselves.
  round_robin: (
    <>
      {[0, 4, 3, 6].map((team, row) => (
        <g key={team}>
          <rect x={14 + row * 22} y="2" width="18" height="6" rx="1.5" fill={TEAM_COLORS[team]} />
          <rect x="2" y={12 + row * 15} width="8" height="12" rx="1.5" fill={TEAM_COLORS[team]} />
          {[0, 1, 2, 3].map((column) => (
            <rect
              key={column}
              x={14 + column * 22}
              y={12 + row * 15}
              width="18"
              height="12"
              rx="2"
              className={column === row ? "fill-ink" : "fill-surface stroke-ink"}
              strokeWidth="1.5"
            />
          ))}
        </g>
      ))}
    </>
  ),
  single_elimination: (
    <>
      <Lines d="M20 14h16v36H20M36 32h12M64 32h14" />
      <Sheet x={4} y={4} team={0} />
      <Sheet x={4} y={40} team={6} />
      <Sheet x={48} y={22} team={0} />
      <Sheet x={78} y={22} team={0} won />
    </>
  ),
  // The loser of the first match drops to a second line and can still win.
  double_elimination: (
    <>
      <Lines d="M20 13h14M50 13h38v10M20 51h14M50 51h38V43" />
      <path d="M42 25v14" fill="none" className="stroke-ink" strokeWidth="1.5" strokeDasharray="3 3" />
      <Sheet x={4} y={3} team={0} />
      <Sheet x={34} y={3} team={6} />
      <Sheet x={4} y={41} team={4} />
      <Sheet x={34} y={41} team={6} />
      <Sheet x={80} y={22} team={6} won />
    </>
  ),
  // The winner stands on the court while the queue comes to it.
  win2out: (
    <>
      <Floor x={2} y={15} />
      <Sheet x={9} y={22} team={9} won />
      <Sheet x={29} y={22} team={6} />
      <Sheet x={60} y={22} team={3} />
      <Sheet x={71} y={22} team={1} />
      <Sheet x={82} y={22} team={8} />
      <path d="M17 11V6h36v5M49.500 8l3.500 4 3.500-4" fill="none" className="stroke-ink" strokeWidth="1.5" />
    </>
  ),
  // Two matches on the court, then round to the back of the queue.
  two_match_rotation: (
    <>
      <Floor x={2} y={6} />
      <Sheet x={9} y={13} team={1} />
      <Sheet x={29} y={13} team={4} />
      <Sheet x={60} y={13} team={2} />
      <Sheet x={71} y={13} team={8} />
      <Sheet x={82} y={13} team={0} />
      <path d="M27 44v12h63V40M86.500 43.500l3.500-4 3.500 4" fill="none" className="stroke-ink" strokeWidth="1.5" />
    </>
  ),
};

/** How a format plays, as a small drawing in the app's own cards. The words beside it say the same. */
export const FormatPicture = ({
  format,
  className = "w-24",
}: {
  format: TournamentFormat;
  className?: string;
}) => (
  <svg viewBox="0 0 102 72" className={`h-auto shrink-0 ${className}`} aria-hidden="true">
    {PICTURES[format]}
  </svg>
);

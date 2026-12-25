"use client";

import { memo } from "react";
import type { PlayerPosition, RotationNumber } from "@/lib/volleyball/types";
import { PLAYER_INFO } from "@/lib/volleyball/constants";
import { isSetterFrontRow } from "@/lib/volleyball/rotations";
import { MiniCard } from "@/components/shared/MiniCard";
import { cn } from "@/lib/utils";

/** The zones as the court shows them, left to right from the net. */
const ROWS = [
  { title: "Front row", zones: [4, 3, 2] },
  { title: "Back row", zones: [5, 6, 1] },
];

/**
 * Who stands where in the rotation on show: the front row, then the back
 * row, each player beside a card with their zone's number and their own
 * color along its foot. A tap picks the player out on the court.
 */
export const LegendPanel = memo(
  ({
    players,
    rotation,
    selectedPlayer,
    onPlayerSelect,
  }: {
    players: PlayerPosition[];
    rotation: RotationNumber;
    selectedPlayer: string | null;
    onPlayerSelect: (role: string | null) => void;
  }) => (
    <div className="flex flex-col gap-5">
      <p>
        The setter is in the{" "}
        <span className="font-bold">{isSetterFrontRow(rotation) ? "front row" : "back row"}</span>,
        which leaves {isSetterFrontRow(rotation) ? "2" : "3"} attackers at the net.
      </p>
      {ROWS.map(({ title, zones }) => (
        <section key={title} aria-label={title}>
          <h3 className="border-b-2 border-ink pb-1.5 text-title font-extrabold">{title}</h3>
          <ul className="divide-y divide-line">
            {zones.map((zone) => {
              const player = players.find((p) => p.zone === zone);
              if (!player) return null;
              const info = PLAYER_INFO[player.role];
              const selected = selectedPlayer === player.role;
              return (
                <li key={zone}>
                  <button
                    type="button"
                    onClick={() => onPlayerSelect(selected ? null : player.role)}
                    aria-pressed={selected}
                    aria-label={`${info.fullName}, zone ${zone}`}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3.5 px-2 pb-3 pt-4 text-left transition-colors",
                      selected ? "bg-action-tint" : "hover:bg-fill",
                    )}
                  >
                    <MiniCard color={info.color}>{zone}</MiniCard>
                    <span className="min-w-0 flex-1">
                      <span className="block text-title font-bold leading-tight">
                        {info.fullName}{" "}
                        <span className="font-semibold text-ink-soft">({info.shortName})</span>
                      </span>
                      <span className="block text-ink-soft">{info.description}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="text-ink-soft">
        A dashed ring on the court marks a back row player. The libero stands in for the middle
        blockers there.
      </p>
    </div>
  )
);
LegendPanel.displayName = "LegendPanel";

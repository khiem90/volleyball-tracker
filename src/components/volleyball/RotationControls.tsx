"use client";

import { memo, type ReactNode } from "react";
import { Icon } from "@/components/shared/Icon";
import type { RotationNumber, GameMode } from "@/lib/volleyball/types";
import { cn } from "@/lib/utils";

const ROTATIONS: RotationNumber[] = [1, 2, 3, 4, 5, 6];

type RotationControlsProps = {
  rotation: RotationNumber;
  mode: GameMode;
  liberoActive: boolean;
  showOverlaps: boolean;
  showArrows: boolean;
  onRotationChange: (r: RotationNumber) => void;
  onModeChange: (m: GameMode) => void;
  onLiberoToggle: (active: boolean) => void;
  onShowOverlapsToggle: (show: boolean) => void;
  onShowArrowsToggle: (show: boolean) => void;
  onNext: () => void;
  onPrev: () => void;
  /** The court, between the choice of rotation and what it shows. */
  children: ReactNode;
};

export const RotationControls = memo(
  ({
    rotation,
    mode,
    liberoActive,
    showOverlaps,
    showArrows,
    onRotationChange,
    onModeChange,
    onLiberoToggle,
    onShowOverlapsToggle,
    onShowArrowsToggle,
    onNext,
    onPrev,
    children,
  }: RotationControlsProps) => {
    const segment = (on: boolean) =>
      cn(
        "min-h-11 min-w-0 flex-1 cursor-pointer border-r-2 border-control-line text-title font-bold tabular-nums last:border-r-0 focus-visible:outline-offset-[-4px]",
        on ? "bg-ink text-white [--focus:var(--mark)]" : "hover:bg-fill",
      );
    const group = "flex overflow-hidden rounded-tile border-2 border-control-line bg-surface";
    const shows = [
      { label: "Libero", on: liberoActive, toggle: onLiberoToggle },
      { label: "Overlaps", on: showOverlaps, toggle: onShowOverlapsToggle },
      { label: "Arrows", on: showArrows, toggle: onShowArrowsToggle },
    ];

    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row">
          {/* The six rotations with a step either way, in one bar that fits a phone. */}
          <div role="group" aria-label="Rotation" className={cn(group, "lg:flex-[3]")}>
            <button type="button" onClick={onPrev} aria-label="Previous rotation" className={segment(false)}>
              <Icon id="chevron-left" size={20} className="mx-auto" />
            </button>
            {ROTATIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onRotationChange(r)}
                className={segment(rotation === r)}
                aria-label={`Rotation ${r}`}
                aria-pressed={rotation === r}
              >
                {r}
              </button>
            ))}
            <button type="button" onClick={onNext} aria-label="Next rotation" className={segment(false)}>
              <Icon id="chevron-right" size={20} className="mx-auto" />
            </button>
          </div>
          <div role="group" aria-label="Serving or receiving" className={cn(group, "lg:flex-[2]")}>
            <button
              type="button"
              onClick={() => onModeChange("serving")}
              className={segment(mode === "serving")}
              aria-pressed={mode === "serving"}
            >
              Serving
            </button>
            <button
              type="button"
              onClick={() => onModeChange("receiving")}
              className={segment(mode === "receiving")}
              aria-pressed={mode === "receiving"}
            >
              Receiving
            </button>
          </div>
        </div>

        {children}

        {/* What the court draws. */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
          {shows.map(({ label, on, toggle }) => (
            <label key={label} className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
              <input
                type="checkbox"
                className="field-check"
                checked={on}
                onChange={() => toggle(!on)}
              />
              {label}
            </label>
          ))}
        </div>
      </div>
    );
  }
);
RotationControls.displayName = "RotationControls";

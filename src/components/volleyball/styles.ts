/*
 * Class strings the rotation tool's controls share, so a rotation button on
 * the page and one in the editor are the same control.
 */

export { toggleClass } from "@/components/shared/classes";

/** A tile that picks one formation of several. The chosen one takes the teal tint and a teal edge. */
export const choiceTileClass = (chosen: boolean): string =>
  `flex flex-col gap-1 rounded-tile border p-3 text-left transition-colors ${
    chosen
      ? "border-action bg-action-tint"
      : "border-ink-soft/75 bg-surface hover:border-ink"
  }`;

/*
 * Class strings more than one screen writes. A string lives here once it is
 * the same thing on every screen that uses it, so a change to it reaches
 * them all.
 */

/**
 * A label over a control, a value, or a group of controls: 13px, medium, in
 * soft ink. It is the label docs/design-system.md gives a form control.
 */
export const LABEL = "text-caption font-medium text-ink-soft";

/**
 * A button that is one of a set, or a switch. Filled with ink when it is
 * chosen or on, white with the control edge when it is not.
 */
export const toggleClass = (on: boolean): string =>
  `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tile border px-3 py-1.5 text-label font-semibold leading-tight transition-colors ${
    on
      ? "border-ink bg-ink text-white"
      : "border-ink-soft/75 bg-surface text-ink hover:border-ink"
  }`;

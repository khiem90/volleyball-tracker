import { fallbackColor, letterColor, monogram, printedColor } from "@/lib/teamColors";
import { cn } from "@/lib/utils";

/**
 * A team's mark: a small square card with the team's two letters on the team's own
 * color. A team with no color gets one picked by its name, so no mark is
 * blank. The letters are ink or white, whichever reads better on the color.
 * The mark is hidden from screen readers, because the team's name always
 * sits beside it.
 */
export const TeamMark = ({
  name,
  color,
  size = 28,
  className,
}: {
  name: string;
  /** The team's own color. Leave it out for a team that has none. */
  color?: string;
  /** Width and height in px. */
  size?: number;
  className?: string;
}) => {
  const background = printedColor(color || fallbackColor(name));
  return (
    <span
      aria-hidden="true"
      className={cn(
        "team-mark",
        letterColor(background) === "ink" ? "text-ink" : "text-white",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.64, background }}
    >
      {monogram(name)}
    </span>
  );
};

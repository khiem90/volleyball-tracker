import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A small flip card: one number, or one letter, hung from two staples, with
 * the team's color along the foot when it has one. The winner's is yellow.
 */
export const MiniCard = ({
  children,
  color,
  tone = "lead",
  hidden = false,
  className,
}: {
  children: ReactNode;
  /** The team's color, for the foot. */
  color?: string;
  tone?: "lead" | "plain" | "won";
  /** Whether screen readers pass over it, because the words beside it say the same. */
  hidden?: boolean;
  className?: string;
}) => (
  <span
    aria-hidden={hidden || undefined}
    className={cn(
      "mini-card",
      tone === "lead" && "mini-card-lead",
      tone === "won" && "mini-card-won",
      className,
    )}
    style={color ? ({ "--team": color } as CSSProperties) : undefined}
  >
    <span className="min-h-[1em]">{children}</span>
  </span>
);

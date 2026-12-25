import Link from "next/link";
import type { Pad } from "@/lib/pads";
import { PadCards } from "./TournamentPad";

/**
 * A tournament as one row of a card, for a page that is about something
 * else: its name, what is happening in it now, and the pad's two small
 * cards. The whole row opens it.
 */
export const TournamentRow = ({ pad }: { pad: Pad }) => (
  <Link
    href={`/competitions/${pad.id}`}
    className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-fill focus-visible:-outline-offset-2"
  >
    <span className="min-w-0">
      <span className="block text-title font-extrabold leading-tight wrap-anywhere">{pad.name}</span>
      <span className="mt-1 block font-medium leading-snug text-ink-soft wrap-anywhere">{pad.now}</span>
    </span>
    <PadCards pad={pad} />
  </Link>
);

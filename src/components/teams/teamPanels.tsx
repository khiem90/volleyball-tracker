import { useCallback, type ReactNode } from "react";
import Link from "next/link";
import { FormLetters, Icon } from "@/components/shared";
import { FlipCard } from "@/components/match";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { TeamRow } from "@/lib/teamShapes";
import { plural } from "@/lib/utils";

/** "5 won, 4 lost", or that the team has not played. */
export const recordLine = (row: Pick<TeamRow, "played" | "won" | "lost">): string =>
  row.played === 0 ? "No matches yet" : `${row.won} won, ${row.lost} lost`;

/* -------------------------------- Win cards ------------------------------- */

/** Select mode: a tap checks a card instead of opening its team. */
export interface TeamSelection {
  checked: ReadonlySet<string>;
  onToggle: (id: string) => void;
}

/**
 * The roster as win cards, a flip card a team with its matches won on it,
 * the most wins first. The next win turns the card over. A tap opens the
 * team, or checks it in select mode.
 */
export const WinCards = ({
  rows,
  revealId,
  onOpen,
  selection,
}: {
  rows: TeamRow[];
  /** A card to scroll to when it appears, such as a team just added. */
  revealId: string | null;
  onOpen: (id: string) => void;
  /** Present while in select mode. */
  selection?: TeamSelection;
}) => {
  const reveal = useCallback((card: HTMLLIElement | null) => {
    card?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-9 pt-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-6">
      {rows.map((row) => {
        const card = (
          <>
            <FlipCard
              name={row.team.name}
              color={row.team.color}
              score={row.won}
              className="h-40 [--ring-width:11px] sm:h-44"
            />
            <span className="mt-4 block text-center font-semibold text-on-ground">
              {recordLine(row)}
            </span>
            {row.form.length > 0 && (
              <span className="mt-1.5 flex justify-center">
                <FormLetters form={row.form} onGround />
              </span>
            )}
          </>
        );
        return (
          <li key={row.id} ref={row.id === revealId ? reveal : undefined} className="relative">
            {selection ? (
              // The label is the card, so a tap anywhere on it checks the box once.
              <label className="block cursor-pointer">
                <input
                  type="checkbox"
                  className="field-check absolute left-2 top-2 z-10 size-7"
                  checked={selection.checked.has(row.id)}
                  onChange={() => selection.onToggle(row.id)}
                  aria-label={`Select ${row.team.name}`}
                />
                {card}
              </label>
            ) : (
              <button
                type="button"
                onClick={() => onOpen(row.id)}
                aria-label={`${row.team.name}, ${recordLine(row)}`}
                className="block w-full cursor-pointer rounded-card transition-transform motion-safe:hover:-translate-y-0.5"
              >
                {card}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};

/** The strip over the cards in select mode: how many are checked, a select-all for the ones shown, and the delete. */
export const TeamSelectionBar = ({
  count,
  shown,
  allChecked,
  onSetAll,
  onDelete,
}: {
  /** Checked teams, wherever they are in the list. */
  count: number;
  /** Cards on screen after the filter, which is what select all covers. */
  shown: number;
  allChecked: boolean;
  onSetAll: (checked: boolean) => void;
  onDelete: () => void;
}) => (
  <div className="flex flex-wrap items-center gap-2.5 px-4 py-3">
    <span role="status" className="mr-1 font-bold tabular-nums">
      {count} selected
    </span>
    <button
      type="button"
      onClick={() => onSetAll(!allChecked)}
      className="btn btn-fill"
      disabled={shown === 0}
    >
      {allChecked ? "Clear all" : shown === 1 ? "Select the one shown" : `Select all ${shown}`}
    </button>
    <button
      type="button"
      onClick={onDelete}
      className="btn btn-danger-quiet"
      disabled={count === 0}
    >
      Delete selected
    </button>
  </div>
);

/* ------------------------------- One team ------------------------------- */

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5">
    <dt className="shrink-0 text-ink-soft">{label}</dt>
    <dd className="min-w-0 text-right font-bold tabular-nums wrap-anywhere">{children}</dd>
  </div>
);

/** One team, opened from its card: its record, where it plays next, and what can be done with it. */
export const TeamDialog = ({
  row,
  open,
  onOpenChange,
  onEdit,
  onDelete,
}: {
  /** The team shown. It stays while the dialog closes, so the content does not empty. */
  row: TeamRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-md">
      {row && (
        <>
          <DialogHeader>
            <DialogTitle className="text-section font-extrabold wrap-anywhere">
              {row.team.name}
            </DialogTitle>
            <DialogDescription>
              {row.played === 0
                ? "No matches yet."
                : `${plural(row.played, "match", "matches")} played, ${Math.round((row.won / row.played) * 100)}% won.`}
            </DialogDescription>
          </DialogHeader>
          <div className="scorer scorer-flat mb-3 px-4 pb-7 pt-7">
            <div className="grid grid-cols-2 gap-3">
              <FlipCard name="Won" color={row.team.color} score={row.won} className="h-36" />
              <FlipCard name="Lost" color={row.team.color} score={row.lost} className="h-36" />
            </div>
          </div>
          <dl className="divide-y divide-line">
            {row.played > 0 && (
              <>
                <Fact label="Last matches">
                  <FormLetters form={row.form} />
                </Fact>
                <Fact label="Points">
                  {row.pointsFor} for, {row.pointsAgainst} against
                </Fact>
              </>
            )}
            <Fact label="Next match">
              {row.nextMatch
                ? `${row.nextMatch.opponent.name}, ${row.nextMatch.competition}`
                : "None yet"}
            </Fact>
            <Fact label="Playing in">
              {row.competitions.length === 0 ? "No tournament" : row.competitions.join(", ")}
            </Fact>
          </dl>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={onEdit} className="btn btn-fill flex-1">
              Edit team
            </button>
            <Link href="/quick-match" className="btn btn-fill flex-1">
              Quick match
            </Link>
            <button type="button" onClick={onDelete} className="btn btn-danger-quiet flex-1">
              <Icon id="trash" size={16} />
              Delete
            </button>
          </div>
        </>
      )}
    </DialogContent>
  </Dialog>
);

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  Card,
  CardEmpty,
  CardError,
  DeleteConfirmDialog,
  Icon,
  CannotConnect, PageLoadingSpinner,
  TournamentPad,
} from "@/components/shared";
import { PageHeader } from "@/components/shell/PageHeader";
import { deleteTournamentDescription } from "@/lib/console";
import { shelves, type Pad } from "@/lib/pads";
import { cn } from "@/lib/utils";

/** One shelf of pads under its heading. */
const Shelf = ({
  title,
  pads,
  wide = false,
  onDelete,
}: {
  title: string;
  pads: Pad[];
  /** Two pads abreast where there is room. */
  wide?: boolean;
  /** Offered on the drafts, which nobody has played in. A tournament that has started is deleted from its own settings. */
  onDelete?: (pad: Pad) => void;
}) =>
  pads.length === 0 ? null : (
    <section aria-label={title}>
      <h2 className="text-section font-extrabold">{title}</h2>
      <ul className={cn("mt-5 grid gap-x-6 gap-y-9", wide && "md:grid-cols-2")}>
        {pads.map((pad) => (
          <li key={pad.id}>
            <TournamentPad
              pad={pad}
              menu={
                onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(pad)}
                    aria-label={`Delete ${pad.name}`}
                    className="-mr-2 -mt-2 grid size-11 cursor-pointer place-items-center rounded-tile text-ink-soft transition-colors hover:bg-danger-tint hover:text-danger"
                  >
                    <Icon id="trash" size={20} />
                  </button>
                )
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );

/**
 * The Tournaments tab: every tournament as a pad on the table, the live ones
 * first, then the drafts, then the ones that are over. A pad says what is
 * happening in it and opens it.
 */
export default function TournamentsPage() {
  const { isLoading, isAuthenticated } = useRequireAuth();
  const {
    roster,
    tournaments,
    matches,
    deleteTournament,
    isRosterLoading,
    isTournamentsLoading,
    isUnread,
    tournamentsError,
  } = useApp();
  const [deleting, setDeleting] = useState<Pad | null>(null);
  const { live, drafts, completed } = useMemo(
    () => shelves(tournaments, matches, roster),
    [tournaments, matches, roster],
  );

  if (isLoading || !isAuthenticated || isRosterLoading || isTournamentsLoading) {
    return <PageLoadingSpinner />;
  }
  if (isUnread) return <CannotConnect what="Your tournaments" />;

  const sided = live.length > 0 && drafts.length + completed.length > 0;

  return (
    <>
      <PageHeader
        title="Tournaments"
        action={
          <Link href="/competitions/new" className="btn btn-action">
            New tournament
          </Link>
        }
      />

      {tournamentsError && <CardError message={tournamentsError} className="mb-6" />}

      {tournaments.length === 0 && !tournamentsError ? (
        <Card className="h-auto">
          <CardEmpty message="No tournaments yet. Make one from your teams, and its courts, schedule and standings run themselves." />
        </Card>
      ) : (
        // Side by side on a wide screen: what is on now, and beside it what is ready to start and what is over.
        <div
          className={cn(
            "grid items-start gap-x-8 gap-y-11",
            sided && "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
          )}
        >
          <Shelf title="Live" pads={live} wide />
          <div className="grid gap-11 empty:hidden">
            <Shelf title="Drafts" pads={drafts} wide={!sided} onDelete={setDeleting} />
            <Shelf title="Finished" pads={completed} wide={!sided} />
          </div>
        </div>
      )}

      <DeleteConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete the tournament?"
        description={deleteTournamentDescription(deleting?.name ?? "")}
        onConfirm={() => {
          if (deleting) {
            deleteTournament(deleting.id).catch((error) => {
              console.error("Failed to delete tournament:", error);
            });
          }
          setDeleting(null);
        }}
      />
    </>
  );
}

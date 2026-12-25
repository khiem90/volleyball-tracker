"use client";

import { useCallback, useMemo, useState } from "react";
import { useTeamsPage } from "@/hooks/useTeamsPage";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { AddTeamsForm, Card, CardEmpty, CardError, Icon, CannotConnect, PageLoadingSpinner } from "@/components/shared";
import { PageHeader } from "@/components/shell/PageHeader";
import { TeamForm } from "@/components/dialogs/team-form";
import {
  DeleteTeamsDialog,
  TeamInLiveTournamentDialog,
  type KeptTeamRow,
} from "@/components/dialogs/delete-teams";
import { useTeamsData } from "@/hooks/useTeamsData";
import { TeamDialog, TeamSelectionBar, WinCards } from "@/components/teams/teamPanels";
import type { KeptTeam } from "@/lib/entries";
import { isOffline } from "@/lib/firestoreData";
import type { DeletedTeams } from "@/lib/roster";
import { listNames, plural } from "@/lib/utils";

/** The one line the page shows after a delete. */
const deleteNoticeFor = (outcome: DeletedTeams, nameOf: (id: string) => string): string => {
  const gone =
    outcome.deleted.length === 0
      ? "Nothing deleted."
      : outcome.deleted.length === 1
        ? `Deleted ${nameOf(outcome.deleted[0])}.`
        : `Deleted ${outcome.deleted.length} teams.`;
  if (outcome.kept.length === 0) return gone;
  const kept = listNames(outcome.kept.map((team) => nameOf(team.teamId)));
  return `${gone} Kept ${kept}, still in a live tournament.`;
};

/** A delete waiting on its confirm, with what the dialog says frozen as it was asked. */
interface PendingDelete {
  ids: string[];
  deleting: string[];
  kept: KeptTeamRow[];
}

const nothingPending: PendingDelete = { ids: [], deleting: [], kept: [] };

export default function TeamsPage() {
  const { isLoading, isAuthenticated } = useRequireAuth();
  const data = useTeamsData();
  const {
    teams,
    isRosterLoading,
    isUnread,
    rosterError,
    formOpen,
    setFormOpen,
    editingTeam,
    addTeamsFromText,
    handleEditTeam,
    planDeletion,
    handleDeleteTeams,
    handleFormSubmit,
  } = useTeamsPage();

  // Whether the form that adds teams is open. With no teams yet it always is.
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  // The team whose dialog is open. It keeps its team while it animates closed.
  const [openId, setOpenId] = useState<string | null>(null);
  const [teamOpen, setTeamOpen] = useState(false);
  const [revealId, setRevealId] = useState<string | null>(null);

  // Select mode and the delete that follows it. `pending` is the delete
  // waiting on one confirm; `refusal` is what the refusal shows when nothing
  // chosen could go. Each dialog keeps its content while it animates closed,
  // so whether it is open is tracked apart from what it shows.
  const [selectMode, setSelectMode] = useState(false);
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set());
  const [pending, setPending] = useState<PendingDelete>(nothingPending);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [refusal, setRefusal] = useState<KeptTeamRow[]>([]);
  const [refusalOpen, setRefusalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState("");

  const filteredRows = useMemo(
    () =>
      data.rows.filter((row) =>
        row.team.name.toLowerCase().includes(search.toLowerCase())
      ),
    [data.rows, search]
  );

  const openRow = data.rows.find((row) => row.id === openId) ?? null;
  const openTeam = teams.find((team) => team.id === openId) ?? null;

  const nameOf = useCallback(
    (id: string) => teams.find((team) => team.id === id)?.name ?? "a team",
    [teams]
  );
  const rowsOf = useCallback(
    (kept: KeptTeam[]): KeptTeamRow[] =>
      kept.map((team) => ({
        teamId: team.teamId,
        name: nameOf(team.teamId),
        tournaments: team.tournaments,
      })),
    [nameOf]
  );

  // Checked ids that are still on the roster; a team deleted elsewhere drops out.
  const checkedIds = useMemo(
    () => [...checked].filter((id) => teams.some((team) => team.id === id)),
    [checked, teams]
  );
  const allShownChecked =
    filteredRows.length > 0 && filteredRows.every((row) => checked.has(row.id));

  // The page scrolls to the last team added, and the filter is cleared so its
  // card cannot be hidden.
  const handleAddTeams = useCallback(
    (text: string) => {
      const outcome = addTeamsFromText(text);
      const last = outcome.added.at(-1);
      if (last) {
        setRevealId(last.id);
        setSearch("");
      }
      return outcome;
    },
    [addTeamsFromText]
  );

  const toggleSelectMode = useCallback(() => {
    setSelectMode((on) => !on);
    setChecked(new Set());
  }, []);

  const toggleChecked = useCallback((id: string) => {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const setShownChecked = useCallback(
    (on: boolean) => {
      setChecked((current) => {
        const next = new Set(current);
        for (const row of filteredRows) {
          if (on) next.add(row.id);
          else next.delete(row.id);
        }
        return next;
      });
    },
    [filteredRows]
  );

  // When nothing chosen can go, the refusal says why and points at Withdraw.
  // Otherwise one confirm covers what can go and names what cannot.
  const requestDelete = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const plan = planDeletion(ids);
      if (plan.deletable.length === 0) {
        setRefusal(rowsOf(plan.kept));
        setRefusalOpen(true);
        return;
      }
      setPending({ ids, deleting: plan.deletable.map(nameOf), kept: rowsOf(plan.kept) });
      setConfirmOpen(true);
    },
    [planDeletion, rowsOf, nameOf]
  );

  const confirmDelete = useCallback(async () => {
    if (!confirmOpen || isDeleting) return;
    setIsDeleting(true);
    // Names are looked up now, because the deleted teams are gone from the roster after.
    const names = new Map(teams.map((team) => [team.id, team.name]));
    try {
      const outcome = await handleDeleteTeams(pending.ids);
      setDeleteNotice(deleteNoticeFor(outcome, (id) => names.get(id) ?? "a team"));
      setChecked(new Set());
      setSelectMode(false);
    } catch (error) {
      console.error("Failed to delete teams:", error);
      setDeleteNotice(
        isOffline(error)
          ? "Deleting a team that is in a tournament needs a connection. Try again when you are back online."
          : "The teams could not be deleted. Try again."
      );
    } finally {
      setConfirmOpen(false);
      setIsDeleting(false);
    }
  }, [confirmOpen, pending, isDeleting, teams, handleDeleteTeams]);

  if (isLoading || !isAuthenticated || isRosterLoading) {
    return <PageLoadingSpinner />;
  }
  if (isUnread) return <CannotConnect what="Your teams" />;

  return (
    <>
      <PageHeader
        title="Teams"
        line={`${plural(data.teamCount, "team")}, ${plural(data.matchesCompleted, "match", "matches")} played`}
        action={
          data.teamCount > 0 && (
            <button
              type="button"
              onClick={() => setAdding((open) => !open)}
              className={`btn ${adding ? "btn-fill" : "btn-action"}`}
              aria-expanded={adding}
              aria-controls="add-teams"
            >
              {adding ? "Done adding" : "Add teams"}
            </button>
          )
        }
      />

      {rosterError && <CardError message={rosterError} className="mb-4" />}

      {deleteNotice && (
        <p role="status" className="mb-4 font-bold">
          {deleteNotice}
        </p>
      )}

      {(adding || data.teamCount === 0) && (
        <div id="add-teams" className="mb-6">
          <Card className="h-auto *:border-b-0">
            <AddTeamsForm onAdd={handleAddTeams} />
          </Card>
        </div>
      )}
      {data.teamCount > 0 && (
        <div className="flex max-w-xl gap-2.5">
          <label className="field-search min-w-0 flex-1 text-ink">
            <Icon id="search" size={18} className="shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a team"
              aria-label="Find a team by name"
              className="flex-1"
            />
          </label>
          <button
            type="button"
            onClick={toggleSelectMode}
            className="btn btn-fill"
            aria-pressed={selectMode}
          >
            {selectMode ? "Done" : "Select"}
          </button>
        </div>
      )}
      {selectMode && (
        <Card className="mt-4 h-auto">
          <TeamSelectionBar
            count={checkedIds.length}
            shown={filteredRows.length}
            allChecked={allShownChecked}
            onSetAll={setShownChecked}
            onDelete={() => requestDelete(checkedIds)}
          />
        </Card>
      )}

      <div className="mt-9">
        {data.teamCount === 0 ? (
          <Card className="h-auto">
            <CardEmpty message="No teams yet. Type a name above and press Enter, or paste a list." />
          </Card>
        ) : filteredRows.length === 0 ? (
          <p className="font-bold">No team is called “{search}”.</p>
        ) : (
          <>
            <h2 className="mb-6 text-section font-extrabold">Matches won</h2>
            <WinCards
              rows={filteredRows}
              revealId={revealId}
              onOpen={(id) => {
                setOpenId(id);
                setTeamOpen(true);
              }}
              selection={selectMode ? { checked, onToggle: toggleChecked } : undefined}
            />
          </>
        )}
      </div>

      <TeamDialog
        row={openRow}
        open={teamOpen && openRow !== null}
        onOpenChange={setTeamOpen}
        onEdit={() => {
          setTeamOpen(false);
          if (openTeam) handleEditTeam(openTeam);
        }}
        onDelete={() => {
          setTeamOpen(false);
          if (openTeam) requestDelete([openTeam.id]);
        }}
      />

      {/* Edit team modal */}
      <TeamForm
        open={formOpen}
        onOpenChange={setFormOpen}
        team={editingTeam}
        onSubmit={handleFormSubmit}
      />

      {/* One confirm for one team or many */}
      <DeleteTeamsDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setConfirmOpen(false);
        }}
        deleting={pending.deleting}
        kept={pending.kept}
        onConfirm={confirmDelete}
        isDeleting={isDeleting}
      />

      {/* Refused: every team chosen is in a live tournament */}
      <TeamInLiveTournamentDialog
        open={refusalOpen}
        onOpenChange={(open) => {
          if (!open) setRefusalOpen(false);
        }}
        kept={refusal}
      />
    </>
  );
}

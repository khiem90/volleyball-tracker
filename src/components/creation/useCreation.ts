"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import {
  emptySetup,
  enteredTeams,
  firstProblem,
  isEnteringMixedTeam,
  isJoiningTeam,
  setupInput,
  setupProblems,
  tickedTeams,
  type SetupProblems,
  type TournamentSetup,
} from "@/lib/creation";
import type { AddedTeams } from "@/lib/roster";
import type { ListImport } from "@/lib/rsvpImport";
import { messageOf } from "@/lib/utils";
import { useListImport } from "./useListImport";

const NO_PROBLEMS: SetupProblems = {};

/** What the two buttons do: keep the tournament as a draft, or start it now. */
export type CreationAction = "draft" | "start";

/**
 * Everything the creation page needs: the setup as it stands, the problems
 * with it once a create has been tried, the roster to tick from, the
 * import from an RSVP list, and the actions that change the setup or turn
 * it into a tournament and open its console.
 */
export const useCreation = () => {
  const router = useRouter();
  const { roster, isRosterLoading, addTeamsFromText: addToRoster, createTournament } = useApp();
  const [setup, setSetup] = useState<TournamentSetup>(emptySetup);
  const [attempted, setAttempted] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [busy, setBusy] = useState<CreationAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealId, setRevealId] = useState<string | null>(null);

  const problems = useMemo(() => setupProblems(setup, roster), [setup, roster]);
  const ticked = useMemo(() => new Set(setup.teamIds), [setup.teamIds]);
  const entering = useMemo(() => enteredTeams(setup, roster), [setup, roster]);
  const enteredCount = entering.length;
  // The color each mixed team will take, which depends on the ticked teams.
  const mixedColors = useMemo(
    () => entering.filter(isEnteringMixedTeam).map((team) => team.color),
    [entering],
  );

  // Every edit clears the last write's error: the setup it was about is gone.
  const edit = useCallback((update: (current: TournamentSetup) => TournamentSetup) => {
    setError(null);
    setSetup(update);
  }, []);

  const change = useCallback(
    (changes: Partial<TournamentSetup>) => edit((current) => ({ ...current, ...changes })),
    [edit],
  );

  const setImport = useCallback((next: ListImport | null) => change({ import: next }), [change]);
  const tickedInOrder = useMemo(() => tickedTeams(setup, roster), [setup, roster]);
  const listImport = useListImport(setup.import, roster, tickedInOrder, setImport, mixedColors);
  // A list deleted since it was imported would have the save refused.
  const importBlock = listImport.imported?.problem ?? null;

  const toggleTeam = useCallback(
    (teamId: string) =>
      edit((current) => ({
        ...current,
        teamIds: current.teamIds.includes(teamId)
          ? current.teamIds.filter((id) => id !== teamId)
          : [...current.teamIds, teamId],
      })),
    [edit],
  );

  // Ticking every team keeps the ones already ticked in their order, which
  // is the seed order, and adds the rest in roster order.
  const setAllTeams = useCallback(
    (on: boolean) =>
      edit((current) => ({
        ...current,
        teamIds: on
          ? [
              ...current.teamIds,
              ...roster.map((team) => team.id).filter((id) => !current.teamIds.includes(id)),
            ]
          : [],
      })),
    [edit, roster],
  );

  /** Add one team per line to the roster, tick each, and reveal the last. */
  const addTeamsFromText = useCallback(
    (text: string): AddedTeams => {
      const outcome = addToRoster(text);
      if (outcome.added.length > 0) {
        const ids = outcome.added.map((team) => team.id);
        edit((current) => ({ ...current, teamIds: [...current.teamIds, ...ids] }));
        setRevealId(ids[ids.length - 1]);
      }
      return outcome;
    },
    [addToRoster, edit],
  );

  // The tournament's id is known at once, so the console opens straight
  // away; the page for it mounts fresh, which is what clears the busy flag.
  const create = useCallback(
    async (action: CreationAction) => {
      setAttempted(true);
      if (busy || firstProblem(problems) || importBlock) return;
      setBusy(action);
      setError(null);
      try {
        const id = await createTournament(setupInput(setup, roster), {
          start: action === "start",
        });
        router.push(`/competitions/${id}`);
      } catch (error) {
        console.error("Failed to create the tournament:", error);
        setError(messageOf(error, "The tournament could not be created."));
        setBusy(null);
      }
    },
    [busy, problems, importBlock, setup, roster, createTournament, router],
  );

  return {
    isRosterLoading,
    roster,
    setup,
    change,
    ticked,
    enteredCount,
    /** Why the tournament cannot start yet, or null when it can. */
    missing: firstProblem(problems) ?? importBlock,
    /** The teams going in, as the pad draws them. */
    entering: entering.map((team) =>
      isJoiningTeam(team) ? { name: team.newName } : { name: team.name, color: team.color },
    ),
    toggleTeam,
    setAllTeams,
    addTeamsFromText,
    revealId,
    listImport,
    /** Shown once a create has been tried, and kept up to date after. */
    problems: attempted ? problems : NO_PROBLEMS,
    advancedOpen,
    setAdvancedOpen,
    busy,
    error: error ?? (attempted ? importBlock : null),
    create,
  };
};

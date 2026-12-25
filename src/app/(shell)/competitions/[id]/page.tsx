"use client";

import { Suspense, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import {
  CardError,
  Chip,
  DeleteConfirmDialog,
  Icon,
  PageLoadingSpinner,
  MiniCard,
} from "@/components/shared";
import { PageHeader } from "@/components/shell/PageHeader";
import { BracketPanel } from "@/components/console/BracketPanel";
import { ConsoleTabs, panelId, tabId, type ConsoleTab } from "@/components/console/ConsoleTabs";
import { CourtsPanel } from "@/components/console/CourtsPanel";
import { CorrectResultDialog } from "@/components/console/CorrectResultDialog";
import { EndTournamentDialog } from "@/components/console/EndTournamentDialog";
import { SchedulePanel } from "@/components/console/SchedulePanel";
import { SettingsPanel } from "@/components/console/SettingsPanel";
import { StandingsPanel } from "@/components/console/StandingsPanel";
import { StartTournamentDialog } from "@/components/console/StartTournamentDialog";
import { TeamsPanel } from "@/components/console/TeamsPanel";
import { ConfirmDialog } from "@/components/console/ConfirmDialog";
import { MixedTeamDialog } from "@/components/console/MixedTeamDialog";
import { LatestResults } from "@/components/console/LatestResults";
import { NotFound } from "@/components/console/NotFound";
import { useConsole } from "@/components/console/useConsole";
import { courtLabel, courtsWord, latestResults, type ConsoleRole } from "@/lib/console";
import { formatLabel, isBracketFormat, isRotationFormat } from "@/lib/formats";
import { TOURNAMENT_STATUS } from "@/lib/tournamentStatus";
import { cn, plural } from "@/lib/utils";

const ROLE_LABEL: Record<Exclude<ConsoleRole, "owner">, string> = {
  scorer: "Scorer",
  spectator: "Spectator",
};

/** A section of the console. Only the open tab's section shows. */
const Section = ({
  id,
  active,
  children,
}: {
  id: ConsoleTab;
  active: ConsoleTab;
  children: ReactNode;
}) => (
  <section
    id={panelId(id)}
    role="tabpanel"
    aria-labelledby={tabId(id)}
    className={id === active ? "" : "hidden"}
  >
    {children}
  </section>
);

const TournamentConsole = () => {
  const { isGuest } = useAuth();
  const params = useParams();
  const page = useConsole(params.id as string);
  const { startMatch } = useApp();

  if (page.isLoading) {
    return <PageLoadingSpinner />;
  }

  const tournament = page.tournament;
  if (!tournament || !page.courts || !page.standings || !page.bracket) {
    // The tournament leaves the local cache before the delete resolves and
    // the list opens; the spinner covers that moment.
    if (page.isDeleting) return <PageLoadingSpinner />;
    return <NotFound reason={page.notFoundReason ?? "not_found"} isGuest={isGuest} />;
  }

  const status = TOURNAMENT_STATUS[tournament.status];
  const rotation = isRotationFormat(tournament.format);
  const bracket = isBracketFormat(tournament.format);
  const winner = tournament.winnerId ? page.team(tournament.winnerId) : null;
  // The Tournaments tab stays lit here and lists a finished tournament too, so the way back is always there.
  const back = { href: "/competitions", label: "Tournaments" };
  const latest = latestResults(page.schedule);
  // Beside a table there is room for a few more.
  const latestFive = latestResults(page.schedule, 5);
  const notice = page.actionError ?? page.staleNotice;

  return (
    <>
      {/*
        The header: the way back for the owner, the name with its status, the
        facts, and at its foot the tabs. A scorer or spectator
        came in by a link and has no list to go back to.
      */}
      <PageHeader
        back={page.role === "owner" ? back : undefined}
        title={tournament.name}
        status={
          <>
            <Chip tone={status.tone} live={status.live && page.matches.some((match) => match.status === "in_progress")}>
              {status.label}
            </Chip>
            {page.role !== "owner" && <Chip>{ROLE_LABEL[page.role]}</Chip>}
          </>
        }
        lineFromTablet
        line={
          <>
            {formatLabel(tournament.format)}, {plural(tournament.entries.length, "team")}
            {rotation
              ? `, ${tournament.settings.courts} ${courtsWord(tournament, tournament.settings.courts)}`
              : page.matches.length > 0
                ? `, ${plural(page.matches.length, "match", "matches")}`
                : ""}
          </>
        }
        action={
          page.access.canStart ? (
            <button
              type="button"
              onClick={() => page.setStartOpen(true)}
              disabled={page.isStarting}
              className="btn btn-action"
            >
              <Icon id="live" size={18} />
              {page.isStarting ? "Starting..." : "Start tournament"}
            </button>
          ) : undefined
        }
      >
        {winner && (
          <div className="mt-5 flex items-center gap-4 rounded-card bg-mark px-4 py-3.5 text-ink">
            <MiniCard color={winner.color} className="w-14" hidden>
              1st
            </MiniCard>
            <p className="min-w-0 text-section font-extrabold wrap-anywhere">{winner.name} won</p>
          </div>
        )}

        {notice && <CardError message={notice} className="mt-4" />}

        <ConsoleTabs tabs={page.tabs} active={page.tab} onChange={page.setTab} />
      </PageHeader>

      <div>
        <Section id="courts" active={page.tab}>
          <CourtsPanel
            isOpen={page.tab === "courts"}
            tournament={tournament}
            view={page.courts}
            team={page.team}
            access={page.access}
            results={latest}
            onInstantWin={page.instantWin}
            onStart={(match) => startMatch(match.id)}
            controls={{
              swapping: page.swapping,
              onSwap: page.swap,
              onCancelSwap: page.cancelSwap,
              onMove: page.move,
              busy: page.isApplying,
            }}
          />
        </Section>
        <Section
          id={page.standings.kind === "bracket" ? "bracket" : "standings"}
          active={page.tab}
        >
          {page.standings.kind === "bracket" ? (
            <BracketPanel
              tournament={tournament}
              view={page.bracket}
              team={page.team}
              access={page.access}
              onCorrect={page.canCorrectResults ? page.openCorrection : undefined}
            />
          ) : (
            <StandingsPanel
              tournament={tournament}
              view={page.standings}
              results={latestFive}
              team={page.team}
              withdrawn={page.withdrawn}
            />
          )}
        </Section>
        <Section id="schedule" active={page.tab}>
          <SchedulePanel
            tournament={tournament}
            rows={page.schedule}
            team={page.team}
            access={page.access}
            onCorrect={page.canCorrectResults ? page.openCorrection : undefined}
            onInstantWin={page.offersInstantWin ? page.instantWin : undefined}
          />
        </Section>
        <Section id="teams" active={page.tab}>
          <div className={cn("grid grid-cols-1 items-start gap-x-6 gap-y-8", latest.length > 0 && "lg:grid-cols-[minmax(0,1fr)_24rem]")}>
          <TeamsPanel
            rows={page.teamRows}
            team={page.team}
            started={tournament.status !== "draft"}
            canAdd={page.canAddTeams}
            canWithdraw={page.canWithdrawTeams}
            canEditMixed={page.canEditMixedTeams}
            addRefusal={page.addRefusal}
            suggestions={page.suggestions}
            joinedNote={page.joinedNote}
            onAdd={page.addTeam}
            onWithdraw={page.setWithdrawing}
            onRejoin={page.rejoin}
            onEdit={page.openTeamEdit}
            busy={page.isApplying}
          />
            <LatestResults results={latestFive} team={page.team} />
          </div>
        </Section>
        <Section id="settings" active={page.tab}>
          <SettingsPanel
            tournament={tournament}
            access={page.access}
            onRename={page.rename}
            onChangeCourts={page.changeCourts}
            canAddCourt={page.canAddCourt}
            canRemoveCourt={page.canRemoveCourt}
            isApplying={page.isApplying}
            links={page.links}
            onToggleSpectator={page.toggleSpectatorLink}
            onRegenerate={() => page.setRegenerateOpen(true)}
            onCreateScorerLink={page.regenerate}
            onDuplicate={page.duplicate}
            isDuplicating={page.isDuplicating}
            onEnd={() => page.setEndOpen(true)}
            onDelete={() => page.setDeleteOpen(true)}
          />
        </Section>
      </div>

      <StartTournamentDialog
        open={page.startOpen}
        onOpenChange={(open) => {
          if (!open && !page.isStarting) page.setStartOpen(false);
        }}
        tournament={tournament}
        teams={page.teams}
        isStarting={page.isStarting}
        onStart={page.start}
      />

      <EndTournamentDialog
        open={page.endOpen}
        onOpenChange={(open) => {
          if (!open && !page.isEnding) page.setEndOpen(false);
        }}
        isEnding={page.isEnding}
        onEnd={page.end}
      />

      <DeleteConfirmDialog
        open={page.deleteOpen}
        onOpenChange={(open) => {
          if (!open && !page.isDeleting) page.setDeleteOpen(false);
        }}
        title="Delete the tournament?"
        description={page.deleteDescription}
        isDeleting={page.isDeleting}
        onConfirm={page.remove}
      />

      <ConfirmDialog
        open={page.regenerateOpen}
        onOpenChange={page.setRegenerateOpen}
        icon="swap"
        tone="plain"
        title="Regenerate the scorer link?"
        description="Every phone on the current link is locked out the next time it saves a result. Share the new link with the helpers who should keep scoring."
        confirmLabel="Regenerate"
        busyLabel="Regenerating..."
        isBusy={false}
        onConfirm={page.regenerate}
      />

      <ConfirmDialog
        open={page.decidingTap !== null}
        onOpenChange={(open) => {
          if (!open) page.cancelDecidingTap();
        }}
        icon="trophy"
        tone="plain"
        title="This is the last match"
        description={`Recording ${
          page.decidingTap ? page.team(page.decidingTap.winnerId).name : "this team"
        } as the winner completes the tournament. Nothing in it can be changed after that.`}
        // A long name is cut short and the word "won" stays.
        confirmLabel={
          <span className="flex min-w-0 gap-1">
            <span className="truncate">
              {page.decidingTap ? page.team(page.decidingTap.winnerId).name : "Team"}
            </span>{" "}
            <span className="shrink-0">won</span>
          </span>
        }
        busyLabel="Recording..."
        isBusy={false}
        onConfirm={page.confirmDecidingTap}
      />

      <ConfirmDialog
        open={page.withdrawing !== null}
        onOpenChange={(open) => {
          if (!open && !page.isApplying) page.setWithdrawing(null);
        }}
        icon="remove-user"
        title={`Withdraw ${page.withdrawing?.name ?? "the team"}?`}
        description={
          rotation
            ? "It leaves the queue or its court, and a match it is in is abandoned. The team it was playing stays on. Its played results stay, and it can rejoin later from Teams."
            : bracket
              ? "Its next match is forfeited and the other team goes through. Its played results stay. It cannot come back into the bracket."
              : "Its matches still to play are forfeited: each counts as a win for the other team, with no points either way. Its played results stay, and it can rejoin later from Teams."
        }
        confirmLabel="Withdraw"
        busyLabel="Withdrawing..."
        isBusy={page.isApplying && page.withdrawing !== null}
        onConfirm={page.withdraw}
      />

      <MixedTeamDialog
        team={page.editingTeam}
        mixedTeams={page.mixedTeams}
        busy={page.isEditingTeam}
        error={page.editingTeam ? page.actionError : null}
        onEdit={page.editTeam}
        onClose={page.closeTeamEdit}
      />

      <CorrectResultDialog
        match={page.correcting}
        team={page.team}
        bracket={bracket}
        isBusy={page.isApplying && page.correcting !== null}
        error={page.correcting ? page.actionError : null}
        onClose={page.closeCorrection}
        onSave={page.saveCorrection}
      />

      <ConfirmDialog
        open={page.courtsToClose !== null}
        onOpenChange={(open) => {
          if (!open && !page.isApplying) page.setCourtsToClose(null);
        }}
        icon="court"
        tone="plain"
        title={`Close ${
          page.courtsToClose ? courtLabel(tournament, page.courtsToClose.inPlay) : "the court"
        }?`}
        description={`Its match is in play. Closing the ${courtsWord(tournament, 1)} abandons that match, and both teams go to the front of the queue.`}
        confirmLabel="Close it"
        busyLabel="Closing..."
        isBusy={page.isApplying && page.courtsToClose !== null}
        onConfirm={page.confirmCloseCourts}
      />
    </>
  );
};

// useSearchParams, which reads the scorer key, needs a Suspense boundary.
export default function TournamentConsolePage() {
  return (
    <Suspense fallback={<PageLoadingSpinner />}>
      <TournamentConsole />
    </Suspense>
  );
}

"use client";

import { MiniCard } from "@/components/shared/MiniCard";
import { cn } from "@/lib/utils";
import { Suspense } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Card, CardError, Icon, PageLoadingSpinner } from "@/components/shared";
import { TournamentPad } from "@/components/shared/TournamentPad";
import { PageHeader } from "@/components/shell/PageHeader";
import { setupPad } from "@/lib/pads";
import { AdvancedSettings } from "@/components/creation/AdvancedSettings";
import { FormatPicker } from "@/components/creation/FormatPicker";
import { TeamChecklist } from "@/components/creation/TeamChecklist";
import { useCreation } from "@/components/creation/useCreation";
import { problemsInOrder } from "@/lib/creation";

/**
 * Creating a tournament on one page: format, name, the teams, advanced
 * settings behind a disclosure, and "Save as draft" beside "Create and
 * start". Both open the console. The teams are the roster as a checklist
 * with inline add, and those imported from an RSVP list. Create tournament
 * on a list's page opens this page with that list chosen.
 */
function NewTournamentContent() {
  const { isLoading, isAuthenticated } = useRequireAuth();
  const page = useCreation();

  if (isLoading || !isAuthenticated || page.isRosterLoading) {
    return <PageLoadingSpinner />;
  }

  const { setup, problems } = page;
  const summary = problemsInOrder(problems).join(" ");
  const alert = page.error ?? (summary || null);

  const pad = setupPad(setup, page.entering);

  return (
    <>
      <PageHeader
        back={{ href: "/competitions", label: "Tournaments" }}
        title="New tournament"
        line="Name it, pick a format, tick the teams or import them from an RSVP list, then start it now or keep it as a draft."
      />

      {/* What it is on the left, who plays on the right, and one column in that order on a phone. */}
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-8">
        <Card title="Name">
          <div className="flex flex-col gap-1.5 p-4">
            <label htmlFor="tournament-name" className="text-caption font-medium text-ink-soft">
              What to call it
            </label>
            <span className={`field ${problems.name ? "border-danger" : ""}`}>
              <input
                id="tournament-name"
                type="text"
                value={setup.name}
                onChange={(event) => page.change({ name: event.target.value })}
                placeholder="Tuesday night"
                maxLength={80}
                autoComplete="off"
                enterKeyHint="done"
                aria-invalid={problems.name ? true : undefined}
                aria-describedby={problems.name ? "name-problem" : undefined}
              />
            </span>
            {problems.name && (
              <p id="name-problem" role="alert" className="text-caption font-medium text-danger">
                {problems.name}
              </p>
            )}
          </div>
        </Card>

        <Card title="Format">
          <FormatPicker
            value={setup.format}
            onChange={(format) => page.change({ format })}
            problem={problems.format}
          />
        </Card>

        <AdvancedSettings
          setup={setup}
          open={page.advancedOpen}
          onToggle={() => page.setAdvancedOpen((open) => !open)}
          onChange={page.change}
        />

        </div>

        <div className="flex min-w-0 flex-col gap-8">
        <TeamChecklist
          roster={page.roster}
          ticked={page.ticked}
          enteredCount={page.enteredCount}
          onToggle={page.toggleTeam}
          onSetAll={page.setAllTeams}
          onAdd={page.addTeamsFromText}
          revealId={page.revealId}
          problem={problems.teams}
          listImport={page.listImport}
          importProblem={problems.imported}
        />

        <div aria-hidden="true" className="max-lg:hidden">
          <TournamentPad pad={pad} preview />
        </div>

        {/* The two ways to finish sit on a card, with what is still missing said above them. */}
        <div className="card gap-3 p-4">
          {alert ? (
            <CardError message={alert} className="" />
          ) : (
            <p className="flex items-center gap-3.5 pt-1.5 font-semibold">
              <MiniCard className="w-14 text-[2.75rem]">{page.enteredCount}</MiniCard>
              <span className="min-w-0">
                {page.enteredCount === 1 ? "team" : "teams"} in
                {page.missing && (
                  <span className="block text-caption font-medium text-ink-soft">{page.missing}</span>
                )}
              </span>
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => page.create("draft")}
              disabled={page.busy !== null}
              className="btn btn-fill sm:flex-1"
            >
              <Icon id="save" size={16} />
              {page.busy === "draft" ? "Saving..." : "Save as draft"}
            </button>
            <button
              type="button"
              onClick={() => page.create("start")}
              disabled={page.busy !== null || page.missing !== null}
              className={cn("btn sm:flex-1", setup.format && "max-lg:hidden", !page.missing ? "btn-action" : "btn-fill")}
            >
              <Icon id="live" size={18} />
              {page.busy === "start" ? "Starting..." : "Create and start"}
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* The list of teams is long on a phone, so once a format is picked what is set up and the way to start stay in reach. */}
      {setup.format && (
      <>
      <div className="h-20 lg:hidden" />
      <div className="fixed inset-x-0 bottom-[calc(var(--tab-bar-space)+env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-3 bg-surface px-4 py-2.5 text-ink [--focus:var(--ink)] lg:hidden">
        <p className="min-w-0 leading-tight">
          <span className="block truncate font-bold">{pad.now}</span>
          <span className="block truncate text-caption text-ink-soft">{pad.facts}</span>
        </p>
        <button
          type="button"
          onClick={() => page.create("start")}
          disabled={page.busy !== null || page.missing !== null}
          className={cn("btn shrink-0", !page.missing ? "btn-action" : "btn-fill")}
        >
          {page.busy === "start" ? "Starting..." : "Create and start"}
        </button>
      </div>
      </>
      )}
    </>
  );
}

// useSearchParams, which reads the list to import, needs a Suspense boundary.
export default function NewTournamentPage() {
  return (
    <Suspense fallback={<PageLoadingSpinner />}>
      <NewTournamentContent />
    </Suspense>
  );
}

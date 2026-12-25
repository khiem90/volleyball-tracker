"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  CARD_ROW,
  Card,
  CardEmpty,
  CardError,
  Icon,
  PageLoadingSpinner,
  TeamMark,
  TournamentPad,
} from "@/components/shared";
import { PageHeader } from "@/components/shell/PageHeader";
import {
  filterLedger,
  ledgerCsv,
  ledgerDays,
  ledgerFileName,
  ledgerFilterOptions,
  ledgerRows,
  playedIn,
  type FilterOption,
  type LedgerFilters,
  type LedgerRow,
} from "@/lib/history";
import { shelves, type Pad } from "@/lib/pads";
import { csvFile, saveFile } from "@/lib/saveFile";
import { matchLine, type ScoreSide } from "@/lib/scoreLine";
import { plural } from "@/lib/utils";
import { LABEL } from "@/components/shared/classes";

/** How many finished tournaments show before Show all, so the results are never far down a phone. */
const PADS_SHOWN = 2;
/** How many results show before Show more, and how many more each tap adds. */
const LEDGER_PAGE = 25;

const NO_FILTERS: LedgerFilters = { tournamentId: "", teamId: "", query: "" };

/** "7:42 PM": the ledger's day heading already gives the date. */
const timeLabel = (ts: number | undefined) =>
  ts ? new Date(ts).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "";

/** The foot of a list that has more rows than it shows. */
const ShowMore = ({ hidden, onClick }: { hidden: number; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className={`card-link w-full justify-center border-t border-line ${CARD_ROW}`}
  >
    Show more ({hidden} left)
    <Icon id="chevron-down" size={14} />
  </button>
);

/* ----------------------------- Finished tournaments ---------------------------- */

/** The finished tournaments as pads, the last one first, each with its winner's card. */
const FinishedPads = ({ pads }: { pads: Pad[] }) => {
  const [all, setAll] = useState(false);
  const shown = all ? pads : pads.slice(0, PADS_SHOWN);
  return (
    <section aria-label="Finished tournaments">
      <h2 className="text-section font-extrabold">Finished tournaments</h2>
      {pads.length === 0 ? (
        <p className="mt-2 text-on-ground-soft">None yet. A tournament lands here when it ends.</p>
      ) : (
        <ul className="mt-5 grid gap-x-6 gap-y-8 md:grid-cols-2 lg:grid-cols-1">
          {shown.map((pad) => (
            <li key={pad.id}>
              <TournamentPad pad={pad} />
            </li>
          ))}
        </ul>
      )}
      {pads.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="btn btn-fill mt-7 w-full">
          Show all {pads.length}
        </button>
      )}
    </section>
  );
};

/* --------------------------------- Ledger --------------------------------- */

const FilterSelect = ({
  label,
  all,
  options,
  value,
  onChange,
}: {
  label: string;
  all: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}) => (
  <label className="flex min-w-0 flex-col gap-1">
    <span className={LABEL}>{label}</span>
    <span className="relative">
      <select className="field-select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      <Icon
        id="chevron-down"
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft"
      />
    </span>
  </label>
);

/**
 * One result, as a line a team with the score at its end, and beside them
 * where it was played and when. It is half as tall as a score line with its
 * cards, since this list is the long one.
 */
const LedgerRowView = ({ row }: { row: LedgerRow }) => {
  const { homeScore, awayScore, winner, decidedBy } = matchLine(row.match);
  const side = (which: ScoreSide) => {
    const team = row[which];
    const points = which === "home" ? homeScore : awayScore;
    const won = winner === which;
    const text =
      points ?? (decidedBy === "tap" ? (won ? "W" : "L") : decidedBy === "forfeit" ? (won ? "W" : "F") : "");
    return (
      <span className="flex items-center gap-2.5">
        <TeamMark name={team.name} color={team.color} size={26} />
        <span className={`min-w-0 flex-1 truncate ${won ? "font-extrabold" : "text-ink-soft"}`}>
          {team.name}
        </span>
        <span
          className={`w-10 shrink-0 rounded-chip text-center font-numeral text-section font-black leading-[1.625rem] tabular-nums ${
            won ? "bg-mark" : "text-ink-soft"
          }`}
        >
          {text}
        </span>
      </span>
    );
  };
  const body = (
    <>
      <span className="flex min-w-0 flex-col gap-1.5">
        {side("home")}
        {side("away")}
      </span>
      <span className="min-w-0 text-caption leading-snug text-ink-soft">
        <span className="line-clamp-2 font-semibold wrap-anywhere">{playedIn(row)}</span>
        {timeLabel(row.match.completedAt)}
      </span>
    </>
  );
  const look = "grid grid-cols-[minmax(0,1fr)_7.75rem] items-center gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_12rem]";
  return row.href ? (
    <Link href={row.href} className={`${look} transition-colors hover:bg-fill focus-visible:-outline-offset-2`}>
      {body}
    </Link>
  ) : (
    <div className={look}>{body}</div>
  );
};

const LedgerCard = ({ rows, error }: { rows: LedgerRow[]; error: string | null }) => {
  const [filters, setFilters] = useState<LedgerFilters>(NO_FILTERS);
  const [shown, setShown] = useState(LEDGER_PAGE);
  const options = useMemo(() => ledgerFilterOptions(rows), [rows]);
  const filtered = useMemo(() => filterLedger(rows, filters), [rows, filters]);
  const days = useMemo(() => ledgerDays(filtered.slice(0, shown)), [filtered, shown]);
  const filtering = filters.tournamentId !== "" || filters.teamId !== "" || filters.query !== "";

  // A new filter starts the list from the top again.
  const filter = (changes: Partial<LedgerFilters>) => {
    setFilters({ ...filters, ...changes });
    setShown(LEDGER_PAGE);
  };
  const clear = () => {
    setFilters(NO_FILTERS);
    setShown(LEDGER_PAGE);
  };

  // Straight from the tap: the share sheet an iPhone home screen app uses needs one.
  const exportCsv = () => {
    saveFile(csvFile(ledgerFileName(Date.now()), ledgerCsv(filtered))).catch((cause) =>
      console.error("Failed to save the ledger", cause),
    );
  };

  return (
    <Card
      title="Every result"
      meta={
        rows.length > 0
          ? filtering
            ? `${filtered.length} of ${rows.length}`
            : plural(rows.length, "result")
          : undefined
      }
    >
      {error ? (
        <CardError message={error} />
      ) : rows.length === 0 ? (
        <CardEmpty
          message="No results yet. Every completed match from your tournaments and quick matches is listed here."
          action={
            <Link href="/quick-match" className="btn btn-fill">
              Start a quick match
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 border-b border-line p-4">
            <FilterSelect
              label="Tournament"
              all="All"
              options={options.tournaments}
              value={filters.tournamentId}
              onChange={(tournamentId) => filter({ tournamentId })}
            />
            <FilterSelect
              label="Team"
              all="All"
              options={options.teams}
              value={filters.teamId}
              onChange={(teamId) => filter({ teamId })}
            />
            <label className="flex min-w-0 flex-col gap-1 max-sm:col-span-2">
              <span className={LABEL}>Search</span>
              <span className="field">
                <input
                  type="search"
                  placeholder="Team, tournament, or month"
                  value={filters.query}
                  onChange={(e) => filter({ query: e.target.value })}
                />
                <Icon id="search" size={16} className="shrink-0 text-ink-soft" />
              </span>
            </label>
            <div className="flex flex-wrap items-end gap-2 max-sm:col-span-2">
              <button
                type="button"
                onClick={exportCsv}
                disabled={filtered.length === 0}
                className="btn btn-fill flex-1 sm:flex-none"
              >
                <Icon id="export" size={14} />
                Export CSV
              </button>
              {filtering && (
                <button type="button" onClick={clear} className="btn btn-fill flex-1 sm:flex-none">
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <CardEmpty message="No results match these filters." />
          ) : (
            <>
              <ul>
                {days.map((day) => (
                  <li key={day.label}>
                    {/* The day's bar is grey, so each day reads as its own block of rows. */}
                    <div className="flex items-baseline justify-between gap-3 bg-fill px-4 py-2">
                      <h3 className="min-w-0 font-extrabold">{day.label}</h3>
                      <p className="shrink-0 text-caption text-ink-soft">
                        {plural(day.rows.length, "match", "matches")}
                      </p>
                    </div>
                    <ul className="divide-y divide-line">
                      {day.rows.map((row) => (
                        <li key={row.match.id}>
                          <LedgerRowView row={row} />
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
              {filtered.length > shown && (
                <ShowMore
                  hidden={filtered.length - shown}
                  onClick={() => setShown(shown + LEDGER_PAGE)}
                />
              )}
            </>
          )}
        </>
      )}
    </Card>
  );
};

/* ---------------------------------- Page ---------------------------------- */

/**
 * History: the finished tournaments as pads, and the list of every result,
 * quick matches included, all from the one account-wide match query. A
 * finished tournament opens its console read-only, and a result opens the
 * match. The ledger filters by tournament, team, and search, and
 * exports what the filters show as CSV.
 */
export default function HistoryPage() {
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth();
  const { roster, tournaments, matches, isRosterLoading, isTournamentsLoading, tournamentsError } =
    useApp();

  const finished = useMemo(
    () => shelves(tournaments, matches, roster).completed,
    [tournaments, matches, roster],
  );
  const rows = useMemo(
    () => ledgerRows(tournaments, matches, roster),
    [tournaments, matches, roster],
  );

  if (authLoading || !isAuthenticated || isRosterLoading || isTournamentsLoading) {
    return <PageLoadingSpinner />;
  }

  return (
    <>
      <PageHeader
        title="History"
        line={`${plural(finished.length, "finished tournament")}, ${plural(rows.length, "result")}`}
      />

      {/* Start-aligned so each card is as tall as its rows, not its column. */}
      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-9 lg:grid-cols-12">
        <div className="min-w-0 lg:order-last lg:col-span-4">
          <FinishedPads pads={finished} />
        </div>
        <div className="min-w-0 lg:col-span-8">
          <LedgerCard rows={rows} error={tournamentsError} />
        </div>
      </div>
    </>
  );
}

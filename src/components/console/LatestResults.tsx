import { Card } from "@/components/shared/Card";
import type { ScheduleRow } from "@/lib/console";
import { MatchRow } from "./MatchRow";
import type { TeamLookup } from "./teamRefs";

/** The tournament's latest results as a card, beside its courts and its standings. Nothing until one is in. */
export const LatestResults = ({
  results,
  team,
  className = "h-auto",
}: {
  results: ScheduleRow[];
  team: TeamLookup;
  className?: string;
}) =>
  results.length === 0 ? null : (
    <Card title="Latest results" className={className}>
      <div className="divide-y divide-line">
        {results.map(({ match, label }) => (
          <MatchRow key={match.id} match={match} team={team} label={label} />
        ))}
      </div>
    </Card>
  );

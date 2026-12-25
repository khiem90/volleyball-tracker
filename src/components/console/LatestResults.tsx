import { Card } from "@/components/shared/Card";
import { ResultRow } from "@/components/shared/ResultRow";
import type { ScheduleRow } from "@/lib/console";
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
          <ResultRow
            key={match.id}
            match={match}
            home={team(match.homeTeamId)}
            away={team(match.awayTeamId)}
            narrow
          >
            <span className="font-semibold">{label}</span>
            {match.forfeitedBy && <span className="block">Forfeit</span>}
          </ResultRow>
        ))}
      </div>
    </Card>
  );

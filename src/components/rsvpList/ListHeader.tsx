"use client";

import { useState } from "react";
import { DateTile, MiniCard, NoDateTile } from "@/components/shared";
import { PageHeader } from "@/components/shell/PageHeader";
import { deviceZone, type TimeLabel } from "@/lib/rsvp";
import { cn } from "@/lib/utils";
import type { RsvpList } from "@/types/game";
import type { ListRsvpView } from "./useListRsvpView";

/** The capacity as a row of pips, one a spot, filled for each one taken. Past forty it would be a blur, so it is left out. */
export const Pips = ({
  taken,
  capacity,
  onCard = false,
}: {
  taken: number;
  capacity: number;
  /** On a white card the filled ones are teal. */
  onCard?: boolean;
}) =>
  capacity > 40 ? null : (
    <span aria-hidden="true" className="flex flex-wrap gap-1">
      {Array.from({ length: capacity }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-5 w-3.5 rounded-chip",
            i < taken ? (onCard ? "bg-action" : "bg-surface") : onCard ? "bg-line" : "bg-ground-deep",
          )}
        />
      ))}
    </span>
  );

/**
 * What a list's page opens with: the list's name, a date tile with the
 * scheduled time beside it, and how many are in out of the capacity, in
 * people or in teams, over a pip a spot. The counts wait for the RSVPs.
 *
 * The way back is the RSVP tab, which lists the ones an account runs and
 * the ones it is on.
 */
export const ListHeader = ({
  list,
  when,
  view,
}: {
  list: RsvpList;
  /** The scheduled time on this phone's clock. Null while the list has none. */
  when: TimeLabel | null;
  view: ListRsvpView;
}) => {
  const [zone] = useState(deviceZone);
  const { split, wording } = view;
  const at = list.scheduledAt ?? null;
  // Who is in, then what is left: the open spots, or the line once there are none.
  const counts: [string, number][] = split
    ? [
        ["in", split.confirmed.length],
        split.waitlisted.length > 0
          ? ["waiting", split.waitlisted.length]
          : ["open", Math.max(0, list.capacity - split.confirmed.length)],
      ]
    : [];

  return (
    <PageHeader
      back={{ href: "/rsvp", label: "RSVP lists" }}
      title={list.name}
    >
      <div className="mt-4 flex flex-wrap items-center gap-x-10 gap-y-5">
        <div className="flex min-w-0 items-center gap-3.5">
          {at === null ? <NoDateTile /> : <DateTile at={at} zone={zone} />}
          {when ? (
            <p className="flex min-w-0 flex-col gap-0.5">
              <span className="text-title font-bold">{when.viewer}</span>
              {when.owner && (
                <span className="text-caption text-on-ground-soft">{when.owner} where it was set</span>
              )}
            </p>
          ) : (
            <p className="text-on-ground-soft">No scheduled time yet.</p>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <p className="sr-only">
            {split
              ? `${split.confirmed.length} in, room for ${wording.count(list.capacity)}, ${split.waitlisted.length} waiting`
              : `Room for ${wording.count(list.capacity)}`}
          </p>
          <div aria-hidden="true" className="flex gap-5">
            {counts.map(([label, count]) => (
              <div key={label} className="flex items-center gap-2.5">
                <MiniCard className="w-15 text-[3rem]">{count}</MiniCard>
                <span className="text-title font-bold">{label}</span>
              </div>
            ))}
          </div>
          <Pips taken={split?.confirmed.length ?? 0} capacity={list.capacity} />
        </div>
      </div>
    </PageHeader>
  );
};

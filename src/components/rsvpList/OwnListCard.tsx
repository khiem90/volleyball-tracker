"use client";

import Link from "next/link";
import { useSubscription } from "@/context/useSubscription";
import { Chip, DateTile, NoDateTile } from "@/components/shared";
import { splitRsvps, timeLabel } from "@/lib/rsvp";
import { TAKES_LABEL } from "@/lib/rsvpList";
import { subscribeToListRsvps } from "@/lib/rsvpListData";
import type { Rsvp, RsvpList } from "@/types/game";
import { Pips } from "./ListHeader";

/** The names shown before the rest are counted. */
const NAMES = 8;

/**
 * One of the account's own lists as a card that opens it: a date tile, its
 * name and when it is, how many are in over a pip a spot, the first names
 * in line, and whether its link is on. It reads the list's RSVPs, so the
 * card fills up as people answer.
 */
export const OwnListCard = ({ list, zone, uid }: { list: RsvpList; zone: string; uid: string }) => {
  const { value: rsvps } = useSubscription<Rsvp[]>(`${list.id}/${uid}`, (db, onChange, onError) =>
    subscribeToListRsvps(db, list.id, onChange, onError),
  );
  const split = rsvps ? splitRsvps(rsvps, list.capacity) : null;
  const when =
    list.scheduledAt === undefined
      ? "No scheduled time yet"
      : timeLabel(list.scheduledAt, list.scheduledZone, zone).viewer;

  return (
    <Link
      href={`/rsvp/${list.id}`}
      className="card h-full gap-4 p-4 transition-transform motion-safe:hover:-translate-y-0.5"
    >
      <span className="flex items-start gap-4">
        {list.scheduledAt === undefined ? <NoDateTile /> : <DateTile at={list.scheduledAt} zone={zone} />}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-section font-extrabold leading-snug wrap-anywhere">{list.name}</span>
          <span className="font-semibold">{when}</span>
        </span>
      </span>
      <span className="flex flex-col gap-2">
        <span className="text-title font-bold tabular-nums">
          {split ? `${split.confirmed.length} in, room for ${list.capacity}` : `Room for ${list.capacity}`}
          {split && split.waitlisted.length > 0 && (
            <span className="font-medium text-ink-soft">, {split.waitlisted.length} waiting</span>
          )}
        </span>
        <Pips taken={split?.confirmed.length ?? 0} capacity={list.capacity} onCard />
      </span>
      {split && split.confirmed.length > 0 && (
        <span className="hidden grid-cols-2 gap-x-4 gap-y-1 border-t border-line pt-3 sm:grid">
          {split.confirmed.slice(0, NAMES).map((rsvp) => (
            <span key={rsvp.id} className="flex min-w-0 items-baseline gap-2">
              <span className="w-5 shrink-0 text-right font-numeral text-title font-extrabold">{rsvp.position}</span>
              <span className="truncate">{rsvp.name}</span>
            </span>
          ))}
        </span>
      )}
      <span className="mt-auto flex items-center justify-between gap-3">
        <span className="text-caption text-ink-soft">
          {split && split.confirmed.length === 0 ? "Nobody has answered yet" : TAKES_LABEL[list.takes]}
          {split && split.confirmed.length > NAMES && (
            <span className="max-sm:hidden">, {split.confirmed.length - NAMES} more in</span>
          )}
        </span>
        <Chip tone={list.enabled ? "action" : "fill"}>Link {list.enabled ? "on" : "off"}</Chip>
      </span>
    </Link>
  );
};

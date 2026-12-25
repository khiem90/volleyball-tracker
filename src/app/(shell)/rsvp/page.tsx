"use client";

import Link from "next/link";
import { useListsPage } from "@/components/rsvpList/useListsPage";
import {
  Card,
  CardEmpty,
  CardError,
  Chip,
  DateTile,
  NoDateTile,
  PageLoadingSpinner,
} from "@/components/shared";
import { AccountListsCard } from "@/components/rsvpList/AccountListsCard";
import { PageHeader } from "@/components/shell/PageHeader";
import { timeLabel } from "@/lib/rsvp";
import { TAKES_LABEL } from "@/lib/rsvpList";
import { cn } from "@/lib/utils";
import type { RsvpList } from "@/types/game";

/**
 * One list as a card that opens it: a date tile, its name, when it is, what
 * it takes and how many, and whether its link is on.
 */
const ListCard = ({ list, zone }: { list: RsvpList; zone: string }) => {
  const when =
    list.scheduledAt === undefined
      ? "No scheduled time yet"
      : timeLabel(list.scheduledAt, list.scheduledZone, zone).viewer;

  return (
    <Link
      href={`/rsvp/${list.id}`}
      className="card flex-row items-start gap-4 p-4 transition-transform motion-safe:hover:-translate-y-0.5"
    >
      {list.scheduledAt === undefined ? (
        <NoDateTile />
      ) : (
        <DateTile at={list.scheduledAt} zone={zone} />
      )}
      <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <span className="text-section font-extrabold leading-snug wrap-anywhere">{list.name}</span>
        <span className="font-semibold">{when}</span>
        <span className="text-caption text-ink-soft">
          {TAKES_LABEL[list.takes]}, room for {list.capacity}
        </span>
        <Chip tone={list.enabled ? "action" : "fill"} className="mt-2.5">
          Link {list.enabled ? "on" : "off"}
        </Chip>
      </span>
    </Link>
  );
};

const Lists = ({ title, lists, zone }: { title: string; lists: RsvpList[]; zone: string }) => (
  <section aria-label={title}>
    <h2 className="text-section font-extrabold">{title}</h2>
    <ul className="mt-4 grid gap-x-6 gap-y-8 sm:grid-cols-2">
      {lists.map((list) => (
        <li key={list.id}>
          <ListCard list={list} zone={zone} />
        </li>
      ))}
    </ul>
  </section>
);

/**
 * The RSVP tab: the account's own RSVP lists, the upcoming ones first by
 * scheduled time and then the ones that are over, with a button to create
 * a new one. Each row opens the list's page, which is also its RSVP link.
 */
export default function RsvpListsPage() {
  const page = useListsPage();

  if (page.isLoading) return <PageLoadingSpinner />;

  const { lists } = page;
  const isEmpty = lists !== null && lists.upcoming.length === 0 && lists.over.length === 0;

  return (
    <>
      <PageHeader
        title="Who can play?"
        line="Send a list, see who is in, then make the teams."
        action={
          <Link href="/rsvp/new" className="btn btn-action">
            New list
          </Link>
        }
      />

      {/* The lists this account runs, and beside them the ones it has answered. */}
      <div
        className={cn(
          "grid items-start gap-x-8 gap-y-10",
          page.answered.length > 0 && "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
        )}
      >
      <div className="grid gap-10">
        {page.hasError || lists === null ? (
          <Card title="Upcoming">
            <CardError message="Your lists could not be loaded. Check your connection and reload." />
          </Card>
        ) : isEmpty ? (
          <Card title="Upcoming">
            <CardEmpty
              message="You have no RSVP lists yet. Create one, turn its link on, and share it."
              actionLabel="New list"
              href="/rsvp/new"
            />
          </Card>
        ) : (
          <>
            {lists.upcoming.length > 0 && (
              <Lists title="Upcoming" lists={lists.upcoming} zone={page.zone} />
            )}
            {lists.over.length > 0 && <Lists title="Over" lists={lists.over} zone={page.zone} />}
          </>
        )}
      </div>
      {page.answered.length > 0 && <AccountListsCard title="Lists you’re on" lists={page.answered} />}
      </div>
    </>
  );
}

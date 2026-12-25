"use client";

import { useState } from "react";
import Link from "next/link";
import { CARD_ROW, Card, Chip, DateTile, Icon, NoDateTile } from "@/components/shared";
import { deviceZone, timeLabel } from "@/lib/rsvp";
import { listWording, type HomeListRow } from "@/lib/rsvpList";

/**
 * The lists the account is on, soonest first, each opening the list's page:
 * what it is to, when, and where the account stands. Home and the RSVP tab
 * both show it.
 */
export const AccountListsCard = ({ title, lists }: { title: string; lists: HomeListRow[] }) => {
  const [zone] = useState(deviceZone);

  return (
    <Card title={title} className="h-auto">
      <ul className="divide-y divide-line">
        {lists.map(({ list, standing, unread, href }) => (
          <li key={list.id}>
            <Link href={href} className={`flex items-center gap-3.5 ${CARD_ROW}`}>
              {list.scheduledAt === undefined ? (
                <NoDateTile />
              ) : (
                <DateTile at={list.scheduledAt} zone={zone} />
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-title font-bold leading-snug wrap-anywhere">{list.name}</span>
                {list.scheduledAt !== undefined && (
                  <span className="text-caption text-ink-soft">
                    {timeLabel(list.scheduledAt, list.scheduledZone, zone).viewer}
                  </span>
                )}
                {unread && (
                  <span className="flex items-center gap-1.5 text-caption font-bold text-action">
                    <Icon id="bell" size={14} />
                    New notice
                  </span>
                )}
              </span>
              {/* The account being in or waiting, or on a by-team list its team. */}
              <Chip tone={standing.kind === "confirmed" ? "action" : "fill"}>
                {listWording(list.takes).homeStanding(standing)}
              </Chip>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
};

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { getUserFormations } from "@/lib/volleyball/userFormations";
import type { UserFormation } from "@/lib/volleyball/types";
import { signInHref } from "@/lib/shell";
import { CARD_ROW, Card, CardEmpty, Chip, Icon } from "@/components/shared";
import { PageHeader } from "@/components/shell/PageHeader";
import { CourtReference } from "@/components/volleyball/CourtReference";

const TOOLS = [
  {
    icon: "court",
    title: "Rotation designer",
    description: "Move players around the six 5-1 rotations and check the overlap rules.",
    href: "/tools/volleyball-rotations",
  },
  {
    icon: "save",
    title: "My formations",
    description: "Open, share and tidy the formations you saved.",
    href: "/tools/volleyball-rotations/my-formations",
  },
  {
    icon: "quick",
    title: "Quick match",
    description: "Score one match between any two teams.",
    href: "/quick-match",
  },
  {
    icon: "bracket",
    title: "New tournament",
    description: "Set up a bracket, a round robin or a rotation night.",
    href: "/competitions/new",
  },
];

/* A row that opens something: its words on the left and one thing on the right. */
const ROW = `flex items-center gap-3 ${CARD_ROW}`;
const ROW_TEXT = "flex min-w-0 flex-1 flex-col gap-0.5";
/* A long name wraps, mid-word if it must, so it never pushes the right side out of the row. */
const ROW_NAME = "text-title font-bold leading-snug wrap-anywhere";
const ROW_FACTS = "text-caption text-ink-soft";

export default function ToolsPage() {
  const { user, isGuest } = useAuth();
  const [formations, setFormations] = useState<UserFormation[]>([]);
  const [formationsState, setFormationsState] = useState<"loading" | "ready" | "error">(
    "loading"
  );

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getUserFormations(user.uid)
      .then((result) => {
        if (!cancelled) {
          setFormations(result);
          setFormationsState("ready");
        }
      })
      .catch(() => {
        if (!cancelled) setFormationsState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <>
      <PageHeader
        title="Tools"
        line="Rotation charts, saved formations, and shortcuts to a new match or tournament."
      />

      {/* Start-aligned so each card is as tall as its rows, not its column. */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-7">
          {/* Tool launcher */}
          <Card>
            <ul className="divide-y divide-line">
              {TOOLS.map((tool) => (
                <li key={tool.title}>
                  <Link href={tool.href} className={ROW}>
                    <span className="grid size-11 shrink-0 place-items-center rounded-tile border-2 border-ink">
                      <Icon id={tool.icon} size={20} />
                    </span>
                    <span className={ROW_TEXT}>
                      <span className={ROW_NAME}>{tool.title}</span>
                      <span className={ROW_FACTS}>{tool.description}</span>
                    </span>
                    <Icon id="chevron-right" size={18} className="shrink-0 text-ink-soft" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          {/* Saved formations */}
          <Card
            title="Saved formations"
            action="Manage all"
            href="/tools/volleyball-rotations/my-formations"
          >
            {isGuest ? (
              <CardEmpty
                message="Sign in to save formations and share them."
                actionLabel="Sign in"
                href={signInHref("/tools")}
              />
            ) : formationsState === "loading" ? (
              <p className="px-4 py-8 text-label text-ink-soft">
                Loading saved formations…
              </p>
            ) : formationsState === "error" ? (
              <CardEmpty message="Your saved formations could not be loaded. Try again from My formations." />
            ) : formations.length === 0 ? (
              <CardEmpty
                message="Nothing saved yet. Save a layout in the rotation designer and it shows up here."
                actionLabel="Open designer"
                href="/tools/volleyball-rotations"
              />
            ) : (
              <ul className="divide-y divide-line">
                {formations.slice(0, 6).map((formation) => (
                  <li key={formation.id}>
                    <Link href="/tools/volleyball-rotations/my-formations" className={ROW}>
                      <span className={ROW_TEXT}>
                        <span className={ROW_NAME}>{formation.name}</span>
                        {formation.description && (
                          <span className={`line-clamp-1 ${ROW_FACTS}`}>
                            {formation.description}
                          </span>
                        )}
                      </span>
                      {formation.shareId && <Chip tone="action">Shared</Chip>}
                      <span className="shrink-0 text-caption text-ink-soft tabular-nums">
                        {formatDate(formation.updatedAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Court reference */}
        <div className="min-w-0 lg:col-span-5">
          <Card title="Court reference">
            <div className="flex flex-col items-center gap-3 p-4">
              <CourtReference className="h-auto w-full max-w-100" />
              <p className="text-label text-ink-soft">
                An indoor court and its six rotation zones. Zone 1 serves.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

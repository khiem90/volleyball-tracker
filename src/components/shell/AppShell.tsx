"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { SHELL_TABS, tabFor, tabGlyph, tabHref, type ShellTab } from "@/lib/shell";
import { Brand } from "@/components/shared/Brand";
import { Icon } from "@/components/shared/Icon";
import { AccountMenu } from "./AccountMenu";
import { GUTTER, GUTTER_WIDTHS } from "./frame";
import { UpdateBanner } from "./UpdateBanner";

/**
 * One tab, as a file divider: a column in the phone tab bar, a row in the
 * desktop top bar. The tab the page sits under is white and stands taller
 * with its glyph filled, and the rest are grey. A tab a guest has to sign in for carries a small
 * lock, set clear of the glyph: beside it in the bar, after the label in the
 * row.
 */
const TabLink = ({
  tab,
  active,
  isGuest,
  layout,
}: {
  tab: ShellTab;
  active: boolean;
  isGuest: boolean;
  layout: "bar" | "row";
}) => {
  const locked = isGuest && tab.needsAccount;
  return (
    <Link
      href={tabHref(tab, isGuest)}
      aria-current={active ? "page" : undefined}
      className={
        layout === "bar"
          ? `folder-tab min-w-0 flex-auto flex-col gap-0.5 px-1 text-tab short:flex-row short:gap-2 focus-visible:-outline-offset-4 ${
              active ? "folder-tab-open h-full" : "folder-tab-shut h-[calc(100%-0.5rem)]"
            }`
          : `folder-tab px-4 text-label focus-visible:-outline-offset-4 ${
              active ? "folder-tab-open h-12" : "folder-tab-shut h-11"
            }`
      }
    >
      <span className="relative">
        <Icon id={tabGlyph(tab, active)} size={layout === "bar" ? 22 : 16} className="block" />
        {locked && layout === "bar" && (
          <Icon id="lock" size={12} className="absolute left-full top-0 ml-0.5" />
        )}
      </span>
      <span className="max-w-full truncate">{tab.label}</span>
      {locked && layout === "row" && <Icon id="lock" size={12} className="-ml-1" />}
      {locked && <span className="sr-only">, sign in first</span>}
    </Link>
  );
};

/**
 * The frame around every page but sign-in and scoring: the brand and the
 * account menu on the table itself, and the five tabs as file dividers, in a
 * dark bar fixed above the home indicator on a phone and standing on a white
 * rule across the top from lg up. Every
 * edge keeps clear of the notch, the status bar, and the home indicator.
 *
 * A page opens with a PageHeader. On a phone the brand row gives way to the
 * back link of a page one level down, so the row is hidden there while a
 * back link is on the page.
 */
export const AppShell = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const { isGuest } = useAuth();
  const current = tabFor(pathname);

  return (
    <div className={`group/shell min-h-screen ${GUTTER_WIDTHS}`}>
      <header className="z-40 pt-[env(safe-area-inset-top)] lg:border-b-8 lg:border-surface">
        <div
          className={`mx-auto flex h-14 max-w-7xl items-center gap-3 max-lg:group-has-[[data-back-link]]/shell:hidden ${GUTTER}`}
        >
          <Link href="/" className="flex min-h-11 min-w-0 items-center" aria-label="Tournament Tracker home">
            <Brand />
          </Link>
          <nav aria-label="Sections" className="ml-6 hidden items-end gap-1 self-stretch lg:flex">
            {SHELL_TABS.map((tab) => (
              <TabLink
                key={tab.id}
                tab={tab}
                active={tab.id === current}
                isGuest={isGuest}
                layout="row"
              />
            ))}
          </nav>
          <div className="ml-auto shrink-0">
            <AccountMenu />
          </div>
        </div>
        <UpdateBanner />
      </header>

      <main
        className={`mx-auto max-w-7xl pt-(--shell-top) pb-[calc(var(--tab-bar-space)+env(safe-area-inset-bottom)+1.5rem)] ${GUTTER}`}
      >
        {children}
      </main>

      <nav
        aria-label="Sections"
        data-tab-bar
        className="fixed inset-x-0 bottom-0 z-40 bg-ground-deep pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:hidden"
      >
        <div className="flex h-(--tab-bar-height) items-end gap-0.5 px-1 pt-1.5">
          {SHELL_TABS.map((tab) => (
            <TabLink
              key={tab.id}
              tab={tab}
              active={tab.id === current}
              isGuest={isGuest}
              layout="bar"
            />
          ))}
        </div>
      </nav>
    </div>
  );
};

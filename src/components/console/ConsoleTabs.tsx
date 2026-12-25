"use client";

import { Icon } from "@/components/shared/Icon";

/** The five sections of the console. A tournament has Standings or a Bracket, never both. */
export type ConsoleTab = "courts" | "schedule" | "standings" | "bracket" | "teams" | "settings";

export interface ConsoleTabSpec {
  id: ConsoleTab;
  label: string;
}

export const consoleTabs = ({
  hasBracket,
  courtsLabel,
}: {
  hasBracket: boolean;
  /** "Courts", or "Fields" when the tournament calls them that. */
  courtsLabel: string;
}): ConsoleTabSpec[] => [
  { id: "courts", label: courtsLabel },
  { id: "schedule", label: "Schedule" },
  hasBracket ? { id: "bracket", label: "Bracket" } : { id: "standings", label: "Standings" },
  { id: "teams", label: "Teams" },
  { id: "settings", label: "Settings" },
];

export const tabId = (tab: ConsoleTab) => `console-tab-${tab}`;
export const panelId = (tab: ConsoleTab) => `console-panel-${tab}`;

/**
 * The console's sections as file tabs standing on a white rule, at the foot
 * of the page header. On a phone the five share the width, each as wide as
 * its word plus an equal share of the room left over, so a long word such as
 * Standings is not cut. From sm up they sit together at the left.
 */
export const ConsoleTabs = ({
  tabs,
  active,
  onChange,
}: {
  tabs: ConsoleTabSpec[];
  active: ConsoleTab;
  onChange: (tab: ConsoleTab) => void;
}) => (
  <div role="tablist" aria-label="Tournament sections" className="relative mt-4 flex items-end gap-1 overflow-x-auto border-b-4 border-surface [scrollbar-width:none]">
    {tabs.map((tab) => {
      const selected = tab.id === active;
      return (
        <button
          key={tab.id}
          id={tabId(tab.id)}
          type="button"
          role="tab"
          aria-selected={selected}
          aria-controls={panelId(tab.id)}
          onClick={() => onChange(tab.id)}
          className={`folder-tab flex-auto shrink-0 min-w-11 cursor-pointer px-1.5 text-caption max-[22.4rem]:px-3 focus-visible:-outline-offset-4 sm:flex-none sm:px-5 sm:text-body ${
            selected ? "folder-tab-open min-h-12" : "hover:bg-ground-deep/70"
          }`}
        >
          {tab.id === "settings" ? (
            // The gear alone on a phone, which gives the four words room.
            <>
              <Icon id="settings" size={20} className="sm:hidden" />
              <span className="max-sm:sr-only">{tab.label}</span>
            </>
          ) : (
            tab.label
          )}
        </button>
      );
    })}
  </div>
);

import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";

/**
 * What a page inside the shell opens with, written straight on the table: the
 * page's title, a short line under it, and the page's main action.
 *
 * A page one level down passes `back`. The link sits above the title, and on
 * a phone it takes the place of the brand row, which the shell hides while a
 * back link is on the page.
 */
export const PageHeader = ({
  title,
  status,
  line,
  lineFromTablet = false,
  action,
  back,
  children,
  className = "mb-6",
}: {
  /** The page's name, drawn as its one h1. */
  title: ReactNode;
  /** Leave the line out on a phone, for a page that needs the room and says the same elsewhere. */
  lineFromTablet?: boolean;
  /** A chip under the title, such as a tournament's status. */
  status?: ReactNode;
  /**
   * A short line under the title, such as today's date or a tournament's
   * facts.
   */
  line?: ReactNode;
  /**
   * The page's main action, one control or a few. It runs the full width
   * under the title on a phone and sits at the end of the title's row from
   * sm up.
   */
  action?: ReactNode;
  /** The page one level up, for a page that is not a tab's own page. */
  back?: { href: string; label: string };
  /** Anything else the block holds, under the title and the action: a tab strip, a filter row. */
  children?: ReactNode;
  /** The gap under the block. */
  className?: string;
}) => (
  <header className={cn(className, "short:mb-4")}>
    <div className={back && "short:flex short:items-center short:gap-5"}>
    {back && (
      <div className="flex min-h-11 items-center justify-between gap-3">
        <Link
          href={back.href}
          data-back-link
          className="-ml-1 inline-flex min-h-11 items-center gap-1 font-bold hover:underline"
        >
          <Icon id="chevron-left" size={18} />
          {back.label}
        </Link>
        {/* A phone keeps the title's row for the title. */}
        {status && <div className="flex gap-2 sm:hidden">{status}</div>}
      </div>
    )}
    <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className={cn("flex min-w-0 gap-2", lineFromTablet ? "flex-wrap items-center gap-x-3 sm:flex-col sm:items-start" : "flex-col", "short:flex-row short:flex-wrap short:items-baseline short:gap-x-4 lg:flex-row lg:flex-wrap lg:items-baseline lg:gap-x-5")}>
        <h1 className="min-w-0 text-page-title font-extrabold text-balance wrap-anywhere">{title}</h1>
        {(status || line) && (
          <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5", back && (!line || lineFromTablet) && "max-sm:hidden")}>
            {status && <div className={cn("flex gap-2", back && "max-sm:hidden")}>{status}</div>}
            {line && <p className={cn("min-w-0 text-on-ground-soft", lineFromTablet && "max-sm:hidden", back && "short:hidden")}>{line}</p>}
          </div>
        )}
      </div>
      {action && (
        <div className="flex flex-col gap-2.5 sm:shrink-0 sm:flex-row sm:items-center">{action}</div>
      )}
    </div>
    </div>
    {children}
  </header>
);

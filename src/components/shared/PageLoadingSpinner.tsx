"use client";

import { memo, useEffect, useState } from "react";

/** How long a page may load before it says why that might be, in milliseconds. */
const SLOW = 6000;

/**
 * A page's placeholder while its data loads: two blank flip cards, turning
 * over in turn. After a few seconds it adds a line about the connection and
 * a way to try again. Inside the shell, the tab bar and top bar stay around it.
 */
export const PageLoadingSpinner = memo(function PageLoadingSpinner() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="flex min-h-[60vh] flex-col items-center justify-center gap-8 text-center">
      <span className="sr-only">Loading</span>
      <span aria-hidden="true" className="flex gap-3">
        <span className="flip-loader" />
        <span className="flip-loader [--delay:0.7s]" />
      </span>
      {slow && (
        <div className="flex flex-col items-center gap-4">
          <p className="max-w-xs text-title font-bold">Still loading. The connection may be slow.</p>
          <button type="button" onClick={() => window.location.reload()} className="btn btn-fill">
            Try again
          </button>
        </div>
      )}
    </div>
  );
});

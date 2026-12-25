"use client";

/** In place of a page whose data never arrived because the server cannot be reached. */
export const CannotConnect = ({ what }: { what: string }) => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
    <h1 className="text-page-title font-extrabold">Can’t connect</h1>
    <p className="max-w-sm text-on-ground-soft">
      {what} could not be loaded. Check your connection. Points already on this phone are kept.
    </p>
    <button type="button" onClick={() => window.location.reload()} className="btn btn-action mt-3">
      Try again
    </button>
  </div>
);

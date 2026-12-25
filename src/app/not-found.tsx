import Link from "next/link";

/** An address the app has no page for. */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-page-title font-extrabold">There is no page here</h1>
      <p className="max-w-sm text-on-ground-soft">The link may be old, or cut short.</p>
      <Link href="/" className="btn btn-action mt-3">
        Home
      </Link>
    </main>
  );
}

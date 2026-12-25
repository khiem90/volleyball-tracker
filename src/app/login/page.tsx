"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Brand, CardError, Icon, InlineSpinner, PageLoadingSpinner } from "@/components/shared";
import { FlipCard } from "@/components/match";
import { GUEST_AWAY_TEAM, GUEST_HOME_TEAM } from "@/constants/guestTeams";
import { useLoginPage } from "@/hooks/useLoginPage";
import { GOOGLE_MARK_SRC } from "@/lib/assetPaths";
import { LABEL } from "@/components/shared/classes";

/* The words above a field. */
const FIELD_LABEL = `mb-1 block ${LABEL}`;

/** The shared spinner on the page's ground, while the app checks who is signed in. */
const SignInLoading = () => (
  <main className="grid min-h-dvh place-items-center">
    <PageLoadingSpinner />
  </main>
);

/** A scorer to try beside the form, on a screen with room for it. Its score goes nowhere. */
const TryIt = () => {
  const [score, setScore] = useState({ home: 0, away: 0 });
  return (
    <section className="hidden w-full max-w-lg lg:block" aria-label="Try the scorer">
      <h2 className="text-page-title font-extrabold">Tap a card to flip the score.</h2>
      <div className="scorer mt-6 px-5 pb-8 pt-9">
        <div className="grid grid-cols-2 gap-4">
          <FlipCard
            name="Home"
            color={GUEST_HOME_TEAM.color}
            score={score.home}
            onAdd={() => setScore({ ...score, home: score.home + 1 })}
            className="h-72"
          />
          <FlipCard
            name="Away"
            color={GUEST_AWAY_TEAM.color}
            score={score.away}
            onAdd={() => setScore({ ...score, away: score.away + 1 })}
            className="h-72"
          />
        </div>
      </div>
    </section>
  );
};

const LoginPageContent = () => {
  const {
    mode,
    email,
    password,
    error,
    notice,
    isLoading,
    isSubmitting,
    isAuthenticated,
    setEmail,
    setPassword,
    handleGoogleSignIn,
    handleEmailSubmit,
    handleForgotPassword,
    toggleMode,
    handleContinueAsGuest,
  } = useLoginPage();

  if (isLoading || isAuthenticated) {
    return <SignInLoading />;
  }

  const isSignUp = mode === "signup";

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isSubmitting) {
      handleEmailSubmit();
    }
  };

  return (
    /* The card on the table. The page's padding keeps clear of the status bar, the notch, and the home indicator under cover fit. */
    <main className="flex min-h-dvh items-center justify-center gap-20 pt-[max(1.5rem,env(safe-area-inset-top))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))]">
      <TryIt />

      {/* Full width on a phone, a column on anything wider. */}
      <div className="w-full max-w-[26rem]">
        {/* The brand, as a link home. */}
        <Link href="/" className="mb-4 inline-flex min-h-11 items-center">
          <Brand size="page" />
        </Link>

        <div className="card h-auto px-5 pb-5 pt-6">
        <h1 className="text-page-title font-extrabold">
          {isSignUp ? "Make an account" : "Sign in"}
        </h1>
        <p className="mt-1.5 text-body text-ink-soft">
          {isSignUp
            ? "Keep your teams, tournaments, and every result."
            : "Your teams and tournaments are where you left them."}
        </p>

        <div className="mt-6 flex flex-col gap-4" onKeyDown={handleKeyDown}>
          {error && <CardError message={error} className="" />}
          {notice && (
            <p
              className="rounded-tile border border-action/40 bg-action-tint px-3 py-2 text-caption font-medium text-action"
              role="status"
            >
              {notice}
            </p>
          )}

          {/* Google's mark keeps its own colors and sits on a plain white button. */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="btn btn-fill w-full"
          >
            <Image src={GOOGLE_MARK_SRC} alt="" width={18} height={18} />
            Continue with Google
          </button>

          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-caption font-medium text-ink-soft">or with email</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <label className="block">
            <span className={FIELD_LABEL}>Email</span>
            <span className="field">
              <input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                autoComplete="email"
              />
              <Icon id="mail" size={16} className="shrink-0 text-ink-soft" />
            </span>
          </label>

          <div>
            <label className="block">
              <span className={FIELD_LABEL}>Password</span>
              <span className="field">
                <input
                  id="login-password"
                  type="password"
                  placeholder={isSignUp ? "At least 6 characters" : ""}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                />
                <Icon id="lock" size={16} className="shrink-0 text-ink-soft" />
              </span>
            </label>
            {!isSignUp && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={isSubmitting}
                  className="card-link disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Forgot your password?
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleEmailSubmit}
            disabled={isSubmitting}
            className="btn btn-action w-full"
          >
            {isSubmitting && <InlineSpinner />}
            {isSubmitting
              ? "Please wait..."
              : isSignUp
                ? "Make an account"
                : "Sign in"}
          </button>

          <p className="text-center text-label text-ink-soft">
            {isSignUp ? "Have an account?" : "New here?"}{" "}
            <button
              type="button"
              onClick={toggleMode}
              className="min-h-11 font-bold text-ink underline underline-offset-4 hover:text-action"
            >
              {isSignUp ? "Sign in" : "Make an account"}
            </button>
          </p>
        </div>

        </div>

        {/* Guest option */}
        <div className="mt-6">
          <button
            type="button"
            onClick={handleContinueAsGuest}
            className="btn btn-fill w-full"
          >
            <Icon id="quick" size={16} />
            Score a match without signing in
          </button>
        </div>
      </div>
    </main>
  );
};

// Wrap in Suspense for useSearchParams
export default function LoginPage() {
  return (
    <Suspense fallback={<SignInLoading />}>
      <LoginPageContent />
    </Suspense>
  );
}

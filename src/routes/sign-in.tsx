import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { PageBand, PageShell } from "@/components/site/page-shell";
import {
  fieldClass,
  Notice,
  OfficeContact,
  Panel,
  primaryButton,
  secondaryButton,
} from "@/components/portal/portal-ui";
import { safeAccountNext } from "@/components/portal/portal-helpers";
import { usePortalAuth } from "@/hooks/use-portal-auth";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/sign-in")({
  validateSearch: (search: Record<string, unknown>) => ({ next: safeAccountNext(search["next"]) }),
  head: () => ({
    meta: [{ title: "Sign in | County Line" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: SignInPage,
});

function SignInPage() {
  const auth = usePortalAuth();
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [continueAfterLogin, setContinueAfterLogin] = useState(false);

  useEffect(() => {
    if (continueAfterLogin && !auth.loading && !auth.error && auth.user?.email_confirmed_at) {
      void navigate({ to: next === "/office" && auth.isStaff ? "/office" : "/portal" });
    }
  }, [continueAfterLogin, auth.loading, auth.error, auth.user, auth.isStaff, navigate, next]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/sign-in?next=${encodeURIComponent(next)}`,
          },
        });
        if (result.error) throw result.error;
        setPassword("");
        setMessage(
          "Check your email for a verification link (including your spam folder). After verifying, return here and sign in. If you already have an account, use Sign in instead.",
        );
        if (result.data.session) setContinueAfterLogin(true);
      } else {
        const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (result.error) throw result.error;
        setPassword("");
        setContinueAfterLogin(true);
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Sign-in was not completed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/sign-in?next=${encodeURIComponent(next)}`,
      });
      if (result.error) throw result.error;
      setContinueAfterLogin(true);
      if (!result.redirected) setMessage("Google sign-in completed. Checking your account access…");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Google sign-in was not completed. Try again or use email and password.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const address = auth.user?.email ?? email.trim();
      if (!address) throw new Error("Enter your email address first.");
      const result = await supabase.auth.resend({
        type: "signup",
        email: address,
        options: {
          emailRedirectTo: `${window.location.origin}/sign-in?next=${encodeURIComponent(next)}`,
        },
      });
      if (result.error) throw result.error;
      setMessage(
        "If verification is needed for this account, a new link has been requested. Check your inbox and spam folder.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not resend verification. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    setContinueAfterLogin(false);
    setError(null);
    try {
      await auth.signOut();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try signing out again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell mobileBar={false}>
      <PageBand eyebrow="Your County Line account" title="Good help. One place.">
        <p className="mt-5 max-w-xl text-cream/80">
          Appointments, estimates, invoices and receipts — securely connected to your verified
          email.
        </p>
      </PageBand>
      <div className="mx-auto max-w-xl space-y-5 px-5 py-10 md:py-14">
        {error && <Notice error>{error}</Notice>}
        {auth.error && (
          <Notice error>
            {auth.error}{" "}
            <button type="button" className="underline" onClick={() => window.location.reload()}>
              Refresh access
            </button>
          </Notice>
        )}
        {message && <Notice>{message}</Notice>}
        {auth.loading ? (
          <Notice>Restoring your session and checking account access…</Notice>
        ) : auth.user ? (
          <Panel title={auth.user.email_confirmed_at ? "You’re signed in" : "Verify your email"}>
            <p className="break-words text-sm">{auth.user.email}</p>
            {!auth.user.email_confirmed_at && (
              <p className="mt-4 text-sm">
                Open the verification email before viewing private records. After using the link,
                refresh this page.
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {auth.user.email_confirmed_at && !auth.error && (
                <Link to={auth.isStaff ? "/office" : "/portal"} className={primaryButton}>
                  Continue to {auth.isStaff ? "office" : "my account"}
                </Link>
              )}
              {!auth.user.email_confirmed_at && (
                <>
                  <button disabled={busy} onClick={() => void resend()} className={primaryButton}>
                    Resend verification
                  </button>
                  <button onClick={() => window.location.reload()} className={secondaryButton}>
                    Refresh verification
                  </button>
                </>
              )}
              <button onClick={() => void logout()} disabled={busy} className={secondaryButton}>
                {busy ? "Please wait…" : "Sign out"}
              </button>
            </div>
          </Panel>
        ) : (
          <Panel title={mode === "login" ? "Sign in" : "Create your account"}>
            <div className="mb-6 flex gap-2" aria-label="Account options">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                aria-pressed={mode === "login"}
                className={mode === "login" ? primaryButton : secondaryButton}
              >
                Sign in
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                aria-pressed={mode === "signup"}
                className={mode === "signup" ? primaryButton : secondaryButton}
              >
                Create account
              </button>
            </div>
            <form onSubmit={(event) => void submit(event)} className="space-y-5" aria-busy={busy}>
              <label className="block text-sm font-semibold" htmlFor="account-email">
                Email address
                <input
                  id="account-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  disabled={busy}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={`mt-2 ${fieldClass}`}
                />
              </label>
              <label className="block text-sm font-semibold" htmlFor="account-password">
                Password
                <input
                  id="account-password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                  minLength={mode === "signup" ? 8 : 1}
                  maxLength={128}
                  disabled={busy}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={`mt-2 ${fieldClass}`}
                />
                {mode === "signup" && (
                  <span className="mt-2 block text-xs font-normal text-char/65">
                    Use at least 8 characters. You’ll need to verify your email.
                  </span>
                )}
              </label>
              <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
                {busy ? "Please wait…" : mode === "login" ? "Sign in securely" : "Create account"}
              </button>
            </form>
            <div className="my-6 flex items-center gap-4 text-xs text-char/60">
              <span className="h-px flex-1 bg-tan" />
              or
              <span className="h-px flex-1 bg-tan" />
            </div>
            <button
              onClick={() => void google()}
              disabled={busy}
              className={`${secondaryButton} w-full`}
            >
              Continue with Google
            </button>
            <button
              onClick={() => void resend()}
              disabled={busy}
              className="mt-5 min-h-11 text-sm font-semibold text-forest underline underline-offset-4"
            >
              Need another verification email?
            </button>
            <p className="mt-4 text-sm leading-relaxed text-char/65">
              Use the same email you gave the office so your customer records can be linked. Office
              access is checked separately using database permissions.
            </p>
          </Panel>
        )}
        <p className="text-center text-sm text-char/70">
          Need a hand? <OfficeContact />
        </p>
      </div>
    </PageShell>
  );
}

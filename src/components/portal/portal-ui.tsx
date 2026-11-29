import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { OFFICE_PHONE_DISPLAY, TEL_LINK } from "@/lib/site";
import type { PortalAuth } from "@/hooks/use-portal-auth";

export const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-pine disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";
export const secondaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-forest/30 px-5 py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-tan/40 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";
export const fieldClass =
  "min-h-11 w-full rounded-lg border border-tan bg-surface px-3 py-2 text-char focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber disabled:opacity-50";

export function Panel({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-card border border-tan bg-surface p-5 md:p-7 ${className}`}>
      <h2 className="font-display text-xl text-forest">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <div
      role={error ? "alert" : "status"}
      className={`rounded-lg border p-4 text-sm leading-relaxed ${error ? "border-destructive/40 bg-destructive/5 text-destructive" : "border-tan bg-cream text-forest"}`}
    >
      {children}
    </div>
  );
}
export function OfficeContact() {
  return (
    <a href={TEL_LINK} className="font-semibold underline underline-offset-4">
      Call the office at {OFFICE_PHONE_DISPLAY}
    </a>
  );
}
export function AccessState({ auth, document = false }: { auth: PortalAuth; document?: boolean }) {
  if (auth.loading) return <Notice>Restoring your secure session and checking access…</Notice>;
  if (auth.error)
    return (
      <Notice error>
        {auth.error}{" "}
        <button
          type="button"
          className="ml-2 font-semibold underline"
          onClick={() => window.location.reload()}
        >
          Refresh access
        </button>
      </Notice>
    );
  if (!auth.user)
    return (
      <Panel title="Sign in to your account">
        <p className="mb-5 text-char/75">
          {document
            ? "Documents are private. Sign in to view your own records, then open this document again."
            : "View your appointments, estimates, invoices and payment receipts in one place."}
        </p>
        <Link to="/sign-in" search={{ next: "/portal" }} className={primaryButton}>
          Sign in / create account
        </Link>
      </Panel>
    );
  if (!auth.user.email_confirmed_at)
    return (
      <Panel title="Verify your email first">
        <p className="mb-4">
          Open the verification link sent to {auth.user.email}. Once verified, refresh this page.
          Your records stay private until your email is verified.
        </p>
        <div className="flex flex-wrap gap-3">
          <button className={primaryButton} onClick={() => window.location.reload()}>
            I’ve verified — refresh
          </button>
          <Link to="/sign-in" search={{ next: "/portal" }} className={secondaryButton}>
            Email verification help
          </Link>
        </div>
      </Panel>
    );
  return (
    <Panel title="Use the office workspace">
      <p className="mb-5">
        The customer portal is for customer accounts. Staff cannot sign a customer’s agreement here.
      </p>
      <Link to="/office" className={primaryButton}>
        Open office workspace
      </Link>
    </Panel>
  );
}

import { ScheduleTab } from "@/components/office/schedule";
import { Notes, Timesheets } from "@/components/office/weekly";
import { StickyNote, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarDays,
  Briefcase,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  RefreshCw,
  Users,
  Wallet,
  Inbox,
} from "lucide-react";
import { PageShell } from "@/components/site/page-shell";
import { Button } from "@/components/ui/button";
import { usePortalAuth } from "@/hooks/use-portal-auth";
import { useWorkspace, useRefreshWorkspace } from "@/lib/office-client";
import { OverviewTab } from "@/components/office/overview";
import type { OfficeTab } from "@/components/office/overview";
import { CustomersTab } from "@/components/office/customers";
import { EstimatesTab } from "@/components/office/estimates";
import { JobsTab } from "@/components/office/jobs";
import { InvoicesTab } from "@/components/office/invoices";
import { PaymentsTab } from "@/components/office/payments";
import { RequestsTab } from "@/components/office/requests";
import { ErrorBox } from "@/components/office/shared";
import { errorMessage } from "@/components/office/validation";

export const Route = createFileRoute("/office")({
  head: () => ({
    meta: [
      { title: "Office | County Line Property and Equipment" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OfficePage,
});
const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "customers", label: "Customers", icon: Users },
  { id: "estimates", label: "Estimates", icon: ClipboardList },
  { id: "jobs", label: "Jobs", icon: Briefcase },
  { id: "schedule", label: "Schedule", icon: CalendarDays },
  { id: "invoices", label: "Invoices", icon: FileText },
  { id: "payments", label: "Payments", icon: Wallet },
  { id: "timesheets", label: "Timesheets", icon: Clock },
  { id: "notes", label: "Staff Notes", icon: StickyNote },
  { id: "requests", label: "Requests", icon: Inbox },
] as const;
export function OfficePage() {
  const auth = usePortalAuth();
  const workspace = useWorkspace(auth.isStaff ? auth.user?.id : undefined, auth.isStaff);
  const refresh = useRefreshWorkspace();
  const [tab, setTab] = useState<OfficeTab>("overview");
  const [actionError, setActionError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  useEffect(() => {
    if (!auth.loading && !auth.user && !auth.error) window.location.replace("/sign-in?next=office");
  }, [auth.loading, auth.user, auth.error]);
  const logout = async () => {
    setSigningOut(true);
    setActionError(null);
    try {
      await auth.signOut();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setSigningOut(false);
    }
  };
  if (auth.loading || (!auth.user && !auth.error))
    return (
      <PageShell title="Office" mobileBar={false}>
        <div className="flex items-center gap-3 px-5 py-16 text-forest md:px-12" role="status">
          <Loader2 className="h-5 w-5 animate-spin" />
          Checking secure office access…
        </div>
      </PageShell>
    );
  if (auth.error)
    return (
      <PageShell title="Office" mobileBar={false}>
        <section className="mx-auto max-w-xl space-y-4 p-6 py-16">
          <h1 className="font-display text-2xl text-forest">Access could not be verified</h1>
          <ErrorBox message={auth.error} />
          <p className="text-sm">
            No office records are shown until your authenticated role can be verified.
          </p>
          <a href="/sign-in?next=office" className="font-semibold text-pine underline">
            Return to sign in
          </a>
        </section>
      </PageShell>
    );
  if (!auth.user || !auth.isStaff)
    return (
      <PageShell title="Office" mobileBar={false}>
        <section className="mx-auto max-w-xl space-y-4 p-6 py-16">
          <p className="eyebrow text-amber">Staff access only</p>
          <h1 className="font-display text-3xl text-forest">This is the County Line office.</h1>
          <p>
            Your account does not have verified staff access. You can view your own services and
            billing in the customer portal.
          </p>
          <a
            href="/portal"
            className="inline-flex rounded-full bg-forest px-5 py-3 font-semibold text-gold"
          >
            Open customer portal
          </a>
        </section>
      </PageShell>
    );
  const data = workspace.data;
  const requestCount = data
    ? data.appointmentRequests.filter((r) => r.status === "new").length +
      data.bookings.filter((b) => !["converted", "declined"].includes(b.status)).length
    : 0;
  return (
    <PageShell title="Office" mobileBar={false}>
      <section className="border-b-4 border-gold bg-forest px-5 py-7 text-cream md:px-12">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow text-gold">County Line · Staff workspace</p>
            <h1 className="mt-2 font-display text-3xl md:text-4xl">The office</h1>
            <p className="mt-2 text-sm text-cream/70">
              Customers, field work and the books — all in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="max-w-64 truncate text-xs text-cream/70">{auth.user.email}</span>
            <Button
              variant="outline"
              size="sm"
              className="border-cream/30 bg-transparent text-cream hover:bg-pine hover:text-cream"
              onClick={() => void logout()}
              disabled={signingOut}
            >
              <LogOut className="h-4 w-4" />
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-[1440px] px-4 py-5 md:px-12 md:py-7">
        <div className="mb-5 flex items-center gap-2">
          <nav
            aria-label="Office sections"
            className="flex min-w-0 flex-1 flex-wrap gap-1 rounded-xl border border-tan bg-surface p-1.5"
          >
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => setTab(id)}
                aria-current={tab === id ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${tab === id ? "bg-forest text-gold" : "text-char/65 hover:bg-cream hover:text-forest"}`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {id === "requests" && requestCount > 0 && (
                  <span className="rounded-full bg-gold px-1.5 text-xs text-forest">
                    {requestCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <Button
            variant="outline"
            size="icon"
            aria-label="Refresh office records"
            disabled={workspace.isFetching}
            onClick={() =>
              void refresh().catch((err: unknown) => setActionError(errorMessage(err)))
            }
          >
            <RefreshCw className={`h-4 w-4 ${workspace.isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
        <div className="mb-4 space-y-2">
          <ErrorBox message={actionError} />
          {workspace.isError && (
            <>
              <ErrorBox
                message={`Office records could not load: ${errorMessage(workspace.error)}`}
              />
              <Button variant="outline" size="sm" onClick={() => void workspace.refetch()}>
                Retry loading records
              </Button>
            </>
          )}
          {workspace.isFetching && data && (
            <p role="status" className="text-xs text-char/60">
              Refreshing saved records…
            </p>
          )}
        </div>
        {workspace.isPending ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-card border border-tan bg-surface p-10 text-forest"
          >
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading customers, schedule and accounts…
          </div>
        ) : data ? (
          <div key={tab}>
            {tab === "overview" && <OverviewTab data={data} onTab={setTab} />}
            {tab === "customers" && <CustomersTab data={data} refresh={refresh} />}
            {tab === "estimates" && <EstimatesTab data={data} refresh={refresh} />}
            {tab === "schedule" && <ScheduleTab data={data} refresh={refresh} />}
            {tab === "jobs" && <JobsTab data={data} refresh={refresh} />}
            {tab === "invoices" && <InvoicesTab userId={auth.user.id} data={data} refresh={refresh} />}
            {tab === "payments" && (
              <PaymentsTab data={data} userId={auth.user.id} refresh={refresh} />
            )}
            {tab === "timesheets" && <Timesheets userId={auth.user.id} data={data} refresh={refresh} />}
            {tab === "notes" && <Notes userId={auth.user.id} />}
            {tab === "requests" && <RequestsTab data={data} refresh={refresh} />}
          </div>
        ) : (
          !workspace.isError && (
            <p role="status">No workspace response is available. Refresh to try again.</p>
          )
        )}
        <p className="mt-6 text-xs text-char/50">
          Authenticated office records · County Line Property and Equipment
        </p>
      </div>
    </PageShell>
  );
}

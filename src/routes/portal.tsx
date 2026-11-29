import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { PageBand, PageShell } from "@/components/site/page-shell";
import { usePortalAuth } from "@/hooks/use-portal-auth";
import { useWorkspace, useRefreshWorkspace } from "@/lib/office-client";
import { balanceCents, docTotals, formatMoney, parseLineItems } from "@/lib/documents";
import { invoicePaidCents, type WorkspaceData } from "@/lib/office-types";
import {
  AccessState,
  Notice,
  OfficeContact,
  Panel,
  secondaryButton,
} from "@/components/portal/portal-ui";
import { AppointmentRequestForm, Appointments } from "@/components/portal/appointments";
import {
  checkoutReturnSearch,
  CheckoutReturnNotice,
  useCardSetup,
} from "@/components/portal/card-checkout";
import { EstimateCard } from "@/components/portal/estimate-card";
import { InvoiceCard } from "@/components/portal/invoice-card";
import { PaymentList } from "@/components/portal/document-parts";

export const Route = createFileRoute("/portal")({
  validateSearch: checkoutReturnSearch,
  head: () => ({
    meta: [{ title: "My account | County Line" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: PortalPage,
});
function PortalPage() {
  const auth = usePortalAuth();
  const [error, setError] = useState<string | null>(null);
  const allowed = !auth.loading && !auth.error && auth.user?.email_confirmed_at && !auth.isStaff;
  return (
    <PageShell mobileBar={false}>
      <PageBand eyebrow="Customer portal" title="Your place. Your plans.">
        <p className="mt-5 max-w-xl text-cream/80">
          Keep up with appointments, review your work, and see exactly where things stand.
        </p>
      </PageBand>
      <div className="mx-auto max-w-7xl space-y-6 px-5 py-8 md:px-12 md:py-12">
        {auth.user && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="break-all text-sm text-char/70">Signed in as {auth.user.email}</p>
            <button
              className={secondaryButton}
              onClick={async () => {
                setError(null);
                try {
                  await auth.signOut();
                } catch (cause) {
                  setError(
                    cause instanceof Error
                      ? cause.message
                      : "Could not sign out. Please refresh and try again.",
                  );
                }
              }}
            >
              Sign out
            </button>
          </div>
        )}
        {error && <Notice error>{error}</Notice>}
        {!allowed || !auth.user ? (
          <AccessState auth={auth} />
        ) : (
          <CustomerAccount key={auth.user.id} userId={auth.user.id} />
        )}
      </div>
    </PageShell>
  );
}
function CustomerAccount({ userId }: { userId: string }) {
  const workspace = useWorkspace(userId, false);
  const invalidate = useRefreshWorkspace();
  const refresh = useCallback(() => invalidate(), [invalidate]);
  const setupQuery = useCardSetup(userId);
  const returned = Route.useSearch();
  if (workspace.isPending) return <Notice>Loading your private customer records…</Notice>;
  if (workspace.isError)
    return (
      <Notice error>
        We couldn’t load your account. Your records have not been changed.{" "}
        {workspace.error instanceof Error ? workspace.error.message : ""}
        <div className="mt-3">
          <button className={secondaryButton} onClick={() => void workspace.refetch()}>
            Try loading again
          </button>
        </div>
      </Notice>
    );
  const data: WorkspaceData = workspace.data;
  // These records come only from Supabase's authenticated RLS-scoped read, not an email filter in the browser.
  const setup = {
    cardReady: setupQuery.data?.cardReady === true,
    loading: setupQuery.isPending,
    error: setupQuery.isError,
  };
  const outstanding = data.invoices.reduce(
    (sum, invoice) =>
      sum +
      balanceCents(
        docTotals(parseLineItems(invoice.line_items), invoice.tax_rate).totalCents,
        invoicePaidCents(invoice, data),
      ),
    0,
  );
  const paid = data.payments.reduce((sum, payment) => sum + payment.amount_cents, 0);
  const estimates = data.estimates.filter((estimate) => estimate.status !== "draft");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Account sections"
          className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold text-forest"
        >
          <a href="#appointments" className="underline underline-offset-4">
            Appointments
          </a>
          <a href="#estimates" className="underline underline-offset-4">
            Estimates
          </a>
          <a href="#invoices" className="underline underline-offset-4">
            Invoices
          </a>
          <a href="#payments" className="underline underline-offset-4">
            Payments
          </a>
        </nav>
        <button
          className={secondaryButton}
          disabled={workspace.isFetching}
          onClick={() => void workspace.refetch()}
        >
          {workspace.isFetching ? "Refreshing…" : "Refresh account"}
        </button>
      </div>
      <CheckoutReturnNotice returned={returned} refresh={refresh} />
      {!data.customers.length ? (
        <Panel title="Your account is ready to connect">
          <p className="mb-4 text-sm leading-relaxed">
            No customer record is linked to your verified account yet. Please contact the office
            using the same email you supplied when requesting service. You won’t see anyone else’s
            records here.
          </p>
          <OfficeContact />
        </Panel>
      ) : (
        <>
          <section aria-label="Account summary" className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-card border border-tan bg-forest p-6 text-cream">
              <p className="eyebrow text-gold">Invoice balance remaining</p>
              <p className="mt-3 font-display text-3xl tabular-nums">{formatMoney(outstanding)}</p>
              <p className="mt-2 text-xs text-cream/70">
                After confirmed payments and estimate deposit credits.
              </p>
            </div>
            <div className="rounded-card border border-tan bg-surface p-6">
              <p className="eyebrow text-pine">Confirmed payments received</p>
              <p className="mt-3 font-display text-3xl text-forest tabular-nums">
                {formatMoney(paid)}
              </p>
              <p className="mt-2 text-xs text-char/65">
                Each recorded payment counted once across your account.
              </p>
            </div>
          </section>
          <Panel title="Your customer details">
            <div className="grid gap-6 md:grid-cols-2">
              {data.customers.map((customer) => (
                <address key={customer.id} className="not-italic text-sm leading-relaxed">
                  <h3 className="font-semibold text-forest">{customer.name}</h3>
                  {customer.address && (
                    <p className="mt-1 whitespace-pre-wrap">{customer.address}</p>
                  )}
                  {customer.email && <p className="mt-1 break-all">{customer.email}</p>}
                  {customer.phone && <p className="mt-1">{customer.phone}</p>}
                </address>
              ))}
            </div>
            <p className="mt-5 text-xs text-char/65">
              Need to update your contact or property details? <OfficeContact />
            </p>
          </Panel>
          <section id="appointments" className="scroll-mt-6">
            <div className="mb-5">
              <p className="eyebrow text-pine">On the calendar</p>
              <h2 className="mt-2 font-display text-2xl text-forest">Appointments & requests</h2>
            </div>
            <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
              <Appointments jobs={data.jobs} requests={data.appointmentRequests} />
              <AppointmentRequestForm customers={data.customers} refresh={refresh} />
            </div>
          </section>
          <section id="estimates" className="scroll-mt-6 space-y-5">
            <div>
              <p className="eyebrow text-pine">Review your work</p>
              <h2 className="mt-2 font-display text-2xl text-forest">
                Your estimates & agreements
              </h2>
            </div>
            {estimates.length ? (
              estimates.map((estimate) => (
                <EstimateCard
                  key={estimate.id}
                  estimate={estimate}
                  data={data}
                  setup={setup}
                  refresh={refresh}
                />
              ))
            ) : (
              <Panel title="No estimates to review">
                <p className="text-sm text-char/65">
                  When the office sends an estimate, its scope, pricing and signing options will
                  appear here.
                </p>
              </Panel>
            )}
          </section>
          <section id="invoices" className="scroll-mt-6 space-y-5">
            <div>
              <p className="eyebrow text-pine">Clear from start to finish</p>
              <h2 className="mt-2 font-display text-2xl text-forest">Your invoices</h2>
            </div>
            {data.invoices.length ? (
              data.invoices.map((invoice) => (
                <InvoiceCard key={invoice.id} invoice={invoice} data={data} setup={setup} />
              ))
            ) : (
              <Panel title="No invoices yet">
                <p className="text-sm text-char/65">
                  Issued invoices and any balance due will appear here.
                </p>
              </Panel>
            )}
          </section>
          <section id="payments" className="scroll-mt-6">
            <Panel title="Payment history & receipts">
              <p className="mb-4 text-sm text-char/65">
                Only confirmed, saved payments appear here. Estimate deposits are credited to the
                related invoice once, not charged again.
              </p>
              <PaymentList payments={data.payments} />
            </Panel>
          </section>
        </>
      )}
      <p className="py-3 text-center text-sm text-char/70">
        Questions about a record or payment? <OfficeContact />
      </p>
    </>
  );
}

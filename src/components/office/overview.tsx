import { CalendarDays, FileText, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { docTotals, formatMoney, formatDate, parseLineItems, balanceCents } from "@/lib/documents";
import { invoicePaidCents } from "@/lib/office-types";
import type { WorkspaceData } from "@/lib/office-types";
import { localToday } from "./validation";
import { Panel, Empty, RecordCard, Status, customerName } from "./shared";
export type OfficeTab =
  "overview" | "customers" | "estimates" | "jobs" | "schedule" | "invoices" | "payments" | "requests" | "timesheets" | "notes";
export function OverviewTab({
  data,
  onTab,
}: {
  data: WorkspaceData;
  onTab: (tab: OfficeTab) => void;
}) {
  const outstanding = data.invoices.reduce(
    (sum, i) =>
      sum +
      balanceCents(
        docTotals(parseLineItems(i.line_items), i.tax_rate).totalCents,
        invoicePaidCents(i, data),
      ),
    0,
  );
  const collected = data.payments.reduce((sum, p) => sum + p.amount_cents, 0);
  const scheduled = data.jobs.filter((j) => j.status === "scheduled" || j.status === "in_progress");
  const upcoming = scheduled
    .filter((j) => j.scheduled_date >= localToday())
    .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
  const oldOpen = scheduled.filter((j) => j.scheduled_date < localToday());
  const bookingCount = data.bookings.filter(
    (b) => !["converted", "declined"].includes(b.status),
  ).length;
  const appointmentCount = data.appointmentRequests.filter((r) => r.status === "new").length;
  const receiptFailures = data.payments.filter((p) => p.receipt_status === "failed").length;
  const stats = [
    {
      label: "Customer accounts",
      value: String(data.customers.length),
      icon: Users,
      tab: "customers" as const,
    },
    {
      label: "Outstanding invoices",
      value: formatMoney(outstanding),
      icon: FileText,
      tab: "invoices" as const,
    },
    {
      label: "Payments received · all time",
      value: formatMoney(collected),
      icon: Wallet,
      tab: "payments" as const,
    },
    {
      label: "Open jobs",
      value: String(scheduled.length),
      icon: CalendarDays,
      tab: "jobs" as const,
    },
  ];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.label}
            onClick={() => onTab(s.tab)}
            className="rounded-card border border-tan bg-surface p-5 text-left transition-colors hover:border-pine"
          >
            <s.icon className="mb-4 h-5 w-5 text-amber" />
            <p className="text-xs font-semibold text-char/65">{s.label}</p>
            <p className="mt-2 break-words font-display text-2xl text-forest">{s.value}</p>
          </button>
        ))}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Coming up"
          description="Confirmed jobs, not unconfirmed website requests."
          action={
            <Button size="sm" variant="outline" onClick={() => onTab("schedule")}>
              View schedule
            </Button>
          }
        >
          <div className="space-y-3">
            {upcoming.slice(0, 6).map((j) => (
              <RecordCard key={j.id}>
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold text-forest">{j.title}</h3>
                  <Status value={j.status} />
                </div>
                <p className="mt-2 text-sm text-char/65">
                  {customerName(j.customer_id, data.customers)}
                </p>
                <p className="mt-2 text-sm font-medium">
                  {formatDate(j.scheduled_date)} · {j.time_window}
                </p>
              </RecordCard>
            ))}
            {!upcoming.length && <Empty>No upcoming jobs scheduled.</Empty>}
          </div>
          {oldOpen.length > 0 && (
            <p className="mt-4 rounded-lg bg-gold/20 p-3 text-sm">
              {oldOpen.length} past-dated job{oldOpen.length === 1 ? "" : "s"} still open. Review
              and update their status in Jobs.
            </p>
          )}
        </Panel>
        <div className="space-y-5">
          <Panel title="Needs a look" description="Items awaiting an office decision.">
            <div className="space-y-3">
              <button
                className="flex w-full justify-between rounded-xl bg-cream p-4 text-left text-sm"
                onClick={() => onTab("requests")}
              >
                <span>Website booking requests</span>
                <strong className="text-forest">{bookingCount}</strong>
              </button>
              <button
                className="flex w-full justify-between rounded-xl bg-cream p-4 text-left text-sm"
                onClick={() => onTab("requests")}
              >
                <span>Customer appointment requests</span>
                <strong className="text-forest">{appointmentCount}</strong>
              </button>
              <button
                className="flex w-full justify-between rounded-xl bg-cream p-4 text-left text-sm"
                onClick={() => onTab("estimates")}
              >
                <span>Draft estimates</span>
                <strong className="text-forest">
                  {data.estimates.filter((e) => e.status === "draft").length}
                </strong>
              </button>
              <button
                className="flex w-full justify-between rounded-xl bg-cream p-4 text-left text-sm"
                onClick={() => onTab("payments")}
              >
                <span>Failed email receipts</span>
                <strong className={receiptFailures ? "text-destructive" : "text-forest"}>
                  {receiptFailures}
                </strong>
              </button>
            </div>
          </Panel>
          <section className="rounded-card border-b-4 border-gold bg-forest p-5 text-cream">
            <p className="eyebrow text-gold">County Line office</p>
            <p className="mt-3 text-sm leading-relaxed">
              Keep the scope clear, confirm the service date, and preserve the customer record.
              Estimates require a 50% deposit. No electrical work.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

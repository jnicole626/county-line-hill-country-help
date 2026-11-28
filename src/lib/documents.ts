// Pure money math for estimates and invoices. Amounts are whole cents.

export type LineItem = {
  date?: string;
  description: string;
  priceCents: number;
  qty: number;
};

export type DocTotals = {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
};

export function lineTotalCents(item: LineItem): number {
  return Math.round(item.priceCents * item.qty);
}

/** taxRate is a percent, e.g. 8.25 for 8.25%. */
export function docTotals(items: readonly LineItem[], taxRate: number): DocTotals {
  const subtotalCents = items.reduce((sum, i) => sum + lineTotalCents(i), 0);
  const taxCents = Math.round((subtotalCents * Math.max(0, taxRate)) / 100);
  return { subtotalCents, taxCents, totalCents: subtotalCents + taxCents };
}

export function depositCents(totalCents: number, depositPercent: number): number {
  return Math.round((totalCents * depositPercent) / 100);
}

export type InvoiceStatus = "unpaid" | "partial" | "paid";

export function balanceCents(totalCents: number, paidCents: number): number {
  return Math.max(0, totalCents - paidCents);
}

export function invoiceStatus(totalCents: number, paidCents: number): InvoiceStatus {
  if (paidCents <= 0) return totalCents <= 0 ? "paid" : "unpaid";
  return paidCents >= totalCents ? "paid" : "partial";
}

export function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function dollarsToCents(input: string): number {
  const n = Number(input.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/** Reads line items stored as JSON, dropping anything malformed. */
export function parseLineItems(value: unknown): LineItem[] {
  if (!Array.isArray(value)) return [];
  const out: LineItem[] = [];
  for (const raw of value) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const description = typeof r["description"] === "string" ? r["description"] : "";
    const priceCents = typeof r["priceCents"] === "number" ? r["priceCents"] : 0;
    const qty = typeof r["qty"] === "number" ? r["qty"] : 1;
    const item: LineItem = { description, priceCents, qty };
    if (typeof r["date"] === "string" && r["date"]) item.date = r["date"];
    out.push(item);
  }
  return out;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "check", label: "Check (Johnson City Bank)" },
  { value: "card", label: "Card" },
  { value: "other", label: "Other" },
] as const;

export const TIME_WINDOWS = ["Morning (7–11am)", "Midday (11am–2pm)", "Afternoon (2–6pm)", "Flexible"] as const;

export const JOB_STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};
export const ESTIMATE_STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  sent: "Sent to customer",
  accepted: "Accepted",
  declined: "Declined",
};

import type { LineItem } from "@/lib/documents";
import { docTotals } from "@/lib/documents";
import type { Customer, Estimate, Invoice, Job, WorkspaceData } from "@/lib/office-types";

export function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function requireDate(value: string, label = "Date"): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`${label} is required.`);
  const date = new Date(`${value}T12:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value)
    throw new Error(`${label} must be a valid calendar date.`);
  return value;
}
export function moneyInput(value: string, positive = false): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim()))
    throw new Error("Enter a nonnegative dollar amount with at most two decimal places.");
  const [dollars = "0", fraction = ""] = value.trim().split(".");
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || (positive && cents <= 0))
    throw new Error(
      positive
        ? "Amount must be greater than zero and within a safe range."
        : "Amount is too large.",
    );
  return cents;
}
export type ItemDraft = { description: string; price: string; qty: string; date: string };
export const blankItem = (): ItemDraft => ({ description: "", price: "", qty: "1", date: "" });
export function itemDrafts(items: LineItem[]): ItemDraft[] {
  return items.map((item) => ({
    description: item.description,
    price: (item.priceCents / 100).toFixed(2),
    qty: String(item.qty),
    date: item.date ?? "",
  }));
}
export function validateItems(
  rows: ItemDraft[],
  tax: string,
): { items: LineItem[]; taxRate: number } {
  if (!rows.length) throw new Error("Add at least one line item.");
  const items = rows.map((row, i) => {
    if (!row.description.trim()) throw new Error(`Line ${i + 1}: description is required.`);
    if (!/^\d+(\.\d{1,4})?$/.test(row.qty.trim()))
      throw new Error(`Line ${i + 1}: quantity must be a positive number (up to four decimals).`);
    const qty = Number(row.qty);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 1_000_000)
      throw new Error(
        `Line ${i + 1}: quantity must be greater than zero and no more than 1,000,000.`,
      );
    const priceCents = moneyInput(row.price);
    if (!Number.isSafeInteger(Math.round(priceCents * qty)))
      throw new Error(`Line ${i + 1}: total is too large.`);
    return {
      description: row.description.trim(),
      priceCents,
      qty,
      ...(row.date ? { date: requireDate(row.date, `Line ${i + 1} date`) } : {}),
    };
  });
  if (!/^\d+(\.\d{1,2})?$/.test(tax.trim()) || Number(tax) > 100)
    throw new Error("Tax must be between 0 and 100 percent, with at most two decimal places.");
  const taxRate = Number(tax);
  if (!Number.isSafeInteger(docTotals(items, taxRate).totalCents))
    throw new Error("Document total is too large.");
  return { items, taxRate };
}
export function requireCustomer(id: string, customers: Customer[]): Customer {
  const customer = customers.find((c) => c.id === id);
  if (!customer) throw new Error("Select an existing customer.");
  return customer;
}
export function validateRelations(
  customerId: string,
  estimate: Estimate | undefined,
  job: Job | undefined,
  invoice?: Invoice,
): void {
  if (estimate && estimate.customer_id !== customerId)
    throw new Error("Estimate must belong to the selected customer.");
  if (job && job.customer_id !== customerId)
    throw new Error("Job must belong to the selected customer.");
  if (invoice && invoice.customer_id !== customerId)
    throw new Error("Invoice must belong to the selected customer.");
  if (job?.estimate_id && estimate && job.estimate_id !== estimate.id)
    throw new Error("Job is linked to a different estimate.");
  if (invoice?.estimate_id && estimate && invoice.estimate_id !== estimate.id)
    throw new Error("Invoice is linked to a different estimate.");
}
export function appointmentMarker(id: string): string {
  return `[Appointment request: ${id}]`;
}
export function bookingMatchesCustomer(
  booking: WorkspaceData["bookings"][number],
  customer: Customer,
  data: WorkspaceData,
): boolean {
  return (
    data.estimates.some(
      (e) => e.booking_request_id === booking.id && e.customer_id === customer.id,
    ) ||
    Boolean(
      booking.email &&
      customer.email &&
      booking.email.trim().toLowerCase() === customer.email.trim().toLowerCase(),
    ) ||
    Boolean(
      booking.phone &&
      customer.phone &&
      booking.phone.replace(/\D/g, "") === customer.phone.replace(/\D/g, ""),
    )
  );
}
export function hasCustomerRelations(customer: Customer, data: WorkspaceData): boolean {
  return (
    Boolean(customer.user_id) ||
    [
      ...data.estimates,
      ...data.jobs,
      ...data.invoices,
      ...data.payments,
      ...data.appointmentRequests,
    ].some((r) => r.customer_id === customer.id) ||
    data.bookings.some((b) => bookingMatchesCustomer(b, customer, data))
  );
}
export function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The request could not be completed. Please try again.";
}

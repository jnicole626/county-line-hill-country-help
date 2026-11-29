import type { Customer, Estimate, Invoice, Payment, WorkspaceData } from "@/lib/office-types";

export type ResolvedDocument =
  | { kind: "estimate" | "agreement"; record: Estimate; customer: Customer }
  | { kind: "invoice"; record: Invoice; customer: Customer }
  | { kind: "receipt"; record: Payment; customer: Customer };
export function resolveDocument(
  kind: string,
  id: string,
  data: WorkspaceData,
  isStaff: boolean,
  userId: string,
): ResolvedDocument | null {
  // RLS is the security boundary; this extra ownership check also protects against an accidentally mixed client cache.
  const customers = data.customers.filter((customer) => isStaff || customer.user_id === userId);
  if (kind === "estimate" || kind === "agreement") {
    const record = data.estimates.find(
      (estimate) => estimate.id === id && (isStaff || estimate.status !== "draft"),
    );
    const customer = customers.find((customer) => customer.id === record?.customer_id);
    return record && customer ? { kind, record, customer } : null;
  }
  if (kind === "invoice") {
    const record = data.invoices.find((invoice) => invoice.id === id);
    const customer = customers.find((customer) => customer.id === record?.customer_id);
    return record && customer ? { kind, record, customer } : null;
  }
  if (kind === "receipt") {
    const record = data.payments.find((payment) => payment.id === id);
    const customer = customers.find((customer) => customer.id === record?.customer_id);
    return record && customer ? { kind, record, customer } : null;
  }
  return null;
}

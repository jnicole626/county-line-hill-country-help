import type { Customer, Estimate, Invoice, Payment, WorkspaceData } from "@/lib/office-types";
export const customerFixture: Customer = {
  id: "customer-1",
  user_id: "user-1",
  name: "Customer One",
  email: "customer@example.com",
  phone: "555-0100",
  address: "Hill Country property",
  notes: null,
  created_at: "2026-01-01T00:00:00Z",
};
export const estimateFixture: Estimate = {
  id: "estimate-1",
  number: 1001,
  customer_id: customerFixture.id,
  booking_request_id: null,
  created_at: "2026-01-01T00:00:00Z",
  issue_date: "2026-01-01",
  deposit_percent: 50,
  tax_rate: 8.25,
  title: "Property care",
  line_items: [{ description: "Lawn service", priceCents: 10000, qty: 2 }],
  notes: "Trim along the fence.",
  status: "sent",
  signed_at: null,
  signed_name: null,
};
export const invoiceFixture: Invoice = {
  id: "invoice-1",
  number: 2001,
  customer_id: customerFixture.id,
  estimate_id: estimateFixture.id,
  job_id: null,
  created_at: "2026-01-02T00:00:00Z",
  issue_date: "2026-01-02",
  tax_rate: 8.25,
  title: "Property care invoice",
  line_items: estimateFixture.line_items,
  notes: "Completed lawn service.",
};
export const paymentFixture: Payment = {
  id: "payment-1",
  customer_id: customerFixture.id,
  estimate_id: estimateFixture.id,
  invoice_id: null,
  amount_cents: 10825,
  method: "cash",
  kind: "deposit",
  paid_on: "2026-01-02",
  created_at: "2026-01-02T00:00:00Z",
  note: null,
};
export function workspaceFixture(): WorkspaceData {
  return {
    customers: [customerFixture],
    estimates: [estimateFixture],
    invoices: [invoiceFixture],
    payments: [paymentFixture],
    jobs: [],
    appointmentRequests: [],
    bookings: [],
  };
}

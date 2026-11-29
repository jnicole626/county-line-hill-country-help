import type { Tables } from '@/integrations/supabase/types';

export type Customer = Tables<'customers'>;
export type Estimate = Tables<'estimates'>;
export type Invoice = Tables<'invoices'>;
export type Job = Tables<'jobs'>;
export type AppointmentRequest = Tables<'appointment_requests'>;
export type BookingRequest = Tables<'booking_requests'>;
export type Payment = Tables<'payments'> & {
  receipt_status?: 'pending' | 'sending' | 'sent' | 'failed';
  receipt_error?: string | null;
  receipt_sent_at?: string | null;
  provider_payment_id?: string | null;
};
export type WorkspaceData = {
  customers: Customer[];
  estimates: Estimate[];
  invoices: Invoice[];
  jobs: Job[];
  payments: Payment[];
  appointmentRequests: AppointmentRequest[];
  bookings: BookingRequest[];
};
export const EMPTY_WORKSPACE: WorkspaceData = {
  customers: [], estimates: [], invoices: [], jobs: [], payments: [], appointmentRequests: [], bookings: [],
};

/** An estimate deposit is credited to only the earliest invoice for that estimate. */
export function paymentsForInvoice(invoice: Invoice, payments: Payment[], invoices: Invoice[]): Payment[] {
  const firstInvoice = invoice.estimate_id
    ? invoices.filter((i) => i.estimate_id === invoice.estimate_id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))[0]
    : undefined;
  return payments.filter((p) => p.customer_id === invoice.customer_id && (
    p.invoice_id === invoice.id ||
    (!p.invoice_id && p.estimate_id === invoice.estimate_id && Boolean(invoice.estimate_id) && firstInvoice?.id === invoice.id)
  ));
}
export function invoicePaidCents(invoice: Invoice, data: WorkspaceData): number {
  return paymentsForInvoice(invoice, data.payments, data.invoices).reduce((sum, p) => sum + p.amount_cents, 0);
}
export function estimatePaidCents(estimate: Estimate, data: WorkspaceData): number {
  return data.payments.filter((p) => p.estimate_id === estimate.id && p.customer_id === estimate.customer_id)
    .reduce((sum, p) => sum + p.amount_cents, 0);
}

import Stripe from 'stripe';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import type { Customer, Estimate, Invoice, Payment, WorkspaceData } from './office-types';
import { invoicePaidCents } from './office-types';
import { balanceCents, depositCents, docTotals, formatMoney, parseLineItems } from './documents';
import { COMPANY_NAME, OFFICE_PHONE_DISPLAY } from './site';

export const STAFF_EMAILS = ['jennrequenes@co-line-prop.com', 'jeremyrequenes@co-line-prop.com'] as const;
export function adminDb(): SupabaseClient { return supabaseAdmin as unknown as SupabaseClient; }
export function stripeClient(): Stripe {
  const key = process.env['STRIPE_SECRET_KEY'];
  if (!key) throw new Error('Online card payments are not connected yet. Please contact the office.');
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient(), maxNetworkRetries: 2 });
}
export function texasDate(): string { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date()); }
export function publicOrigin(requested?: string): string {
  const configured = process.env['PUBLIC_SITE_URL'] || 'https://county-line-hill-country-help.lovable.app';
  const allowed = new URL(configured).origin;
  if (new URL(configured).protocol !== 'https:') throw new Error('Configure a public HTTPS website URL.');
  if (requested && new URL(requested).origin !== allowed) throw new Error('Card checkout must start on the configured public website.');
  return allowed;
}
export async function authorizedCustomer(db: SupabaseClient, userId: string, customerId: string, allowStaff = false): Promise<Customer> {
  const { data, error } = await db.from('customers').select('*').eq('id', customerId).single();
  if (error || !data) throw new Error('Customer record unavailable.');
  const customer = data as Customer;
  if (customer.user_id !== userId) {
    if (!allowStaff || !(await isAuthorizedStaff(db, userId))) throw new Error('You cannot access this customer record.');
  }
  return customer;
}
export async function isAuthorizedStaff(db: SupabaseClient, userId: string): Promise<boolean> {
  const { data: role, error } = await db.from('user_roles').select('id').eq('user_id', userId).eq('role', 'staff').maybeSingle();
  if (error || !role) return false;
  const { data, error: authError } = await db.auth.admin.getUserById(userId);
  const user = data?.user;
  return !authError && Boolean(user?.email_confirmed_at) && STAFF_EMAILS.includes(user?.email?.toLowerCase() as typeof STAFF_EMAILS[number]);
}
export async function paymentDocument(db: SupabaseClient, type: 'invoice' | 'estimate', id: string) {
  const { data, error } = await db.from(type === 'invoice' ? 'invoices' : 'estimates').select('*').eq('id', id).single();
  if (error || !data || (type==='invoice' && data.deleted_at)) throw new Error('Document not found.');
  const document = data as Invoice | Estimate;
  const { data: payments, error: pError } = await db.from('payments').select('*').eq('customer_id', document.customer_id);
  if (pError) throw new Error('Cannot load the payment balance.');
  const total = docTotals(parseLineItems(document.line_items), document.tax_rate).totalCents;
  if (type === 'invoice') {
    const { data: invoices, error: iError } = await db.from('invoices').select('*').is('deleted_at',null).eq('customer_id', document.customer_id);
    if (iError) throw new Error('Cannot load invoices.');
    const records = { payments: payments as Payment[], invoices: invoices as Invoice[] } as WorkspaceData;
    return { document, amountCents: balanceCents(total, invoicePaidCents(document as Invoice, records)) };
  }
  const estimate = document as Estimate;
  if (estimate.status !== 'accepted') throw new Error('Please accept the estimate before paying the deposit.');
  const { data: invoice, error: invoiceError } = await db.from('invoices').select('id').is('deleted_at',null).eq('estimate_id', id).limit(1);
  if (invoiceError) throw new Error('Cannot check the invoice balance.');
  if (invoice?.length) throw new Error('This estimate has an invoice. Please pay that invoice instead.');
  const paid = (payments as Payment[]).filter((p) => p.estimate_id === id).reduce((sum, p) => sum + p.amount_cents, 0);
  return { document, amountCents: balanceCents(depositCents(total, 50), paid) };
}
export async function postPayment(input: {
  paymentId: string; customerId: string; invoiceId?: string | null | undefined; estimateId?: string | null | undefined;
  amountCents: number; method: 'cash' | 'check' | 'card'; paidOn: string; note?: string | undefined; providerPaymentId?: string | undefined;
}): Promise<Payment> {
  const { data, error } = await adminDb().rpc('record_portal_payment', {
    _id: input.paymentId, _customer_id: input.customerId, _invoice_id: input.invoiceId || null,
    _estimate_id: input.estimateId || null, _amount_cents: input.amountCents,
    _method: input.method, _paid_on: input.paidOn, _note: input.note || null,
    _provider_payment_id: input.providerPaymentId || null,
  });
  if (error || !data) throw new Error(error?.message || 'Payment was not recorded.');
  return data as Payment;
}
function htmlEscape(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
}
export async function sendReceipt(paymentId: string): Promise<{receiptStatus: string; receiptError?: string}> {
  const db = adminDb();
  const { data: claimed, error: claimError } = await db.rpc('claim_payment_receipt', { _payment_id: paymentId });
  if (claimError) return { receiptStatus: 'failed', receiptError: 'Receipt could not be queued. Payment remains recorded.' };
  if (!claimed) {
    const { data } = await db.from('payments').select('receipt_status,receipt_error').eq('id', paymentId).single();
    return { receiptStatus: data?.receipt_status || 'pending', receiptError: data?.receipt_error || undefined };
  }
  const payment = claimed as Payment;
  try {
    const { data: customer, error } = await db.from('customers').select('*').eq('id', payment.customer_id).single();
    if (error || !customer) throw new Error('Customer record unavailable.');
    if (!customer.email) throw new Error('Add the customer email before sending a receipt.');
    const key = process.env['RESEND_API_KEY'];
    const from = process.env['RECEIPT_FROM_EMAIL'];
    if (!key || !from) throw new Error('Receipt email is not connected yet. Payment is saved; connect the sender and retry.');
    let reference = 'Payment';
    let outstanding = '';
    if (payment.invoice_id) {
      const { document, amountCents } = await paymentDocument(db, 'invoice', payment.invoice_id);
      reference = `Invoice #${document.number}`;
      outstanding = `Invoice balance remaining: ${formatMoney(amountCents)}\n`;
    } else if (payment.estimate_id) {
      const { data: estimate } = await db.from('estimates').select('number').eq('id', payment.estimate_id).single();
      reference = `Estimate #${estimate?.number ?? ''} deposit`;
    }
    const method = payment.method === 'check' ? 'Check (Johnson City Bank)' : payment.method === 'cash' ? 'Cash' : 'Card';
    const text = `${COMPANY_NAME}\nPayment receipt\n\nHello ${customer.name},\n\nWe recorded ${formatMoney(payment.amount_cents)} for ${reference}.\nPayment date: ${payment.paid_on}\nMethod: ${method}\nReceipt reference: ${payment.id}\n${outstanding}\nYour payment history and invoice are available in your customer account:\n${publicOrigin()}/portal\n\nQuestions? Call ${OFFICE_PHONE_DISPLAY}.\nThank you for choosing County Line.`;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `countyline-receipt-${payment.id}` },
      body: JSON.stringify({ from, to: [customer.email], reply_to: 'jennrequenes@co-line-prop.com',
        subject: `${COMPANY_NAME} — ${reference} payment receipt`, text,
        html: `<div style="font-family:Arial,sans-serif;color:#1f3d2b;max-width:600px"><h1>${htmlEscape(COMPANY_NAME)}</h1><pre style="white-space:pre-wrap;font:inherit">${htmlEscape(text)}</pre></div>` }),
      signal: AbortSignal.timeout(12_000),
    });
    const result = await response.json() as { id?: string; message?: string };
    if (!response.ok || !result.id) throw new Error('The email provider did not accept the receipt. Check the verified sender and retry.');
    const { error: saveError } = await db.from('payments').update({ receipt_status: 'sent', receipt_error: null,
      receipt_sent_at: new Date().toISOString(), receipt_email_id: result.id }).eq('id', payment.id);
    if (saveError) return { receiptStatus: 'sending', receiptError: 'Email accepted; delivery record could not be saved. Contact the office before retrying.' };
    return { receiptStatus: 'sent' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Receipt email failed. Payment is still saved.';
    await db.from('payments').update({ receipt_status: 'failed', receipt_error: message.slice(0, 500) }).eq('id', payment.id);
    return { receiptStatus: 'failed', receiptError: message };
  }
}
export async function fulfillCheckout(sessionId: string, expectedUserId?: string): Promise<{confirmed:boolean;paymentId?:string}> {
  const db = adminDb();
  const session = await stripeClient().checkout.sessions.retrieve(sessionId);
  const { data: attempt, error } = await db.from('card_checkout_attempts').select('*').eq('session_id', sessionId).single();
  if (error || !attempt) throw new Error('Checkout session not recognized.');
  if (expectedUserId && attempt.created_by !== expectedUserId) throw new Error('This checkout belongs to another account.');
  if (session.payment_status !== 'paid') return { confirmed: false };
  if (session.mode !== 'payment' || session.currency !== 'usd' || session.amount_total !== attempt.amount_cents ||
    session.metadata?.['checkout_attempt_id'] !== attempt.id || session.metadata?.['customer_id'] !== attempt.customer_id ||
    session.client_reference_id !== attempt.created_by) throw new Error('Checkout payment does not match the saved invoice request.');
  const providerId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
  if (!providerId) throw new Error('Payment confirmation missing.');
  const { data: doc, error: docError } = await db.from(attempt.document_type === 'invoice' ? 'invoices' : 'estimates')
    .select('customer_id,estimate_id').eq('id', attempt.document_id).single();
  // Estimates have no estimate_id column; use a separate fallback read.
  let documentCustomer = doc?.customer_id;
  let estimateId = doc?.estimate_id;
  if (attempt.document_type === 'estimate') {
    const r = await db.from('estimates').select('customer_id').eq('id', attempt.document_id).single();
    documentCustomer = r.data?.customer_id; estimateId = attempt.document_id;
    if (r.error) throw new Error('Estimate unavailable for payment reconciliation.');
  } else if (docError) throw new Error('Invoice unavailable for payment reconciliation.');
  if (documentCustomer !== attempt.customer_id) throw new Error('Checkout customer mismatch.');
  const payment = await postPayment({ paymentId: attempt.id, customerId: attempt.customer_id,
    invoiceId: attempt.document_type === 'invoice' ? attempt.document_id : null, estimateId,
    amountCents: attempt.amount_cents, method: 'card', paidOn: texasDate(), providerPaymentId: providerId });
  const { error: saveError } = await db.from('card_checkout_attempts').update({ status: 'paid', payment_id: payment.id }).eq('id', attempt.id);
  if (saveError) throw new Error('Payment recorded; checkout reconciliation needs a retry.');
  await sendReceipt(payment.id);
  return { confirmed: true, paymentId: payment.id };
}

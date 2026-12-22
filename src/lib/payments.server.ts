import Stripe from 'stripe';
import { adminDb, postPayment, sendReceipt, texasDate } from './payment-ledger.server';
export * from './payment-ledger.server';

export function stripeClient(): Stripe {
  const key = process.env['STRIPE_SECRET_KEY'];
  if (!key) throw new Error('Online card payments are not connected yet. Please contact the office.');
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient(), maxNetworkRetries: 2 });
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

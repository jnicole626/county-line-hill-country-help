import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const manualPaymentSchema = z.object({
  paymentId: z.string().uuid(), customerId: z.string().uuid(), invoiceId: z.string().uuid().optional(),
  estimateId: z.string().uuid().optional(), amountCents: z.number().int().positive().max(100_000_000),
  method: z.enum(['cash', 'check']), paidOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), note: z.string().max(1000).optional(),
}).refine((value) => Boolean(value.invoiceId || value.estimateId), 'Select an invoice or estimate');

export const getPaymentSetup = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => ({
  cardReady: Boolean(process.env['STRIPE_SECRET_KEY'] && process.env['STRIPE_WEBHOOK_SECRET']),
  emailReady: Boolean(process.env['RESEND_API_KEY'] && process.env['RECEIPT_FROM_EMAIL']),
}));
export const recordManualPayment = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => manualPaymentSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { adminDb, isAuthorizedStaff, postPayment, sendReceipt } = await import('./payment-ledger.server');
    const db = adminDb();
    if (!(await isAuthorizedStaff(db, context.userId))) throw new Error('Office access required.');
    let estimateId = data.estimateId;
    if (data.invoiceId) {
      const { data: invoice, error } = await db.from('invoices').select('customer_id,estimate_id').eq('id', data.invoiceId).single();
      if (error || !invoice || invoice.customer_id !== data.customerId) throw new Error('Invoice/customer mismatch.');
      if (estimateId && estimateId !== invoice.estimate_id) throw new Error('Invoice/estimate mismatch.');
      estimateId = invoice.estimate_id || undefined;
    }
    const payment = await postPayment({ ...data, estimateId });
    try {
      const receipt = await sendReceipt(payment.id);
      return { payment, ...receipt };
    } catch (error) {
      console.error('Receipt processing failed after payment was saved', error);
      return { payment, receiptStatus: 'failed', receiptError: 'Payment saved. Receipt processing failed; do not record the payment again.' };
    }
  });
export const retryReceipt = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ paymentId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { adminDb, isAuthorizedStaff, sendReceipt } = await import('./payment-ledger.server');
    if (!(await isAuthorizedStaff(adminDb(), context.userId))) throw new Error('Office access required.');
    return sendReceipt(data.paymentId);
  });
export const createCardCheckout = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ documentType: z.enum(['invoice','estimate']), documentId: z.string().uuid(), origin: z.string().url() }).parse(data))
  .handler(async ({ data, context }) => {
    const { adminDb, stripeClient, paymentDocument, authorizedCustomer, publicOrigin } = await import('./payments.server');
    if (!process.env['STRIPE_WEBHOOK_SECRET']) throw new Error('Online card payments are not connected yet. Please contact the office.');
    const db = adminDb();
    const origin = publicOrigin(data.origin);
    const { document, amountCents } = await paymentDocument(db, data.documentType, data.documentId);
    const customer = await authorizedCustomer(db, context.userId, document.customer_id);
    if (amountCents <= 0) throw new Error('This document has no outstanding balance.');
    if (amountCents < 50) throw new Error('Card checkout requires at least $0.50. Please contact the office.');
    const id = crypto.randomUUID();
    const { error } = await db.from('card_checkout_attempts').insert({ id, created_by: context.userId, customer_id: customer.id,
      document_type: data.documentType, document_id: document.id, amount_cents: amountCents });
    if (error) throw new Error('Card checkout is unavailable. Complete the payment database setup.');
    const session = await stripeClient().checkout.sessions.create({
      mode: 'payment', payment_method_types: ['card'], customer_email: customer.email || context.claims.email,
      client_reference_id: context.userId, metadata: { checkout_attempt_id: id, customer_id: customer.id,
        user_id: context.userId, customer_name: customer.name, customer_email: customer.email || '', document_id: document.id },
      line_items: [{ price_data: { currency: 'usd', unit_amount: amountCents,
        product_data: { name: `County Line ${data.documentType === 'invoice' ? 'Invoice' : 'Estimate deposit'} #${document.number}` } }, quantity: 1 }],
      success_url: `${origin}/portal?checkout=returned&session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${origin}/portal?checkout=cancelled`,
    }, { idempotencyKey: `countyline-checkout-${id}` });
    const { error: saveError } = await db.from('card_checkout_attempts').update({ session_id: session.id }).eq('id', id);
    if (saveError || !session.url) {
      await stripeClient().checkout.sessions.expire(session.id);
      throw new Error('Checkout could not be saved. No payment has been taken. Please try again.');
    }
    return { url: session.url };
  });
export const confirmCardCheckout = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ sessionId: z.string().regex(/^cs_[a-zA-Z0-9_]+$/).max(300) }).parse(data))
  .handler(async ({ data, context }) => {
    const { fulfillCheckout } = await import('./payments.server');
    return fulfillCheckout(data.sessionId, context.userId);
  });

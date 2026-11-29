import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/stripe/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { stripeClient, fulfillCheckout, adminDb } = await import('@/lib/payments.server');
        const secret = process.env['STRIPE_WEBHOOK_SECRET'];
        if (!secret) return new Response('Payment webhook not configured', { status: 503 });
        const signature = request.headers.get('stripe-signature');
        if (!signature) return new Response('Missing signature', { status: 400 });
        const raw = await request.text();
        let event;
        try {
          event = await stripeClient().webhooks.constructEventAsync(raw, signature, secret);
        } catch {
          return new Response('Invalid signature', { status: 400 });
        }
        try {
          if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
            const db = adminDb();
            const { data: processed, error } = await db.from('processed_payment_events').select('event_id').eq('event_id', event.id).maybeSingle();
            if (error) return new Response('Payment event storage unavailable', { status: 503 });
            if (!processed) {
              const result = await fulfillCheckout(event.data.object.id);
              if (result.confirmed) {
                const { error: saveError } = await db.from('processed_payment_events').upsert({ event_id: event.id }, { onConflict: 'event_id' });
                if (saveError) return new Response('Retry reconciliation', { status: 503 });
              }
            }
          }
          return Response.json({ received: true });
        } catch {
          // Never log secrets, raw event payloads or customer financial details.
          return new Response('Payment reconciliation requires retry', { status: 503 });
        }
      },
    },
  },
});

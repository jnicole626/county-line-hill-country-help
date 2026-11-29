import type { Invoice, WorkspaceData } from "@/lib/office-types";
import { invoicePaidCents, paymentsForInvoice } from "@/lib/office-types";
import {
  balanceCents,
  docTotals,
  formatDate,
  formatMoney,
  invoiceStatus,
  parseLineItems,
} from "@/lib/documents";
import { CardCheckout } from "./card-checkout";
import { DocumentLink, DocumentTotals, LineItems, PaymentList } from "./document-parts";
import { Notice } from "./portal-ui";

export function InvoiceCard({
  invoice,
  data,
  setup,
}: {
  invoice: Invoice;
  data: WorkspaceData;
  setup: { cardReady: boolean; loading: boolean; error: boolean };
}) {
  const total = docTotals(parseLineItems(invoice.line_items), invoice.tax_rate).totalCents;
  const paid = invoicePaidCents(invoice, data);
  const balance = balanceCents(total, paid);
  const status = invoiceStatus(total, paid);
  const payments = paymentsForInvoice(invoice, data.payments, data.invoices);
  return (
    <article className="rounded-card border border-tan bg-surface p-5 md:p-7">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <p className="eyebrow text-pine">
            Invoice #{invoice.number} · {formatDate(invoice.issue_date)}
          </p>
          <h3 className="mt-2 font-display text-xl text-forest">{invoice.title}</h3>
        </div>
        <span className="h-fit rounded-full bg-cream px-3 py-1 text-xs font-semibold capitalize text-forest">
          {status === "partial" ? "Partially paid" : status}
        </span>
      </div>
      <div className="mt-5">
        <LineItems document={invoice} />
        <DocumentTotals document={invoice}>
          <div className="flex justify-between gap-4 pt-2">
            <dt>Payments / deposit credits</dt>
            <dd className="tabular-nums">{formatMoney(paid)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-tan pt-3 text-base font-bold text-forest">
            <dt>Remaining balance</dt>
            <dd className="tabular-nums">{formatMoney(balance)}</dd>
          </div>
        </DocumentTotals>
      </div>
      {invoice.notes && (
        <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed">{invoice.notes}</p>
      )}
      <div className="mt-2">
        <DocumentLink kind="invoice" id={invoice.id}>
          Print invoice
        </DocumentLink>
      </div>
      <section className="mt-4 border-t border-tan pt-5">
        <h4 className="mb-2 text-sm font-semibold text-forest">
          Payments credited to this invoice
        </h4>
        <PaymentList payments={payments} showCredit />
      </section>
      <div className="mt-5">
        {balance > 0 ? (
          <CardCheckout
            key={`${invoice.id}-${balance}`}
            documentType="invoice"
            documentId={invoice.id}
            amountCents={balance}
            cardReady={setup.cardReady}
            setupLoading={setup.loading}
            setupError={setup.error}
          />
        ) : (
          <Notice>This invoice is paid in full based on recorded payments.</Notice>
        )}
      </div>
    </article>
  );
}

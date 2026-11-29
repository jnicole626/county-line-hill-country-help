import { OFFICE_PHONE_DISPLAY } from "@/lib/site";
import {
  balanceCents,
  depositCents,
  docTotals,
  formatDate,
  formatMoney,
  parseLineItems,
} from "@/lib/documents";
import {
  estimatePaidCents,
  invoicePaidCents,
  paymentsForInvoice,
  type WorkspaceData,
} from "@/lib/office-types";
import { DocumentTotals, EstimateSignature, LineItems, PaymentList } from "./document-parts";
import { DocumentBrand } from "./document-brand";
import { paymentMethodLabel } from "./portal-helpers";
import type { ResolvedDocument } from "./resolve-document";

const printCss = `
@page { size: Letter; margin: 10mm; }
@media print {
  html, body { background: white !important; font-size: 10.5pt; }
  header[data-kit-shell-part], footer, [data-print-hide] { display: none !important; }
  [data-print-wrap] { padding: 0 !important; margin: 0 !important; max-width: none !important; }
  [data-print-document] { border: 0 !important; border-radius: 0 !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important; max-width: none !important; }
  [data-document-brand] { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  [data-print-document] table { font-size: 9.5pt; }
  [data-print-document] thead { display: table-header-group; }
  [data-print-document] tr, [data-print-document] dl, [data-print-keep] { break-inside: avoid; }
  [data-print-document] a { color: inherit; text-decoration: none; }
  [data-print-document] a[target='_blank'] { display: none !important; }
}
`;
export function PrintDocument({
  document,
  data,
}: {
  document: ResolvedDocument;
  data: WorkspaceData;
}) {
  const { customer } = document;
  const title =
    document.kind === "agreement"
      ? "Service agreement"
      : document.kind === "estimate"
        ? "Estimate"
        : document.kind === "invoice"
          ? "Invoice"
          : "Payment receipt";
  return (
    <>
      <style>{printCss}</style>
      <article
        data-print-document
        className="mx-auto max-w-4xl rounded-card border border-tan bg-surface p-4 shadow-sm md:p-8"
      >
        <DocumentBrand
          title={title}
          reference={
            document.kind === "receipt"
              ? document.record.id
              : `${document.kind === "agreement" ? "Estimate" : title} #${document.record.number}`
          }
          dateLabel={document.kind === "receipt" ? "Payment date" : "Issue date"}
          dateValue={formatDate(
            document.kind === "receipt" ? document.record.paid_on : document.record.issue_date,
          )}
        />
        <address
          data-print-keep
          className="my-6 rounded-lg border border-tan bg-cream/45 px-4 py-4 not-italic text-sm leading-relaxed md:px-5"
        >
          <p className="eyebrow text-pine">Prepared for</p>
          <p className="mt-2 font-semibold">{customer.name}</p>
          {customer.address && <p className="whitespace-pre-wrap">{customer.address}</p>}
          {customer.email && <p className="break-all">{customer.email}</p>}
          {customer.phone && <p>{customer.phone}</p>}
        </address>
        {document.kind === "receipt" ? (
          <ReceiptBody document={document} data={data} />
        ) : document.kind === "invoice" ? (
          <InvoiceBody document={document} data={data} />
        ) : (
          <EstimateBody document={document} data={data} />
        )}
        <p className="mt-8 border-t border-tan pt-4 text-xs leading-relaxed text-char/65">
          Questions about this {title.toLowerCase()}? Contact the County Line office at{" "}
          {OFFICE_PHONE_DISPLAY}. No electrical work.
        </p>
      </article>
    </>
  );
}
function EstimateBody({
  document,
  data,
}: {
  document: Extract<ResolvedDocument, { kind: "estimate" | "agreement" }>;
  data: WorkspaceData;
}) {
  const estimate = document.record;
  const total = docTotals(parseLineItems(estimate.line_items), estimate.tax_rate).totalCents;
  const deposit = depositCents(total, 50);
  const paid = estimatePaidCents(estimate, data);
  return (
    <>
      <h2 className="mb-4 font-display text-xl text-forest">{estimate.title}</h2>
      <LineItems document={estimate} />
      <DocumentTotals document={estimate}>
        <div className="flex justify-between gap-4 pt-2">
          <dt>50% deposit required</dt>
          <dd className="tabular-nums">{formatMoney(deposit)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Confirmed payments</dt>
          <dd className="tabular-nums">{formatMoney(paid)}</dd>
        </div>
        <div className="flex justify-between gap-4 font-semibold">
          <dt>Deposit remaining</dt>
          <dd className="tabular-nums">{formatMoney(balanceCents(deposit, paid))}</dd>
        </div>
      </DocumentTotals>
      <section className="mt-7 border-t border-tan pt-5">
        <h3 className="font-semibold text-forest">Scope & service notes</h3>
        {estimate.notes ? (
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{estimate.notes}</p>
        ) : (
          <p className="mt-3 text-sm">Scope is described in the line items above.</p>
        )}
        <p className="mt-3 text-sm leading-relaxed">
          A 50% deposit is required. No electrical work.
        </p>
      </section>
      <div data-print-keep>
        <p className="mt-5 text-sm font-semibold">Status: {estimate.status}</p>
        <EstimateSignature estimate={estimate} />
      </div>
      {!estimate.signed_at && (
        <p data-print-hide className="mt-4 text-sm text-char/65">
          This copy is unsigned. Customers can accept a sent estimate only from their own
          authenticated customer portal with explicit consent and their typed full name.
        </p>
      )}
    </>
  );
}
function InvoiceBody({
  document,
  data,
}: {
  document: Extract<ResolvedDocument, { kind: "invoice" }>;
  data: WorkspaceData;
}) {
  const invoice = document.record;
  const total = docTotals(parseLineItems(invoice.line_items), invoice.tax_rate).totalCents;
  const paid = invoicePaidCents(invoice, data);
  const payments = paymentsForInvoice(invoice, data.payments, data.invoices);
  const estimate = data.estimates.find((estimate) => estimate.id === invoice.estimate_id);
  return (
    <>
      <h2 className="mb-4 font-display text-xl text-forest">{invoice.title}</h2>
      <LineItems document={invoice} />
      <DocumentTotals document={invoice}>
        <div className="flex justify-between gap-4 pt-2">
          <dt>Payments / deposit credits</dt>
          <dd className="tabular-nums">{formatMoney(paid)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-tan pt-3 text-base font-bold text-forest">
          <dt>Remaining balance</dt>
          <dd className="tabular-nums">{formatMoney(balanceCents(total, paid))}</dd>
        </div>
      </DocumentTotals>
      {invoice.notes && (
        <section className="mt-7">
          <h3 className="font-semibold text-forest">Service notes</h3>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{invoice.notes}</p>
        </section>
      )}
      <section className="mt-7 border-t border-tan pt-5">
        <h3 className="mb-3 font-semibold text-forest">Payment history & credited deposits</h3>
        <PaymentList payments={payments} showCredit />
        <p className="mt-3 text-xs text-char/65">
          Estimate deposits shown here are credited once to this invoice.
        </p>
      </section>
      {estimate?.signed_at && (
        <div data-print-keep>
          <h3 className="mt-7 font-semibold text-forest">Related estimate #{estimate.number}</h3>
          <EstimateSignature estimate={estimate} />
        </div>
      )}
    </>
  );
}
function ReceiptBody({
  document,
  data,
}: {
  document: Extract<ResolvedDocument, { kind: "receipt" }>;
  data: WorkspaceData;
}) {
  const payment = document.record;
  const invoice = data.invoices.find((invoice) => invoice.id === payment.invoice_id);
  const estimate = data.estimates.find((estimate) => estimate.id === payment.estimate_id);
  return (
    <>
      <dl className="space-y-4 rounded-lg border border-tan bg-cream p-5 text-sm">
        <div className="flex flex-wrap justify-between gap-3 text-xl font-bold text-forest">
          <dt>Amount received</dt>
          <dd>{formatMoney(payment.amount_cents)}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-3">
          <dt>Payment method</dt>
          <dd className="font-semibold">{paymentMethodLabel(payment.method)}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-3">
          <dt>Payment date</dt>
          <dd>{formatDate(payment.paid_on)}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-3">
          <dt>Payment type</dt>
          <dd>{payment.kind === "deposit" ? "Estimate deposit" : "Payment"}</dd>
        </div>
        {invoice && (
          <div className="flex flex-wrap justify-between gap-3">
            <dt>Applied to invoice</dt>
            <dd>#{invoice.number}</dd>
          </div>
        )}
        {estimate && (
          <div className="flex flex-wrap justify-between gap-3">
            <dt>Related estimate</dt>
            <dd>#{estimate.number}</dd>
          </div>
        )}
      </dl>
      {payment.note && (
        <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed">{payment.note}</p>
      )}
      <p className="mt-5 text-sm leading-relaxed">
        This receipt acknowledges the recorded payment above. It does not by itself indicate that
        every invoice is paid in full. Refer to the invoice for its remaining balance.
      </p>
    </>
  );
}

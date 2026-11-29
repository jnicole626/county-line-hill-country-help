import { Link } from "@tanstack/react-router";
import {
  docTotals,
  formatDate,
  formatMoney,
  lineTotalCents,
  parseLineItems,
} from "@/lib/documents";
import type { Estimate, Invoice, Payment } from "@/lib/office-types";
import { paymentMethodLabel, signatureDate } from "./portal-helpers";

export function DocumentLink({
  kind,
  id,
  children,
}: {
  kind: "estimate" | "agreement" | "invoice" | "receipt";
  id: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      to="/documents/$kind/$id"
      params={{ kind, id }}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center text-sm font-semibold text-forest underline underline-offset-4"
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </Link>
  );
}
export function LineItems({ document }: { document: Estimate | Invoice }) {
  const items = parseLineItems(document.line_items);
  return (
    <div className="overflow-x-auto rounded-lg border border-tan">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Service line items for {document.title}</caption>
        <thead className="bg-forest text-cream">
          <tr>
            <th
              scope="col"
              className="px-3 py-3 pr-4 text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              Service / description
            </th>
            <th
              scope="col"
              className="px-2 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              Qty
            </th>
            <th
              scope="col"
              className="px-2 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              Rate
            </th>
            <th
              scope="col"
              className="px-3 py-3 pl-2 text-right text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {items.length ? (
            items.map((item, index) => (
              <tr key={index} className="border-b border-tan/70 align-top even:bg-cream/35">
                <td className="min-w-36 px-3 py-3 pr-4">
                  <span className="whitespace-pre-wrap break-words">{item.description}</span>
                  {item.date && (
                    <span className="mt-1 block text-xs text-char/65">{formatDate(item.date)}</span>
                  )}
                </td>
                <td className="px-2 py-3 text-right tabular-nums">{item.qty}</td>
                <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums">
                  {formatMoney(item.priceCents)}
                </td>
                <td className="whitespace-nowrap px-3 py-3 pl-2 text-right tabular-nums">
                  {formatMoney(lineTotalCents(item))}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} className="px-3 py-4 text-char/65">
                No line items recorded. Contact the office for details.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
export function DocumentTotals({
  document,
  children,
}: {
  document: Estimate | Invoice;
  children?: React.ReactNode;
}) {
  const totals = docTotals(parseLineItems(document.line_items), document.tax_rate);
  return (
    <dl className="ml-auto mt-5 max-w-sm space-y-2 rounded-lg border border-tan bg-cream/55 p-4 text-sm">
      <div className="flex justify-between gap-4">
        <dt>Subtotal</dt>
        <dd className="tabular-nums">{formatMoney(totals.subtotalCents)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Tax ({document.tax_rate}%)</dt>
        <dd className="tabular-nums">{formatMoney(totals.taxCents)}</dd>
      </div>
      <div className="flex justify-between gap-4 border-t-2 border-forest pt-3 text-base font-bold text-forest">
        <dt>Total</dt>
        <dd className="tabular-nums">{formatMoney(totals.totalCents)}</dd>
      </div>
      {children}
    </dl>
  );
}
export function EstimateSignature({ estimate }: { estimate: Estimate }) {
  return estimate.signed_at && estimate.signed_name ? (
    <div className="mt-5 rounded-lg border border-forest/20 bg-cream p-4 text-sm">
      <p className="font-semibold text-forest">Accepted by {estimate.signed_name}</p>
      <p className="mt-1">Signed {signatureDate(estimate.signed_at)}</p>
    </div>
  ) : (
    <p className="mt-5 text-sm text-char/65">Not yet signed by the customer.</p>
  );
}
export function PaymentList({
  payments,
  showCredit = false,
}: {
  payments: Payment[];
  showCredit?: boolean;
}) {
  return payments.length ? (
    <ul className="divide-y divide-tan">
      {payments.map((payment) => (
        <li
          key={payment.id}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3 text-sm"
        >
          <div>
            <p className="font-semibold">
              {formatMoney(payment.amount_cents)} · {paymentMethodLabel(payment.method)}
            </p>
            <p className="mt-1 text-xs text-char/65">
              {formatDate(payment.paid_on)}
              {showCredit && !payment.invoice_id && payment.estimate_id
                ? " · Estimate deposit credited once"
                : ""}
            </p>
          </div>
          <DocumentLink kind="receipt" id={payment.id}>
            Print receipt
          </DocumentLink>
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-sm text-char/65">No confirmed payments recorded.</p>
  );
}

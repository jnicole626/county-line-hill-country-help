import { useState, type FormEvent } from "react";
import type { Estimate, WorkspaceData } from "@/lib/office-types";
import { estimatePaidCents } from "@/lib/office-types";
import {
  balanceCents,
  depositCents,
  docTotals,
  ESTIMATE_STATUS_LABEL,
  formatDate,
  formatMoney,
  parseLineItems,
} from "@/lib/documents";
import { signEstimate } from "@/lib/office-client";
import { CardCheckout } from "./card-checkout";
import { DocumentLink, DocumentTotals, EstimateSignature, LineItems } from "./document-parts";
import { fieldClass, Notice, primaryButton } from "./portal-ui";

type SetupState = { cardReady: boolean; loading: boolean; error: boolean };
export function EstimateCard({
  estimate,
  data,
  setup,
  refresh,
}: {
  estimate: Estimate;
  data: WorkspaceData;
  setup: SetupState;
  refresh: () => Promise<unknown>;
}) {
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const total = docTotals(parseLineItems(estimate.line_items), estimate.tax_rate).totalCents;
  const deposit = depositCents(total, 50);
  const paid = estimatePaidCents(estimate, data);
  const depositBalance = balanceCents(deposit, paid);
  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (estimate.status !== "sent" || !agreed || name.trim().length < 2) {
      setError(
        "Review the agreement, check the consent box, and type your full name before signing.",
      );
      return;
    }
    setBusy(true);
    try {
      await signEstimate(estimate.id, name.trim());
      setMessage("Your acceptance was saved. Refreshing the signed agreement…");
      setAgreed(false);
      setName("");
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "The estimate was not signed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="rounded-card border border-tan bg-surface p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-pine">
            Estimate #{estimate.number} · {formatDate(estimate.issue_date)}
          </p>
          <h3 className="mt-2 font-display text-xl text-forest">{estimate.title}</h3>
        </div>
        <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-forest">
          {ESTIMATE_STATUS_LABEL[estimate.status] ?? estimate.status}
        </span>
      </div>
      <div className="mt-5">
        <LineItems document={estimate} />
        <DocumentTotals document={estimate}>
          <div className="flex justify-between gap-4 pt-2">
            <dt>50% deposit required</dt>
            <dd className="font-semibold tabular-nums">{formatMoney(deposit)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Confirmed payments</dt>
            <dd className="tabular-nums">{formatMoney(paid)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Deposit remaining</dt>
            <dd className="font-semibold tabular-nums">{formatMoney(depositBalance)}</dd>
          </div>
        </DocumentTotals>
      </div>
      <div className="mt-5 border-t border-tan pt-4">
        <h4 className="text-sm font-semibold text-forest">Scope & service agreement</h4>
        {estimate.notes && (
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{estimate.notes}</p>
        )}
        <p className="mt-3 text-sm">A 50% deposit is required. No electrical work.</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5">
        <DocumentLink kind="estimate" id={estimate.id}>
          Print estimate
        </DocumentLink>
        <DocumentLink kind="agreement" id={estimate.id}>
          Read / print service agreement
        </DocumentLink>
      </div>
      <EstimateSignature estimate={estimate} />
      {error && (
        <div className="mt-4">
          <Notice error>{error}</Notice>
        </div>
      )}
      {message && (
        <div className="mt-4">
          <Notice>{message}</Notice>
        </div>
      )}
      {estimate.status === "sent" && !estimate.signed_at && (
        <form
          onSubmit={(event) => void accept(event)}
          aria-busy={busy}
          className="mt-6 space-y-4 rounded-lg border border-tan bg-cream p-4 md:p-5"
        >
          <h4 className="font-semibold text-forest">Accept this estimate & service agreement</h4>
          <label className="block text-sm font-semibold" htmlFor={`signature-${estimate.id}`}>
            Your full name
            <input
              id={`signature-${estimate.id}`}
              required
              autoComplete="name"
              minLength={2}
              maxLength={200}
              disabled={busy}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={`mt-2 ${fieldClass}`}
            />
          </label>
          <label
            className="flex items-start gap-3 text-sm leading-relaxed"
            htmlFor={`consent-${estimate.id}`}
          >
            <input
              id={`consent-${estimate.id}`}
              type="checkbox"
              required
              disabled={busy}
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-forest"
            />
            <span>
              I have reviewed and agree to the scope, line items, tax and total above, the 50%
              deposit requirement, and no electrical work. I am the customer and consent to use my
              typed full name as my electronic signature for this estimate and service agreement.
            </span>
          </label>
          <button
            type="submit"
            disabled={busy || !agreed || name.trim().length < 2}
            className={primaryButton}
          >
            {busy ? "Saving your signature…" : "Agree & sign estimate"}
          </button>
        </form>
      )}
      {estimate.status === "accepted" && (
        <div className="mt-6 border-t border-tan pt-5">
          {depositBalance > 0 ? (
            <CardCheckout
              key={`${estimate.id}-${depositBalance}`}
              documentType="estimate"
              documentId={estimate.id}
              amountCents={depositBalance}
              cardReady={setup.cardReady}
              setupLoading={setup.loading}
              setupError={setup.error}
            />
          ) : (
            <Notice>
              Your 50% deposit is covered by confirmed payments. Any remaining invoice balance is
              listed separately below.
            </Notice>
          )}
        </div>
      )}
      {estimate.status === "sent" && (
        <p className="mt-4 text-xs text-char/65">
          Accept the estimate before paying its deposit. Signing does not itself collect a payment.
        </p>
      )}
    </article>
  );
}

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordManualPayment, retryReceipt, getPaymentSetup } from "@/lib/payment.functions";
import {
  balanceCents,
  depositCents,
  docTotals,
  formatMoney,
  formatDate,
  parseLineItems,
} from "@/lib/documents";
import { estimatePaidCents, invoicePaidCents } from "@/lib/office-types";
import type { Payment, WorkspaceData } from "@/lib/office-types";
import {
  localToday,
  requireDate,
  requireCustomer,
  moneyInput,
  validateRelations,
  errorMessage,
} from "./validation";
import {
  Panel,
  Empty,
  CustomerSelect,
  TextField,
  NotesField,
  Field,
  selectClass,
  RecordCard,
  Status,
  DocumentLink,
  customerName,
  ErrorBox,
} from "./shared";

type ManualPayload = {
  paymentId: string;
  customerId: string;
  invoiceId?: string;
  estimateId?: string;
  amountCents: number;
  method: "cash" | "check";
  paidOn: string;
  note?: string;
};
type ReceiptResult = { receiptStatus: string; receiptError?: string };
export function pendingPaymentKey(userId: string): string {
  return `countyline:pending-manual-payment:${userId}`;
}
export function parsePendingPayment(value: string | null): ManualPayload | null {
  if (!value) return null;
  try {
    const p = JSON.parse(value) as Partial<ManualPayload>;
    if (
      typeof p.paymentId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        p.paymentId,
      ) ||
      typeof p.customerId !== "string" ||
      !p.customerId ||
      !Number.isSafeInteger(p.amountCents) ||
      Number(p.amountCents) <= 0 ||
      !["cash", "check"].includes(p.method ?? "") ||
      typeof p.paidOn !== "string"
    )
      return null;
    requireDate(p.paidOn);
    if (
      (p.invoiceId !== undefined && typeof p.invoiceId !== "string") ||
      (p.estimateId !== undefined && typeof p.estimateId !== "string") ||
      (p.note !== undefined && typeof p.note !== "string")
    )
      return null;
    if (!p.invoiceId && !p.estimateId) return null;
    return p as ManualPayload;
  } catch {
    return null;
  }
}
export function PaymentsTab({
  data,
  userId,
  refresh,
}: {
  data: WorkspaceData;
  userId: string;
  refresh: () => Promise<unknown>;
}) {
  const setup = useServerFn(getPaymentSetup);
  const retry = useServerFn(retryReceipt);
  const [readiness, setReadiness] = useState<{ cardReady: boolean; emailReady: boolean } | null>(
    null,
  );
  const [setupError, setSetupError] = useState<string | null>(null);
  const [busyReceipt, setBusyReceipt] = useState<string | null>(null);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, ReceiptResult>>({});
  useEffect(() => {
    let active = true;
    void setup()
      .then((value) => {
        if (active) setReadiness(value);
      })
      .catch((err: unknown) => {
        if (active) setSetupError(errorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [setup]);
  const retryPaymentReceipt = async (id: string) => {
    if (busyReceipt) return;
    setBusyReceipt(id);
    setReceiptError(null);
    try {
      const result = await retry({ data: { paymentId: id } });
      setOverrides((existing) => ({ ...existing, [id]: result }));
      await refresh();
    } catch (err) {
      setReceiptError(errorMessage(err));
    } finally {
      setBusyReceipt(null);
    }
  };
  return (
    <div className="space-y-5">
      <Panel
        title="Payment services"
        description="Manual payments are real account entries. Receipt delivery is tracked separately."
      >
        {readiness ? (
          <div className="flex flex-wrap gap-3 text-sm">
            <span>
              Online cards: <strong>{readiness.cardReady ? "Configured" : "Not configured"}</strong>
            </span>
            <span>
              Email receipts:{" "}
              <strong>{readiness.emailReady ? "Configured" : "Not configured"}</strong>
            </span>
          </div>
        ) : (
          <p role="status" className="text-sm">
            {setupError ? "Service setup could not be checked." : "Checking service configuration…"}
          </p>
        )}
        <ErrorBox message={setupError} />
        {readiness && !readiness.emailReady && (
          <p className="mt-3 text-sm text-char/65">
            Cash/check payments can still be recorded. Email receipt delivery will report
            unavailable until the sender is configured; retry the receipt later, not the payment.
          </p>
        )}
      </Panel>
      <ManualPaymentForm data={data} userId={userId} refresh={refresh} />
      <Panel
        title="Payment history"
        description="Recorded cash, Johnson City Bank checks and confirmed online payments."
      >
        <ErrorBox message={receiptError} />
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          {data.payments.map((p) => {
            const invoice = data.invoices.find((i) => i.id === p.invoice_id);
            const estimate = data.estimates.find(
              (e) => e.id === (p.estimate_id ?? invoice?.estimate_id),
            );
            const status = overrides[p.id]?.receiptStatus ?? p.receipt_status ?? "pending";
            const deliveryError = overrides[p.id] ? overrides[p.id]?.receiptError : p.receipt_error;
            return (
              <RecordCard key={p.id}>
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold text-forest">
                    {customerName(p.customer_id, data.customers)}
                  </h3>
                  <span className="font-display text-lg text-forest">
                    {formatMoney(p.amount_cents)}
                  </span>
                </div>
                <p className="mt-2 text-sm">
                  {formatDate(p.paid_on)} ·{" "}
                  {p.method === "check"
                    ? "Check (Johnson City Bank)"
                    : p.method === "cash"
                      ? "Cash"
                      : p.method === "card"
                        ? "Card"
                        : p.method}
                </p>
                <p className="mt-2 text-xs text-char/65">
                  {invoice
                    ? `Invoice #${invoice.number}`
                    : p.invoice_id
                      ? "Invoice unavailable"
                      : "Estimate deposit"}
                  {estimate
                    ? ` · Estimate #${estimate.number}`
                    : p.estimate_id
                      ? " · Estimate unavailable"
                      : ""}
                </p>
                {p.note && <p className="mt-2 whitespace-pre-wrap text-sm">{p.note}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-xs">Email receipt:</span>
                  <Status value={status} />
                  <DocumentLink kind="receipt" id={p.id} />
                  {status === "failed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={Boolean(busyReceipt)}
                      onClick={() => void retryPaymentReceipt(p.id)}
                    >
                      {busyReceipt === p.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Retry receipt only
                    </Button>
                  )}
                </div>
                {deliveryError && (
                  <p role="alert" className="mt-3 break-words text-sm text-destructive">
                    {deliveryError}
                  </p>
                )}
              </RecordCard>
            );
          })}
        </div>
        {!data.payments.length && <Empty>No confirmed payments recorded.</Empty>}
      </Panel>
    </div>
  );
}
export function ManualPaymentForm({
  data,
  userId,
  refresh,
}: {
  data: WorkspaceData;
  userId: string;
  refresh: () => Promise<unknown>;
}) {
  const record = useServerFn(recordManualPayment);
  const [customer, setCustomer] = useState("");
  const [targetKind, setTargetKind] = useState<"invoice" | "estimate">("invoice");
  const [targetId, setTargetId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"cash" | "check">("cash");
  const [date, setDate] = useState(localToday());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [restored, setRestored] = useState(false);
  const [result, setResult] = useState<{
    payment: Payment;
    receiptStatus: string;
    receiptError?: string;
  } | null>(null);
  const payload = useRef<ManualPayload | null>(null);
  const busyRef = useRef(false);
  const clearStorage = () => {
    try {
      sessionStorage.removeItem(pendingPaymentKey(userId));
    } catch {
      /* The in-memory guard is still authoritative during this session. */
    }
  };
  useEffect(() => {
    try {
      const existing = parsePendingPayment(sessionStorage.getItem(pendingPaymentKey(userId)));
      if (existing) {
        payload.current = existing;
        setPending(true);
        setCustomer(existing.customerId);
        setTargetKind(existing.invoiceId ? "invoice" : "estimate");
        setTargetId(existing.invoiceId ?? existing.estimateId ?? "");
        setAmount((existing.amountCents / 100).toFixed(2));
        setMethod(existing.method);
        setDate(existing.paidOn);
        setNote(existing.note ?? "");
      }
    } catch {
      setStorageWarning(
        "Browser session storage is unavailable. Keep this tab open if a payment attempt needs retrying.",
      );
    }
    setRestored(true);
  }, [userId]);
  useEffect(() => {
    const saved = payload.current && data.payments.find((p) => p.id === payload.current?.paymentId);
    if (saved && !result) {
      setResult({
        payment: saved,
        receiptStatus: saved.receipt_status ?? "pending",
        ...(saved.receipt_error ? { receiptError: saved.receipt_error } : {}),
      });
      setPending(false);
      clearStorage();
    }
  }, [data.payments, result, userId]);
  const targetInvoice =
    targetKind === "invoice" ? data.invoices.find((i) => i.id === targetId) : undefined;
  const targetEstimate =
    targetKind === "estimate" ? data.estimates.find((e) => e.id === targetId) : undefined;
  const balance = targetInvoice
    ? balanceCents(
        docTotals(parseLineItems(targetInvoice.line_items), targetInvoice.tax_rate).totalCents,
        invoicePaidCents(targetInvoice, data),
      )
    : targetEstimate
      ? balanceCents(
          depositCents(
            docTotals(parseLineItems(targetEstimate.line_items), targetEstimate.tax_rate)
              .totalCents,
            50,
          ),
          estimatePaidCents(targetEstimate, data),
        )
      : null;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busyRef.current || result || !restored) return;
    setError(null);
    try {
      if (!payload.current) {
        requireCustomer(customer, data.customers);
        if (targetKind === "invoice" && !targetInvoice)
          throw new Error("Select the invoice being paid.");
        if (targetKind === "estimate" && (!targetEstimate || targetEstimate.status !== "accepted"))
          throw new Error("Select a customer-accepted estimate for the deposit.");
        validateRelations(customer, targetEstimate, undefined, targetInvoice);
        const amountCents = moneyInput(amount, true);
        if (balance === null || amountCents > balance)
          throw new Error(
            "Payment must not exceed the remaining invoice balance or required deposit.",
          );
        requireDate(date, "Payment date");
        if (date > localToday()) throw new Error("Payment date must not be in the future.");
        payload.current = {
          paymentId: crypto.randomUUID(),
          customerId: customer,
          ...(targetInvoice ? { invoiceId: targetInvoice.id } : {}),
          ...(targetEstimate ? { estimateId: targetEstimate.id } : {}),
          amountCents,
          method,
          paidOn: date,
          ...(note.trim() ? { note: note.trim() } : {}),
        };
        setPending(true);
        try {
          sessionStorage.setItem(pendingPaymentKey(userId), JSON.stringify(payload.current));
        } catch {
          setStorageWarning(
            "This payment attempt is retained in this tab only. Keep the tab open and use Retry if needed.",
          );
        }
      }
      const known = data.payments.find((p) => p.id === payload.current?.paymentId);
      if (known) {
        setResult({
          payment: known,
          receiptStatus: known.receipt_status ?? "pending",
          ...(known.receipt_error ? { receiptError: known.receipt_error } : {}),
        });
        clearStorage();
        setPending(false);
        return;
      }
      busyRef.current = true;
      setBusy(true);
      const saved = await record({ data: payload.current });
      setResult(saved);
      setPending(false);
      clearStorage();
      await refresh().catch((err: unknown) =>
        setError(
          `Payment recorded. The list could not refresh: ${errorMessage(err)}. Do not record it again.`,
        ),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  const reset = () => {
    if (!result || busy) return;
    payload.current = null;
    setResult(null);
    setPending(false);
    setAmount("");
    setNote("");
    setError(null);
    setTargetId("");
    setDate(localToday());
  };
  return (
    <Panel
      title="Record cash or check"
      description="Record money already received. Check payments are labeled Johnson City Bank."
    >
      {result ? (
        <div className="space-y-3" role="status">
          <p className="font-semibold text-forest">
            Payment recorded: {formatMoney(result.payment.amount_cents)}.
          </p>
          <p className="text-sm">
            This payment will not be submitted again. Email receipt:{" "}
            <Status value={result.receiptStatus} />
          </p>
          {result.receiptError && <ErrorBox message={result.receiptError} />}
          {result.receiptStatus === "failed" && (
            <p className="text-sm">
              The payment is saved. Use “Retry receipt only” in payment history; do not record
              another payment to fix delivery.
            </p>
          )}
          <DocumentLink kind="receipt" id={result.payment.id} />
          <ErrorBox message={error} />
          <div>
            <Button variant="outline" onClick={reset}>
              Record a different payment
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {pending && (
            <p role="status" className="rounded-xl bg-gold/20 p-3 text-sm">
              A payment attempt is awaiting confirmation. Details are locked; retry uses the same
              payment ID. Do not start a new payment for the same money.
            </p>
          )}
          <fieldset disabled={busy || pending || !restored} className="grid gap-4 sm:grid-cols-2">
            <CustomerSelect
              data={data.customers}
              value={customer}
              onChange={(id) => {
                setCustomer(id);
                setTargetId("");
              }}
            />
            <Field label="Apply payment to">
              <select
                className={selectClass}
                value={targetKind}
                onChange={(e) => {
                  setTargetKind(e.target.value as "invoice" | "estimate");
                  setTargetId("");
                }}
              >
                <option value="invoice">Invoice balance</option>
                <option value="estimate">Accepted estimate deposit</option>
              </select>
            </Field>
            <Field label={targetKind === "invoice" ? "Invoice" : "Accepted estimate"}>
              <select
                className={selectClass}
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                required
              >
                <option value="">Select document</option>
                {targetKind === "invoice"
                  ? data.invoices
                      .filter((i) => i.customer_id === customer)
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          Invoice #{i.number} · {i.title}
                        </option>
                      ))
                  : data.estimates
                      .filter((e) => e.customer_id === customer && e.status === "accepted")
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          Estimate #{e.number} · {e.title}
                        </option>
                      ))}
              </select>
            </Field>
            <TextField label="Amount ($)" value={amount} onChange={setAmount} required />
            <Field label="Method">
              <select
                className={selectClass}
                value={method}
                onChange={(e) => setMethod(e.target.value as "cash" | "check")}
              >
                <option value="cash">Cash</option>
                <option value="check">Check (Johnson City Bank)</option>
              </select>
            </Field>
            <TextField label="Date received" type="date" value={date} onChange={setDate} required />
            <div className="sm:col-span-2">
              <NotesField
                label="Payment note / check reference (optional)"
                value={note}
                onChange={setNote}
              />
            </div>
          </fieldset>
          {balance !== null && (
            <p className="text-sm text-pine">
              {targetKind === "invoice" ? "Invoice balance" : "Remaining required 50% deposit"}:{" "}
              <strong>{formatMoney(balance)}</strong>
            </p>
          )}
          <ErrorBox message={error} />
          {storageWarning && <p className="text-xs text-char/65">{storageWarning}</p>}
          <Button type="submit" disabled={busy || !restored || !data.customers.length}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Recording…" : pending ? "Retry same payment" : "Record payment received"}
          </Button>
        </form>
      )}
    </Panel>
  );
}

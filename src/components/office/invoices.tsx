import {DeleteRecord,DeletedRecords} from './office-trash';
import { ManualPaymentForm } from "./payments";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveInvoice, lineItemsJson } from "@/lib/office-client";
import {
  docTotals,
  formatMoney,
  formatDate,
  parseLineItems,
  balanceCents,
  invoiceStatus,
} from "@/lib/documents";
import { invoicePaidCents, paymentsForInvoice } from "@/lib/office-types";
import type { Invoice, WorkspaceData } from "@/lib/office-types";
import {
  localToday,
  requireDate,
  requireCustomer,
  validateItems,
  itemDrafts,
  blankItem,
  validateRelations,
} from "./validation";
import { LineItemsEditor } from "./line-items";
import {
  Panel,
  Empty,
  Modal,
  SaveForm,
  CustomerSelect,
  TextField,
  NotesField,
  Field,
  selectClass,
  RecordCard,
  Status,
  DocumentLink,
  customerName,
} from "./shared";

export function InvoicesTab({
  userId,
  data,
  refresh,
}: {
  userId: string;
  data: WorkspaceData;
  refresh: () => Promise<unknown>;
}) {
  const [pay, setPay] = useState<{ invoice: Invoice; due: number } | null>(null);
  const [edit, setEdit] = useState<Invoice | "new" | null>(null);
  return (
    <Panel
      title="Invoices"
      description="Create a numbered invoice from an estimate, with an optional related job. Deposits are credited once."
      action={
        <Button onClick={() => setEdit("new")} disabled={!data.estimates.length}>
          <Plus className="h-4 w-4" />
          Create invoice
        </Button>
      }
    >
      <DeletedRecords table="invoices" userId={userId} refresh={refresh}/>
      <div className="grid gap-4 lg:grid-cols-2">
        {data.invoices.map((i) => {
          const totals = docTotals(parseLineItems(i.line_items), i.tax_rate);
          const paid = invoicePaidCents(i, data);
          const payments = paymentsForInvoice(i, data.payments, data.invoices);
          const estimate = data.estimates.find((e) => e.id === i.estimate_id);
          const job = data.jobs.find((j) => j.id === i.job_id);
          return (
            <RecordCard key={i.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="eyebrow text-pine">Invoice #{i.number}</p>
                  <h3 className="mt-1 font-semibold text-forest">
                    {i.title || "Untitled invoice"}
                  </h3>
                  <p className="mt-1 text-sm text-char/65">
                    {customerName(i.customer_id, data.customers)} · {formatDate(i.issue_date)}
                  </p>
                </div>
                <Status value={invoiceStatus(totals.totalCents, paid)} />
              </div>
              <p className="mt-3 text-xs text-char/60">
                {estimate ? `Estimate #${estimate.number}` : "No linked estimate"}
                {job ? ` · Job: ${job.title}` : ""}
              </p>
              <dl className="my-4 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-char/60">Total</dt>
                  <dd className="font-semibold">{formatMoney(totals.totalCents)}</dd>
                </div>
                <div>
                  <dt className="text-char/60">Paid / credited</dt>
                  <dd>{formatMoney(paid)}</dd>
                </div>
                <div>
                  <dt className="text-char/60">Balance</dt>
                  <dd className="font-semibold text-forest">
                    {formatMoney(balanceCents(totals.totalCents, paid))}
                  </dd>
                </div>
              </dl>
              {payments.length > 0 && (
                <div className="mb-4 border-t border-tan pt-3">
                  <h4 className="mb-2 text-xs font-semibold text-forest">Payment history</h4>
                  {payments.map((p) => (
                    <div key={p.id} className="mb-2 flex flex-wrap justify-between gap-2 text-xs">
                      <span>
                        {formatDate(p.paid_on)} · {formatMoney(p.amount_cents)}
                        {!p.invoice_id ? " · Estimate deposit credit" : ""}
                      </span>
                      <DocumentLink kind="receipt" id={p.id}>
                        Receipt
                      </DocumentLink>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" variant="outline" onClick={() => setEdit(i)}>
                  Edit invoice
                </Button>
                <DocumentLink kind="invoice" id={i.id} />
                <Button size="sm" disabled={balanceCents(totals.totalCents, paid) <= 0}
                  onClick={() => setPay({invoice: i, due: balanceCents(totals.totalCents, paid)})}>
                  Make payment
                </Button>
                <DeleteRecord table="invoices" userId={userId} refresh={refresh} id={i.id}
                  label={`Invoice #${i.number} · ${customerName(i.customer_id,data.customers)} · ${i.title} · ${formatMoney(totals.totalCents)}`}
                  note={payments.length ? `Recorded payments or credits: ${formatMoney(paid)}. Deleting does not refund them.` : undefined}/>
              </div>
            </RecordCard>
          );
        })}
      </div>
      {!data.invoices.length && (
        <Empty>No invoices yet. Prepare an estimate first, then create its invoice.</Empty>
      )}
      {pay && (
        <Modal title={`Make payment · Invoice #${pay.invoice.number}`} onClose={() => setPay(null)}
          description="Enter the amount received. You can change it for a partial payment.">
          <ManualPaymentForm data={data} userId={userId} refresh={refresh}
            selected={{...pay, done: () => setPay(null)}} />
        </Modal>
      )}
      {edit && (
        <Modal
          title={edit === "new" ? "Create invoice from estimate" : `Edit invoice #${edit.number}`}
          onClose={() => setEdit(null)}
        >
          <InvoiceForm
            data={data}
            {...(edit === "new" ? {} : { invoice: edit })}
            onCancel={() => setEdit(null)}
            onSaved={async () => {
              await refresh();
              setEdit(null);
            }}
          />
        </Modal>
      )}
    </Panel>
  );
}
export function InvoiceForm({
  data,
  invoice,
  onCancel,
  onSaved,
}: {
  data: WorkspaceData;
  invoice?: Invoice;
  onCancel: () => void;
  onSaved: (invoice: Invoice) => Promise<void>;
}) {
  const [customer, setCustomer] = useState(invoice?.customer_id ?? "");
  const [estimateId, setEstimateId] = useState(invoice?.estimate_id ?? "");
  const [jobId, setJobId] = useState(invoice?.job_id ?? "");
  const [title, setTitle] = useState(invoice?.title ?? "");
  const [date, setDate] = useState(invoice?.issue_date ?? localToday());
  const [rows, setRows] = useState(
    invoice ? itemDrafts(parseLineItems(invoice.line_items)) : [blankItem()],
  );
  const [tax, setTax] = useState(String(invoice?.tax_rate ?? 0));
  const [notes, setNotes] = useState(invoice?.notes ?? "");
  const paid = invoice ? invoicePaidCents(invoice, data) : 0;
  const locked = Boolean(
    invoice && (paid > 0 || data.payments.some((p) => p.invoice_id === invoice.id)),
  );
  const chooseEstimate = (id: string) => {
    setEstimateId(id);
    setJobId("");
    const estimate = data.estimates.find((e) => e.id === id);
    setTitle(estimate?.title ?? "");
    setRows(estimate ? itemDrafts(parseLineItems(estimate.line_items)) : [blankItem()]);
    setTax(String(estimate?.tax_rate ?? 0));
    setNotes(estimate?.notes ?? "");
  };
  return (
    <SaveForm
      onCancel={onCancel}
      onSave={async () => {
        requireCustomer(customer, data.customers);
        const estimate = data.estimates.find((e) => e.id === estimateId);
        const job = data.jobs.find((j) => j.id === jobId);
        if ((!invoice || estimateId) && !estimate) throw new Error("Select the source estimate.");
        if (jobId && !job) throw new Error("Selected job is unavailable.");
        validateRelations(customer, estimate, job);
        if (
          locked &&
          (customer !== invoice?.customer_id ||
            estimateId !== (invoice?.estimate_id ?? "") ||
            jobId !== (invoice?.job_id ?? ""))
        )
          throw new Error("Payment-linked invoice relations cannot be changed.");
        if (!title.trim()) throw new Error("Invoice title is required.");
        const valid = validateItems(rows, tax);
        if (docTotals(valid.items, valid.taxRate).totalCents < paid)
          throw new Error("Invoice total cannot be less than payments already posted.");
        const saved = await saveInvoice(
          {
            customer_id: customer,
            estimate_id: estimateId || null,
            job_id: jobId || null,
            title: title.trim(),
            issue_date: requireDate(date, "Issue date"),
            line_items: lineItemsJson(valid.items),
            tax_rate: valid.taxRate,
            notes: notes.trim() || null,
          },
          invoice?.id,
        );
        await onSaved(saved);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CustomerSelect
          data={data.customers}
          value={customer}
          disabled={locked}
          onChange={(id) => {
            setCustomer(id);
            chooseEstimate("");
          }}
        />
        <Field label="Source estimate">
          <select
            className={selectClass}
            value={estimateId}
            disabled={locked}
            onChange={(e) => chooseEstimate(e.target.value)}
            required={!invoice}
          >
            <option value="">Select estimate</option>
            {data.estimates
              .filter((e) => e.customer_id === customer)
              .map((e) => (
                <option key={e.id} value={e.id}>
                  #{e.number} · {e.title} ({e.status})
                </option>
              ))}
          </select>
        </Field>
        <Field label="Related job (optional)">
          <select
            className={selectClass}
            value={jobId}
            disabled={locked}
            onChange={(e) => setJobId(e.target.value)}
          >
            <option value="">No job</option>
            {data.jobs
              .filter(
                (j) =>
                  j.customer_id === customer && (!j.estimate_id || j.estimate_id === estimateId),
              )
              .map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} · {formatDate(j.scheduled_date)}
                </option>
              ))}
          </select>
        </Field>
        <TextField label="Issue date" type="date" value={date} onChange={setDate} required />
        <div className="sm:col-span-2">
          <TextField label="Invoice title" value={title} onChange={setTitle} required />
        </div>
      </div>
      <LineItemsEditor rows={rows} setRows={setRows} tax={tax} setTax={setTax} />
      <NotesField value={notes} onChange={setNotes} />
      {estimateId &&
        data.invoices.some((i) => i.estimate_id === estimateId && i.id !== invoice?.id) && (
          <p className="rounded-lg bg-gold/20 p-3 text-sm">
            This estimate already has an invoice. Only its earliest invoice receives unallocated
            estimate deposit credit. Confirm that an additional invoice is intended.
          </p>
        )}
      <p className="text-xs text-char/65">
        Invoices keep their own line-item snapshot. Editing an estimate later does not silently
        alter an issued invoice.
      </p>
    </SaveForm>
  );
}

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveEstimate, lineItemsJson } from "@/lib/office-client";
import { docTotals, depositCents, formatMoney, formatDate, parseLineItems } from "@/lib/documents";
import { estimatePaidCents } from "@/lib/office-types";
import type { Estimate, WorkspaceData } from "@/lib/office-types";
import {
  localToday,
  requireDate,
  requireCustomer,
  validateItems,
  blankItem,
  itemDrafts,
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

export function EstimatesTab({
  data,
  refresh,
}: {
  data: WorkspaceData;
  refresh: () => Promise<unknown>;
}) {
  const [edit, setEdit] = useState<Estimate | "new" | null>(null);
  return (
    <Panel
      title="Estimates"
      description="Numbered by the database. A 50% deposit is required; only the customer can accept and sign."
      action={
        <Button onClick={() => setEdit("new")} disabled={!data.customers.length}>
          <Plus className="h-4 w-4" />
          New estimate
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        {data.estimates.map((e) => {
          const total = docTotals(parseLineItems(e.line_items), e.tax_rate).totalCents;
          return (
            <RecordCard key={e.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="eyebrow text-pine">Estimate #{e.number}</p>
                  <h3 className="mt-1 font-semibold text-forest">
                    {e.title || "Untitled estimate"}
                  </h3>
                  <p className="mt-1 text-sm text-char/65">
                    {customerName(e.customer_id, data.customers)} · {formatDate(e.issue_date)}
                  </p>
                </div>
                <Status value={e.status} />
              </div>
              <dl className="my-4 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-char/60">Total</dt>
                  <dd className="font-semibold">{formatMoney(total)}</dd>
                </div>
                <div>
                  <dt className="text-char/60">50% deposit</dt>
                  <dd className="font-semibold">{formatMoney(depositCents(total, 50))}</dd>
                </div>
                <div>
                  <dt className="text-char/60">Payments posted</dt>
                  <dd>{formatMoney(estimatePaidCents(e, data))}</dd>
                </div>
                <div>
                  <dt className="text-char/60">Signature</dt>
                  <dd>
                    {e.signed_at
                      ? `${e.signed_name ?? "Customer"} · ${formatDate(e.signed_at)}`
                      : "Not signed"}
                  </dd>
                </div>
              </dl>
              <div className="flex flex-wrap items-center gap-3">
                {!e.signed_at && e.status !== "accepted" && (
                  <Button size="sm" variant="outline" onClick={() => setEdit(e)}>
                    Edit estimate
                  </Button>
                )}
                <DocumentLink kind="estimate" id={e.id} />
                <DocumentLink kind="agreement" id={e.id} />
              </div>
              {e.status === "accepted" && (
                <p className="mt-3 text-xs text-char/60">
                  Accepted estimates are preserved. Create a new estimate for changed scope.
                </p>
              )}
            </RecordCard>
          );
        })}
      </div>
      {!data.estimates.length && (
        <Empty>No estimates yet. Add a customer, then prepare the scope and line items.</Empty>
      )}
      {edit && (
        <Modal
          title={edit === "new" ? "New estimate" : `Edit estimate #${edit.number}`}
          onClose={() => setEdit(null)}
        >
          <EstimateForm
            data={data}
            {...(edit === "new" ? {} : { estimate: edit })}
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
export function EstimateForm({
  data,
  estimate,
  onCancel,
  onSaved,
}: {
  data: WorkspaceData;
  estimate?: Estimate;
  onCancel: () => void;
  onSaved: (estimate: Estimate) => Promise<void>;
}) {
  const [customer, setCustomer] = useState(estimate?.customer_id ?? "");
  const [title, setTitle] = useState(estimate?.title ?? "");
  const [date, setDate] = useState(estimate?.issue_date ?? localToday());
  const [status, setStatus] = useState(estimate?.status ?? "draft");
  const [rows, setRows] = useState(
    estimate ? itemDrafts(parseLineItems(estimate.line_items)) : [blankItem()],
  );
  const [tax, setTax] = useState(String(estimate?.tax_rate ?? 0));
  const [notes, setNotes] = useState(estimate?.notes ?? "");
  const lockedCustomer = Boolean(
    estimate &&
    [...data.jobs, ...data.invoices, ...data.payments].some((r) => r.estimate_id === estimate.id),
  );
  return (
    <SaveForm
      onCancel={onCancel}
      onSave={async () => {
        if (estimate?.signed_at || estimate?.status === "accepted")
          throw new Error("Accepted estimates cannot be edited.");
        if (!["draft", "sent", "declined"].includes(status))
          throw new Error("Office staff cannot manually accept or sign an estimate.");
        requireCustomer(customer, data.customers);
        if (lockedCustomer && customer !== estimate?.customer_id)
          throw new Error("A linked estimate cannot move to another customer.");
        if (!title.trim()) throw new Error("A scope title is required.");
        const valid = validateItems(rows, tax);
        const saved = await saveEstimate(
          {
            customer_id: customer,
            title: title.trim(),
            issue_date: requireDate(date, "Issue date"),
            status,
            line_items: lineItemsJson(valid.items),
            tax_rate: valid.taxRate,
            deposit_percent: 50,
            notes: notes.trim() || null,
            ...(estimate?.booking_request_id
              ? { booking_request_id: estimate.booking_request_id }
              : {}),
          },
          estimate?.id,
        );
        await onSaved(saved);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CustomerSelect
          data={data.customers}
          value={customer}
          onChange={setCustomer}
          disabled={lockedCustomer}
        />
        <TextField label="Scope / title" value={title} onChange={setTitle} required />
        <TextField label="Issue date" type="date" value={date} onChange={setDate} required />
        <Field label="Status">
          <select
            className={selectClass}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="draft">Draft</option>
            <option value="sent">Sent to customer</option>
            <option value="declined">Declined</option>
          </select>
        </Field>
      </div>
      <LineItemsEditor rows={rows} setRows={setRows} tax={tax} setTax={setTax} estimate />
      <NotesField label="Scope notes" value={notes} onChange={setNotes} />
      <p className="text-xs text-char/65">
        50% deposit required. No electrical work. “Sent” makes the estimate available in the
        customer portal; it does not claim an email was delivered. Acceptance and signatures are
        completed by the authenticated customer.
      </p>
    </SaveForm>
  );
}

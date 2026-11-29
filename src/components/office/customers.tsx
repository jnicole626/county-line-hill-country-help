import { useState } from "react";
import { Plus, Search, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveCustomer } from "@/lib/office-client";
import { balanceCents, docTotals, formatMoney, formatDate, parseLineItems } from "@/lib/documents";
import { invoicePaidCents } from "@/lib/office-types";
import type { Customer, WorkspaceData } from "@/lib/office-types";
import { bookingMatchesCustomer, hasCustomerRelations } from "./validation";
import { BookingPhotos } from "./photos";
import {
  Panel,
  Empty,
  Field,
  TextField,
  NotesField,
  Modal,
  SaveForm,
  Status,
  DocumentLink,
  RecordCard,
} from "./shared";

export function CustomerForm({
  customer,
  onSaved,
  onCancel,
}: {
  customer?: Customer;
  onSaved: (customer: Customer) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [address, setAddress] = useState(customer?.address ?? "");
  const [notes, setNotes] = useState(customer?.notes ?? "");
  return (
    <SaveForm
      onCancel={onCancel}
      onSave={async () => {
        if (!name.trim()) throw new Error("Customer name is required.");
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
          throw new Error("Enter a valid email address.");
        if (phone && phone.replace(/\D/g, "").length < 7)
          throw new Error("Enter a valid contact phone number.");
        const saved = await saveCustomer(
          {
            name: name.trim(),
            phone: phone.trim() || null,
            email: email.trim().toLowerCase() || null,
            address: address.trim() || null,
            notes: notes.trim() || null,
          },
          customer?.id,
        );
        await onSaved(saved);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" value={name} onChange={setName} required />
        <TextField label="Phone" type="tel" value={phone} onChange={setPhone} />
        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          hint="A verified customer account links to this email."
        />
        <TextField label="Service address" value={address} onChange={setAddress} />
      </div>
      <NotesField value={notes} onChange={setNotes} />
    </SaveForm>
  );
}
export function CustomersTab({
  data,
  refresh,
}: {
  data: WorkspaceData;
  refresh: () => Promise<unknown>;
}) {
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<Customer | "new" | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const selected = data.customers.find((c) => c.id === detail);
  const filtered = data.customers.filter((c) =>
    [c.name, c.phone, c.email, c.address].join(" ").toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-5">
      <Panel
        title="Customers"
        description="Contact details, notes and the complete customer account."
        action={
          <Button onClick={() => setEdit("new")}>
            <Plus className="h-4 w-4" />
            Add customer
          </Button>
        }
      >
        <Field label="Search customers">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-pine" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, email, phone or address"
              className="pl-9"
            />
          </div>
        </Field>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <RecordCard key={c.id}>
              <button
                className="text-left font-semibold text-forest underline underline-offset-4"
                onClick={() => setDetail(c.id)}
              >
                {c.name}
              </button>
              <p className="mt-2 break-words text-sm text-char/65">
                {c.email || "No email"}
                <br />
                {c.phone || "No phone"}
              </p>
              <p className="mt-2 text-sm">{c.address || "No address"}</p>
              <Button variant="ghost" size="sm" className="mt-3" onClick={() => setEdit(c)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit contact
              </Button>
            </RecordCard>
          ))}
        </div>
        {!filtered.length && (
          <div className="mt-4">
            <Empty>
              {data.customers.length
                ? "No matching customers."
                : "No customers yet. Add a customer or convert an incoming booking request."}
            </Empty>
          </div>
        )}
      </Panel>
      {selected && (
        <CustomerDetail
          customer={selected}
          data={data}
          onClose={() => setDetail(null)}
          onEdit={() => setEdit(selected)}
        />
      )}
      {edit && (
        <Modal
          title={edit === "new" ? "Add customer" : "Edit customer"}
          onClose={() => setEdit(null)}
        >
          <CustomerForm
            {...(edit === "new" ? {} : { customer: edit })}
            onCancel={() => setEdit(null)}
            onSaved={async () => {
              await refresh();
              setEdit(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
function CustomerDetail({
  customer,
  data,
  onClose,
  onEdit,
}: {
  customer: Customer;
  data: WorkspaceData;
  onClose: () => void;
  onEdit: () => void;
}) {
  const estimates = data.estimates.filter((e) => e.customer_id === customer.id);
  const jobs = data.jobs.filter((j) => j.customer_id === customer.id);
  const invoices = data.invoices.filter((i) => i.customer_id === customer.id);
  const payments = data.payments.filter((p) => p.customer_id === customer.id);
  const appointments = data.appointmentRequests.filter((r) => r.customer_id === customer.id);
  const bookings = data.bookings.filter((b) => bookingMatchesCustomer(b, customer, data));
  const outstanding = invoices.reduce(
    (sum, i) =>
      sum +
      balanceCents(
        docTotals(parseLineItems(i.line_items), i.tax_rate).totalCents,
        invoicePaidCents(i, data),
      ),
    0,
  );
  return (
    <Panel
      title={customer.name}
      description={`Outstanding invoice balance: ${formatMoney(outstanding)}`}
      action={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close detail
          </Button>
        </div>
      }
    >
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-forest">Contact</dt>
          <dd className="break-words">
            {customer.email || "No email"} · {customer.phone || "No phone"}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-forest">Address</dt>
          <dd>{customer.address || "No address"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="font-semibold text-forest">Notes</dt>
          <dd className="whitespace-pre-wrap">{customer.notes || "No notes"}</dd>
        </div>
      </dl>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Related title="Estimates" empty={!estimates.length}>
          {estimates.map((e) => (
            <RecordCard key={e.id}>
              <p className="font-semibold">
                Estimate #{e.number} · {e.title}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Status value={e.status} />
                <DocumentLink kind="estimate" id={e.id} />
                <DocumentLink kind="agreement" id={e.id} />
              </div>
            </RecordCard>
          ))}
        </Related>
        <Related title="Scheduled jobs" empty={!jobs.length}>
          {jobs.map((j) => (
            <RecordCard key={j.id}>
              <p className="font-semibold">{j.title}</p>
              <p className="my-2 text-sm">
                {formatDate(j.scheduled_date)} · {j.time_window}
              </p>
              <Status value={j.status} />
            </RecordCard>
          ))}
        </Related>
        <Related title="Invoices" empty={!invoices.length}>
          {invoices.map((i) => (
            <RecordCard key={i.id}>
              <p className="font-semibold">
                Invoice #{i.number} · {i.title}
              </p>
              <p className="my-2 text-sm">
                Balance:{" "}
                {formatMoney(
                  balanceCents(
                    docTotals(parseLineItems(i.line_items), i.tax_rate).totalCents,
                    invoicePaidCents(i, data),
                  ),
                )}
              </p>
              <DocumentLink kind="invoice" id={i.id} />
            </RecordCard>
          ))}
        </Related>
        <Related title="Payments" empty={!payments.length}>
          {payments.map((p) => (
            <RecordCard key={p.id}>
              <p>
                {formatMoney(p.amount_cents)} · {formatDate(p.paid_on)} ·{" "}
                {p.method === "check" ? "Johnson City Bank check" : p.method}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Status value={p.receipt_status ?? "pending"} />
                <DocumentLink kind="receipt" id={p.id} />
              </div>
              {p.receipt_error && (
                <p className="mt-2 text-sm text-destructive">{p.receipt_error}</p>
              )}
            </RecordCard>
          ))}
        </Related>
        <Related title="Appointment requests" empty={!appointments.length}>
          {appointments.map((r) => (
            <RecordCard key={r.id}>
              <p className="font-semibold">{r.service}</p>
              <p className="my-2 text-sm">
                {formatDate(r.preferred_date)} · {r.time_window}
              </p>
              <Status value={r.status} />
            </RecordCard>
          ))}
        </Related>
        <Related title="Website booking requests" empty={!bookings.length}>
          {bookings.map((b) => (
            <RecordCard key={b.id}>
              <p className="font-semibold">
                {b.service} · {formatDate(b.preferred_date)}
              </p>
              <p className="my-2 text-sm whitespace-pre-wrap">{b.notes}</p>
              <Status value={b.status} />
              <BookingPhotos paths={b.photo_paths} />
            </RecordCard>
          ))}
        </Related>
      </div>
      <p className="mt-5 text-xs text-char/60">
        {hasCustomerRelations(customer, data)
          ? "This customer has linked records or an account. Their history is preserved; deletion is not available."
          : "Customer deletion is not available here. Records are retained to protect account and billing history."}
      </p>
    </Panel>
  );
}
function Related({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-3 font-semibold text-forest">{title}</h3>
      <div className="space-y-3">{empty ? <Empty>No {title.toLowerCase()}.</Empty> : children}</div>
    </section>
  );
}

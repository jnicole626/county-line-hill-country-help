import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  saveCustomer,
  saveEstimate,
  saveJob,
  updateAppointment,
  updateBooking,
  lineItemsJson,
} from "@/lib/office-client";
import { formatMoney, formatDate, TIME_WINDOWS } from "@/lib/documents";
import type {
  AppointmentRequest,
  BookingRequest,
  Customer,
  Estimate,
  Job,
  WorkspaceData,
} from "@/lib/office-types";
import {
  localToday,
  requireDate,
  requireCustomer,
  validateItems,
  blankItem,
  appointmentMarker,
  bookingMatchesCustomer,
  errorMessage,
  validateRelations,
} from "./validation";
import { LineItemsEditor } from "./line-items";
import { BookingPhotos } from "./photos";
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
  customerName,
  DocumentLink,
  ErrorBox,
} from "./shared";

export function RequestsTab({
  data,
  refresh,
}: {
  data: WorkspaceData;
  refresh: () => Promise<unknown>;
}) {
  const [booking, setBooking] = useState<BookingRequest | null>(null);
  const [appointment, setAppointment] = useState<AppointmentRequest | null>(null);
  const [decline, setDecline] = useState<{ kind: "booking" | "appointment"; id: string } | null>(
    null,
  );
  return (
    <div className="space-y-5">
      <Panel
        title="Website booking requests"
        description="Original submissions and private photos are preserved. Ballpark pricing is not a final estimate."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {data.bookings.map((b) => {
            const estimate = data.estimates.find((e) => e.booking_request_id === b.id);
            const job = estimate && data.jobs.find((j) => j.estimate_id === estimate.id);
            return (
              <RecordCard key={b.id}>
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold text-forest">
                    {b.customer_name} · {b.service}
                  </h3>
                  <Status value={b.status} />
                </div>
                <p className="mt-2 break-words text-sm text-char/65">
                  {b.phone} · {b.email || "No email"}
                  <br />
                  {b.address}
                </p>
                <p className="mt-3 text-sm">
                  Requested: {formatDate(b.preferred_date)} · {b.time_window}
                </p>
                <p className="mt-2 text-sm">
                  Website ballpark: {formatMoney(Math.round(b.estimate_low * 100))}–
                  {formatMoney(Math.round(b.estimate_high * 100))}
                </p>
                {b.notes && <p className="mt-2 whitespace-pre-wrap text-sm">{b.notes}</p>}
                <BookingPhotos paths={b.photo_paths} />
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {b.status !== "declined" && b.status !== "converted" && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setBooking(b)}>
                        {estimate ? "Finish conversion / schedule" : "Convert & schedule"}
                      </Button>
                      {!estimate && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDecline({ kind: "booking", id: b.id })}
                        >
                          Decline
                        </Button>
                      )}
                    </>
                  )}
                  {estimate && (
                    <DocumentLink kind="estimate" id={estimate.id}>
                      Estimate #{estimate.number}
                    </DocumentLink>
                  )}
                  {job && (
                    <span className="text-xs text-pine">
                      Job: {formatDate(job.scheduled_date)} · {job.status.replace("_", " ")}
                    </span>
                  )}
                </div>
              </RecordCard>
            );
          })}
        </div>
        {!data.bookings.length && <Empty>No incoming website requests.</Empty>}
      </Panel>
      <Panel
        title="Customer appointment requests"
        description="Schedule a real job before confirming the request, or explicitly decline it."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {data.appointmentRequests.map((r) => {
            const job = data.jobs.find(
              (j) => j.customer_id === r.customer_id && j.notes?.includes(appointmentMarker(r.id)),
            );
            return (
              <RecordCard key={r.id}>
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-semibold text-forest">{r.service}</h3>
                  <Status value={r.status} />
                </div>
                <p className="mt-2 text-sm text-char/65">
                  {customerName(r.customer_id, data.customers)}
                </p>
                <p className="mt-3 text-sm">
                  Requested: {formatDate(r.preferred_date)} · {r.time_window}
                </p>
                {r.notes && <p className="mt-2 whitespace-pre-wrap text-sm">{r.notes}</p>}
                {job && (
                  <p className="mt-3 text-sm font-semibold text-pine">
                    Linked job: {job.title} · {formatDate(job.scheduled_date)} · {job.time_window} (
                    {job.status.replace("_", " ")})
                  </p>
                )}
                {r.status === "new" && (
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setAppointment(r)}>
                      {job ? "Confirm linked job" : "Schedule job"}
                    </Button>
                    {!job && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDecline({ kind: "appointment", id: r.id })}
                      >
                        Decline
                      </Button>
                    )}
                  </div>
                )}
              </RecordCard>
            );
          })}
        </div>
        {!data.appointmentRequests.length && <Empty>No customer appointment requests.</Empty>}
      </Panel>
      {booking && (
        <Modal
          title="Convert booking request"
          description="Review contact details, enter a confirmed price, and choose whether to schedule. Saved steps are retained if a later step fails."
          onClose={() => setBooking(null)}
        >
          <BookingConversion
            data={data}
            booking={booking}
            onCancel={() => setBooking(null)}
            onSaved={async () => {
              await refresh();
              setBooking(null);
            }}
            refresh={refresh}
          />
        </Modal>
      )}
      {appointment && (
        <Modal title="Schedule appointment request" onClose={() => setAppointment(null)}>
          <AppointmentSchedule
            data={data}
            request={appointment}
            onCancel={() => setAppointment(null)}
            onSaved={async () => {
              await refresh();
              setAppointment(null);
            }}
          />
        </Modal>
      )}
      {decline && (
        <Modal
          title="Decline request?"
          description="The submission and its photos remain in history. No customer, estimate or job will be deleted."
          onClose={() => setDecline(null)}
        >
          <SaveForm
            label="Confirm decline"
            onCancel={() => setDecline(null)}
            onSave={async () => {
              if (decline.kind === "booking") await updateBooking(decline.id, "declined");
              else await updateAppointment(decline.id, { status: "declined" });
              await refresh();
              setDecline(null);
            }}
          >
            <p className="text-sm">
              Only decline a request after reviewing it. Declining does not send an email or text;
              follow up with the customer separately.
            </p>
          </SaveForm>
        </Modal>
      )}
    </div>
  );
}
function BookingConversion({
  data,
  booking,
  onCancel,
  onSaved,
  refresh,
}: {
  data: WorkspaceData;
  booking: BookingRequest;
  onCancel: () => void;
  onSaved: () => Promise<void>;
  refresh: () => Promise<unknown>;
}) {
  const existingEstimate = data.estimates.find((e) => e.booking_request_id === booking.id);
  const candidates = data.customers.filter((c) => bookingMatchesCustomer(booking, c, data));
  const [customerId, setCustomerId] = useState(existingEstimate?.customer_id ?? "");
  const [newCustomer, setNewCustomer] = useState(false);
  const [name, setName] = useState(booking.customer_name);
  const [phone, setPhone] = useState(booking.phone);
  const [email, setEmail] = useState(booking.email ?? "");
  const [address, setAddress] = useState(booking.address);
  const [title, setTitle] = useState(booking.service);
  const [rows, setRows] = useState([blankItem()]);
  const [tax, setTax] = useState("0");
  const [notes, setNotes] = useState(booking.notes ?? "");
  const [schedule, setSchedule] = useState(false);
  const [date, setDate] = useState(booking.preferred_date);
  const [time, setTime] = useState(booking.time_window);
  const customerRef = useRef<Customer | null>(null);
  const estimateRef = useRef<Estimate | undefined>(existingEstimate);
  const jobRef = useRef<Job | undefined>(
    existingEstimate ? data.jobs.find((j) => j.estimate_id === existingEstimate.id) : undefined,
  );
  const [progress, setProgress] = useState(
    existingEstimate ? `Estimate #${existingEstimate.number} is already saved.` : "",
  );
  const [contactLocked, setContactLocked] = useState(Boolean(existingEstimate));
  const [estimateLocked, setEstimateLocked] = useState(Boolean(existingEstimate));
  const [jobLocked, setJobLocked] = useState(Boolean(jobRef.current));
  const save = async () => {
    if (booking.status === "converted" || booking.status === "declined")
      throw new Error("This request has already been processed. Refresh the workspace.");
    if (!newCustomer && !estimateRef.current && !customerRef.current)
      requireCustomer(customerId, data.customers);
    if (newCustomer && !customerRef.current) {
      if (!name.trim()) throw new Error("Customer name is required.");
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
        throw new Error("Enter a valid contact email.");
      if (phone && phone.replace(/\D/g, "").length < 7)
        throw new Error("Enter a valid contact phone.");
    }
    const valid = !estimateRef.current ? validateItems(rows, tax) : null;
    if (!estimateRef.current && !title.trim()) throw new Error("Estimate title is required.");
    if (schedule && !jobRef.current) {
      requireDate(date, "Scheduled date");
      if (date < localToday()) throw new Error("Choose a scheduled date that is not in the past.");
      if (!time.trim()) throw new Error("Time window is required.");
    }
    try {
      if (!estimateRef.current) {
        if (newCustomer && !customerRef.current) {
          customerRef.current = await saveCustomer({
            name: name.trim(),
            email: email.trim().toLowerCase() || null,
            phone: phone.trim() || null,
            address: address.trim() || null,
            notes: `Created from website booking ${booking.id}.`,
          });
          setCustomerId(customerRef.current.id);
          setContactLocked(true);
          setProgress("Customer saved. Next: estimate.");
        }
        const id = customerRef.current?.id ?? customerId;
        if (!valid) throw new Error("Valid estimate line items are required.");
        estimateRef.current = await saveEstimate({
          customer_id: id,
          booking_request_id: booking.id,
          title: title.trim(),
          issue_date: localToday(),
          line_items: lineItemsJson(valid.items),
          tax_rate: valid.taxRate,
          deposit_percent: 50,
          status: "draft",
          notes: notes.trim() || null,
        });
        setContactLocked(true);
        setEstimateLocked(true);
        setProgress(
          `Estimate #${estimateRef.current.number} saved. No customer signature was added.`,
        );
      }
      if (schedule && !jobRef.current) {
        jobRef.current = await saveJob({
          customer_id: estimateRef.current.customer_id,
          estimate_id: estimateRef.current.id,
          title: estimateRef.current.title,
          scheduled_date: date,
          time_window: time,
          status: "scheduled",
          notes: notes.trim() || null,
        });
        setJobLocked(true);
        setProgress(
          `Estimate #${estimateRef.current.number} and scheduled job saved. Next: mark request converted.`,
        );
      }
      await updateBooking(booking.id, "converted");
      await onSaved();
    } catch (err) {
      await refresh().catch(() => undefined);
      throw new Error(
        `${errorMessage(err)} Any saved customer, estimate or job above is retained. Retry resumes from the next unsaved step.`,
      );
    }
  };
  return (
    <SaveForm
      onSave={save}
      onCancel={onCancel}
      label={estimateLocked ? "Finish conversion" : "Create draft estimate & convert"}
    >
      {progress && (
        <p role="status" className="rounded-lg bg-gold/20 p-3 text-sm">
          {progress}
        </p>
      )}
      <fieldset disabled={contactLocked} className="space-y-4">
        {candidates.length > 0 && (
          <p className="text-sm text-pine">
            Possible existing customers: {candidates.map((c) => c.name).join(", ")}. Confirm the
            correct account instead of creating a duplicate.
          </p>
        )}
        <Field label="Customer choice">
          <select
            value={newCustomer ? "new" : "existing"}
            onChange={(e) => setNewCustomer(e.target.value === "new")}
            className={selectClass}
          >
            <option value="existing">Use existing customer</option>
            <option value="new">Create customer from submission</option>
          </select>
        </Field>
        {newCustomer ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Name" value={name} onChange={setName} required />
            <TextField label="Phone" type="tel" value={phone} onChange={setPhone} />
            <TextField label="Email" type="email" value={email} onChange={setEmail} />
            <TextField label="Address" value={address} onChange={setAddress} />
          </div>
        ) : (
          <CustomerSelect data={data.customers} value={customerId} onChange={setCustomerId} />
        )}
      </fieldset>
      {!estimateLocked && (
        <>
          <TextField
            label="Confirmed scope / estimate title"
            value={title}
            onChange={setTitle}
            required
          />
          <p className="text-sm text-char/65">
            Enter the reviewed, final line items. The website's range is informational and is not
            copied into a firm price.
          </p>
          <LineItemsEditor rows={rows} setRows={setRows} tax={tax} setTax={setTax} estimate />
          <NotesField label="Scope notes" value={notes} onChange={setNotes} />
        </>
      )}
      <fieldset disabled={jobLocked} className="space-y-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-forest">
          <input
            type="checkbox"
            checked={schedule}
            onChange={(e) => setSchedule(e.target.checked)}
          />
          Also schedule the job
        </label>
        {schedule && (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Confirmed service date"
              type="date"
              value={date}
              onChange={setDate}
              required
            />
            <TextField label="Time window" value={time} onChange={setTime} required />
          </div>
        )}
      </fieldset>
      <p className="text-xs text-char/60">
        The original request and photos remain accessible. This creates a draft, not an accepted
        estimate. No electrical work.
      </p>
    </SaveForm>
  );
}
function AppointmentSchedule({
  data,
  request,
  onCancel,
  onSaved,
}: {
  data: WorkspaceData;
  request: AppointmentRequest;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const linked = data.jobs.find(
    (j) =>
      j.customer_id === request.customer_id && j.notes?.includes(appointmentMarker(request.id)),
  );
  const [jobId, setJobId] = useState(linked?.id ?? "");
  const [estimateId, setEstimateId] = useState(linked?.estimate_id ?? "");
  const [date, setDate] = useState(linked?.scheduled_date ?? request.preferred_date);
  const [time, setTime] = useState(linked?.time_window ?? request.time_window);
  const [title, setTitle] = useState(linked?.title ?? request.service);
  const [notes, setNotes] = useState(request.notes ?? "");
  const saved = useRef<Job | undefined>(linked);
  const [progress, setProgress] = useState(
    linked ? "A job is already linked. Confirming will not create another." : "",
  );
  const [locked, setLocked] = useState(Boolean(linked));
  return (
    <SaveForm
      onCancel={onCancel}
      label="Confirm scheduled job"
      onSave={async () => {
        requireCustomer(request.customer_id, data.customers);
        if (!saved.current) {
          requireDate(date, "Scheduled date");
          if (date < localToday())
            throw new Error("Choose a scheduled date that is not in the past.");
          if (!time.trim() || !title.trim())
            throw new Error("Job title and time window are required.");
          const job = data.jobs.find((j) => j.id === jobId);
          const estimate = data.estimates.find((e) => e.id === estimateId);
          if (jobId && !job) throw new Error("Selected job is unavailable.");
          if (estimateId && !estimate) throw new Error("Selected estimate is unavailable.");
          validateRelations(request.customer_id, estimate, job);
          const marker = appointmentMarker(request.id);
          saved.current = await saveJob(
            {
              customer_id: request.customer_id,
              estimate_id: job?.estimate_id ?? (estimateId || null),
              title: title.trim(),
              scheduled_date: date,
              time_window: time.trim(),
              status: "scheduled",
              notes: [job?.notes, notes.trim(), marker].filter(Boolean).join("\n"),
            },
            job?.id,
          );
          setLocked(true);
          setProgress("Job saved and linked. If confirmation fails, retry confirms the same job.");
        }
        await updateAppointment(request.id, { status: "scheduled" });
        await onSaved();
      }}
    >
      {progress && (
        <p role="status" className="rounded-lg bg-gold/20 p-3 text-sm">
          {progress}
        </p>
      )}
      <p className="text-sm">
        Customer: <strong>{customerName(request.customer_id, data.customers)}</strong>
      </p>
      <fieldset disabled={locked} className="space-y-4">
        <Field label="Job record">
          <select
            className={selectClass}
            value={jobId}
            onChange={(e) => {
              setJobId(e.target.value);
              const job = data.jobs.find((j) => j.id === e.target.value);
              setEstimateId(job?.estimate_id ?? "");
              setTitle(job?.title ?? request.service);
              setDate(job?.scheduled_date ?? request.preferred_date);
              setTime(job?.time_window ?? request.time_window);
            }}
          >
            <option value="">Create a new scheduled job</option>
            {data.jobs
              .filter(
                (j) =>
                  j.customer_id === request.customer_id &&
                  j.status === "scheduled" &&
                  !j.notes?.includes("[Appointment request:"),
              )
              .map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} · {formatDate(j.scheduled_date)}
                </option>
              ))}
            {linked && <option value={linked.id}>{linked.title}</option>}
          </select>
        </Field>
        <Field label="Estimate (optional)">
          <select
            className={selectClass}
            value={estimateId}
            onChange={(e) => setEstimateId(e.target.value)}
            disabled={Boolean(jobId)}
          >
            <option value="">No estimate</option>
            {data.estimates
              .filter((e) => e.customer_id === request.customer_id)
              .map((e) => (
                <option value={e.id} key={e.id}>
                  #{e.number} · {e.title}
                </option>
              ))}
          </select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Job title" value={title} onChange={setTitle} required />
          <TextField
            label="Confirmed service date"
            type="date"
            value={date}
            onChange={setDate}
            required
          />
          <TextField label="Time window" value={time} onChange={setTime} required />
        </div>
        <NotesField value={notes} onChange={setNotes} />
      </fieldset>
      <p className="text-xs text-char/60">
        A durable request reference is kept in the job's notes. Confirmation does not send a
        customer notification.
      </p>
    </SaveForm>
  );
}

import { useState, type FormEvent } from "react";
import type { AppointmentRequest, Customer, Job } from "@/lib/office-types";
import { formatDate, JOB_STATUS_LABEL, TIME_WINDOWS } from "@/lib/documents";
import { requestAppointment } from "@/lib/office-client";
import { SERVICES } from "@/lib/pricing";
import { localDate, splitAppointments } from "./portal-helpers";
import { fieldClass, Notice, Panel, primaryButton } from "./portal-ui";

export function Appointments({ jobs, requests }: { jobs: Job[]; requests: AppointmentRequest[] }) {
  const { upcoming, past } = splitAppointments(jobs);
  function list(items: Job[], empty: string) {
    return items.length ? (
      <ul className="divide-y divide-tan">
        {items.map((job) => (
          <li key={job.id} className="py-4 first:pt-0">
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="font-semibold text-forest">{job.title}</h3>
              <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold">
                {JOB_STATUS_LABEL[job.status] ?? job.status}
              </span>
            </div>
            <p className="mt-2 text-sm">
              {formatDate(job.scheduled_date)} · {job.time_window}
            </p>
            {job.notes && (
              <p className="mt-2 whitespace-pre-wrap text-sm text-char/70">{job.notes}</p>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-char/65">{empty}</p>
    );
  }
  return (
    <div className="space-y-5">
      <Panel title="Upcoming appointments">
        {list(
          upcoming,
          "No upcoming appointments have been scheduled. Send a preferred-date request below and the office will follow up.",
        )}
      </Panel>
      <Panel title="Past appointments">
        {list(past, "Your past appointments will appear here.")}
      </Panel>
      <Panel title="Your appointment requests">
        {requests.length ? (
          <ul className="divide-y divide-tan">
            {requests.map((request) => (
              <li key={request.id} className="py-3 first:pt-0 text-sm">
                <p className="font-semibold">
                  {SERVICES.find((service) => service.id === request.service)?.fullName ??
                    request.service}
                </p>
                <p className="mt-1">
                  {formatDate(request.preferred_date)} · {request.time_window}
                </p>
                <p className="mt-1 text-char/65">
                  Request status: {request.status}. A requested date is not a confirmed appointment.
                </p>
                {request.notes && <p className="mt-2 whitespace-pre-wrap">{request.notes}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-char/65">No preferred-date requests yet.</p>
        )}
      </Panel>
    </div>
  );
}
export function AppointmentRequestForm({
  customers,
  refresh,
}: {
  customers: Customer[];
  refresh: () => Promise<unknown>;
}) {
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [service, setService] = useState(SERVICES[0]?.id ?? "lawn");
  const [date, setDate] = useState("");
  const [time, setTime] = useState<string>(TIME_WINDOWS[0]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (!customers.some((customer) => customer.id === customerId)) {
      setError("Select your customer record before requesting service.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < localDate()) {
      setError("Choose today or a future preferred service date.");
      return;
    }
    setBusy(true);
    try {
      await requestAppointment({
        customer_id: customerId,
        service,
        preferred_date: date,
        time_window: time,
        notes: notes.trim() || null,
      });
      setMessage(
        "Your request was saved. The office will contact you to confirm availability; this is not yet a scheduled appointment.",
      );
      setNotes("");
      setDate("");
      await refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Your request was not saved. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title="Request a service date">
      <p className="mb-5 text-sm leading-relaxed text-char/70">
        Tell us what works for you. The office confirms the schedule separately. No electrical work.
      </p>
      {error && (
        <div className="mb-4">
          <Notice error>{error}</Notice>
        </div>
      )}
      {message && (
        <div className="mb-4">
          <Notice>{message}</Notice>
        </div>
      )}
      <form onSubmit={(event) => void submit(event)} className="space-y-4" aria-busy={busy}>
        {customers.length > 1 && (
          <label className="block text-sm font-semibold" htmlFor="request-customer">
            Property / customer
            <select
              id="request-customer"
              value={customerId}
              disabled={busy}
              onChange={(event) => setCustomerId(event.target.value)}
              className={`mt-2 ${fieldClass}`}
            >
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                  {customer.address ? ` — ${customer.address}` : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-sm font-semibold" htmlFor="request-service">
          Service
          <select
            id="request-service"
            required
            disabled={busy}
            value={service}
            onChange={(event) => setService(event.target.value as typeof service)}
            className={`mt-2 ${fieldClass}`}
          >
            {SERVICES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.fullName}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold" htmlFor="request-date">
          Preferred service date
          <input
            id="request-date"
            required
            disabled={busy}
            type="date"
            min={localDate()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={`mt-2 ${fieldClass}`}
          />
        </label>
        <label className="block text-sm font-semibold" htmlFor="request-time">
          Preferred time
          <select
            id="request-time"
            required
            disabled={busy}
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className={`mt-2 ${fieldClass}`}
          >
            {TIME_WINDOWS.map((window) => (
              <option key={window}>{window}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold" htmlFor="request-notes">
          Service notes (optional)
          <textarea
            id="request-notes"
            disabled={busy}
            maxLength={3000}
            rows={4}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={`mt-2 ${fieldClass}`}
          />
        </label>
        <button
          type="submit"
          disabled={busy || !customers.length}
          className={`${primaryButton} w-full`}
        >
          {busy ? "Saving request…" : "Send preferred-date request"}
        </button>
      </form>
    </Panel>
  );
}

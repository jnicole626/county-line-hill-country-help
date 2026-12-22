import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveJob } from "@/lib/office-client";
import { formatDate, JOB_STATUS_LABEL, TIME_WINDOWS } from "@/lib/documents";
import type { Job, WorkspaceData } from "@/lib/office-types";
import { localToday, requireDate, requireCustomer, validateRelations } from "./validation";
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
} from "./shared";

export function JobsTab({
  data,
  refresh,
}: {
  data: WorkspaceData;
  refresh: () => Promise<unknown>;
}) {
  const [edit, setEdit] = useState<Job | "new" | null>(null);
  const [filter, setFilter] = useState("all");
  const jobs = data.jobs.filter((j) => filter === "all" || j.status === filter);
  return (
    <Panel
      title="Jobs"
      description="Confirmed service appointments and their progress."
      action={
        <Button onClick={() => setEdit("new")} disabled={!data.customers.length}>
          <Plus className="h-4 w-4" />
          Add job
        </Button>
      }
    >
      <div className="mb-4 max-w-xs">
        <Field label="Filter by status">
          <select
            className={selectClass}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All jobs</option>
            {Object.entries(JOB_STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {jobs.map((j) => (
          <RecordCard key={j.id}>
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="font-semibold text-forest">{j.title}</h3>
              <Status value={j.status} />
            </div>
            <p className="mt-2 text-sm text-char/65">
              {customerName(j.customer_id, data.customers)}
            </p>
            <p className="mt-3 font-semibold">
              {formatDate(j.scheduled_date)} · {j.time_window}
            </p>
            {j.notes && <p className="mt-3 whitespace-pre-wrap break-words text-sm">{j.notes}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button size="sm" variant="outline" onClick={() => setEdit(j)}>
                Edit / update status
              </Button>
              {j.estimate_id && <DocumentLink kind="agreement" id={j.estimate_id} />}
            </div>
          </RecordCard>
        ))}
      </div>
      {!jobs.length && (
        <Empty>
          {data.jobs.length
            ? "No jobs with this status."
            : "No jobs scheduled. Schedule a job or review an appointment request."}
        </Empty>
      )}
      {edit && (
        <Modal title={edit === "new" ? "Add job" : "Update job"} onClose={() => setEdit(null)}>
          <JobForm
            data={data}
            {...(edit === "new" ? {} : { job: edit })}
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
export function JobForm({
  data,
  job,
  initialDate,
  onCancel,
  onSaved,
}: {
  data: WorkspaceData;
  job?: Job;
  initialDate?: string;
  onCancel: () => void;
  onSaved: (job: Job) => Promise<void>;
}) {
  const [customer, setCustomer] = useState(job?.customer_id ?? "");
  const [estimateId, setEstimateId] = useState(job?.estimate_id ?? "");
  const [title, setTitle] = useState(job?.title ?? "");
  const [date, setDate] = useState(job?.scheduled_date ?? initialDate ?? localToday());
  const [time, setTime] = useState(job?.time_window ?? TIME_WINDOWS[0]);
  const [status, setStatus] = useState(job?.status ?? "scheduled");
  const [notes, setNotes] = useState(job?.notes ?? "");
  const lockedCustomer = Boolean(job && data.invoices.some((i) => i.job_id === job.id));
  return (
    <SaveForm
      onCancel={onCancel}
      onSave={async () => {
        requireCustomer(customer, data.customers);
        const estimate = data.estimates.find((e) => e.id === estimateId);
        if (estimateId && !estimate) throw new Error("Selected estimate is unavailable.");
        validateRelations(customer, estimate, undefined);
        if (lockedCustomer && customer !== job?.customer_id)
          throw new Error("A job with invoices cannot move to another customer.");
        if (!title.trim() || !time.trim())
          throw new Error("Job title and time window are required.");
        requireDate(date, "Scheduled date");
        if (
          (status === "scheduled" || status === "in_progress") &&
          date < localToday() &&
          date !== job?.scheduled_date
        )
          throw new Error("New or rescheduled appointments must not be in the past.");
        if (!Object.keys(JOB_STATUS_LABEL).includes(status))
          throw new Error("Select a valid job status.");
        const linkedInvoices = job ? data.invoices.filter((i) => i.job_id === job.id) : [];
        if (linkedInvoices.some((i) => i.estimate_id && i.estimate_id !== estimateId))
          throw new Error("Job estimate must match its linked invoices.");
        const markers = job?.notes?.match(/\[Appointment request: [^\]]+\]/g) ?? [];
        if (markers.some((marker) => !notes.includes(marker)))
          throw new Error("Keep the appointment request reference in job notes.");
        const saved = await saveJob(
          {
            customer_id: customer,
            estimate_id: estimateId || null,
            title: title.trim(),
            scheduled_date: date,
            time_window: time.trim(),
            status,
            notes: notes.trim() || null,
          },
          job?.id,
        );
        await onSaved(saved);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <CustomerSelect
          data={data.customers}
          value={customer}
          disabled={lockedCustomer}
          onChange={(id) => {
            setCustomer(id);
            setEstimateId("");
          }}
        />
        <Field label="Related estimate (optional)">
          <select
            className={selectClass}
            value={estimateId}
            onChange={(e) => {
              setEstimateId(e.target.value);
              const estimate = data.estimates.find((item) => item.id === e.target.value);
              if (estimate && !title) setTitle(estimate.title);
            }}
          >
            <option value="">No estimate</option>
            {data.estimates
              .filter((e) => e.customer_id === customer)
              .map((e) => (
                <option key={e.id} value={e.id}>
                  #{e.number} · {e.title}
                </option>
              ))}
          </select>
        </Field>
        <TextField label="Job title" value={title} onChange={setTitle} required />
        <TextField label="Scheduled date" type="date" value={date} onChange={setDate} required />
        <Field label="Time window">
          <select className={selectClass} value={time} onChange={(e) => setTime(e.target.value)}>
            {!TIME_WINDOWS.some((t) => t === time) && <option value={time}>{time}</option>}
            {TIME_WINDOWS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select
            className={selectClass}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {Object.entries(JOB_STATUS_LABEL).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <NotesField value={notes} onChange={setNotes} />
      <p className="text-xs text-char/60">
        No electrical work. Cancelling preserves the job and its history; no records are deleted.
      </p>
    </SaveForm>
  );
}

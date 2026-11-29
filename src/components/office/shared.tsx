import { useId, useState } from "react";
import type { ReactNode, FormEvent } from "react";
import { Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Customer } from "@/lib/office-types";
import { errorMessage } from "./validation";

export const selectClass =
  "h-10 w-full min-w-0 rounded-md border border-input bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60";
export function Panel({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-card border border-tan bg-surface p-5 md:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-forest">{title}</h2>
          {description && <p className="mt-1 text-sm text-char/65">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-tan bg-cream/40 p-6 text-center text-sm text-char/65">
      {children}
    </p>
  );
}
export function ErrorBox({ message }: { message: string | null | undefined }) {
  return message ? (
    <p
      role="alert"
      className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm"
    >
      {message}
    </p>
  ) : null;
}
export function Status({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${["failed", "declined", "cancelled"].includes(value) ? "bg-destructive/10 text-destructive" : ["paid", "sent", "accepted", "completed", "converted"].includes(value) ? "bg-forest/10 text-forest" : "bg-gold/25 text-char"}`}
    >
      {value.replace(/_/g, " ")}
    </span>
  );
}
export function DocumentLink({
  kind,
  id,
  children,
}: {
  kind: "estimate" | "agreement" | "invoice" | "receipt";
  id: string;
  children?: ReactNode;
}) {
  return (
    <a
      href={`/documents/${kind}/${encodeURIComponent(id)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-pine underline underline-offset-4"
    >
      <FileText className="h-3.5 w-3.5" />
      {children ?? `Print ${kind}`}
    </a>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm">
      <span className="font-semibold text-forest">{label}</span>
      {children}
      {hint && <span className="text-xs font-normal text-char/60">{hint}</span>}
    </label>
  );
}
export function TextField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  disabled = false,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <Field label={label} {...(hint ? { hint } : {})}>
      <Input
        className="bg-surface"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type={type}
        required={required}
        disabled={disabled}
      />
    </Field>
  );
}
export function NotesField({
  label = "Notes",
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <Textarea
        className="bg-surface"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        maxLength={10000}
      />
    </Field>
  );
}
export function CustomerSelect({
  data,
  value,
  onChange,
  disabled = false,
}: {
  data: Customer[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Field label="Customer">
      <select
        className={selectClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        disabled={disabled}
      >
        <option value="">Select customer</option>
        {data.map((c) => (
          <option value={c.id} key={c.id}>
            {c.name}
            {c.email ? ` · ${c.email}` : ""}
          </option>
        ))}
      </select>
    </Field>
  );
}
export function Modal({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-card border-tan"
        aria-describedby={id}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-forest">{title}</DialogTitle>
          <DialogDescription id={id}>
            {description ?? "Review the details before saving."}
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function SaveForm({
  children,
  onSave,
  onCancel,
  label = "Save",
  afterSave,
}: {
  children: ReactNode;
  onSave: () => Promise<unknown>;
  onCancel?: () => void;
  label?: string;
  afterSave?: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      await onSave();
      afterSave?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={saving} className="space-y-4">
        {children}
      </fieldset>
      <ErrorBox message={error} />
      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving…" : label}
        </Button>
      </div>
    </form>
  );
}
export function RecordCard({ children }: { children: ReactNode }) {
  return <article className="min-w-0 rounded-xl border border-tan p-4">{children}</article>;
}
export function customerName(id: string, customers: Customer[]): string {
  return customers.find((c) => c.id === id)?.name ?? "Customer unavailable";
}

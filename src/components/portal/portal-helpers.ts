import type { Job } from "@/lib/office-types";
import { PAYMENT_METHODS } from "@/lib/documents";

/** Never navigate to a URL, arbitrary path, encoded path or user-provided host. */
export function safeAccountNext(value: unknown): "/office" | "/portal" {
  return value === "/office" || value === "office" ? "/office" : "/portal";
}
export function localDate(today = new Date()): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}
export function splitAppointments(jobs: Job[], today = localDate()) {
  return {
    upcoming: jobs
      .filter(
        (job) =>
          job.scheduled_date >= today && job.status !== "completed" && job.status !== "cancelled",
      )
      .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date)),
    past: jobs
      .filter(
        (job) =>
          job.scheduled_date < today || job.status === "completed" || job.status === "cancelled",
      )
      .sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date)),
  };
}
export function paymentMethodLabel(method: string): string {
  return PAYMENT_METHODS.find((item) => item.value === method)?.label ?? method;
}
export function signatureDate(value: string | null | undefined): string {
  if (!value) return "Not signed";
  return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

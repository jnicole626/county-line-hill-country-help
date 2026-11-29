import { describe, expect, it } from "vitest";
import { safeAccountNext, splitAppointments } from "./portal-helpers";
import { resolveDocument } from "./resolve-document";
import { invoicePaidCents, paymentsForInvoice, type Job } from "@/lib/office-types";
import { workspaceFixture } from "./portal-test-fixtures";

describe("fixed account navigation", () => {
  it("permits only office and portal destinations", () => {
    expect(safeAccountNext("/office")).toBe("/office");
    expect(safeAccountNext("/portal")).toBe("/portal");
    expect(safeAccountNext("office")).toBe("/office");
    expect(safeAccountNext("portal")).toBe("/portal");
    for (const value of [
      "https://evil.example",
      "//evil.example",
      "/office?next=https://evil.example",
      "/portal/other",
      "/%6fffice",
      undefined,
      { next: "/office" },
    ])
      expect(safeAccountNext(value)).toBe("/portal");
  });
});
describe("private document resolution", () => {
  it("resolves supported documents owned by the authenticated customer", () => {
    const data = workspaceFixture();
    for (const [kind, id] of [
      ["estimate", "estimate-1"],
      ["agreement", "estimate-1"],
      ["invoice", "invoice-1"],
      ["receipt", "payment-1"],
    ])
      expect(resolveDocument(kind!, id!, data, false, "user-1")?.kind).toBe(kind);
  });
  it("does not reveal another customer's document even from a mixed cache", () => {
    const data = workspaceFixture();
    expect(resolveDocument("invoice", "invoice-1", data, false, "other-user")).toBeNull();
    expect(resolveDocument("receipt", "payment-1", data, false, "other-user")).toBeNull();
  });
  it("rejects unknown kinds, missing records and draft estimates for customers", () => {
    const data = workspaceFixture();
    data.estimates[0] = { ...data.estimates[0]!, status: "draft" };
    expect(resolveDocument("estimate", "estimate-1", data, false, "user-1")).toBeNull();
    expect(resolveDocument("agreement", "estimate-1", data, false, "user-1")).toBeNull();
    expect(resolveDocument("anything", "invoice-1", data, false, "user-1")).toBeNull();
    expect(resolveDocument("invoice", "missing", data, false, "user-1")).toBeNull();
    expect(resolveDocument("estimate", "estimate-1", data, true, "staff-user")).not.toBeNull();
  });
});
describe("recorded payment credits", () => {
  it("credits an estimate-only deposit to the first invoice once, never every related invoice", () => {
    const data = workspaceFixture();
    const first = data.invoices[0]!;
    const second = { ...first, id: "invoice-2", number: 2002, created_at: "2026-02-01T00:00:00Z" };
    data.invoices.push(second);
    expect(invoicePaidCents(first, data)).toBe(10825);
    expect(invoicePaidCents(second, data)).toBe(0);
    expect(paymentsForInvoice(first, data.payments, data.invoices)).toHaveLength(1);
  });
});
describe("appointment grouping", () => {
  it("keeps completed or cancelled jobs out of upcoming appointments", () => {
    const base: Job = {
      id: "one",
      customer_id: "customer-1",
      estimate_id: null,
      title: "Work",
      scheduled_date: "2026-11-29",
      time_window: "Morning",
      status: "scheduled",
      notes: null,
      created_at: "2026-01-01",
    };
    const grouped = splitAppointments(
      [
        base,
        { ...base, id: "old", scheduled_date: "2026-11-20" },
        { ...base, id: "done", status: "completed" },
      ],
      "2026-11-28",
    );
    expect(grouped.upcoming.map((job) => job.id)).toEqual(["one"]);
    expect(grouped.past).toHaveLength(2);
  });
});

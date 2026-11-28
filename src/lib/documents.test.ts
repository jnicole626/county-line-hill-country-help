import { describe, expect, it } from "vitest";

import { balanceCents, depositCents, docTotals, dollarsToCents, invoiceStatus } from "./documents";

describe("document totals", () => {
  it("adds line items and tax", () => {
    const t = docTotals(
      [
        { description: "Mowing", priceCents: 9000, qty: 2 },
        { description: "Trim", priceCents: 4000, qty: 1 },
      ],
      8.25,
    );
    expect(t.subtotalCents).toBe(22000);
    expect(t.taxCents).toBe(1815);
    expect(t.totalCents).toBe(23815);
  });

  it("takes a 50% deposit to reserve the schedule", () => {
    expect(depositCents(45000, 50)).toBe(22500);
  });

  it("tracks the remaining balance and status", () => {
    expect(balanceCents(45000, 22500)).toBe(22500);
    expect(invoiceStatus(45000, 0)).toBe("unpaid");
    expect(invoiceStatus(45000, 22500)).toBe("partial");
    expect(invoiceStatus(45000, 45000)).toBe("paid");
    expect(balanceCents(45000, 50000)).toBe(0);
  });

  it("reads typed dollar amounts", () => {
    expect(dollarsToCents("$1,250.50")).toBe(125050);
    expect(dollarsToCents("abc")).toBe(0);
  });
});

import { describe, expect, it } from "vitest";

import { normalizePhone } from "./booking-schema";
import { calculateQuote, defaultScope, toRange } from "./pricing";

describe("ballpark pricing", () => {
  it("mows at $90 per acre", () => {
    const q = calculateQuote({ service: "lawn", acres: 2, frequency: "biweekly", equipment: "zero-turn" });
    expect(q.lines[0]?.amount).toBe(180);
  });

  it("prices a bi-weekly half acre with a zero-turn at $120 – $160", () => {
    const q = calculateQuote(defaultScope("lawn"));
    expect(q.lines.map((l) => l.amount)).toEqual([45, 40, 35]);
    expect([q.low, q.high]).toEqual([120, 160]);
  });

  it("recalculates when the yard size changes", () => {
    const small = calculateQuote({ service: "lawn", acres: 0.5, frequency: "biweekly", equipment: "zero-turn" });
    const big = calculateQuote({ service: "lawn", acres: 3, frequency: "biweekly", equipment: "zero-turn" });
    expect(big.low - small.low).toBe(225);
  });

  it("gives weekly lawn service a 10% discount", () => {
    const q = calculateQuote({ service: "lawn", acres: 0.5, frequency: "weekly", equipment: "zero-turn" });
    expect(q.low).toBe(108);
  });

  it("bills handyman hours at $55/hr plus a $25 trip charge", () => {
    const q = calculateQuote({ service: "handyman", task: "fence", hours: 3, materialsRun: false });
    expect(q.low).toBe(190);
  });

  it("never offers blade sharpening on an ATV", () => {
    const q = calculateQuote({ service: "engine", equipment: "atv", job: "sharpen", hours: 1, pickup: false });
    expect(q.lines[0]?.label).toContain("Tune-up");
  });

  it("keeps the high end at least $20 above the low end", () => {
    expect(toRange(30)).toEqual({ low: 30, high: 50 });
  });
});

describe("booking phone numbers", () => {
  it("accepts a 10-digit number with or without a leading 1", () => {
    expect(normalizePhone("(830) 555-0147")).toBe("8305550147");
    expect(normalizePhone("1-830-555-0147")).toBe("8305550147");
  });

  it("rejects short numbers", () => {
    expect(normalizePhone("555-0147")).toBeNull();
  });
});

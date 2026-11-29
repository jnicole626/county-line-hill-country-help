import { describe, expect, it } from "vitest";

import { normalizePhone } from "./booking-schema";
import {
  calculateQuote,
  defaultScope,
  STANDARD_BID_OPTIONS,
  standardBidQuote,
  toRange,
  type JobScope,
} from "./pricing";

describe("ballpark pricing", () => {
  it("mows at $90 per acre", () => {
    const q = calculateQuote({
      service: "lawn",
      acres: 2,
      frequency: "biweekly",
      equipment: "zero-turn",
    });
    expect(q.lines[0]?.amount).toBe(180);
  });

  it("prices a bi-weekly half acre with a zero-turn at $120 – $160", () => {
    const q = calculateQuote(defaultScope("lawn"));
    expect(q.lines.map((l) => l.amount)).toEqual([45, 40, 35]);
    expect([q.low, q.high]).toEqual([120, 160]);
  });

  it("recalculates when the yard size changes", () => {
    const small = calculateQuote({
      service: "lawn",
      acres: 0.5,
      frequency: "biweekly",
      equipment: "zero-turn",
    });
    const big = calculateQuote({
      service: "lawn",
      acres: 3,
      frequency: "biweekly",
      equipment: "zero-turn",
    });
    expect(big.low - small.low).toBe(225);
  });

  it("gives weekly lawn service a 10% discount", () => {
    const q = calculateQuote({
      service: "lawn",
      acres: 0.5,
      frequency: "weekly",
      equipment: "zero-turn",
    });
    expect(q.low).toBe(108);
  });

  it("bills handyman hours at $55/hr plus a $25 trip charge", () => {
    const q = calculateQuote({ service: "handyman", task: "fence", hours: 3, materialsRun: false });
    expect(q.low).toBe(190);
  });

  it("never offers blade sharpening on an ATV", () => {
    const q = calculateQuote({
      service: "engine",
      equipment: "atv",
      job: "sharpen",
      hours: 1,
      pickup: false,
    });
    expect(q.lines[0]?.label).toContain("Tune-up");
  });

  it("keeps the high end at least $20 above the low end", () => {
    expect(toRange(30)).toEqual({ low: 30, high: 50 });
  });

  it("keeps the office bid generator grounded in the official quote engine", () => {
    expect(STANDARD_BID_OPTIONS.length).toBeGreaterThanOrEqual(6);
    for (const option of STANDARD_BID_OPTIONS) {
      const quote = standardBidQuote(option);
      expect(quote.lines.length).toBeGreaterThan(0);
      expect(quote.subtotal).toBeGreaterThan(0);
      expect(quote.subtotal).toBe(quote.lines.reduce((total, line) => total + line.amount, 0));
    }
  });
});

describe("hauling, cleanout & cleaning prices", () => {
  const cleanout = (over: Partial<Extract<JobScope, { service: "cleanout" }>>) =>
    calculateQuote({
      ...(defaultScope("cleanout") as Extract<JobScope, { service: "cleanout" }>),
      ...over,
    });

  it("charges $150 for a pickup load and $800 per full trailer load", () => {
    expect(cleanout({ job: "haul", load: "pickup", loads: 1 }).low).toBe(150);
    expect(cleanout({ job: "haul", load: "full", loads: 2 }).low).toBe(1600);
  });

  it("prices quarter, half and three-quarter trailer loads at $300, $450, $600", () => {
    expect(cleanout({ job: "haul", load: "quarter", loads: 1 }).low).toBe(300);
    expect(cleanout({ job: "haul", load: "half", loads: 1 }).low).toBe(450);
    expect(cleanout({ job: "haul", load: "three-quarter", loads: 1 }).low).toBe(600);
  });

  it("prices cleaning only from $275 (small single-wide) to $850 (4-bedroom)", () => {
    expect(cleanout({ job: "clean", property: "small-single" }).low).toBe(275);
    expect(cleanout({ job: "clean", property: "3br" }).low).toBe(650);
    expect(cleanout({ job: "clean", property: "4br" }).low).toBe(850);
  });

  it("prices an average 3-bedroom package at $1,650 / $2,300 / from $3,200", () => {
    expect(cleanout({ job: "package", property: "3br", condition: "light" }).low).toBe(1650);
    expect(cleanout({ job: "package", property: "3br", condition: "moderate" }).low).toBe(2300);
    expect(cleanout({ job: "package", property: "3br", condition: "heavy" }).low).toBe(3200);
  });

  it("warns that heavy packages need a walkthrough", () => {
    expect(cleanout({ job: "package", condition: "heavy" }).note).toContain("walkthrough");
  });

  it("adds nothing to the price for separately quoted add-ons", () => {
    const q = cleanout({ job: "clean", property: "2br", addOns: ["garage", "windows"] });
    expect(q.low).toBe(450);
    expect(q.note).toContain("Quoted separately");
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

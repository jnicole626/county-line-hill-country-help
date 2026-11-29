import { describe, expect, it } from "vitest";

import { SCHEDULED_HOURLY_OPTIONS, STANDARD_BID_OPTIONS } from "@/lib/pricing";
import { scheduledHourlyRows, standardBidRows } from "./bid-generator-helpers";

describe("office bid generator", () => {
  it("converts a selected standard bid into editable estimate rows", () => {
    const option = STANDARD_BID_OPTIONS.find((item) => item.id === "handyman-three-hours");
    if (!option) throw new Error("Expected handyman standard bid fixture.");

    expect(standardBidRows(option)).toEqual([
      {
        description: "Handyman labor · 3 hr × $55/hr",
        price: "165.00",
        qty: "1",
        date: "",
      },
      { description: "Trip charge, base rate", price: "25.00", qty: "1", date: "" },
    ]);
  });

  it("provides a selectable option for each service category", () => {
    const services = new Set(STANDARD_BID_OPTIONS.map((option) => option.service));
    expect(services).toEqual(
      new Set(["lawn", "engine", "handyman", "detailing", "moving", "cleanout"]),
    );
  });

  it("converts a recurring schedule into weekly billable hours", () => {
    const option = SCHEDULED_HOURLY_OPTIONS.find((item) => item.service === "handyman");
    if (!option) throw new Error("Expected handyman hourly fixture.");

    expect(scheduledHourlyRows(option, 3, 4, 65)).toEqual([
      {
        description: "Handyman / property maintenance · 3 days/week · 4 hr/day (scheduled hourly)",
        price: "65.00",
        qty: "12",
        date: "",
      },
    ]);
  });
});

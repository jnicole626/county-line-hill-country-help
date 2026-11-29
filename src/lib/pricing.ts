// Standard Hill Country base rates and the instant ballpark math.
// Pure and shared by the browser (live quote) and the server (re-checks every request).

export const SERVICE_IDS = [
  "lawn",
  "engine",
  "handyman",
  "detailing",
  "moving",
  "cleanout",
] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export type ServiceInfo = {
  id: ServiceId;
  num: string;
  /** Label on the homepage ribbon. */
  homeLabel: string;
  /** Label on the estimate page service cards. */
  estimateLabel: string;
  /** Full category name for the services page and confirmations. */
  fullName: string;
};

export const SERVICES: readonly ServiceInfo[] = [
  {
    id: "lawn",
    num: "01",
    homeLabel: "Lawn & Property Care",
    estimateLabel: "Lawn & Property Care",
    fullName: "Lawn & Property Care",
  },
  {
    id: "engine",
    num: "02",
    homeLabel: "Small Engine & ATV Repair",
    estimateLabel: "Small Engine & ATV Repair",
    fullName: "Small Engine & ATV Repair",
  },
  {
    id: "handyman",
    num: "03",
    homeLabel: "Handyman Repairs",
    estimateLabel: "Handyman Repairs",
    fullName: "Handyman Repairs & Property Maintenance",
  },
  {
    id: "detailing",
    num: "04",
    homeLabel: "Detailing",
    estimateLabel: "Auto Detailing",
    fullName: "Auto & Equipment Detailing",
  },
  {
    id: "moving",
    num: "05",
    homeLabel: "Furniture Moving & Lifting",
    estimateLabel: "Moving & Heavy Lifting",
    fullName: "Furniture Moving & Heavy Lifting",
  },
  {
    id: "cleanout",
    num: "06",
    homeLabel: "Hauling & Cleanouts",
    estimateLabel: "Hauling & Cleanouts",
    fullName: "Hauling, Cleanouts & Move-Out Cleaning",
  },
];

export function getService(id: ServiceId): ServiceInfo {
  return SERVICES.find((s) => s.id === id) ?? (SERVICES[0] as ServiceInfo);
}

export const RATES = {
  mowingPerAcre: 90,
  trimEdgeBase: 40,
  lawnEquipment: { "zero-turn": 35, push: 20, brush: 75 },
  oneTimeVisit: 25,
  weeklyDiscount: 0.1,
  shopLaborPerHour: 65,
  diagnosis: 45,
  pickupDropoff: 35,
  tuneUp: { "push-mower": 75, "riding-mower": 140, chainsaw: 65, atv: 160 },
  sharpen: { "push-mower": 25, "riding-mower": 45, chainsaw: 30 },
  handymanPerHour: 55,
  tripCharge: 25,
  materialsRun: 25,
  detailPackage: { exterior: 60, interior: 90, full: 150 },
  detailVehicle: { car: 1, truck: 1.3, atv: 0.8, farm: 1.8 },
  heavySoil: 40,
  crewPerHour: 75,
  haulDistance: { "in-town": 0, "15": 25, "30": 50 },
  trailer: 50,
  stairs: 30,
  // Hauling, cleanout & cleaning: Jenn's official Service Estimate Form prices.
  haulLoad: { pickup: 150, quarter: 300, half: 450, "three-quarter": 600, full: 800 },
  cleanOnly: { "small-single": 275, "large-single": 375, "2br": 450, "3br": 650, "4br": 850 },
  /** Combined cleanout + cleaning package: light / moderate / heavy ("from" price). */
  cleanoutPackage: {
    "small-single": { light: 650, moderate: 950, heavy: 1400 },
    "large-single": { light: 850, moderate: 1250, heavy: 1800 },
    "small-2br": { light: 950, moderate: 1400, heavy: 1900 },
    "2br": { light: 1200, moderate: 1700, heavy: 2300 },
    "small-3br": { light: 1400, moderate: 1950, heavy: 2700 },
    "3br": { light: 1650, moderate: 2300, heavy: 3200 },
    "large-3br": { light: 1950, moderate: 2700, heavy: 3600 },
    "4br": { light: 2200, moderate: 3000, heavy: 4000 },
  },
} as const;

// ---- Scopes ---------------------------------------------------------------

export type LawnFrequency = "one-time" | "biweekly" | "weekly";
export type LawnEquipment = keyof typeof RATES.lawnEquipment;
export type LawnScope = {
  service: "lawn";
  acres: number;
  frequency: LawnFrequency;
  equipment: LawnEquipment;
};

export type EngineEquipment = keyof typeof RATES.tuneUp;
export type EngineJob = "tune-up" | "sharpen" | "repair";
export type EngineScope = {
  service: "engine";
  equipment: EngineEquipment;
  job: EngineJob;
  hours: number;
  pickup: boolean;
};

export type HandymanTask = "fence" | "fixtures" | "drywall" | "organizing";
export type HandymanScope = {
  service: "handyman";
  task: HandymanTask;
  hours: number;
  materialsRun: boolean;
};

export type DetailVehicle = keyof typeof RATES.detailVehicle;
export type DetailPackage = keyof typeof RATES.detailPackage;
export type DetailingScope = {
  service: "detailing";
  vehicle: DetailVehicle;
  pkg: DetailPackage;
  heavySoil: boolean;
};

export type HaulDistance = keyof typeof RATES.haulDistance;
export type MovingScope = {
  service: "moving";
  hours: number;
  distance: HaulDistance;
  trailer: boolean;
  stairs: boolean;
};

export type CleanoutJob = "haul" | "clean" | "package";
export type HaulLoad = keyof typeof RATES.haulLoad;
export type CleanoutProperty = keyof typeof RATES.cleanoutPackage;
export type CleanOnlyProperty = keyof typeof RATES.cleanOnly;
export type CleanoutCondition = "light" | "moderate" | "heavy";
export type CleanoutAddOn =
  "garage" | "appliances" | "cabinets" | "windows" | "grease" | "pet-hair" | "travel";
export type CleanoutScope = {
  service: "cleanout";
  job: CleanoutJob;
  load: HaulLoad;
  loads: number;
  property: CleanoutProperty;
  condition: CleanoutCondition;
  addOns: CleanoutAddOn[];
};

export type JobScope =
  LawnScope | EngineScope | HandymanScope | DetailingScope | MovingScope | CleanoutScope;

export const LIMITS = {
  acres: { min: 0.25, max: 5, step: 0.25 },
  engineHours: { min: 1, max: 6, step: 0.5 },
  handymanHours: { min: 1, max: 8, step: 0.5 },
  movingHours: { min: 1, max: 8, step: 0.5 },
  haulLoads: { min: 1, max: 5, step: 1 },
} as const;

export const OPTION_LABELS = {
  frequency: { "one-time": "One-time", biweekly: "Bi-weekly", weekly: "Weekly" },
  lawnEquipment: { "zero-turn": "Zero-turn", push: "Push mow", brush: "Brush cut" },
  engineEquipment: {
    "push-mower": "Push mower",
    "riding-mower": "Riding / zero-turn",
    chainsaw: "Chainsaw / trimmer",
    atv: "ATV / UTV",
  },
  engineJob: {
    "tune-up": "Tune-up",
    sharpen: "Blade / chain sharpening",
    repair: "Diagnose & repair",
  },
  handymanTask: {
    fence: "Fence & gate",
    fixtures: "Fixtures & hardware",
    drywall: "Drywall & woodwork",
    organizing: "Organizing",
  },
  detailVehicle: {
    car: "Car / sedan",
    truck: "Truck / SUV",
    atv: "ATV / UTV",
    farm: "Farm equipment",
  },
  detailPackage: { exterior: "Exterior wash", interior: "Interior clean", full: "Full detail" },
  haulDistance: { "in-town": "In town", "15": "Up to 15 mi", "30": "Up to 30 mi" },
  cleanoutJob: { haul: "Haul-off only", clean: "Cleaning only", package: "Cleanout + cleaning" },
  haulLoad: {
    pickup: "Pickup load",
    quarter: "¼ trailer",
    half: "½ trailer",
    "three-quarter": "¾ trailer",
    full: "Full trailer",
  },
  cleanoutProperty: {
    "small-single": "Small single-wide",
    "large-single": "Large single-wide",
    "small-2br": "Small 2-bedroom",
    "2br": "2-bedroom home",
    "small-3br": "Small 3-bedroom",
    "3br": "3-bedroom home",
    "large-3br": "Larger 3-bedroom",
    "4br": "4-bedroom home",
  },
  condition: { light: "Light", moderate: "Moderate", heavy: "Heavy" },
  cleanoutAddOn: {
    garage: "Garage or shed cleanout",
    appliances: "Appliance interiors",
    cabinets: "Cabinet interiors",
    windows: "Interior windows",
    grease: "Heavy grease",
    "pet-hair": "Excessive pet hair",
    travel: "Outside the 30-mile area",
  },
} as const;

/** Hauling load sizes ordered smallest to largest. */
export const HAUL_LOAD_ORDER: HaulLoad[] = ["pickup", "quarter", "half", "three-quarter", "full"];

/** Cleaning-only has five property sizes; the combined package has eight. */
export function propertiesFor(job: CleanoutJob): CleanoutProperty[] {
  return job === "clean"
    ? ["small-single", "large-single", "2br", "3br", "4br"]
    : (Object.keys(RATES.cleanoutPackage) as CleanoutProperty[]);
}

const CLEAN_ONLY_FALLBACK: Record<CleanoutProperty, CleanOnlyProperty> = {
  "small-single": "small-single",
  "large-single": "large-single",
  "small-2br": "2br",
  "2br": "2br",
  "small-3br": "3br",
  "3br": "3br",
  "large-3br": "3br",
  "4br": "4br",
};

export function defaultScope(service: ServiceId): JobScope {
  switch (service) {
    case "lawn":
      return { service, acres: 0.5, frequency: "biweekly", equipment: "zero-turn" };
    case "engine":
      return { service, equipment: "push-mower", job: "tune-up", hours: 2, pickup: false };
    case "handyman":
      return { service, task: "fence", hours: 3, materialsRun: false };
    case "detailing":
      return { service, vehicle: "truck", pkg: "full", heavySoil: false };
    case "moving":
      return { service, hours: 2, distance: "in-town", trailer: true, stairs: false };
    case "cleanout":
      return {
        service,
        job: "haul",
        load: "half",
        loads: 1,
        property: "2br",
        condition: "moderate",
        addOns: [],
      };
  }
}

/** Equipment that can't be sharpened (ATVs) only offers tune-up and repair. */
export function engineJobsFor(equipment: EngineEquipment): EngineJob[] {
  return equipment === "atv" ? ["tune-up", "repair"] : ["tune-up", "sharpen", "repair"];
}

// ---- Formatting -------------------------------------------------------------

export function formatAcres(acres: number): string {
  if (acres >= LIMITS.acres.max) return "5+ acres";
  if (acres === 0.25) return "¼ acre";
  const n = Number(acres.toFixed(2)).toString();
  return acres <= 1 ? `${n} acre` : `${n} acres`;
}

export function formatHours(hours: number): string {
  return `${Number(hours.toFixed(1))} hr`;
}

export function formatMoney(n: number): string {
  const sign = n < 0 ? "−" : "";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}

export function formatRange(low: number, high: number, dash = "–"): string {
  return `${formatMoney(low)} ${dash} ${formatMoney(high)}`;
}

// ---- Calculation -------------------------------------------------------------

export type QuoteLine = { label: string; amount: number };
export type Quote = {
  lines: QuoteLine[];
  subtotal: number;
  low: number;
  high: number;
  /** Extra caveat for this job (parts, materials, large acreage). */
  note?: string | undefined;
  /** Recurring lawn jobs are priced per visit. */
  perVisit: boolean;
};

const roundTo = (n: number, step: number) => Math.round(n / step) * step;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Ballpark range: the low end is the sum of the standard-rate lines; the high end adds
 * roughly a third for on-site surprises, rounded to $10 and at least $20 above the low end.
 */
export function toRange(subtotal: number): { low: number; high: number } {
  const low = Math.max(0, Math.round(subtotal));
  const high = Math.max(low + 20, roundTo((low * 4) / 3, 10));
  return { low, high };
}

export function calculateQuote(scope: JobScope): Quote {
  const lines: QuoteLine[] = [];
  let note: string | undefined;
  let perVisit = false;

  switch (scope.service) {
    case "lawn": {
      const acres = clamp(scope.acres, LIMITS.acres.min, LIMITS.acres.max);
      const acreLabel =
        acres >= LIMITS.acres.max ? "5+ acres" : formatAcres(acres).replace("¼", "0.25");
      lines.push({
        label: `Mowing · ${acreLabel} × $${RATES.mowingPerAcre}/acre`,
        amount: Math.round(acres * RATES.mowingPerAcre),
      });
      lines.push({ label: "Trim & edge, base rate", amount: RATES.trimEdgeBase });
      const equipLabel = {
        "zero-turn": "Zero-turn equipment",
        push: "Push mow equipment",
        brush: "Brush cutter equipment",
      }[scope.equipment];
      lines.push({ label: equipLabel, amount: RATES.lawnEquipment[scope.equipment] });
      if (scope.frequency === "one-time") {
        lines.push({ label: "One-time visit", amount: RATES.oneTimeVisit });
      }
      if (scope.frequency === "weekly") {
        const base = lines.reduce((sum, l) => sum + l.amount, 0);
        lines.push({
          label: "Weekly route discount (10%)",
          amount: -Math.round(base * RATES.weeklyDiscount),
        });
      }
      perVisit = scope.frequency !== "one-time";
      if (acres >= LIMITS.acres.max)
        note = "Over 5 acres? Jenn will confirm acreage before quoting.";
      break;
    }
    case "engine": {
      const job = engineJobsFor(scope.equipment).includes(scope.job) ? scope.job : "tune-up";
      const equip = OPTION_LABELS.engineEquipment[scope.equipment];
      if (job === "tune-up") {
        lines.push({ label: `Tune-up · ${equip}`, amount: RATES.tuneUp[scope.equipment] });
      } else if (job === "sharpen") {
        const eq = scope.equipment as keyof typeof RATES.sharpen;
        lines.push({ label: `Sharpening · ${equip}`, amount: RATES.sharpen[eq] });
      } else {
        const hours = clamp(scope.hours, LIMITS.engineHours.min, LIMITS.engineHours.max);
        lines.push({ label: "Diagnosis, base rate", amount: RATES.diagnosis });
        lines.push({
          label: `Shop labor · ${formatHours(hours)} × $${RATES.shopLaborPerHour}/hr`,
          amount: Math.round(hours * RATES.shopLaborPerHour),
        });
      }
      if (scope.pickup) lines.push({ label: "Pickup & drop-off", amount: RATES.pickupDropoff });
      note = "Parts are extra, billed at cost once Jenn confirms.";
      break;
    }
    case "handyman": {
      const hours = clamp(scope.hours, LIMITS.handymanHours.min, LIMITS.handymanHours.max);
      lines.push({
        label: `Handyman labor · ${formatHours(hours)} × $${RATES.handymanPerHour}/hr`,
        amount: Math.round(hours * RATES.handymanPerHour),
      });
      lines.push({ label: "Trip charge, base rate", amount: RATES.tripCharge });
      if (scope.materialsRun)
        lines.push({ label: "Materials pickup run", amount: RATES.materialsRun });
      note = "Materials are extra, billed at cost. No electrical work.";
      break;
    }
    case "detailing": {
      const base = RATES.detailPackage[scope.pkg] * RATES.detailVehicle[scope.vehicle];
      lines.push({
        label: `${OPTION_LABELS.detailPackage[scope.pkg]} · ${OPTION_LABELS.detailVehicle[scope.vehicle]}`,
        amount: roundTo(base, 5),
      });
      if (scope.heavySoil) lines.push({ label: "Heavy mud / pet hair", amount: RATES.heavySoil });
      break;
    }
    case "moving": {
      const hours = clamp(scope.hours, LIMITS.movingHours.min, LIMITS.movingHours.max);
      lines.push({
        label: `Crew labor · ${formatHours(hours)} × $${RATES.crewPerHour}/hr`,
        amount: Math.round(hours * RATES.crewPerHour),
      });
      const haul = RATES.haulDistance[scope.distance];
      if (haul > 0) {
        lines.push({
          label: `Haul distance · ${OPTION_LABELS.haulDistance[scope.distance]}`,
          amount: haul,
        });
      }
      if (scope.trailer) lines.push({ label: "Truck & trailer", amount: RATES.trailer });
      if (scope.stairs) lines.push({ label: "Stairs / tight access", amount: RATES.stairs });
      break;
    }
    case "cleanout": {
      const notes: string[] = [];
      if (scope.job === "haul") {
        const loads = Math.round(clamp(scope.loads, LIMITS.haulLoads.min, LIMITS.haulLoads.max));
        const rate = RATES.haulLoad[scope.load];
        lines.push({
          label: `${OPTION_LABELS.haulLoad[scope.load]} × ${loads} · ${formatMoney(rate)}/load`,
          amount: rate * loads,
        });
        notes.push(
          "Hauling may change with weight, distance and dump fees (billed at cost + handling).",
        );
      } else if (scope.job === "clean") {
        const property = CLEAN_ONLY_FALLBACK[scope.property];
        lines.push({
          label: `Cleaning only · ${OPTION_LABELS.cleanoutProperty[property]}`,
          amount: RATES.cleanOnly[property],
        });
        notes.push("Cleaning only: the property must be emptied before we clean.");
      } else {
        lines.push({
          label: `Cleanout + cleaning · ${OPTION_LABELS.cleanoutProperty[scope.property]}, ${OPTION_LABELS.condition[
            scope.condition
          ].toLowerCase()}`,
          amount: RATES.cleanoutPackage[scope.property][scope.condition],
        });
        notes.push(
          scope.condition === "heavy"
            ? "Heavy jobs need a walkthrough and may run over this starting price."
            : "Package prices are starting prices; extra dump fees at cost + handling.",
        );
      }
      const addOns = [...new Set(scope.addOns)];
      if (addOns.length > 0) {
        notes.push(
          `Quoted separately: ${addOns.map((a) => OPTION_LABELS.cleanoutAddOn[a].toLowerCase()).join(", ")}.`,
        );
      }
      note = notes.join(" ");
      break;
    }
  }

  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  return { lines, subtotal, ...toRange(subtotal), note, perVisit };
}

/** Lowest ballpark for a service, for "from $X" labels. */
export function startingPrice(service: ServiceId): number {
  const min: Record<ServiceId, JobScope> = {
    lawn: { service: "lawn", acres: 0.25, frequency: "biweekly", equipment: "push" },
    engine: { service: "engine", equipment: "push-mower", job: "sharpen", hours: 1, pickup: false },
    handyman: { service: "handyman", task: "fixtures", hours: 1, materialsRun: false },
    detailing: { service: "detailing", vehicle: "atv", pkg: "exterior", heavySoil: false },
    moving: { service: "moving", hours: 1, distance: "in-town", trailer: false, stairs: false },
    cleanout: {
      service: "cleanout",
      job: "haul",
      load: "pickup",
      loads: 1,
      property: "2br",
      condition: "light",
      addOns: [],
    },
  };
  return calculateQuote(min[service]).low;
}

// ---- Office bid generator ---------------------------------------------------

export type StandardBidOption = {
  id: string;
  service: ServiceId;
  label: string;
  scope: JobScope;
};

/**
 * Curated price points for office estimates. These are deliberately concrete,
 * repeatable starting points rather than customer-specific guesses. Staff can
 * still edit every resulting line item before saving an estimate.
 */
export const STANDARD_BID_OPTIONS: readonly StandardBidOption[] = [
  {
    id: "lawn-biweekly-half-acre",
    service: "lawn",
    label: "Bi-weekly mowing · ½ acre · zero-turn",
    scope: { service: "lawn", acres: 0.5, frequency: "biweekly", equipment: "zero-turn" },
  },
  {
    id: "lawn-one-time-half-acre",
    service: "lawn",
    label: "One-time mowing · ½ acre · zero-turn",
    scope: { service: "lawn", acres: 0.5, frequency: "one-time", equipment: "zero-turn" },
  },
  {
    id: "engine-push-tune-up",
    service: "engine",
    label: "Push mower tune-up",
    scope: { service: "engine", equipment: "push-mower", job: "tune-up", hours: 2, pickup: false },
  },
  {
    id: "engine-riding-tune-up",
    service: "engine",
    label: "Riding / zero-turn tune-up",
    scope: {
      service: "engine",
      equipment: "riding-mower",
      job: "tune-up",
      hours: 2,
      pickup: false,
    },
  },
  {
    id: "engine-atv-tune-up",
    service: "engine",
    label: "ATV / UTV tune-up",
    scope: { service: "engine", equipment: "atv", job: "tune-up", hours: 2, pickup: false },
  },
  {
    id: "handyman-three-hours",
    service: "handyman",
    label: "Handyman repairs · 3 hours",
    scope: { service: "handyman", task: "fixtures", hours: 3, materialsRun: false },
  },
  {
    id: "detailing-full-truck",
    service: "detailing",
    label: "Full detail · truck / SUV",
    scope: { service: "detailing", vehicle: "truck", pkg: "full", heavySoil: false },
  },
  {
    id: "moving-two-hours",
    service: "moving",
    label: "Moving labor · 2 hours · truck & trailer",
    scope: { service: "moving", hours: 2, distance: "in-town", trailer: true, stairs: false },
  },
  {
    id: "cleanout-half-trailer",
    service: "cleanout",
    label: "Haul-off · ½ trailer",
    scope: {
      service: "cleanout",
      job: "haul",
      load: "half",
      loads: 1,
      property: "2br",
      condition: "moderate",
      addOns: [],
    },
  },
  {
    id: "cleanout-two-bedroom-moderate",
    service: "cleanout",
    label: "Cleanout + cleaning · 2-bedroom · moderate",
    scope: {
      service: "cleanout",
      job: "package",
      load: "half",
      loads: 1,
      property: "2br",
      condition: "moderate",
      addOns: [],
    },
  },
];

export function standardBidQuote(option: StandardBidOption): Quote {
  return calculateQuote(option.scope);
}

export type PricingMode = "fixed-project" | "scheduled-hourly";

export type ScheduledHourlyOption = {
  id: string;
  service: ServiceId;
  label: string;
  defaultRate: number;
};

/**
 * Hourly schedule defaults for recurring customers. These are starting rates,
 * not a forced customer price; staff can edit the rate before adding the line.
 */
export const SCHEDULED_HOURLY_OPTIONS: readonly ScheduledHourlyOption[] = [
  { id: "lawn-hourly", service: "lawn", label: "Lawn / property maintenance", defaultRate: 65 },
  {
    id: "engine-hourly",
    service: "engine",
    label: "Small-engine / ATV work",
    defaultRate: RATES.shopLaborPerHour,
  },
  {
    id: "handyman-hourly",
    service: "handyman",
    label: "Handyman / property maintenance",
    defaultRate: RATES.handymanPerHour,
  },
  { id: "detailing-hourly", service: "detailing", label: "Detailing labor", defaultRate: 65 },
  {
    id: "moving-hourly",
    service: "moving",
    label: "Moving / heavy-lifting crew",
    defaultRate: RATES.crewPerHour,
  },
  { id: "cleanout-hourly", service: "cleanout", label: "Cleanout labor only", defaultRate: 75 },
];

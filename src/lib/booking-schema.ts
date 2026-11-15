import { z } from "zod";

import { LIMITS, OPTION_LABELS, SERVICE_IDS } from "./pricing";

const keys = <T extends Record<string, string>>(o: T) =>
  Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

const hours = (l: { min: number; max: number }) => z.number().min(l.min).max(l.max);

export const scopeSchema = z.discriminatedUnion("service", [
  z.object({
    service: z.literal("lawn"),
    acres: z.number().min(LIMITS.acres.min).max(LIMITS.acres.max),
    frequency: z.enum(keys(OPTION_LABELS.frequency)),
    equipment: z.enum(keys(OPTION_LABELS.lawnEquipment)),
  }),
  z.object({
    service: z.literal("engine"),
    equipment: z.enum(keys(OPTION_LABELS.engineEquipment)),
    job: z.enum(keys(OPTION_LABELS.engineJob)),
    hours: hours(LIMITS.engineHours),
    pickup: z.boolean(),
  }),
  z.object({
    service: z.literal("handyman"),
    task: z.enum(keys(OPTION_LABELS.handymanTask)),
    hours: hours(LIMITS.handymanHours),
    materialsRun: z.boolean(),
  }),
  z.object({
    service: z.literal("detailing"),
    vehicle: z.enum(keys(OPTION_LABELS.detailVehicle)),
    pkg: z.enum(keys(OPTION_LABELS.detailPackage)),
    heavySoil: z.boolean(),
  }),
  z.object({
    service: z.literal("moving"),
    hours: hours(LIMITS.movingHours),
    distance: z.enum(keys(OPTION_LABELS.haulDistance)),
    trailer: z.boolean(),
    stairs: z.boolean(),
  }),
  z.object({
    service: z.literal("cleanout"),
    job: z.enum(keys(OPTION_LABELS.cleanoutJob)),
    load: z.enum(keys(OPTION_LABELS.haulLoad)),
    loads: z.number().int().min(LIMITS.haulLoads.min).max(LIMITS.haulLoads.max),
    property: z.enum(keys(OPTION_LABELS.cleanoutProperty)),
    condition: z.enum(keys(OPTION_LABELS.condition)),
    addOns: z.array(z.enum(keys(OPTION_LABELS.cleanoutAddOn))).max(7),
  }),
]);

export const TIME_WINDOWS = { morning: "Morning", afternoon: "Afternoon" } as const;

/** Digits only; accepts 10-digit US numbers with or without a leading 1. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 11 && digits.startsWith("1")) return digits.slice(1);
  return null;
}

export function formatPhone(digits: string): string {
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100, "Name is too long"),
  phone: z
    .string()
    .trim()
    .refine((v) => normalizePhone(v) !== null, "Enter a 10-digit phone number so Jenn can call or text"),
  email: z
    .string()
    .trim()
    .max(255, "Email is too long")
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "That email doesn't look right"),
  address: z
    .string()
    .trim()
    .min(6, "Add the job address so Jerm knows where to go")
    .max(200, "Address is too long"),
  preferredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a preferred date"),
  timeWindow: z.enum(["morning", "afternoon"]),
  notes: z.string().trim().max(1000, "Notes can be up to 1,000 characters"),
});

export const bookingPayloadSchema = contactSchema.extend({
  service: z.enum(SERVICE_IDS),
  scope: scopeSchema,
});

export type ContactFields = z.infer<typeof contactSchema>;
export type BookingPayload = z.infer<typeof bookingPayloadSchema>;

export const PHOTO_LIMITS = { maxFiles: 5, maxBytes: 10 * 1024 * 1024 } as const;

// Business details shown across the site. Jenn's office line is the main number everywhere.
export const OFFICE_PHONE_DISPLAY = "(830) 330-4384";
export const OFFICE_PHONE_E164 = "+18303304384";
export const TEL_LINK = `tel:${OFFICE_PHONE_E164}`;
export const SMS_LINK = `sms:${OFFICE_PHONE_E164}`;

/** Jerm's direct line for on-site jobs. */
export const JERM_PHONE_DISPLAY = "(737) 775-6267";
export const JERM_PHONE_E164 = "+17377756267";
export const JERM_TEL_LINK = `tel:${JERM_PHONE_E164}`;
export const JERM_SMS_LINK = `sms:${JERM_PHONE_E164}`;

export const COMPANY_NAME = "County Line Property and Equipment";
export const LOCATION_LINE = "Johnson City, TX & Hill Country";
export const SERVICE_AREA = "Johnson City · 30 mi radius";

export const HOURS = [
  { label: "Mon–Fri 7am – 6pm", closed: false },
  { label: "Sat 8am – 2pm", closed: false },
  { label: "Sun closed", closed: true },
] as const;

export const NAV_LINKS = [
  { to: "/services", label: "Services" },
  { to: "/gallery", label: "Our Work" },
  { to: "/estimate", label: "Get an Estimate" },
] as const;

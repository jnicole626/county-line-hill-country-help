// Business details shown across the site. The office phone is still the mockup placeholder.
export const OFFICE_PHONE_DISPLAY = "(830) 555-0182";
export const OFFICE_PHONE_E164 = "+18305550182";
export const TEL_LINK = `tel:${OFFICE_PHONE_E164}`;
export const SMS_LINK = `sms:${OFFICE_PHONE_E164}`;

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

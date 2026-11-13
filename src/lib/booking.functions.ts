import { createServerFn } from "@tanstack/react-start";

import { PHOTO_LIMITS, bookingPayloadSchema, normalizePhone, type BookingPayload } from "./booking-schema";
import { calculateQuote } from "./pricing";

type SubmitInput = { payload: BookingPayload; photos: File[] };

export type SubmitBookingResult =
  | { ok: true; id: string; low: number; high: number; photoCount: number }
  | { ok: false; error: string };

function todayInTexas(): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
}

export const submitBooking = createServerFn({ method: "POST" })
  .inputValidator((data: unknown): SubmitInput => {
    if (!(data instanceof FormData)) throw new Error("Invalid request");
    const raw = data.get("payload");
    if (typeof raw !== "string") throw new Error("Invalid request");
    const payload = bookingPayloadSchema.parse(JSON.parse(raw));
    if (payload.scope.service !== payload.service) throw new Error("Invalid request");
    const photos = data
      .getAll("photos")
      .filter((f): f is File => typeof f === "object" && f !== null && "arrayBuffer" in f);
    if (photos.length > PHOTO_LIMITS.maxFiles) throw new Error("Too many photos");
    for (const p of photos) {
      if (p.size > PHOTO_LIMITS.maxBytes) throw new Error("A photo is over 10 MB");
      if (!p.type.startsWith("image/")) throw new Error("Photos must be images");
    }
    return { payload, photos };
  })
  .handler(async ({ data }): Promise<SubmitBookingResult> => {
    const { payload, photos } = data;

    if (payload.preferredDate < todayInTexas()) {
      return { ok: false, error: "Please pick a date that hasn't passed yet." };
    }
    const phone = normalizePhone(payload.phone);
    if (!phone) return { ok: false, error: "Please check your phone number." };

    // Never trust a price from the browser: recompute from the submitted scope.
    const quote = calculateQuote(payload.scope);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = crypto.randomUUID();

    const photoPaths: string[] = [];
    for (const [i, file] of photos.entries()) {
      const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
      const path = `${id}/${i + 1}.${ext}`;
      const { error } = await supabaseAdmin.storage
        .from("job-photos")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) {
        console.error("photo upload failed", error);
        return { ok: false, error: "We couldn't upload your photos. Try again, or send without them." };
      }
      photoPaths.push(path);
    }

    const { error } = await supabaseAdmin.from("booking_requests").insert({
      id,
      service: payload.service,
      scope: payload.scope,
      quote_lines: quote.lines,
      estimate_low: quote.low,
      estimate_high: quote.high,
      customer_name: payload.name,
      phone,
      email: payload.email || null,
      address: payload.address,
      preferred_date: payload.preferredDate,
      time_window: payload.timeWindow,
      notes: payload.notes || null,
      photo_paths: photoPaths,
    });

    if (error) {
      console.error("booking insert failed", error);
      return { ok: false, error: "Something went wrong sending your request. Please try again or call the office." };
    }

    return { ok: true, id, low: quote.low, high: quote.high, photoCount: photoPaths.length };
  });

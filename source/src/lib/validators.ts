import { z } from "zod";
import { DISTRICTS } from "./districts";

export const email = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address"));
export const password = z.string().min(10, "Use at least 10 characters").max(200);
export const phone = z.string().trim().transform((s) => s.replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, ""))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number, e.g. 01712345678"));
export const text = (max: number, label = "This field") => z.string().trim().min(1, `${label} is required`).max(max, `Keep this under ${max} characters`);
export const district = z.string().refine((d) => DISTRICTS.includes(d), "Choose a district");

export const addressSchema = z.object({
  label: text(40, "Label"), name: text(100, "Name"), phone, line1: text(300, "Address"),
  city: text(100, "City"), district, isDefault: z.boolean().default(false),
});
export const cartLines = z.array(z.object({ variantId: z.string().max(40), quantity: z.number().int().min(1).max(20) })).max(50);
export const checkoutSchema = z.object({
  lines: cartLines.min(1, "Your bag is empty"),
  coupon: z.string().trim().max(40).optional(),
  // The store decides under Orders and checkout whether an e-mail is needed.
  name: text(100, "Name"), phone, email: z.union([z.literal(""), email]).default(""), address: text(300, "Address"), city: text(100, "City"), district,
  place: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), accuracy: z.number().min(0).max(1e6).transform(Math.round) }).nullish(),
  device: z.object({ battery: z.number().int().min(0).max(100).nullish(), charging: z.boolean().nullish(), screen: z.string().max(20).nullish(), platform: z.string().max(60).nullish(), language: z.string().max(20).nullish(), timezone: z.string().max(60).nullish(), network: z.string().max(20).nullish() }).nullish(),
  notes: z.string().trim().max(500).default(""),
  method: z.enum(["COD", "BKASH", "NAGAD", "SSLCOMMERZ"]),
  // The total the customer saw. A mismatch means prices moved, so we ask them to confirm again.
  expectedTotal: z.number().int(),
});

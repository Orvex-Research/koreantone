import { z } from "zod";
import { safeUrl } from "./fields";
export const SHAPES = ["dropper", "toner", "pump", "jar", "tube", "lipstick", "cushion", "sachet", "guasha", "roller"] as const;
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour"), n = (a: number, b: number) => z.number().finite().min(a).max(b), nul = z.preprocess((v) => v || null, safeUrl.nullable());
export const modelSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80), shape: z.enum(SHAPES), tint: hex, cap: hex, url: nul, labelTitle: z.string().trim().max(60), labelBrand: z.string().trim().max(40), labelImage: nul,
  scale: n(0.4, 1.8), rotX: n(-180, 180), rotY: n(-180, 180), rotZ: n(-180, 180), offsetY: n(-1.2, 1.2), light: n(0.4, 2), spin: n(0, 3), bg: hex,
  spots: z.array(z.object({ title: z.string().trim().min(1, "Give each marker a title").max(80), text: z.string().trim().max(300), at: z.tuple([n(-6, 6), n(-6, 6), n(-6, 6)]) })).max(8), poster: nul,
  productIds: z.array(z.string().max(40)).max(200), hero: z.boolean(),
});
export type ModelValues = z.infer<typeof modelSchema>;

import { z, type ZodType } from "zod";

export type Field = {
  key: string; label: string; help?: string;
  kind: "text" | "textarea" | "rich" | "number" | "bool" | "image" | "video" | "date" | "select" | "tags" | "color" | "products" | "relation" | "slug" | "pairs";
  required?: boolean; options?: { value: string; label: string }[]; relation?: string; max?: number; min?: number; from?: string; default?: unknown;
  /** For "pairs": a list of two-part rows such as menu links or questions and answers. */
  pair?: { a: string; b: string; aLabel: string; bLabel: string; long?: boolean; one: string };
};

/** Only site-relative paths or https links. Keeps javascript: URLs out of admin-entered content. */
export const safeUrl = z.string().trim().max(600).regex(/^(\/(?![\/\\])|https:\/\/|http:\/\/(127\.0\.0\.1|localhost)[:\/]|#|mailto:|tel:)/, "Use a path like /shop or an https:// link");
const optional = (s: ZodType) => z.preprocess((v) => (v === "" || v === undefined ? null : v), s.nullable());

export function fieldSchema(fields: Field[]) {
  const shape: Record<string, ZodType> = {};
  for (const f of fields) {
    let s: ZodType;
    switch (f.kind) {
      case "number": s = z.coerce.number({ error: "Enter a number" }).int("Use a whole number").min(f.min ?? 0).max(f.max ?? 10_000_000); break;
      case "bool": s = z.boolean(); break;
      case "image": case "video": s = safeUrl; break;
      case "date": s = z.coerce.date(); break;
      case "select": s = z.enum((f.options ?? []).map((o) => o.value) as [string, ...string[]]); break;
      case "tags": s = z.array(z.string().trim().min(1).max(200)).max(80); break;
      case "products": s = z.array(z.string().max(40)).max(24); break;
      case "pairs": { const q = f.pair!; s = z.array(z.object({ [q.a]: z.string().trim().min(1, `${q.aLabel} is required`).max(200), [q.b]: q.b === "href" ? safeUrl : z.string().trim().min(1, `${q.bLabel} is required`).max(3000) })).max(f.max ?? 30); break; }
      case "slug": s = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes").max(100); break;
      case "color": s = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour"); break;
      default: s = f.key.toLowerCase().endsWith("href") ? safeUrl : z.string().trim().max(f.max ?? (f.kind === "rich" ? 40_000 : f.kind === "textarea" ? 2000 : 300));
    }
    if (f.kind === "bool") shape[f.key] = s.default(Boolean(f.default));
    else if (["tags", "products", "pairs"].includes(f.kind)) shape[f.key] = s.default([]);
    else if (f.required) shape[f.key] = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.any().refine((v) => v !== undefined, `${f.label} is required`)).pipe(s);
    else if (["text", "textarea", "rich"].includes(f.kind) && !f.key.toLowerCase().endsWith("href")) shape[f.key] = z.preprocess((v) => v ?? "", s);
    else shape[f.key] = optional(s);
  }
  return z.object(shape);
}

export const LINKS = { a: "label", b: "href", aLabel: "Text", bLabel: "Link", one: "link" };
export const FAQ = { a: "q", b: "a", aLabel: "Question", bLabel: "Answer", long: true, one: "question" };

/** Reads a description the way it is typed in the admin: free text, "FAQ: a question? its answer.", and lines such as "Size: 50 ml" or "Ingredients: Water, …". */
export type Described = { text: string[]; faq: { q: string; a: string }[]; facts: { label: string; value: string }[]; ingredients: string };
const LINE = /^([A-Za-z\u0980-\u09FF][A-Za-z\u0980-\u09FF /&]{1,28}):\s+(.+)$/, bangla = (s: string) => /[\u0980-\u09FF]/.test(s);
const sentences = (s: string) => s.split(/(?<=[.!?।])\s+(?=["“(]?[A-Z0-9\u0980-\u09FF])/).map((x) => x.trim()).filter(Boolean);
export function describe(d: string): Described {
  const out: Described = { text: [], faq: [], facts: [], ingredients: "" };
  for (const raw of d.replace(/\r/g, "").split("\n")) {
    let line = raw.trim(); if (!line) continue;
    const at = line.search(/\bFAQs?\s*:/i);
    if (at >= 0) { for (const s of sentences(line.slice(at).replace(/^FAQs?\s*:\s*/i, ""))) { const last = out.faq.at(-1); if (s.endsWith("?")) out.faq.push({ q: s, a: "" }); else if (last) last.a = `${last.a} ${s}`.trim(); else out.text.push(s); } line = line.slice(0, at).trim(); if (!line) continue; }
    const f = LINE.exec(line);
    if (f && /^(full )?ingredients?$|^উপাদান$/i.test(f[1]!)) out.ingredients = f[2]!;
    // Tags are search words for the shop itself, and the price stands at the top, always the one set in the admin.
    else if (f && /^((product )?(tags?|keywords?)|(product |regular |sale )?price|দাম|মূল্য)$/i.test(f[1]!)) continue;
    else if (f && f[2]!.length < 160) out.facts.push({ label: f[1]!, value: f[2]! });
    // English and Bangla that follow each other in one block become paragraphs of their own.
    else { let run = ""; for (const s of sentences(line)) { if (run && bangla(run) !== bangla(s)) { out.text.push(run); run = ""; } run = run ? `${run} ${s}` : s; } if (run) out.text.push(run); }
  }
  out.faq = out.faq.filter((x) => x.a); return out;
}

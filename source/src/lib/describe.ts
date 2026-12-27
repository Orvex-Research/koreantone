/**
 * Reads a product description the way it is typed in the admin and sorts it for the page. Understood are free text, headings on a line of their own
 * ("Key Benefits", "How to Use", …), lists with • or 1., lines such as "Size: 50 ml", and questions, also in one run after "FAQ:".
 */
type Pair = { label: string; value: string };
export type Described = { text: string[]; benefits: string[]; key: Pair[]; ingredients: string; steps: string[]; facts: Pair[]; concerns: string[]; faq: { q: string; a: string }[]; note: string[]; more: { title: string; lines: string[] }[] };
const LINE = /^([A-Za-z\u0980-\u09FF][A-Za-z\u0980-\u09FF /&]{1,28}):\s+(.+)$/, MARK = /^(?:[•●▪◦*–-]|\d{1,2}[.)])\s+/, bangla = (s: string) => /[\u0980-\u09FF]/.test(s);
const sentences = (s: string) => s.split(/(?<=[.!?।])\s+(?=["“(]?[A-Z0-9\u0980-\u09FF])/).map((x) => x.trim()).filter(Boolean);
const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "") === b.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const HEADS: [RegExp, "text" | "benefits" | "key" | "steps" | "facts" | "faq" | "note" | "skip"][] = [
  [/^(product |short |full )?(description|overview)$|^(পণ্যের )?বিবরণ$/i, "text"], [/^(key |main |product )?benefits$|^why you.?ll love it$|^উপকারিতা$/i, "benefits"], [/^(key |main |hero |full )?ingredients$|^(মূল )?উপাদান$/i, "key"],
  [/^(how to use|how to apply|directions|usage)$|^ব্যবহারের? (নিয়ম|বিধি)$/i, "steps"], [/^(product )?(details|information|specifications?)$/i, "facts"], [/^(faqs?|frequently asked questions|questions( and answers)?)$|^(সাধারণ )?(প্রশ্নোত্তর|জিজ্ঞাসা)$/i, "faq"],
  [/^(important )?(notes?|warnings?|cautions?)$|^সতর্কতা$/i, "note"], [/^(product )?(tags|keywords)$/i, "skip"]];
export function describe(d: string, name = ""): Described {
  const out: Described = { text: [], benefits: [], key: [], ingredients: "", steps: [], facts: [], concerns: [], faq: [], note: [], more: [] };
  let at: (typeof HEADS)[number][1] | "more" = "text"; const lines = d.replace(/\r/g, "").split("\n").map((x) => x.trim());
  const pair = (s: string): Pair | null => { const i = s.indexOf(": "); return i > 0 && i < 48 ? { label: s.slice(0, i).trim(), value: s.slice(i + 2).trim() } : null; };
  const fact = ({ label, value }: Pair) => { if (/^concerns?$/i.test(label)) out.concerns.push(...value.split(/,\s*/).filter(Boolean)); /* the page itself shows the price and the name, always the current ones */ else if (!/^(price|product name)$/i.test(label)) out.facts.push({ label, value }); };
  const ask = (s: string) => { for (const x of sentences(s)) { const last = out.faq.at(-1), i = x.indexOf("? "); if (i > 0) out.faq.push({ q: x.slice(0, i + 1), a: x.slice(i + 2) }); else if (x.endsWith("?")) out.faq.push({ q: x, a: "" }); else if (last) last.a = `${last.a} ${x}`.trim(); } };
  // English and Bangla that follow each other in one block become paragraphs of their own.
  const prose = (s: string) => { let run = ""; for (const x of sentences(s)) { if (run && bangla(run) !== bangla(x)) { out.text.push(run); run = ""; } run = run ? `${run} ${x}` : x; } if (run) out.text.push(run); };
  lines.forEach((raw, n) => {
    if (!raw || (name && same(raw, name))) return; const bare = raw.replace(/^#+\s*/, "").replace(/\s*:$/, ""), head = HEADS.find(([r]) => r.test(bare));
    if (head) { at = head[1]; return; }
    if (/^#+\s/.test(raw) || (n > 0 && !lines[n - 1] && lines[n + 1] && raw.length < 48 && !MARK.test(raw) && !/[.!?।,;:]|: /.test(raw))) { at = "more"; out.more.push({ title: bare, lines: [] }); return; }
    const listed = MARK.test(raw); let line = raw.replace(MARK, "");
    const run = listed ? -1 : line.search(/\bFAQs?\s*:/i); if (run >= 0) { ask(line.slice(run).replace(/^FAQs?\s*:\s*/i, "")); line = line.slice(0, run).trim(); if (!line) return; }
    const f = listed ? null : LINE.exec(line);
    if (f && /^(full |all )?ingredients?( list)?$|^(সব )?উপাদান$/i.test(f[1]!)) out.ingredients = f[2]!;
    // Tags are search words for the shop itself, not something to read.
    else if (f && /^(product )?(tags?|keywords?)$/i.test(f[1]!)) return;
    else if (at === "skip") return;
    else if (at === "faq") ask(line);
    else if (at === "benefits") out.benefits.push(line);
    else if (at === "key") out.key.push(pair(line) ?? { label: line, value: "" });
    else if (at === "steps") out.steps.push(line);
    else if (at === "note") out.note.push(line);
    else if (at === "more") out.more.at(-1)!.lines.push(line);
    else if (at === "facts") { const p = pair(line); if (p) fact(p); else out.more.push({ title: "", lines: [line] }); }
    else if (f && f[2]!.length < 160) fact({ label: f[1]!, value: f[2]! });
    else if (listed) out.benefits.push(line);
    else prose(line);
  });
  out.faq = out.faq.filter((x) => x.a); out.more = out.more.filter((x) => x.lines.length); return out;
}
/** The plain sentences alone, for search engines. */
export const plain = (d: string, name = "") => describe(d, name).text.join(" ") || d;

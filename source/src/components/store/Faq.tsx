import { T } from "@/components/I18n";
import type { Qa } from "@/lib/content";
import { faqLd } from "@/lib/seo";
import { JsonLd } from "./JsonLd";
export const Faq = ({ items }: { items: Qa[] }) => (items.length ? (
  <><JsonLd data={faqLd(items)} /><div className="divide-y divide-line border-y border-line">{items.map((f, i) => (
    <details key={i} className="group py-5"><summary className="flex list-none items-center justify-between gap-6 font-serif text-xl [&::-webkit-details-marker]:hidden"><T>{f.q}</T><span aria-hidden className="relative size-3.5 shrink-0 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-current after:transition-transform after:duration-300 group-open:after:scale-y-0" /></summary><p className="max-w-2xl whitespace-pre-line pt-3 leading-relaxed text-smoke"><T>{f.a}</T></p></details>
  ))}</div></>) : null);

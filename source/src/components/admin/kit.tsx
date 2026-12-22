import Link from "next/link";
import { cx, titleCase } from "@/lib/format";

export const Head = ({ title, about, children }: { title: string; about?: string; children?: React.ReactNode }) => <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-light tracking-tight md:text-4xl">{title}</h1>{about && <p className="mt-1.5 text-smoke">{about}</p>}</div><div className="no-print flex flex-wrap gap-2">{children}</div></div>;
export const Card = ({ title, children, className, action }: { title?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) => <section className={cx("rounded-[22px] border border-line/80 bg-white p-5 shadow-[0_18px_44px_-34px_var(--color-clay-deep)] md:p-6", className)}>{title && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl tracking-tight">{title}</h2>{action}</div>}{children}</section>;
const TONE: Record<string, string> = { PENDING: "bg-warn-soft text-warn", UNPAID: "bg-warn-soft text-warn", INITIATED: "bg-warn-soft text-warn", CONFIRMED: "bg-sky-soft text-sky", PROCESSING: "bg-plum-soft text-plum", SHIPPED: "bg-blush text-clay-deep", DELIVERED: "bg-good-soft text-good", PAID: "bg-good-soft text-good", SUCCEEDED: "bg-good-soft text-good", APPROVED: "bg-good-soft text-good", PUBLISHED: "bg-good-soft text-good", CANCELLED: "bg-ivory text-smoke", DRAFT: "bg-ivory text-smoke", REFUNDED: "bg-ivory text-smoke", FAILED: "bg-bad-soft text-bad", REJECTED: "bg-bad-soft text-bad" };
export const Badge = ({ s, label }: { s: string; label?: string }) => <span className={cx("inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", TONE[s] ?? "bg-ivory")}>{label ?? titleCase(s)}</span>;
export const Table = ({ head, children, empty, count }: { head: string[]; children: React.ReactNode; empty: string; count: number }) => (
  <div className="overflow-hidden rounded-[22px] border border-line/80 bg-white shadow-[0_18px_44px_-34px_var(--color-clay-deep)]">{count === 0 ? <p className="px-6 py-14 text-center text-smoke">{empty}</p> : <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Table"><table className="w-full min-w-[44rem] text-left text-[0.92rem] [&_td]:border-t [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_tbody_tr:hover]:bg-mist [&_th]:px-4 [&_th]:py-3"><thead className="bg-ivory text-[0.82rem] text-smoke"><tr>{head.map((h, i) => <th key={i} scope="col" className="whitespace-nowrap font-medium">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead><tbody>{children}</tbody></table></div>}</div>
);
export type Q = Record<string, string | undefined>;
export const PER = 25;
export const pageOf = (q: Q) => Math.max(1, parseInt(q.page ?? "1", 10) || 1);
export function Pager({ total, q, path }: { total: number; q: Q; path: string }) {
  const p = pageOf(q), n = Math.ceil(total / PER), url = (x: number) => `${path}?${new URLSearchParams(Object.entries({ ...q, page: String(x) }).filter((e): e is [string, string] => !!e[1]))}`;
  return n > 1 ? <nav aria-label="Pages" className="mt-5 flex items-center justify-between text-sm"><p className="text-smoke">{(p - 1) * PER + 1}–{Math.min(total, p * PER)} of {total}</p><div className="flex gap-2">{p > 1 && <Link className="btn btn-soft min-h-10" href={url(p - 1)}>Previous</Link>}{p < n && <Link className="btn btn-soft min-h-10" href={url(p + 1)}>Next</Link>}</div></nav> : null;
}
/** Plain GET form: filters live in the URL, so they survive refresh and can be shared. */
export function FilterBar({ q, placeholder, selects = [] }: { q: Q; placeholder?: string; selects?: { name: string; label: string; options: [string, string][] }[] }) {
  return <form className="no-print mb-5 flex flex-wrap gap-2.5" role="search">{placeholder && <input name="q" type="search" defaultValue={q.q} placeholder={placeholder} aria-label={placeholder} className="field w-full py-2.5! sm:w-72" />}{selects.map((s) => <select key={s.name} name={s.name} defaultValue={q[s.name] ?? ""} aria-label={s.label} className="field w-auto py-2.5!"><option value="">{s.label}</option>{s.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>)}<button className="btn btn-soft min-h-11 border border-line">Filter</button></form>;
}
export const like = (w: string) => ({ contains: w, mode: "insensitive" as const });

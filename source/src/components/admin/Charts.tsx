"use client";
import { useState } from "react";
import { taka } from "@/lib/format";

const nice = (m: number) => { if (m <= 0) return 4; const p = 10 ** Math.floor(Math.log10(m)); return [1, 2, 2.5, 4, 5, 8, 10].map((k) => k * p).find((x) => x >= m)!; };
const short = (n: number) => (n >= 100000 ? `${+(n / 100000).toFixed(1)}L` : n >= 10000 ? `${+(n / 1000).toFixed(1)}K` : n.toLocaleString("en-IN"));
const label = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Daily columns with a tooltip on hover, focus or tap, and the same numbers in a table below. */
export function Columns({ data, unit, name }: { data: { day: string; value: number }[]; unit: "taka" | "count"; name: string }) {
  const [at, setAt] = useState<number | null>(null), top = Math.max(nice(Math.max(...data.map((d) => d.value))), 4), f = (n: number) => (unit === "taka" ? taka(n) : String(n)), every = Math.ceil(data.length / 4.6);
  return (
    <figure>
      <div className="relative ml-11 h-56" onPointerLeave={() => setAt(null)}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${t * 100}%` }}><span className="absolute right-full -translate-y-1/2 pr-2 text-xs tabular-nums text-smoke">{short(top * t)}</span></div>)}
        <div className="absolute inset-0 flex">
          {data.map((d, i) => <button key={d.day} type="button" aria-label={`${label(d.day)}: ${f(d.value)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} className="group relative flex h-full flex-1 items-end justify-center px-px outline-offset-0"><span className="w-full max-w-6 rounded-t-[4px] bg-clay-deep transition-opacity" style={{ height: d.value ? `max(2px, ${(d.value / top) * 100}%)` : 0, opacity: at === null || at === i ? 1 : 0.4 }} /></button>)}
        </div>
        {at !== null && <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-xs text-white" style={{ left: `clamp(3rem, ${((at + 0.5) / data.length) * 100}%, calc(100% - 3rem))` }}><span className="block text-white/70">{label(data[at]!.day)}</span><span className="text-sm font-semibold tabular-nums">{f(data[at]!.value)}</span></div>}
      </div>
      <div className="ml-11 mt-2 flex text-xs text-smoke">{data.map((d, i) => <span key={d.day} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">{i % every === 0 && i < data.length - 2 ? label(d.day) : ""}</span>)}</div>
      <details className="mt-3 text-sm"><summary className="w-fit text-smoke">Show as table</summary><div className="mt-2 max-h-56 overflow-y-auto"><table className="w-full"><caption className="sr-only">{name}</caption><thead><tr className="text-left text-smoke"><th className="py-1 font-medium">Date</th><th className="text-right font-medium">{name}</th></tr></thead><tbody>{data.filter((d) => d.value).map((d) => <tr key={d.day} className="border-t border-line"><td className="py-1">{label(d.day)}</td><td className="text-right tabular-nums">{f(d.value)}</td></tr>)}</tbody></table></div></details>
    </figure>
  );
}

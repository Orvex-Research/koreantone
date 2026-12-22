import { taka } from "@/lib/format";
export function Bars({ data, note }: { data: { name: string; units: number; revenue: number }[]; note: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.revenue));
  if (!data.length) return <p className="py-8 text-center text-smoke">No sales in this period.</p>;
  return <ul className="space-y-3.5">{data.map((d) => <li key={d.name} title={`${d.name}: ${taka(d.revenue)}, ${note(d.units)}`}><div className="mb-1.5 flex justify-between gap-4 text-sm"><span className="truncate">{d.name}</span><span className="shrink-0 tabular-nums"><strong className="font-semibold">{taka(d.revenue)}</strong> <span className="text-smoke">{note(d.units)}</span></span></div><div className="h-2 rounded-r-[4px] bg-ivory"><div className="h-full rounded-r-[4px] bg-clay-deep" style={{ width: `${(d.revenue / max) * 100}%` }} /></div></li>)}</ul>;
}

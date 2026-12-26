import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { cx, dateTime } from "@/lib/format";
import { Card } from "./kit";
export type Country = { code: string; people: number; views: number; single: number; last: string };
/** The 193 members of the United Nations, Palestine and Vatican City. */
const ALL = "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW PS VA".split(" ");
let names: Intl.DisplayNames | null = null; try { names = new Intl.DisplayNames(["en"], { type: "region" }); } catch { /* old browser: the code is shown */ }
export const countryName = (c: string) => { if (!c) return "an unknown country"; try { return names?.of(c) ?? c; } catch { return c; } };
const label = (c: string) => (c ? countryName(c) : "Country not known");
const Code = ({ c, on }: { c: string; on: boolean }) => <span aria-hidden className={cx("grid h-7 w-10 shrink-0 place-items-center rounded-lg text-xs font-bold tracking-wide", on ? "bg-ink text-white" : "bg-ivory text-smoke")}>{c || "?"}</span>;

export function Countries({ rows, days, span, open }: { /** Null while the database lacks the function. */ rows: Country[] | null; days: number; span: string; open: string | null }) {
  const [find, setFind] = useState(""), all = useMemo(() => { const got = new Map((rows ?? []).map((r) => [r.code, r])), rest = ALL.filter((c) => !got.has(c)).map((code) => ({ code, people: 0, views: 0, single: 0, last: "" })).sort((a, b) => label(a.code).localeCompare(label(b.code))); return [...(rows ?? []), ...rest]; }, [rows]);
  if (!rows) return <Card title="Countries" className="mt-5"><p role="status" className="text-smoke">One step is missing: run the file <strong className="text-ink">6-countries.sql</strong> once in Supabase, SQL Editor. Visitors counted so far appear here too.</p></Card>;
  const total = rows.reduce((n, r) => n + r.people, 0), known = rows.filter((r) => ALL.includes(r.code)).length, link = (c: string) => `?days=${days}&country=${c || "none"}#countries`, word = find.trim().toLowerCase(), hits = all.filter((r) => !word || label(r.code).toLowerCase().includes(word) || r.code.toLowerCase() === word);
  return (
    <div id="countries" className="mt-5 scroll-mt-20"><Card title="Countries" action={open !== null ? <Link href={`?days=${days}#countries`} className="link text-sm font-semibold">Close {open || "list"}</Link> : undefined}>
      <p className="-mt-2 mb-5 text-smoke">{total ? <>Visitors from <strong className="text-ink">{known}</strong> of {ALL.length} countries {span}. Press a country to see who came.</> : `No visits ${span} yet.`}</p>
      {total > 0 && <ol className="grid gap-2.5 xl:grid-cols-2">{rows.slice(0, 10).map((r, i) => <li key={r.code}><Link href={link(r.code)} aria-current={open === r.code ? "true" : undefined} className={cx("relative flex items-center gap-3 overflow-hidden rounded-2xl border px-4 py-3 transition-colors hover:border-ink", open === r.code ? "border-ink" : "border-line")}>
        <span aria-hidden className="absolute inset-y-0 left-0 bg-blush/70" style={{ width: `${(r.people / rows[0]!.people) * 100}%` }} /><span className="relative w-5 shrink-0 text-sm tabular-nums text-smoke">{i + 1}</span><span className="relative"><Code c={r.code} on={open === r.code} /></span>
        <span className="relative min-w-0 flex-1"><span className="block truncate font-semibold">{label(r.code)}</span><span className="block text-sm text-smoke">{r.views} {r.views === 1 ? "page" : "pages"} opened{r.people > 1 && r.single > 0 ? `, ${r.single} looked at one page only` : ""}</span></span>
        <span className="relative text-right"><strong className="block text-xl tabular-nums">{r.people}</strong><span className="block text-sm tabular-nums text-smoke">{Math.max(1, Math.round((r.people / total) * 100))}%</span></span><ChevronRight aria-hidden size={18} className="relative shrink-0 text-smoke" /></Link></li>)}</ol>}
      <details className="mt-5 border-t border-line pt-4"><summary className="link inline-flex min-h-11 cursor-pointer list-none items-center font-semibold [&::-webkit-details-marker]:hidden">All countries</summary>
        <label className="relative mt-3 block max-w-sm"><span className="sr-only">Find a country</span><Search aria-hidden size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-smoke" /><input type="search" className="field pl-11!" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a country" autoComplete="off" /></label>
        <ul className="mt-4 grid max-h-[28rem] gap-x-6 overflow-y-auto overscroll-contain sm:grid-cols-2 xl:grid-cols-3">{hits.map((r) => <li key={r.code} className="border-b border-line">{r.people ? <Link href={link(r.code)} title={`Last visit ${dateTime(r.last)}`} className="flex min-h-12 items-center gap-3 hover:bg-mist"><Code c={r.code} on /><span className="min-w-0 flex-1 truncate font-semibold">{label(r.code)}</span><strong className="pr-2 tabular-nums">{r.people}</strong></Link> : <span className="flex min-h-12 items-center gap-3 text-smoke"><Code c={r.code} on={false} /><span className="min-w-0 flex-1 truncate">{label(r.code)}</span><span className="pr-2 tabular-nums">0</span></span>}</li>)}</ul>{!hits.length && <p role="status" className="mt-4 text-smoke">No country with that name.</p>}</details>
    </Card></div>
  );
}

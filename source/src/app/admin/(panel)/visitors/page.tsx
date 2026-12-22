import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { deviceName } from "@/lib/net";
import { rpc } from "@/lib/sb";
import { Card, Head, Table, type Q } from "@/components/admin/kit";
import { Columns } from "@/components/admin/Charts";
import { Live, QrCode } from "@/components/admin/Visitors";
type Two = { people: number; views: number };
type Data = { all: Two; today: Two; range: Two; days: { day: string; people: number; qr: number }[]; pages: { path: string; title: string; views: number; people: number }[]; qr: { scans: number; people: number; today: number; range: number; last: string | null };
  recent: { id: string; seenAt: string; firstAt: string; views: number; agent: string; country: string | null; source: string; online: boolean; name: string | null; customer: string | null; trail: { path: string; title: string; at: string }[] }[] };
const FROM: Record<string, string> = { qr: "QR code", facebook: "Facebook", google: "Google", instagram: "Instagram", "": "Direct" }, name = (p: { path: string; title: string }) => (p.path === "/" ? "Homepage" : p.path === "/qr" ? "QR link" : p.title || p.path);
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  await requireAdmin("dashboard.view"); const q = await searchParams, days = [1, 7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 7;
  const [d, now] = await Promise.all([rpc<Data>("kt_visitors", { days }), rpc<{ now: number; pages: { path: string; title: string; n: number }[] }>("kt_online")]), span = days === 1 ? "today" : `in ${days} days`;
  const box = (t: string, n: number, s: string) => <Card key={t}><p className="text-sm text-smoke">{t}</p><p className="mt-1.5 text-4xl font-semibold tabular-nums">{n.toLocaleString("en-IN")}</p><p className="mt-1 text-sm text-smoke">{s}</p></Card>;
  return (
    <>
      <Head title="Visitors" about="Who is on the site now, and what people looked at.">{[1, 7, 30, 90].map((x) => <Link key={x} href={`?days=${x}`} aria-current={x === days ? "true" : undefined} className={`btn min-h-11 ${x === days ? "btn-ink" : "btn-soft"}`}>{x === 1 ? "Today" : `${x} days`}</Link>)}</Head>
      <Live first={now} />
      <div className="my-5 grid grid-cols-1 gap-5 sm:grid-cols-3">{box("Visitors today", d.today.people, `${d.today.views} pages opened`)}{box(`Visitors ${span}`, d.range.people, `${d.range.views} pages opened`)}{box("Visitors in total", d.all.people, `${d.all.views} pages opened`)}</div>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <Card title="Visitors each day"><Columns name="Visitors" unit="count" data={d.days.map((x) => ({ day: x.day, value: x.people }))} /></Card>
        <Card title="QR link"><QrCode /><dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5 text-center">{([["Today", d.qr.today], [days === 1 ? "Different people" : `${days} days`, days === 1 ? d.qr.people : d.qr.range], ["In total", d.qr.scans]] as [string, number][]).map(([k, v]) => <div key={k}><dd className="text-3xl font-semibold tabular-nums">{v}</dd><dt className="text-sm text-smoke">{k}</dt></div>)}</dl><p className="mt-4 text-sm text-smoke">{d.qr.scans ? `${d.qr.people} different ${d.qr.people === 1 ? "person" : "people"}. Last visit ${dateTime(d.qr.last!)}.` : "Nobody has opened it yet."}</p></Card>
      </div>
      <h2 className="mb-4 mt-9 text-2xl tracking-tight">Pages {span}</h2>
      <Table head={["Page", "Visitors", "Times opened"]} count={d.pages.length} empty="No visits in this period yet.">{d.pages.map((p) => <tr key={p.path}><td><span className="font-medium">{name(p)}</span><span className="block text-smoke">{p.path}</span></td><td className="tabular-nums">{p.people}</td><td className="tabular-nums">{p.views}</td></tr>)}</Table>
      <h2 className="mb-4 mt-9 text-2xl tracking-tight">Latest visitors</h2>
      {d.recent.length ? <ul className="space-y-2.5">{d.recent.map((v) => <li key={v.id} className="rounded-2xl border border-line bg-white p-4 text-sm"><details><summary className="flex list-none flex-wrap items-center gap-x-5 gap-y-1 [&::-webkit-details-marker]:hidden"><span className={`size-2.5 rounded-full ${v.online ? "bg-good" : "bg-line"}`} title={v.online ? "Online" : "Left"} /><span className="font-semibold">{v.name ?? "Guest"}</span><span className="text-smoke">{deviceName(v.agent)}{v.country && `, ${v.country}`}</span><span className="text-smoke">From: {FROM[v.source] ?? v.source}</span><span className="text-smoke">{v.views} {v.views === 1 ? "page" : "pages"}</span><span className="ml-auto text-smoke">{v.online ? "On the site now" : dateTime(v.seenAt)}</span><span className="link font-semibold">See pages</span></summary><ol className="mt-4 space-y-1.5 border-t border-line pt-4">{v.trail.map((t, i) => <li key={i} className="flex justify-between gap-4"><span className="min-w-0 truncate">{name(t)} <span className="text-smoke">{t.path}</span></span><span className="shrink-0 text-smoke">{dateTime(t.at)}</span></li>)}</ol>{v.customer && <Link href={`/admin/customers/${v.customer}`} className="link mt-4 inline-block font-semibold">Open customer</Link>}</details></li>)}</ul> : <p className="text-smoke">Nobody yet.</p>}
    </>
  );
}

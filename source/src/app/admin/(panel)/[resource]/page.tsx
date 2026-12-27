import Image from "next/image";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { DISTRICTS } from "@/lib/districts";
import { date, taka } from "@/lib/format";
import { RESOURCES } from "@/lib/resources";
import { Badge, FilterBar, Head, like, pageOf, Pager, PER, Table, type Q } from "@/components/admin/kit";
import { DeleteButton, ResourceEditor } from "@/components/admin/client";
import type { Lookups } from "@/components/admin/FieldForm";
/** Categories, brands, ingredients, coupons, banners, journal and delivery zones. */
export default async function Page({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Q> }) {
  const { resource } = await params, q = await searchParams;
  if (!Object.hasOwn(RESOURCES, resource)) notFound();
  const r = RESOURCES[resource]!;
  await requireAdmin(r.perm);
  const where = q.q ? { OR: r.search.map((k) => ({ [k]: like(q.q!) })) } : {}, d = db[r.model]!;
  const [total, rows] = await Promise.all([d.count({ where }), d.findMany({ where, orderBy: r.order, skip: (pageOf(q) - 1) * PER, take: PER, ...(r.count && { include: { _count: { select: { [r.count]: true } } } }) })]);
  const lookups: Lookups = {};
  if (resource === "categories") lookups.categories = await db.category.findMany({ where: { parentId: null, kind: "CATEGORY" }, select: { id: true, name: true } });
  if (resource === "shipping") lookups.districts = DISTRICTS.map((x) => ({ id: x, name: x }));
  const show = (row: Record<string, any>, c: (typeof r.columns)[number]) => {
    const v = row[c.key];
    if (c.as === "count") return row._count[r.count!];
    if (c.as === "image") return <span className="relative block size-12 overflow-hidden rounded-xl bg-ivory">{v && <Image src={v} alt="" fill sizes="48px" className="object-cover" />}</span>;
    // Logos are wide: shown whole, never cut to a square.
    if (c.as === "logo") return <span className="relative block h-12 w-20 overflow-hidden rounded-xl bg-ivory">{v && <Image src={v} alt="" fill sizes="80px" className="object-contain" />}</span>;
    if (c.as === "bool") return v ? "Yes" : <span className="text-smoke">No</span>;
    if (c.as === "date") return v ? date(v) : <span className="text-smoke">None</span>;
    if (c.as === "taka") return v == null ? <span className="text-smoke">None</span> : taka(v);
    if (c.as === "tags") return v.length ? v.join(", ") : "Everywhere else";
    if (c.key === "status") return <Badge s={v} />;
    if (c.key === "value" && row.type) return row.type === "PERCENT" ? `${v}%` : row.type === "FIXED" ? taka(v) : "Free delivery";
    if (["type", "kind", "placement"].includes(c.key)) return r.fields.find((f) => f.key === c.key)?.options?.find((o) => o.value === v)?.label ?? v;
    return c.key === r.title ? <span className="font-medium">{v}</span> : v;
  };
  const plain = (row: object) => JSON.parse(JSON.stringify(row));
  return (
    <>
      <Head title={r.label} about={r.about}><ResourceEditor resource={resource} one={r.one} fields={r.fields} lookups={lookups} /></Head>
      <FilterBar q={q} placeholder={`Search ${r.label.toLowerCase()}`} />
      <Table head={[...r.columns.map((c) => c.label), ""]} count={rows.length} empty={q.q ? "Nothing matches your search." : `No ${r.label.toLowerCase()} yet. Add the first one.`}>
        {rows.map((row) => <tr key={row.id}>{r.columns.map((c) => <td key={c.key}>{show(row, c)}</td>)}<td><div className="flex justify-end"><ResourceEditor resource={resource} one={r.one} fields={r.fields} row={plain(row)} lookups={{ ...lookups, ...(lookups.categories && { categories: lookups.categories.filter((x) => x.id !== row.id) }) }} /><DeleteButton url={`/api/admin/r/${resource}`} id={row.id} name={row[r.title]} /></div></td></tr>)}
      </Table>
      <Pager total={total} q={q} path={`/admin/${resource}`} />
    </>
  );
}

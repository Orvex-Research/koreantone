import Link from "next/link";
import type { ReviewStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { Badge, Card, FilterBar, Head, like, pageOf, Pager, PER, type Q } from "@/components/admin/kit";
import { getSettingFresh } from "@/lib/settings";
import { ActionButton, DeleteButton, SettingsForm } from "@/components/admin/client";
import { Empty, Stars } from "@/components/ui";
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  await requireAdmin("reviews.manage"); const q = await searchParams, S = ["PENDING", "APPROVED", "REJECTED"];
  const where = { ...(S.includes(q.status ?? "") && { status: q.status as ReviewStatus }), ...(q.q && { OR: [{ body: like(q.q) }, { authorName: like(q.q) }, { product: { name: like(q.q) } }] }) };
  const { guest } = await getSettingFresh("reviews");
  const [total, rows] = await Promise.all([db.review.count({ where }), db.review.findMany({ where, orderBy: [{ status: "asc" }, { createdAt: "desc" }], skip: (pageOf(q) - 1) * PER, take: PER, include: { product: { select: { name: true, slug: true } } } })]);
  return <><Head title="Reviews" about="Only approved reviews appear in the store." />
    <Card title="Who can write a review" className="mb-5">{guest === null ? <p className="max-w-2xl text-sm text-smoke">Only customers who sign in. To take reviews without signing in, run 7-guest-reviews.sql once in Supabase, then open this page again.</p> : <SettingsForm group="reviews" value={{ guest }} fields={[{ key: "guest", label: "Reviews without signing in", help: "On: anyone can write one with just a name. Off: only customers who sign in. Either way you approve each review first", kind: "bool" }]} />}</Card><FilterBar q={q} placeholder="Product, author or text" selects={[{ name: "status", label: "Any status", options: [["PENDING", "Pending"], ["APPROVED", "Approved"], ["REJECTED", "Rejected"]] }]} />
    {rows.length ? <ul className="space-y-3">{rows.map((r) => <li key={r.id} className="flex flex-wrap items-start gap-4 rounded-[22px] border border-line bg-white p-5"><div className="min-w-60 flex-1"><p className="flex flex-wrap items-center gap-2.5"><Stars value={r.rating} /><Badge s={r.status} />{r.isDemo && <Badge s="DRAFT" label="Sample" />}{r.verified && <span className="text-xs text-good">Verified purchase</span>}</p><p className="mt-2 font-medium">{r.title}</p><p className="mt-1 max-w-3xl whitespace-pre-line">{r.body}</p><p className="mt-2 text-sm text-smoke">{r.authorName} on <Link className="underline" href={`/product/${r.product.slug}`}>{r.product.name}</Link>, {date(r.createdAt)}</p></div><div className="flex items-center gap-1.5">{r.status !== "APPROVED" && <ActionButton url={`/api/admin/reviews/${r.id}`} body={{ status: "APPROVED" }} done="Review approved" className="btn btn-ink min-h-10 px-5">Approve</ActionButton>}{r.status !== "REJECTED" && <ActionButton url={`/api/admin/reviews/${r.id}`} body={{ status: "REJECTED" }} done="Review rejected" className="btn btn-soft min-h-10 px-5">Reject</ActionButton>}<DeleteButton url={`/api/admin/reviews/${r.id}`} id={r.id} name={`review by ${r.authorName}`} /></div></li>)}</ul> : <Empty title="No reviews match" />}<Pager total={total} q={q} path="/admin/reviews" /></>;
}

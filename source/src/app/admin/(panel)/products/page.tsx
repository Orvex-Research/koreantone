import Image from "next/image";
import Link from "next/link";
import type { Prisma, PublishStatus } from "@prisma/client";
import { ExternalLink, Pencil } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { taka } from "@/lib/format";
import { FilterBar, Head, like, pageOf, Pager, PER, Table, type Q } from "@/components/admin/kit";
import { ToggleProduct } from "@/components/admin/ToggleProduct";
import { DeleteButton } from "@/components/admin/client";
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  const a = await requireAdmin("products.manage"), q = await searchParams;
  const where: Prisma.ProductWhereInput = { ...(q.status && ["DRAFT", "PUBLISHED"].includes(q.status) && { status: q.status as PublishStatus }), ...(q.brand && { brandId: q.brand }), ...(q.category && { categories: { some: { id: q.category } } }), ...(q.q && { OR: [{ name: like(q.q) }, { variants: { some: { sku: like(q.q) } } }] }) };
  const [total, rows, brands, cats] = await Promise.all([db.product.count({ where }), db.product.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (pageOf(q) - 1) * PER, take: PER, include: { brand: true, images: { orderBy: { sort: "asc" }, take: 1 }, variants: { include: { inventory: true } } } }), db.brand.findMany({ orderBy: { name: "asc" } }), db.category.findMany({ orderBy: { sort: "asc" } })]);
  return <><Head title="Products" about={`${total} ${total === 1 ? "product" : "products"}`}><Link href="/admin/products/new" className="btn btn-ink min-h-11">Add product</Link></Head>
    <FilterBar q={q} placeholder="Name or SKU" selects={[{ name: "status", label: "Any status", options: [["PUBLISHED", "Published"], ["DRAFT", "Draft"]] }, { name: "brand", label: "All brands", options: brands.map((b) => [b.id, b.name]) }, { name: "category", label: "All categories", options: cats.map((c) => [c.id, c.name]) }]} />
    <Table head={["Product", "Brand", "Price", "Stock", "Published", "Featured", ""]} count={rows.length} empty="No products match.">{rows.map((p) => { const stock = p.variants.reduce((s, v) => s + (v.inventory?.quantity ?? 0), 0); return <tr key={p.id}><td><Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 font-medium"><span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-ivory">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="48px" className="object-cover" />}</span>{p.name}</Link></td><td>{p.brand.name}</td><td className="tabular-nums">{taka(p.effectivePrice)}{p.salePrice !== null && <s className="ml-1.5 text-smoke">{taka(p.price)}</s>}</td><td className={stock ? "tabular-nums" : "text-bad"}>{stock || "Sold out"}</td><td><ToggleProduct id={p.id} on={p.status === "PUBLISHED"} k="status" name={p.name} /></td><td><ToggleProduct id={p.id} on={p.featured} k="featured" name={p.name} /></td><td><div className="flex justify-end">{p.status === "PUBLISHED" && <Link href={`/product/${p.slug}`} target="_blank" aria-label="View in store" className="grid size-10 place-items-center rounded-full hover:bg-blush"><ExternalLink size={16} /></Link>}<Link href={`/admin/products/${p.id}`} aria-label="Edit" className="grid size-10 place-items-center rounded-full hover:bg-blush"><Pencil size={16} /></Link>{a.permissions.includes("products.delete") && <DeleteButton url={`/api/admin/products/${p.id}`} id={p.id} name={p.name} />}</div></td></tr>; })}</Table><Pager total={total} q={q} path="/admin/products" /></>;
}

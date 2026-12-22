import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Head } from "@/components/admin/kit";
import { Builder } from "@/components/admin/Builder";
export default async function Page() {
  await requireAdmin("content.manage");
  const [s, products, models] = await Promise.all([db.homepageSection.findMany({ orderBy: { sort: "asc" } }), db.product.findMany({ where: { status: "PUBLISHED" }, orderBy: { name: "asc" }, select: { id: true, name: true } }), db.model3D.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })]);
  return <><Head title="Homepage builder" about="Drag or use the arrows to reorder. Changes are live as soon as you save."><Link href="/" target="_blank" className="btn btn-soft min-h-11">View homepage</Link></Head><Builder sections={s.map((x) => ({ id: x.id, type: x.type, label: x.label, enabled: x.enabled, content: x.content as Record<string, unknown> }))} products={products} models={models} /></>;
}

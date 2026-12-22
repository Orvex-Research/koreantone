import Image from "next/image";
import Link from "next/link";
import { Box, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Head } from "@/components/admin/kit";
import { DeleteButton } from "@/components/admin/client";
import { Empty } from "@/components/ui";
export default async function Page() {
  await requireAdmin("content.manage");
  const [models, sections] = await Promise.all([db.model3D.findMany({ orderBy: { updatedAt: "desc" }, include: { products: { select: { name: true } } } }), db.homepageSection.findMany({ where: { type: { in: ["HERO", "VIEWER"] } }, select: { type: true, content: true } })]);
  const where = (id: string, n: number) => [sections.some((s) => (s.content as { model?: string }).model === id) && "Homepage hero", sections.some((s) => (s.content as { models?: string[] }).models?.includes(id)) && "3D viewer", n && `${n} ${n === 1 ? "product" : "products"}`].filter(Boolean).join(", ") || "Not used yet";
  return (
    <>
      <Head title="3D studio" about="Build or upload 3D models, then place them in the hero, the homepage viewer and on product pages."><Link href="/admin/studio/new" className="btn btn-ink min-h-11"><Plus size={16} />Add 3D model</Link></Head>
      {models.length ? <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{models.map((m) => (
        <li key={m.id} className="overflow-hidden rounded-[22px] border border-line/80 bg-white shadow-[0_18px_44px_-34px_var(--color-clay-deep)]"><Link href={`/admin/studio/${m.id}`} aria-label={`Edit ${m.name}`} className="relative grid aspect-square place-items-center" style={{ background: m.bg }}>{m.poster ? <Image src={m.poster} alt="" fill sizes="320px" className="object-contain" /> : <Box size={36} strokeWidth={1.2} />}</Link>
          <div className="flex items-center gap-2 p-4"><div className="min-w-0 flex-1"><Link href={`/admin/studio/${m.id}`} className="block truncate font-medium">{m.name}</Link><p className="truncate text-sm text-smoke">{where(m.id, m.products.length)}</p></div><DeleteButton url="/api/admin/studio" id={m.id} name={m.name} /></div></li>))}</ul>
        : <Empty title="No 3D models yet" body="Start from one of ten built-in shapes in your colours, or upload a GLB file."><Link href="/admin/studio/new" className="btn btn-ink">Add 3D model</Link></Empty>}
    </>
  );
}

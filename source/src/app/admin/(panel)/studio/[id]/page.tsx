import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { ModelValues } from "@/lib/model3d";
import { getSettingFresh } from "@/lib/settings";
import { ModelStudio } from "@/components/admin/ModelStudio";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("content.manage"); const { id } = await params;
  const [products, heroes, brand, site] = await Promise.all([db.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, model3dId: true } }), db.homepageSection.findMany({ where: { type: "HERO" }, select: { content: true } }), getSettingFresh("brand"), getSettingFresh("site")]);
  let v: ModelValues | undefined;
  if (id !== "new") {
    const m = await db.model3D.findUnique({ where: { id } }); if (!m) notFound();
    const { id: _, createdAt: __, updatedAt: ___, ...d } = m;
    v = { ...(d as unknown as ModelValues), productIds: products.filter((p) => p.model3dId === id).map((p) => p.id), hero: heroes.some((h) => (h.content as { model?: string }).model === id) };
  }
  return <ModelStudio key={id} id={v ? id : undefined} value={v} products={products.map(({ id, name }) => ({ id, name }))} store={site.name} logo={brand.logo} />;
}

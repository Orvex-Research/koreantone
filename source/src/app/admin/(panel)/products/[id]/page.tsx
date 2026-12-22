import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ProductForm, type ProductValues } from "@/components/admin/ProductForm";
const o = { select: { id: true, name: true } } as const;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("products.manage"); const { id } = await params;
  const [brands, categories, ingredients, models] = await Promise.all([db.brand.findMany({ ...o, orderBy: { name: "asc" } }), db.category.findMany({ ...o, orderBy: { sort: "asc" } }), db.ingredient.findMany({ ...o, orderBy: { name: "asc" } }), db.model3D.findMany({ ...o, orderBy: { name: "asc" } })]);
  let v: ProductValues | undefined;
  if (id !== "new") {
    const p = await db.product.findUnique({ where: { id }, include: { categories: true, images: { orderBy: { sort: "asc" } }, ingredients: { orderBy: { sort: "asc" } }, variants: { orderBy: { sort: "asc" }, include: { inventory: true } } } });
    if (!p) notFound();
    v = { name: p.name, slug: p.slug, brandId: p.brandId, tagline: p.tagline, description: p.description, benefits: p.benefits, skinTypes: p.skinTypes, howToUse: p.howToUse, price: p.price, salePrice: p.salePrice, status: p.status, featured: p.featured, modelShape: p.modelShape, modelTint: p.modelTint, modelCap: p.modelCap, modelUrl: p.modelUrl, model3dId: p.model3dId, videoUrl: p.videoUrl, seoTitle: p.seoTitle, seoDescription: p.seoDescription, categoryIds: p.categories.map((c) => c.id), ingredientIds: p.ingredients.map((i) => i.ingredientId), images: p.images.map((i) => ({ url: i.url, alt: i.alt })), variants: p.variants.map((x) => ({ id: x.id, name: x.name, sku: x.sku, priceDelta: x.priceDelta, swatch: x.swatch, active: x.active, stock: x.inventory?.quantity ?? 0, lowStock: x.inventory?.lowStock ?? 5 })) };
  }
  return <ProductForm key={id} id={v ? id : undefined} value={v} brands={brands} categories={categories} ingredients={ingredients} models={models} />;
}

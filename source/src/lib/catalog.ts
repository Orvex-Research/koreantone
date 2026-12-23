import { cached } from "./cache";
import type { Model3D, Prisma } from "@prisma/client";
import type { ModelConfig, Spot } from "@/components/three/ProductModel";
import { boot } from "./boot";
import { db } from "./db";
import { rpc } from "./sb";


const cardInclude = {
  brand: { select: { name: true, slug: true } }, model3d: true,
  images: { orderBy: { sort: "asc" }, take: 2 },
  variants: { where: { active: true }, orderBy: { sort: "asc" }, include: { inventory: true } },
} satisfies Prisma.ProductInclude;
type Raw = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

/** A 3D Studio record as the viewers expect it. */
export const toModel = (m: Model3D, name = m.name, brand = ""): ModelConfig => ({
  shape: m.shape, tint: m.tint, cap: m.cap, url: m.url, name: m.labelTitle || name, brand: m.labelBrand || brand, labelImage: m.labelImage, scale: m.scale, turn: [m.rotX, m.rotY, m.rotZ], y: m.offsetY, light: m.light, spin: m.spin, bg: m.bg, spots: m.spots as unknown as Spot[], poster: m.poster,
});
export const getModel = cached("model3d", async (id: string) => { const m = await db.model3D.findUnique({ where: { id }, include: { products: { where: { status: "PUBLISHED" }, take: 1, include: cardInclude } } }); return m && { model: toModel(m), name: m.name, product: m.products[0] ? toCard(m.products[0]) : null }; });
export const toCard = (p: Raw) => ({
  id: p.id, slug: p.slug, name: p.name, tagline: p.tagline, brand: p.brand.name, brandSlug: p.brand.slug, price: p.price, salePrice: p.salePrice, now: p.effectivePrice,
  images: p.images.map((i) => ({ url: i.url, alt: i.alt || p.name })), rating: p.ratingAvg, reviews: p.ratingCount, skinTypes: p.skinTypes,
  isNew: Date.now() - new Date(p.createdAt).getTime() < 45 * 86400_000,
  model: p.model3d ? toModel(p.model3d, p.name, p.brand.name) : ({ shape: p.modelShape, tint: p.modelTint, cap: p.modelCap, url: p.modelUrl, name: p.name, brand: p.brand.name } as ModelConfig),
  variants: p.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku, delta: v.priceDelta, swatch: v.swatch, stock: Math.max(0, v.inventory?.quantity ?? 0), low: v.inventory?.lowStock ?? 5 })),
});
export type ProductCard = ReturnType<typeof toCard>;

export const getProductsByIds = cached("by-ids", async (ids: string[]) => {
  const rows = await db.product.findMany({ where: { id: { in: ids }, status: "PUBLISHED" }, include: cardInclude });
  return ids.flatMap((id) => rows.filter((r) => r.id === id).map(toCard));
});
export const getFeatured = cached("featured", async (take: number) =>
  (await db.product.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ featured: "desc" }, { soldCount: "desc" }], take, include: cardInclude })).map(toCard));

export const getNav = async () => { const b = await boot(); return { categories: b.categories as Nav[], brands: b.brands as { id: string; name: string; slug: string }[] }; };
type Nav = { id: string; kind: string; name: string; slug: string; description: string; image: string | null; parentId: string | null; featured: boolean; seoTitle: string | null; seoDescription: string | null; guide: string; faq: { q: string; a: string }[] };

export const SORTS = { featured: "Featured", newest: "Newest", best: "Best selling", rating: "Top rated", "price-asc": "Price, low to high", "price-desc": "Price, high to low" } as const;
export type Filters = { q?: string; category?: string; ingredient?: string; brand?: string[]; skin?: string[]; min?: number; max?: number; stock?: boolean; sale?: boolean; sort?: string; page?: number };
export const PAGE_SIZE = 12;

const search = cached("search", async (f: Filters, take: number) => {
  const r = await rpc<{ total: number; page: number; pages: number; ids: string[] }>("kt_search", { f, take });
  return { total: r.total, page: r.page, pages: r.pages, items: await getProductsByIds(r.ids) };
});
export const searchProducts = (f: Filters, take: number = PAGE_SIZE) => search(f, take);

export const getProduct = cached("product", async (slug: string) => {
  const p = await db.product.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      ...cardInclude, images: { orderBy: { sort: "asc" } }, categories: { where: { active: true } },
      ingredients: { orderBy: { sort: "asc" }, include: { ingredient: true } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 30, select: { id: true, authorName: true, rating: true, title: true, body: true, verified: true, isDemo: true, createdAt: true } },
    },
  });
  if (!p) return null;
  return {
    ...toCard(p), description: p.description, benefits: p.benefits, howToUse: p.howToUse, videoUrl: p.videoUrl, seoTitle: p.seoTitle, seoDescription: p.seoDescription,
    categories: p.categories.map((c) => ({ name: c.name, slug: c.slug, kind: c.kind })),
    ingredients: p.ingredients.map((i) => ({ slug: i.ingredient.slug, name: i.ingredient.name, korean: i.ingredient.korean, description: i.ingredient.description })),
    reviewList: p.reviews.map((r) => ({ ...r, createdAt: new Date(r.createdAt).toISOString() })),
  };
});
/** "Pairs well with" comes after the page is shown: the product itself should not wait for its neighbours. */
export const getRelated = cached("related", async (id: string, category?: string) => {
  const find = async (f: object, take: number) => (await rpc<{ ids: string[] }>("kt_search", { f: { ...f, sort: "best" }, take })).ids.filter((x) => x !== id), [near, best] = await Promise.all([find({ category }, 5), find({}, 9)]);
  return getProductsByIds([...new Set([...near.slice(0, 4), ...best])].slice(0, 4));
});
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

const homeRows = cached("home", () => db.homepageSection.findMany({ where: { enabled: true }, orderBy: { sort: "asc" }, select: { id: true, type: true, label: true, content: true } }));
export const getBanners = async (placement: string) => (await bannersRaw(placement)).filter((b) => (!b.startsAt || new Date(b.startsAt) <= new Date()) && (!b.endsAt || new Date(b.endsAt) > new Date()));
const bannerRows = cached("banners", (placement: string) => db.banner.findMany({ where: { placement, active: true }, orderBy: { sort: "asc" } }));
export const getPosts = cached("posts", (take: number) => db.blogPost.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() } }, orderBy: { publishedAt: "desc" }, take }));
export const getPost = cached("post", (slug: string) => db.blogPost.findFirst({ where: { slug, status: "PUBLISHED" } }));

/** The first request already carries these. The second way is for a database that hasn't been updated. */
export const getHome = async () => (await boot()).home ?? homeRows();
const bannersRaw = async (placement: string) => (await boot()).banners?.filter((b) => b.placement === placement) ?? bannerRows(placement);

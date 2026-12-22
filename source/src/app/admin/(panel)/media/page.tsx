import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { FilterBar, Head, like, pageOf, Pager, PER, type Q } from "@/components/admin/kit";
import { getSettingFresh } from "@/lib/settings";
import { SITE_PHOTOS } from "@/lib/photos";
import { MediaGrid, MediaUpload, SitePhotos } from "@/components/admin/MediaGrid";
export default async function Page({ searchParams }: { searchParams: Promise<Q> }) {
  await requireAdmin("content.manage"); const q = await searchParams, where = { ...(q.kind && { kind: q.kind }), ...(q.q && { name: like(q.q) }) };
  const [total, rows] = await Promise.all([db.mediaAsset.count({ where }), db.mediaAsset.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pageOf(q) - 1) * PER, take: PER })]);
  const hidden = (await getSettingFresh("display")).hiddenPhotos, photos = SITE_PHOTOS.filter((u) => !hidden.includes(u));
  return <><Head title="Media library" about={"Files are kept in your Supabase storage. Pictures are made smaller by themselves."}><MediaUpload /></Head><FilterBar q={q} placeholder="File name" selects={[{ name: "kind", label: "All files", options: [["image", "Images"], ["video", "Videos"], ["model", "3D models"]] }]} />{!q.kind && !q.q && pageOf(q) === 1 && <SitePhotos items={photos} />}<MediaGrid items={rows.map(({ createdAt: _, ...r }) => r)} /><Pager total={total} q={q} path="/admin/media" /></>;
}

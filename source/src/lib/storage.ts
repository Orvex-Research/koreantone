import { ApiError } from "./client";
import { db } from "./db";
import { fail, sb } from "./sb";
export const cloudinaryConfigured = () => false;
const KINDS: Record<string, string> = { "image/jpeg": "image", "image/png": "image", "image/webp": "image", "image/avif": "image", "image/svg+xml": "image", "video/mp4": "video", "video/webm": "video" };
const id = () => crypto.randomUUID().replace(/-/g, "").slice(0, 20);
async function shrink(b: ImageBitmap, max: number, q: number) { const k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); const f = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", q)); if (!f) throw new ApiError("This picture could not be read.", 400); return { f, w: c.width, h: c.height }; }
const put = async (path: string, f: Blob, type: string) => { const { error } = await sb.storage.from("media").upload(path, f, { contentType: type, cacheControl: "31536000" }); if (error) fail({ message: /row-level|unauthori/i.test(error.message) ? "Your role doesn’t allow this." : error.message }); return sb.storage.from("media").getPublicUrl(path).data.publicUrl; };
/** Pictures are redrawn before upload: that makes them small and removes hidden data such as where a photo was taken. */
export async function upload(f: File) {
  const name = f.name.slice(0, 120), glb = /\.glb$/i.test(name), kind = glb ? "model" : KINDS[f.type]; if (!kind) throw new ApiError(`${name}: this type of file isn’t supported.`, 400);
  if (f.size > (kind === "image" ? 20 : 50) * 1048576) throw new ApiError(`${name} is too large. The limit is ${kind === "image" ? 20 : 50} MB.`, 400);
  const at = `${new Date().toISOString().slice(0, 7)}/${id()}`, top = new Uint8Array(await f.slice(0, 12).arrayBuffer()), word = (a: number, b: number) => String.fromCharCode(...top.slice(a, b)), wrong = () => { throw new ApiError(`${name} isn’t what its name says.`, 400); };
  let row: { url: string; storageId: string; mime: string; size: number; width?: number; height?: number };
  if (kind === "image" && f.type !== "image/svg+xml") {
    const b = await createImageBitmap(f).catch(wrong) as ImageBitmap, big = await shrink(b, 1800, 0.86), small = await shrink(b, 640, 0.8), path = `${at}.r.webp`;
    await put(`${at}.s.webp`, small.f, "image/webp"); row = { url: await put(path, big.f, "image/webp"), storageId: path, mime: "image/webp", size: big.f.size, width: big.w, height: big.h };
  } else {
    if (glb ? word(0, 4) !== "glTF" : f.type === "video/mp4" ? word(4, 8) !== "ftyp" : f.type === "video/webm" ? top[0] !== 0x1a : !/<svg[\s>]/i.test(await f.text())) wrong();
    const mime = glb ? "model/gltf-binary" : f.type, path = `${at}.${glb ? "glb" : { "video/mp4": "mp4", "video/webm": "webm" }[f.type] ?? "svg"}`;
    row = { url: await put(path, f, mime), storageId: path, mime, size: f.size };
  }
  return db.mediaAsset!.create({ data: { ...row, name, kind, provider: "supabase" } });
}
export async function removeStored(a: { storageId: string }) { await sb.storage.from("media").remove([a.storageId, a.storageId.replace(/\.r\.webp$/, ".s.webp")]); }

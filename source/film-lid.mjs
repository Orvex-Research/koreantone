/**
 * In the film the lid flies out of the picture at the top and comes back. A wide screen ends there too, an upright one goes on above the picture, and would show a lid cut in half.
 * So for upright screens the lid is taken out of the pictures in between, where only the plain wall lies behind it, and the page flies it itself: whole, up and away, and in again from the side.
 */
import sharp from "sharp";
const W = 2560, H = 1440;
function lid(raw, i) {
  const far = i < 164 ? 60 : 26, most = i < 164 ? 175 : 140;
  // The lid is full red in the middle and pink where it shines. From the full red it is followed outwards over everything redder than the wall, but not far, so it stops short of the petals.
  const q = 4, w = W / q, h = H / q, red = (p) => { const k = (((p / w) | 0) * q * W + (p % w) * q) * 3; return [raw[k] - raw[k + 1], raw[k + 1]]; }, mark = new Uint8Array(w * h), around = (p) => { const x = p % w; return [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w].filter((o) => o >= 0 && o < w * h); }, isCore = (p) => { const [d, g] = red(p); return d > 95 && g < 72; };
  let best = []; for (let s = 0; s < w * Math.round(h * 0.3); s++) { if (mark[s] || !isCore(s)) continue; const patch = [s]; mark[s] = 1; for (let k = 0; k < patch.length; k++) for (const o of around(patch[k])) if (!mark[o] && isCore(o)) { mark[o] = 1; patch.push(o); } if (patch.length > 1500) { best = patch; break; } }
  const heart = best; let ring = best; const seen = new Uint8Array(w * h); for (const p of best) seen[p] = 1;
  for (let t = 0; t < far && ring.length; t++) { const next = []; for (const p of ring) for (const o of around(p)) { if (seen[o]) continue; const [d, g] = red(o); if (d > 42 && g < most) { seen[o] = 1; next.push(o); } } best = best.concat(next); ring = next; }
  const on = new Uint8Array(w * h); for (const p of best) on[p] = 1; const near = (r) => { const out = new Uint8Array(w * h); for (const p of best) { const x = p % w, y = (p / w) | 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r && x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) out[(y + b) * w + x + a] = 1; } return out; };
  return { w, h, q, on, near, heart, best };
}
/** The wall as it would look without the lid: the colours around it run together. */
function wall(raw, m) {
  const hole = m.near(6), { w, h, q } = m, c = new Float32Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let b = 0; b < q; b++) for (let a = 0; a < q; a++) s += raw[((y * q + b) * W + x * q + a) * 3 + k]; c[(y * w + x) * 3 + k] = s / (q * q); }
  for (let y = 0; y < h; y++) { let from = -1; for (let x = 0; x <= w; x++) { if (x < w && hole[y * w + x]) { if (from < 0) from = x; } else if (from >= 0) { for (let u = from; u < x; u++) for (let k = 0; k < 3; k++) { const l = from ? c[(y * w + from - 1) * 3 + k] : c[(y * w + x) * 3 + k], r = x < w ? c[(y * w + x) * 3 + k] : l; c[(y * w + u) * 3 + k] = l + ((r - l) * (u - from + 1)) / (x - from + 1); } from = -1; } } }
  const spots = []; for (let p = 0; p < w * h; p++) if (hole[p]) spots.push(p);
  for (let t = 0; t < 700; t++) for (const p of spots) { const x = p % w, y = (p / w) | 0, a = x ? p - 1 : p + 1, b = x < w - 1 ? p + 1 : p - 1, u = y ? p - w : p + w, d = y < h - 1 ? p + w : p - w; for (let k = 0; k < 3; k++) { const v = (c[a * 3 + k] + c[b * 3 + k] + c[u * 3 + k] + c[d * 3 + k]) / 4; c[p * 3 + k] += 1.8 * (v - c[p * 3 + k]); } }
  const at = (x, y, k) => { const fx = Math.min(w - 1.001, Math.max(0, (x + 0.5) / q - 0.5)), fy = Math.min(h - 1.001, Math.max(0, (y + 0.5) / q - 0.5)), x0 = fx | 0, y0 = fy | 0, a = fx - x0, b = fy - y0, p = (y0 * w + x0) * 3 + k; return (c[p] * (1 - a) + c[p + 3] * a) * (1 - b) + (c[p + w * 3] * (1 - a) + c[p + w * 3 + 3] * a) * b; };
  return { hole, soft: m.near(8), at };
}
export function without(raw, i) { const m = lid(raw, i), v = wall(raw, m), out = Buffer.from(raw); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = ((y / 4) | 0) * m.w + ((x / 4) | 0); if (!v.hole[p]) continue; const grain = Math.random() * 1.6 - 0.8; for (let k = 0; k < 3; k++) out[(y * W + x) * 3 + k] = Math.min(255, Math.max(0, v.at(x, y, k) + grain + 0.5)); } return out; }
/** A lid has no dents: everything within the tightest line around it, and a little beyond. */
function inside(m, cells, more) {
  const p = cells.map((c) => [c % m.w, (c / m.w) | 0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const c of l) { while (h.length > 1 && turn(h.at(-2), h.at(-1), c) <= 0) h.pop(); h.push(c); } return h.slice(0, -1); };
  const line = [...half(p), ...half(p.reverse())], out = new Uint8Array(m.w * m.h); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (line.every((a, k) => { const b = line[(k + 1) % line.length]; return turn(a, b, [x, y]) >= -more * Math.hypot(b[0] - a[0], b[1] - a[1]); })) out[y * m.w + x] = 1; return out;
}
export async function cut(raw, i, file) {
  const m = lid(raw, i), v = wall(raw, m), out = Buffer.alloc(W * H * 4), zone = inside(m, i < 164 ? m.best : m.heart, i < 164 ? 2 : 7), tight = inside(m, m.heart, 1), low = Math.max(...m.heart.map((c) => (c / m.w) | 0)) * m.q; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = ((y / 4) | 0) * m.w + ((x / 4) | 0); if (!zone[p] || (i >= 164 && !tight[p] && y > low * 0.82)) continue; /* petals lie right under it there */ const k = (y * W + x) * 3, d = raw[k] - raw[k + 1]; let a = Math.min(1, Math.max(0, (d - 34) / 62)); a = a * a * (3 - 2 * a); if (a < 0.02) continue; const o = (y * W + x) * 4; for (let c = 0; c < 3; c++) out[o + c] = Math.min(255, Math.max(0, (raw[k + c] - (1 - a) * v.at(x, y, c)) / a)); out[o + 3] = a * 255; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }; await sharp(out, { raw: { width: W, height: H, channels: 4 } }).extract(box).resize(Math.round(box.width * 0.9)).webp({ quality: 90, alphaQuality: 95 }).toFile(file); return { i, x: x0, y: y0, w: box.width, h: box.height };
}

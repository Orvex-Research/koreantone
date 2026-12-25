/**
 * Turns a film into the scroll-driven opening of the homepage: one packed file for wide screens, one for phones, and their first pictures.
 *   node film.mjs film.mp4          (needs ffmpeg)
 * A video cannot be moved back and forth smoothly by scrolling, least of all on phones. Single pictures can.
 */
import { execFileSync } from "node:child_process"; import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs"; import os from "node:os"; import path from "node:path"; import sharp from "sharp";
const [film] = process.argv.slice(2), end = 8.07, fps = 15, out = path.join(import.meta.dirname, "../site/scenes/bloom"); mkdirSync(out, { recursive: true });
// Where the phone picture looks: second, left edge in the 2560 px wide film. It follows the jar.
const eye = [[0, 1328], [1.2, 1328], [2.3, 1188], [5.7, 1188], [7.2, 1062], [end, 1062]];
const path_ = eye.slice(1).reduceRight((rest, [t, x], i) => { const [t0, x0] = eye[i], u = `((t-${t0})/${t - t0})`; return `if(lt(t,${t}),${x0}+${x - x0}*(3*pow(${u},2)-2*pow(${u},3)),${rest})`; }, String(eye.at(-1)[1]));
// Films are often stretched to 60 pictures a second by blending neighbours, which doubles every letter. So around each moment the sharpest picture is taken.
const [rn, rd] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", film]).toString().trim().split("/").map(Number), rate = rn / (rd || 1), W = 960, H = 540;
const gray = execFileSync("ffmpeg", ["-v", "error", "-t", String(end), "-i", film, "-vf", `scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 2 ** 31 - 1 }), all = Math.floor(gray.length / (W * H));
const sharpness = (n) => { let s = 0; const o = n * W * H; for (let y = 4; y < H - 4; y += 1) for (let x = W >> 1; x < W - 4; x += 1) { const i = o + y * W + x, d = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - W] - gray[i + W]; s += d * d; } return s; };
const score = Array.from({ length: all }, (_, n) => sharpness(n)), reach = Math.max(1, Math.floor(rate / fps / 2)), chosen = [];
for (let k = 0; k / fps < end; k++) { const c = Math.min(all - 1, Math.round((k / fps) * rate)); let best = -1; for (let n = Math.max(0, c - reach); n <= Math.min(all - 1, c + reach); n++) if (!chosen.includes(n) && (best < 0 || score[n] > score[best])) best = n; if (best >= 0) chosen.push(best); }
chosen.sort((a, b) => a - b); const pick = `select='${chosen.map((n) => `eq(n,${n})`).join("+")}'`; console.log(`${all} pictures at ${rate}, ${chosen.length} chosen`);
for (const [name, filter, q] of [["wide", "scale=1920:1080:flags=lanczos", 72], ["tall", `crop=1200:1440:'${path_}':0,scale=840:1008:flags=lanczos`, 74]]) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "film-")); execFileSync("ffmpeg", ["-v", "error", "-t", String(end), "-i", film, "-vf", `${filter},${pick}`, "-vsync", "0", "-start_number", "0", path.join(dir, "%03d.png")]);
  const files = readdirSync(dir).sort(), n = files.length, shots = await Promise.all(files.map((f) => sharp(path.join(dir, f)).webp({ quality: q, effort: 6 }).toBuffer())), { width: w, height: h } = await sharp(shots[0]).metadata();
  // Every sixteenth picture comes first, then the ones between. So the whole film can be scrolled after a moment and only gets finer.
  const order = []; for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += s) if (!order.includes(i)) order.push(i); if (!order.slice(0, 9).includes(n - 1)) { order.splice(order.indexOf(n - 1), 1); order.splice(8, 0, n - 1); }
  const head = Buffer.from(JSON.stringify({ n, w, h, order, size: order.map((i) => shots[i].length) })), len = Buffer.alloc(4); len.writeUInt32LE(head.length);
  writeFileSync(path.join(out, `${name}.bin`), Buffer.concat([len, head, ...order.map((i) => shots[i])])); writeFileSync(path.join(out, `${name}.webp`), shots[0]);
  const edge = await Promise.all([0, 0.3, 0.6, 1].map(async (k) => { const { data } = await sharp(shots[Math.round(k * (n - 1))]).extract({ left: 0, top: 0, width: w, height: 12 }).resize(3, 1).raw().toBuffer({ resolveWithObject: true }); return [0, 3, 6].map((i) => "#" + data.subarray(i, i + 3).toString("hex")).join(" "); }));
  console.log(name, n, `${(readFileSync(path.join(out, `${name}.bin`)).length / 1e6).toFixed(2)} MB, first ${(shots[0].length / 1024) | 0} KB, top edge`, edge.join(" | "));
}

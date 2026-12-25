/**
 * Turns a film into the scroll-driven opening of the homepage: one packed file for wide screens, one for phones, a light one for weak phones and mobile data, and their first pictures.
 *   node film.mjs film.mp4          (needs ffmpeg)
 * A video cannot be moved back and forth smoothly by scrolling, least of all on phones. Single pictures can.
 * Every second picture also lies in full/ in full quality. Only the one somebody rests on is fetched from there.
 *
 * The film was made at 24 pictures a second and stretched to 60 by mixing neighbours, which doubles every letter on the jar.
 * The mixing repeats every five pictures: A, .6A+.4B, .2A+.8B, .8B+.2C, .4B+.6C, C. So B can be worked out again, without the ghosts.
 */
import { execFileSync, spawn } from "node:child_process"; import { mkdirSync, rmSync, writeFileSync } from "node:fs"; import path from "node:path"; import sharp from "sharp"; import { cut, without } from "./film-lid.mjs";
const [film] = process.argv.slice(2), W = 2560, H = 1440, SIZE = W * H * 3, pairs = 97, out = path.join(import.meta.dirname, "../site/scenes/bloom");
const rate = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate,width,height", "-of", "csv=p=0", film]).toString().trim(); if (rate !== "2560,1440,60/1") throw new Error(`Made for a 2560×1440 film at 60 pictures a second, this one is ${rate}`);
rmSync(path.join(out, "full"), { recursive: true, force: true }); mkdirSync(path.join(out, "full"), { recursive: true });
// Where the phone picture looks: second, left edge in the 2560 px wide film. It follows the jar.
const eye = [[0, 1328], [1.2, 1328], [2.3, 1188], [5.7, 1188], [7.2, 1062], [99, 1062]];
const left = (t) => { const i = eye.findIndex(([s]) => s > t), [t0, x0] = eye[i - 1], [t1, x1] = eye[i], u = (t - t0) / (t1 - t0); return Math.round(x0 + (x1 - x0) * (3 * u * u - 2 * u ** 3)); };
const n = pairs * 2 + 1, sky = { tall: [], mid: [] }, sets = { wide: [], tall: [], small: [], mid: [] };
const UP = 128, BACK = 172, lids = [], to = (n) => path.join(out, `${n}.webp`);
async function keep(i, raw) {
  if (i === UP) lids[0] = { ...(await cut(raw, i, to("lid-up"))), left: left(i / 24) }; if (i === BACK) lids[1] = { ...(await cut(raw, i, to("lid-back"))), left: left(i / 24) }; const whole = raw; if (i > UP - 1 && i < BACK) raw = without(raw, i);
  const src = () => sharp(raw, { raw: { width: W, height: H, channels: 3 } }), tall = () => src().extract({ left: left(i / 24), top: 0, width: 1200, height: H }), no = String(i / 2).padStart(3, "0");
  // The colours of the wall along the upper edge, from left to right. The page goes on with them above the picture, so no edge shows. In four pictures the lid touches the edge.
  if (i < BACK || i > BACK + 4) for (const [k, at, wide] of [["tall", left(i / 24), 1200], ["mid", 0, W]]) { const row = await src().extract({ left: at, top: 0, width: wide, height: 6 }).resize(9, 1, { fit: "fill", kernel: "cubic" }).raw().toBuffer(); sky[k][i] = Array.from({ length: 9 }, (_, n) => row.subarray(n * 3, n * 3 + 3).toString("hex")).join(""); } else for (const k of ["tall", "mid"]) sky[k][i] = sky[k][BACK - 1];
  const jobs = [sharp(whole, { raw: { width: W, height: H, channels: 3 } }).resize(1920).webp({ quality: 80, effort: 5 }).toBuffer().then((b) => { sets.wide[i] = b; }), tall().resize(900).webp({ quality: 78, effort: 5 }).toBuffer().then((b) => { sets.tall[i] = b; }), tall().resize(720).webp({ quality: 74, effort: 6 }).toBuffer().then((b) => { sets.small[i] = b; }), src().resize(1600).webp({ quality: 76, effort: 5 }).toBuffer().then((b) => { sets.mid[i] = b; })];
  if (i % 2 === 0) jobs.push(sharp(whole, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 92, effort: 4 }).toFile(path.join(out, "full", `wide${no}.webp`)), tall().webp({ quality: 92, effort: 4 }).toFile(path.join(out, "full", `tall${no}.webp`)));
  await Promise.all(jobs);
}
const ff = spawn("ffmpeg", ["-v", "error", "-i", film, "-frames:v", String(pairs * 5 + 1), "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], { stdio: ["ignore", "pipe", "inherit"] });
let part = [], have = 0, group = [], j = 0;
const next = async (f) => {
  group.push(f); if (group.length === 1 && j === 0) return keep(0, f); if (group.length < 6) return;
  const [a, f1, f2, f3, f4, c] = group, b = Buffer.allocUnsafe(SIZE);
  for (let k = 0; k < SIZE; k++) { const v = (0.4 * (f1[k] - 0.6 * a[k]) + 0.8 * (f2[k] - 0.2 * a[k]) + 0.8 * (f3[k] - 0.2 * c[k]) + 0.4 * (f4[k] - 0.6 * c[k])) / 1.6; b[k] = v < 0 ? 0 : v > 255 ? 255 : v + 0.5; }
  j++; await Promise.all([keep(2 * j - 1, b), keep(2 * j, c)]); group = [c];
};
for await (const chunk of ff.stdout) { let c = chunk; while (have + c.length >= SIZE) { const need = SIZE - have; part.push(c.subarray(0, need)); await next(Buffer.concat(part)); c = c.subarray(need); part = []; have = 0; } if (c.length) { part.push(c); have += c.length; } }
if (j !== pairs) throw new Error(`the film is too short: ${j} of ${pairs}`);
// Every sixteenth picture comes first, then the ones between. So the whole film can be scrolled after a moment and only gets finer.
const order = []; for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += s) if (!order.includes(i)) order.push(i); order.splice(order.indexOf(n - 1), 1); order.splice(8, 0, n - 1);
for (const [name, shots] of Object.entries(sets)) {
  const { width: w, height: h } = await sharp(shots[0]).metadata(), head = Buffer.from(JSON.stringify({ n, w, h, order, size: order.map((i) => shots[i].length), full: pairs + 1, lids, sky: name === "wide" ? [] : sky[name === "mid" ? "mid" : "tall"] })), len = Buffer.alloc(4); len.writeUInt32LE(head.length);
  const all = Buffer.concat([len, head, ...order.map((i) => shots[i])]); writeFileSync(path.join(out, `${name}.bin`), all); if (name === "wide" || name === "tall") writeFileSync(path.join(out, `${name}.webp`), shots[0]); console.log(name, n, `${(all.length / 1e6).toFixed(2)} MB`);
}

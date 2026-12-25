/** Plays a packed film (see film.mjs) by hand: any picture, forwards or back, as fast as a finger moves. */
type Head = { n: number; w: number; h: number; order: number[]; size: number[]; /** How many full-quality pictures there are, one for every second picture. */ full: number };
export class Reel {
  private head: Head | null = null; private raw: (Blob | null)[] = []; private ready = new Map<number, ImageBitmap>(); private busy = new Set<number>(); private off = new AbortController();
  /** `keep` is how many opened pictures stay in memory. They are large. */
  constructor(private url: string, private keep: number, private news: () => void, /** Stops after this many pictures, for expensive connections. */ private most = Infinity) {}
  get count() { return this.head?.n ?? 0; }
  async load() {
    const r = await fetch(this.url, { signal: this.off.signal, priority: "low" } as RequestInit); if (!r.ok || !r.body) throw new Error(`film ${r.status}`);
    const read = r.body.getReader(); let store = new Uint8Array(Number(r.headers.get("content-length")) || 1 << 22), have = 0, at = 0, k = 0;
    for (;;) {
      const { done, value } = await read.read(); if (done) break;
      if (have + value.length > store.length) { const s = new Uint8Array((have + value.length) * 2); s.set(store.subarray(0, have)); store = s; }
      store.set(value, have); have += value.length;
      if (!this.head && have > 4) { const len = new DataView(store.buffer).getUint32(0, true); if (have >= 4 + len) { this.head = JSON.parse(new TextDecoder().decode(store.subarray(4, 4 + len))) as Head; this.raw = Array(this.head.n).fill(null); at = 4 + len; } }
      let more = false; while (this.head && k < this.head.n && have >= at + this.head.size[k]!) { this.raw[this.head.order[k]!] = new Blob([store.slice(at, at + this.head.size[k]!)], { type: "image/webp" }); at += this.head.size[k]!; k++; more = true; }
      if (more) this.news(); if (k >= this.most) { void read.cancel(); break; }
    }
  }
  private sharp = new Map<number, ImageBitmap>(); private asked = new Set<number>();
  /** The picture in full quality. Fetched only when asked for. */
  async full(i: number, url: (k: number) => string): Promise<ImageBitmap | null> {
    const k = Math.round(i / 2), n = this.head?.full ?? 0; if (k >= n || this.asked.has(k)) return this.sharp.get(k) ?? null; this.asked.add(k);
    const r = await fetch(url(k), { signal: this.off.signal }).catch(() => null); if (!r?.ok) { this.asked.delete(k); return null; }
    const b = await createImageBitmap(await r.blob()); if (this.off.signal.aborted) { b.close(); return null; }
    this.sharp.set(k, b); for (const o of [...this.sharp.keys()].slice(0, -3)) { this.sharp.get(o)!.close(); this.sharp.delete(o); this.asked.delete(o); } return b;
  }
  private nearest(i: number, has: (k: number) => boolean) { for (let d = 0; d < this.count; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; }
  /** The best picture there is for place `i`, and a request for the ones that come next in this direction. */
  at(i: number, way: number): ImageBitmap | null {
    if (!this.head) return null; const want: number[] = [];
    for (const d of [0, 1, 2, 3, 4, 6, 8, -1]) { const k = this.nearest(Math.min(this.count - 1, Math.max(0, i + d * way)), (x) => !!this.raw[x]); if (k >= 0 && !want.includes(k)) want.push(k); }
    for (const k of want) if (!this.ready.has(k) && !this.busy.has(k) && this.busy.size < 3) { this.busy.add(k); createImageBitmap(this.raw[k]!).then((b) => { this.busy.delete(k); if (this.off.signal.aborted) return b.close(); this.ready.set(k, b); this.news(); }, () => { this.busy.delete(k); }); }
    if (this.ready.size > this.keep) for (const k of [...this.ready.keys()].sort((a, b) => Math.abs(b - i) - Math.abs(a - i)).slice(0, this.ready.size - this.keep)) { this.ready.get(k)!.close(); this.ready.delete(k); }
    const best = this.nearest(i, (x) => this.ready.has(x)); return best < 0 ? null : this.ready.get(best)!;
  }
  /** True once the exact picture for `i` can be shown, or nothing better is on its way. */
  done(i: number) { return !this.busy.size && (this.ready.has(i) || (!!this.head && !this.raw[i])); }
  close() { this.off.abort(); for (const b of [...this.ready.values(), ...this.sharp.values()]) b.close(); this.ready.clear(); this.sharp.clear(); }
}

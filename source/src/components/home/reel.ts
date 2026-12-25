/** Plays a packed film (see film.mjs) by hand: any picture, forwards or back, as fast as a finger moves. */
type Head = { n: number; w: number; h: number; order: number[]; size: number[]; /** How many full-quality pictures there are, one for every second picture. */ full: number; /** The wall along the upper edge of each picture: nine colours, six digits each. */ sky: string[]; /** The lid by itself, in the 2560 px wide film: as it leaves and as it comes back. `left` is where the tall picture begins. */ lids: Lid[] };
export type Lid = { i: number; x: number; y: number; w: number; h: number; left: number };
export class Reel {
  private head: Head | null = null; private raw: (Blob | null)[] = []; private ready = new Map<number, ImageBitmap>(); private busy = new Set<number>(); private off = new AbortController();
  /** `keep` is how many opened pictures stay in memory. They are large. */
  constructor(private url: string, private keep: number, private news: () => void, /** Stops after this many pictures, for expensive connections. */ private most = Infinity) {}
  get lids() { return this.head?.lids; }
  sky(i: number) { return this.head?.sky[i]?.match(/.{6}/g)?.map((c) => `#${c}`); }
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
  private nearest(i: number, has: (k: number) => boolean) { for (let d = 0; d < this.count; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; }
  /** The best picture there is for place `i`, and a request for the ones that come next in this direction. */
  at(i: number, way: number, /** How many pictures it moves on each time. */ pace = 1): ImageBitmap | null {
    if (!this.head) return null; const want: number[] = [];
    const s = Math.max(1, Math.round(pace)); for (const d of [0, s, 2 * s, 3 * s, 4 * s, 5 * s, 1, -1]) { const k = this.nearest(Math.min(this.count - 1, Math.max(0, i + d * way)), (x) => !!this.raw[x]); if (k >= 0 && !want.includes(k)) want.push(k); }
    for (const k of want) if (!this.ready.has(k) && !this.busy.has(k) && this.busy.size < 3) { this.busy.add(k); createImageBitmap(this.raw[k]!).then((b) => { this.busy.delete(k); if (this.off.signal.aborted) return b.close(); this.ready.set(k, b); this.news(); }, () => { this.busy.delete(k); }); }
    if (this.ready.size > this.keep) for (const k of [...this.ready.keys()].sort((a, b) => Math.abs(b - i) - Math.abs(a - i)).slice(0, this.ready.size - this.keep)) { this.ready.get(k)!.close(); this.ready.delete(k); }
    const best = this.nearest(i, (x) => this.ready.has(x)); return best < 0 ? null : this.ready.get(best)!;
  }
  /** True once the exact picture for `i` can be shown, or nothing better is on its way. */
  done(i: number) { return !this.busy.size && (this.ready.has(i) || (!!this.head && !this.raw[i])); }
  close() { this.off.abort(); for (const b of this.ready.values()) b.close(); this.ready.clear(); }
}

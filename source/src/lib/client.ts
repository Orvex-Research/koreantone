"use client";
import { api } from "./api";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string> = {}) { super(message); }
}
export { api };

export type Line = { variantId: string; quantity: number };
type Shop = {
  lines: Line[]; coupon: string; wish: string[]; compare: string[];
  add(l: Line): void; setQty(id: string, q: number): void; remove(id: string): void; clear(): void; setCoupon(c: string): void;
  setWish(ids: string[]): void; toggleCompare(id: string): boolean;
};
export const useShop = create<Shop>()(persist((set, get) => ({
  lines: [], coupon: "", wish: [], compare: [],
  add: (l) => set((s) => {
    const hit = s.lines.find((x) => x.variantId === l.variantId);
    return { lines: hit ? s.lines.map((x) => (x === hit ? { ...x, quantity: Math.min(20, x.quantity + l.quantity) } : x)) : [...s.lines, l] };
  }),
  setQty: (id, q) => set((s) => ({ lines: s.lines.map((x) => (x.variantId === id ? { ...x, quantity: Math.max(1, Math.min(20, q)) } : x)) })),
  remove: (id) => set((s) => ({ lines: s.lines.filter((x) => x.variantId !== id) })),
  clear: () => set({ lines: [], coupon: "" }),
  setCoupon: (coupon) => set({ coupon }),
  setWish: (wish) => set({ wish }),
  toggleCompare: (id) => {
    const c = get().compare;
    if (c.includes(id)) { set({ compare: c.filter((x) => x !== id) }); return true; }
    if (c.length >= 4) return false;
    set({ compare: [...c, id] });
    return true;
  },
}), { name: "korean-tone", skipHydration: true }));

type Ui = {
  bag: boolean; search: boolean; menu: boolean; quick: string | null; user: { name: string; email: string; phone: string | null } | null | undefined;
  toast: { id: number; text: string; bad?: boolean } | null; set(p: Partial<Ui>): void; say(text: string, bad?: boolean): void;
};
let tid = 0;
export const useUi = create<Ui>((set) => ({
  bag: false, search: false, menu: false, quick: null, user: undefined, toast: null, set: (p) => set(p),
  say: (text, bad) => {
    const id = ++tid;
    set({ toast: { id, text, bad } });
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), 4200);
  },
}));

export async function refreshUser() {
  const r = await api<{ user: Ui["user"]; wishlist: string[] }>("/api/auth/me").catch(() => null);
  if (!r) return useUi.getState().set({ user: null });
  const { wish, setWish } = useShop.getState();
  if (r.user) {
    const extra = wish.filter((i) => !r.wishlist.includes(i));
    if (extra.length) await api("/api/wishlist", "POST", { add: extra }).catch(() => {});
    setWish([...new Set([...r.wishlist, ...extra])]);
  }
  useUi.getState().set({ user: r.user });
}
export async function toggleWish(id: string, name: string, sku?: string, value?: number) {
  const { wish, setWish } = useShop.getState(), { user, say } = useUi.getState();
  const on = !wish.includes(id);
  setWish(on ? [...wish, id] : wish.filter((x) => x !== id));
  say(on ? `${name} saved to your wishlist` : `${name} removed from your wishlist`);
  if (on && sku) track("AddToWishlist", { content_ids: [sku], content_type: "product", content_name: name, currency: "BDT", value });
  if (user) await (on ? api("/api/wishlist", "POST", { add: [id] }) : api("/api/wishlist", "DELETE", { id })).catch(() => {
    setWish(wish);
    say("We couldn't update your wishlist. Please try again.", true);
  });
}

/** Meta Pixel. Does nothing until a Pixel ID is saved in Admin → Website Settings. */
export function track(event: string, data: object = {}, eventID?: string) {
  const f = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
  f?.("track", event, data, eventID ? { eventID } : undefined);
}

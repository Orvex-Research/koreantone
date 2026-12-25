"use client";
import { T, useT } from "@/components/I18n";
import { useLabels } from "../Brand";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Banknote, CreditCard, Smartphone } from "lucide-react";
import type { Address } from "@prisma/client";
import { DISTRICTS } from "@/lib/districts";
import { api, ApiError, track, useShop } from "@/lib/client";
import { cx, METHOD_LABEL, taka } from "@/lib/format";
import { Empty, FormError, Labelled, Submit, TextField, useForm } from "../ui";
import { Coupon, Totals } from "./CartPage";
import { deviceInfo, Locate, type Spot } from "./Locate";
import { useQuote } from "./Overlays";

const ABOUT: Record<string, string> = { COD: "Pay the courier in cash when your parcel arrives.", BKASH: "You’ll approve the payment in bKash.", NAGAD: "You’ll approve the payment in Nagad.", SSLCOMMERZ: "Visa, Mastercard, Amex, net banking and mobile wallets." };
const ICON = { COD: Banknote, BKASH: Smartphone, NAGAD: Smartphone, SSLCOMMERZ: CreditCard } as const;

export type CheckoutRules = { emailRequired: boolean; location: boolean; locationTitle: string; locationText: string; device: boolean };
export function Checkout({ user, addresses, rules }: { rules: CheckoutRules; user: { name: string; email: string; phone: string } | null; addresses: Address[] }) {
  const t = useT();
  const labels = useLabels();
  const router = useRouter(), { lines, coupon, clear } = useShop(), [ready, setReady] = useState(false), first = addresses[0];
  const [a, setA] = useState({ name: first?.name ?? user?.name ?? "", phone: first?.phone ?? user?.phone ?? "", email: user?.email ?? "", address: first?.line1 ?? "", city: first?.city ?? "", district: first?.district ?? "", notes: "" });
  const [keep, setKeep] = useState(true);
  // A returning guest finds the form filled in. It stays in this browser and is never sent anywhere by itself.
  useEffect(() => { if (first || user) return; try { const m = JSON.parse(localStorage.getItem("kt-me") ?? "null"); if (m) setA((o) => ({ ...o, ...m, notes: "" })); } catch { /* private mode */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState(first?.id ?? ""), [method, setMethod] = useState(""), [leaving, setLeaving] = useState(false), [spot, setSpot] = useState<Spot | null>(null), began = useRef(false);
  const { quote, loading, error, retry } = useQuote(a.district, ready && lines.length > 0 && !leaving), newest = useRef({ quote, loading }); newest.current = { quote, loading };
  useEffect(() => { const u = useShop.persist.onFinishHydration(() => setReady(true)); if (useShop.persist.hasHydrated()) setReady(true); return u; }, []);
  useEffect(() => {
    if (!quote) return;
    if (!quote.methods.includes(method)) setMethod(quote.methods[0] ?? "");
    if (!began.current) { began.current = true; track("InitiateCheckout", { content_ids: quote.lines.map((l) => l.sku), contents: quote.lines.map((l) => ({ id: l.sku, quantity: l.quantity })), content_type: "product", num_items: quote.lines.reduce((s, l) => s + l.quantity, 0), currency: "BDT", value: quote.total }); }
  }, [quote, method]);
  const f = useForm(async () => {
    // Pressed while the total is being worked out: wait for it. The order goes through only at the amount that stood on the screen when it was pressed.
    let sum = quote; if (!quote || loading) { for (let i = 0; i < 80 && (newest.current.loading || !newest.current.quote); i++) await new Promise((r) => setTimeout(r, 100)); sum = newest.current.quote; if (!quote || !sum || newest.current.loading || sum.total !== quote.total) throw new ApiError("Your total is still updating. Try again in a moment.", 409); }
    if (!sum) return;
    try {
      const r = await api<{ redirect: string; placed: boolean }>("/api/checkout", "POST", { ...a, place: spot, device: rules.device ? await deviceInfo() : undefined, lines, coupon: sum.coupon?.code, method, expectedTotal: sum.total });
      try { if (keep && !user) { const { notes: _, ...me } = a; localStorage.setItem("kt-me", JSON.stringify(me)); } else localStorage.removeItem("kt-me"); } catch { /* private mode */ }
      setLeaving(true); clear();
      if (r.redirect.startsWith("/")) router.push(r.redirect); else location.assign(r.redirect);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) retry();
      throw e;
    }
  });
  const bind = (k: keyof typeof a) => ({ name: k, value: a[k], error: f.fields[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => { const v = e.target.value; setA((o) => ({ ...o, [k]: v })); } });
  if (leaving) return <div className="shell grid min-h-[60svh] place-items-center text-center"><p role="status" className="display-md"><T>Taking you to your order</T></p></div>;
  if (ready && !lines.length) return <div className="shell pt-14"><Empty title="There’s nothing to check out" body="Add something to your bag first."><Link href="/shop" className="btn btn-ink"><T>Browse the shop</T></Link></Empty></div>;
  if (error && !quote) return <div className="shell pt-14"><Empty title="We couldn’t load checkout" body={error}><button className="btn btn-ink" onClick={retry}><T>Try again</T></button></Empty></div>;
  const over = !!quote && quote.codLimit > 0 && quote.total > quote.codLimit;
  return (
    <div className="shell pt-10">
      <h1 className="display-lg mb-10">{labels.checkout}</h1>
      <form {...f.form} className="grid items-start gap-12 lg:grid-cols-[1.45fr_1fr] lg:gap-20">
        <div className="space-y-12">
          <section><div className="mb-5 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-2xl tracking-tight"><T>Contact</T></h2>{!user && <p className="text-sm text-smoke"><T>No account needed. You can order straight away.</T> <T>{"Have an account?"}</T> <Link href="/login?next=/checkout" className="link font-semibold text-ink"><T>Sign in</T></Link></p>}</div>
            <div className="grid gap-4 sm:grid-cols-2"><TextField label="Full name" required autoComplete="name" className="sm:col-span-2" {...bind("name")} /><TextField label="Phone number" required type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" {...bind("phone")} /><TextField label="Email" required={rules.emailRequired} type="email" autoComplete="email" {...bind("email")} /></div></section>
          <section><h2 className="mb-5 text-2xl tracking-tight"><T>Delivery</T></h2>
            {rules.location && <Locate title={rules.locationTitle} body={rules.locationText} spot={spot} onClear={() => setSpot(null)} onFound={(s, x) => { setSpot(s); setPicked(""); setA((o) => ({ ...o, address: x.address || o.address, city: x.city || o.city, district: x.district || o.district })); }} />}
            {addresses.length > 0 && <div className="mb-5 flex flex-wrap gap-2">{addresses.map((x) => <button key={x.id} type="button" aria-pressed={picked === x.id} onClick={() => { setPicked(x.id); setA({ ...a, name: x.name, phone: x.phone, address: x.line1, city: x.city, district: x.district }); }} className={cx("rounded-2xl border px-4 py-3 text-left text-sm transition", picked === x.id ? "border-ink bg-blush" : "border-line")}><span className="block font-semibold">{x.label}</span><span className="text-smoke">{x.line1.slice(0, 40)}, {x.district}</span></button>)}</div>}
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Address" required autoComplete="street-address" placeholder="House, road, area" className="sm:col-span-2" {...bind("address")} />
              <Labelled label="District" required error={f.fields.district}>{(p) => <select {...p} name="district" autoComplete="address-level1" value={a.district} onChange={(e) => setA({ ...a, district: e.target.value })} className="field"><option value=""><T>Choose a district</T></option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>}</Labelled>
              <TextField label="City or thana" required autoComplete="address-level2" {...bind("city")} />
              <Labelled label="Order notes" className="sm:col-span-2" error={f.fields.notes}>{(p) => <textarea {...p} name="notes" rows={3} maxLength={500} value={a.notes} onChange={(e) => setA({ ...a, notes: e.target.value })} placeholder={t("Landmark, delivery time or a gift message")} className="field" />}</Labelled>
            </div>
            {quote?.zone && a.district && <p className="mt-4 text-sm text-smoke"><T v={{ place: a.district, eta: quote.zone.eta }}>{labels.deliveryTime}</T></p>}</section>
          <fieldset><legend className="mb-5 font-serif text-2xl tracking-tight"><T>Payment</T></legend>
            <div className="grid gap-3">
              {!quote && <div className="skeleton h-20" />}
              {quote && !quote.methods.length && <p className="text-bad"><T>{"No payment method is available right now. Please contact us to order."}</T></p>}
              {quote?.methods.map((m) => { const I = ICON[m as keyof typeof ICON], off = m === "COD" && over; return (
                <label key={m} className={cx("flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition has-checked:border-ink has-checked:bg-blush has-focus-visible:outline-2", off ? "opacity-50" : "border-line")}>
                  <input type="radio" name="method" value={m} checked={method === m} disabled={off} onChange={() => setMethod(m)} className="size-4.5 accent-ink" /><span className="flex-1"><span className="block font-semibold"><T>{METHOD_LABEL[m]}</T></span><span className="text-sm text-smoke"><T>{off ? `Available up to ${taka(quote.codLimit)}` : (m === "COD" ? quote.codNote || ABOUT.COD : ABOUT[m]) ?? ""}</T></span></span><I size={22} strokeWidth={1.5} />
                </label>); })}
            </div>{f.fields.method && <p className="mt-2 text-sm text-bad">{f.fields.method}</p>}</fieldset>
        </div>
        <aside className="space-y-6 rounded-[28px] bg-ivory p-6 sm:p-8 lg:sticky lg:top-24">
          <h2 className="text-2xl tracking-tight"><T>Your order</T></h2>
          {!quote ? <div className="skeleton h-64" /> : <>
            <ul className="space-y-4">{quote.lines.map((l) => <li key={l.variantId} className="flex items-center gap-4"><span className="relative h-18 w-14 shrink-0 overflow-hidden rounded-xl bg-white">{l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}</span><span className="min-w-0 flex-1"><span className="block font-serif leading-snug">{l.name}</span><span className="text-sm text-smoke">{l.variant}, <T v={{ n: l.quantity }}>{"{n} pcs"}</T></span>{l.problem && <span className="block text-sm text-bad"><T>{l.problem}</T></span>}</span><span className="text-sm font-semibold tabular-nums">{taka(l.lineTotal)}</span></li>)}</ul>
          </>}
          {quote && <Coupon quote={quote} loading={loading} />}
          {quote && <Totals q={quote} loading={loading} />}
          <FormError>{f.error}</FormError>
          {quote && !quote.ok ? <Link href="/cart" className="btn btn-ink w-full"><T>Review your bag</T></Link> : <Submit busy={f.busy} disabled={f.busy || !quote || !method || (method === "COD" && over)} className="w-full"><T>{method === "COD" ? labels.placeOrder : `Pay ${quote ? taka(quote.total) : ""}`}</T></Submit>}
          {!user && <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="size-4.5 accent-ink" /><T>Remember my details on this device</T></label>}
          <p className="text-sm text-smoke">{rules.device && <><T>To deliver safely and stop fake orders, we save your IP address, device type and battery level with this order.</T> </>}<T>By ordering you agree to our terms and privacy policy.</T> <Link href="/policies/terms" className="underline"><T>Terms</T></Link>, <Link href="/policies/privacy" className="underline"><T>Privacy</T></Link></p>
        </aside>
      </form>
    </div>
  );
}

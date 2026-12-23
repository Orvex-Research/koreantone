import { T } from "@/components/I18n";
import Image from "next/image";
import type { Order, OrderEvent, OrderItem } from "@prisma/client";
import { Banknote, Check, MapPin, MessageCircleHeart, Truck } from "lucide-react";
import { cx, dateTime, METHOD_LABEL, taka, titleCase } from "@/lib/format";
import { safeUrl } from "@/lib/fields";
import { Journey } from "./Journey";
import { PushOrder } from "./Offers";
import { PayAgain } from "./PayAgain";

export function OrderView({ o }: { o: Order & { items: OrderItem[]; events: OrderEvent[] } }) {
  const ended = o.status === "CANCELLED" || o.status === "REFUNDED";
  const canPay = o.paymentMethod !== "COD" && o.paymentStatus !== "PAID" && o.status === "PENDING" && (!o.expiresAt || o.expiresAt > new Date());
  const card = "rounded-[28px] border border-line bg-white p-5 shadow-soft sm:p-8", log = o.events.filter((e) => e.public && !e.note);
  return (
    <div className="space-y-5 lg:space-y-7">
      {canPay && <PayAgain number={o.number} token={o.accessToken} method={METHOD_LABEL[o.paymentMethod]!} failed={o.paymentStatus === "FAILED"} />}
      {ended ? <p className="rounded-2xl bg-ivory p-5"><T>{`This order was ${titleCase(o.status).toLowerCase()}.`}</T></p> : <Journey status={o.status} />}
      {o.trackingNumber && <div className="lacquer flex flex-wrap items-center justify-between gap-4 rounded-[28px] p-5 text-white sm:px-8"><p className="flex items-center gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/12 text-gold-soft"><Truck size={20} /></span><span><span className="block text-sm text-white/70"><T v={{ courier: o.courier ?? "" }}>{"{courier}, tracking number"}</T></span><strong className="text-xl tracking-wide">{o.trackingNumber}</strong></span></p>{o.trackingUrl && safeUrl.safeParse(o.trackingUrl).success && <a className="btn bg-white text-[#16110f]" href={o.trackingUrl} target="_blank" rel="noopener noreferrer"><T>Follow parcel</T></a>}</div>}
      <div className="grid items-start gap-5 lg:grid-cols-[1.45fr_1fr] lg:gap-7">
        <div className="space-y-5 lg:space-y-7">
          {o.events.filter((e) => e.note).map((e) => <div key={e.id} className="rounded-[28px] bg-blush p-5 sm:p-8"><p className="flex items-center gap-2.5 text-sm font-semibold text-clay-deep"><MessageCircleHeart size={18} /><T>Message from the store</T></p><p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{e.message}</p><p className="mt-2 text-sm text-smoke">{dateTime(e.createdAt)}</p></div>)}
          <section className={card}><h2 className="mb-3 text-2xl tracking-tight"><T>Items</T></h2><ul className="divide-y divide-line">{o.items.map((i) => <li key={i.id} className="flex items-center gap-4 py-4 last:pb-0 sm:gap-6"><span className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-ivory sm:h-28 sm:w-24">{i.image && <Image src={i.image} alt="" fill sizes="96px" className="object-cover" />}</span><span className="min-w-0 flex-1"><span className="block text-sm text-smoke">{i.brandName}</span><span className="block font-serif text-xl leading-snug tracking-tight">{i.name}</span><span className="mt-1 block text-sm text-smoke">{i.variantName}, <T v={{ n: i.quantity }}>{"{n} pcs"}</T></span></span><span className="font-semibold tabular-nums">{taka(i.unitPrice * i.quantity)}</span></li>)}</ul></section>
          <section className={card}><h2 className="mb-5 text-2xl tracking-tight"><T>Updates</T></h2><ol>{log.map((e, i) => <li key={e.id} className="relative flex gap-4 pb-5 last:pb-0">{i < log.length - 1 && <span aria-hidden className="absolute left-[0.6875rem] top-6 h-full w-0.5 bg-line" />}<span aria-hidden className={cx("relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", i ? "bg-line text-smoke" : "bg-good text-white")}><Check size={13} strokeWidth={3} /></span><span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-6"><span className={cx(i === 0 && "font-semibold")}><T>{e.message.replace("Order shipped", "Order transferred")}</T></span><span className="text-sm text-smoke">{dateTime(e.createdAt)}</span></span></li>)}</ol></section>
        </div>
        <aside className="receipt space-y-6 bg-ivory px-6 pb-10 pt-8 sm:px-8 lg:sticky lg:top-24">
          <div className="text-center"><p className="font-serif text-2xl tracking-tight"><T>Your receipt</T></p><p className="mt-1 text-sm text-smoke">{o.number}, {dateTime(o.createdAt)}</p></div>
          <dl className="space-y-2.5 border-y border-dashed border-stone py-5">{([["Subtotal", taka(o.subtotal)], ...(o.discount ? [["Discount", `−${taka(o.discount)}`]] : []), ["Delivery", o.shipping ? taka(o.shipping) : "Free"]] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-smoke"><T>{k}</T></dt><dd className="tabular-nums">{v}</dd></div>)}<div className="flex items-baseline justify-between pt-2"><dt className="text-lg font-semibold"><T>Total</T></dt><dd className="font-serif text-3xl tabular-nums tracking-tight">{taka(o.total)}</dd></div></dl>
          <div className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-white"><Banknote size={18} strokeWidth={1.7} /></span><div><p className="text-sm text-smoke"><T>Payment</T></p><p className="font-medium"><T>{METHOD_LABEL[o.paymentMethod]}</T></p><p className={cx("text-sm", o.paymentStatus === "PAID" ? "text-good" : o.paymentStatus === "FAILED" ? "text-bad" : "text-smoke")}>{o.paymentStatus === "UNPAID" ? (o.paymentMethod === "COD" ? <T>{"Due on delivery"}</T> : <T>{"Awaiting payment"}</T>) : <T>{titleCase(o.paymentStatus)}</T>}</p></div></div>
          <div className="flex gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-white"><MapPin size={18} strokeWidth={1.7} /></span><div className="min-w-0"><p className="text-sm text-smoke"><T>Delivering to</T></p><p className="font-medium">{o.customerName}</p><p className="break-words">{o.address}, {o.city}, {o.district}</p><p>{o.phone}</p></div></div>
          <div className="space-y-3"><a href={`/api/orders/${o.number}/invoice?key=${o.accessToken}`} className="btn btn-ink w-full"><T>Download invoice</T></a><PushOrder order={{ number: o.number, key: o.accessToken }} /></div>
        </aside>
      </div>
    </div>
  );
}

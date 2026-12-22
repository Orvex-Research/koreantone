import { T } from "@/components/I18n";
import Image from "next/image";
import type { Order, OrderEvent, OrderItem } from "@prisma/client";
import { MessageCircleHeart } from "lucide-react";
import { cx, dateTime, METHOD_LABEL, taka, titleCase } from "@/lib/format";
import { safeUrl } from "@/lib/fields";
import { Journey } from "./Journey";
import { PushOrder } from "./Offers";
import { PayAgain } from "./PayAgain";

export function OrderView({ o }: { o: Order & { items: OrderItem[]; events: OrderEvent[] } }) {
  const ended = o.status === "CANCELLED" || o.status === "REFUNDED";
  const canPay = o.paymentMethod !== "COD" && o.paymentStatus !== "PAID" && o.status === "PENDING" && (!o.expiresAt || o.expiresAt > new Date());
  return (
    <div className="grid items-start gap-12 lg:grid-cols-[1.6fr_1fr] lg:gap-20">
      <div className="space-y-12">
        {canPay && <PayAgain number={o.number} token={o.accessToken} method={METHOD_LABEL[o.paymentMethod]!} failed={o.paymentStatus === "FAILED"} />}
        {ended ? <p className="rounded-2xl bg-ivory p-5"><T>{`This order was ${titleCase(o.status).toLowerCase()}.`}</T></p> : (
          <Journey status={o.status} />
        )}
        {o.events.filter((e) => e.note).map((e) => <div key={e.id} className="rounded-[24px] border border-clay/50 bg-ivory p-5 sm:p-6"><p className="flex items-center gap-2.5 text-sm font-semibold text-clay-deep"><MessageCircleHeart size={18} /><T>Message from the store</T></p><p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{e.message}</p><p className="mt-2 text-sm text-smoke">{dateTime(e.createdAt)}</p></div>)}
        {o.trackingNumber && <p className="rounded-2xl bg-blush p-5"><T v={{ courier: o.courier ?? "" }}>{"{courier}, tracking number"}</T> <strong>{o.trackingNumber}</strong>{o.trackingUrl && safeUrl.safeParse(o.trackingUrl).success && <> <a className="link ml-2 font-semibold" href={o.trackingUrl} target="_blank" rel="noopener noreferrer"><T>Follow parcel</T></a></>}</p>}
        <section><h2 className="mb-2 text-2xl tracking-tight"><T>Items</T></h2><ul className="divide-y divide-line">{o.items.map((i) => <li key={i.id} className="flex items-center gap-4 py-4"><span className="relative h-22 w-18 shrink-0 overflow-hidden rounded-2xl bg-ivory">{i.image && <Image src={i.image} alt="" fill sizes="72px" className="object-cover" />}</span><span className="flex-1"><span className="block font-serif text-lg leading-snug">{i.name}</span><span className="text-sm text-smoke">{i.brandName}, {i.variantName}, <T v={{ n: i.quantity }}>{"{n} pcs"}</T></span></span><span className="font-semibold tabular-nums">{taka(i.unitPrice * i.quantity)}</span></li>)}</ul></section>
        <section><h2 className="mb-4 text-2xl tracking-tight"><T>Updates</T></h2><ul className="space-y-3">{o.events.filter((e) => e.public && !e.note).map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-6"><span><T>{e.message.replace("Order shipped", "Order transferred")}</T></span><span className="text-sm text-smoke">{dateTime(e.createdAt)}</span></li>)}</ul></section>
      </div>
      <aside className="space-y-7 rounded-[28px] bg-ivory p-7">
        <dl className="space-y-2.5">{([["Subtotal", taka(o.subtotal)], ...(o.discount ? [["Discount", `−${taka(o.discount)}`]] : []), ["Delivery", o.shipping ? taka(o.shipping) : "Free"]] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between"><dt><T>{k}</T></dt><dd className="tabular-nums">{v}</dd></div>)}<div className="flex justify-between border-t border-line pt-3 text-xl font-semibold"><dt><T>Total</T></dt><dd className="tabular-nums">{taka(o.total)}</dd></div></dl>
        <div><p className="text-sm text-smoke"><T>Payment</T></p><p className="font-medium"><T>{METHOD_LABEL[o.paymentMethod]}</T></p><p className={cx("text-sm", o.paymentStatus === "PAID" ? "text-good" : o.paymentStatus === "FAILED" ? "text-bad" : "text-smoke")}>{o.paymentStatus === "UNPAID" ? (o.paymentMethod === "COD" ? <T>{"Due on delivery"}</T> : <T>{"Awaiting payment"}</T>) : <T>{titleCase(o.paymentStatus)}</T>}</p></div>
        <div><p className="text-sm text-smoke"><T>Delivering to</T></p><p className="font-medium">{o.customerName}</p><p>{o.address}, {o.city}, {o.district}</p><p>{o.phone}</p></div>
        <a href={`/api/orders/${o.number}/invoice?key=${o.accessToken}`} className="btn btn-line w-full"><T>Download invoice</T></a>
        <PushOrder order={{ number: o.number, key: o.accessToken }} />
      </aside>
    </div>
  );
}

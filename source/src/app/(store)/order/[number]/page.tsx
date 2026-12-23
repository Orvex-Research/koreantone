import { T } from "@/components/I18n";
import { getSetting } from "@/lib/settings";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { rpc } from "@/lib/sb";
import { FollowOrder } from "@/components/store/NewsCenter";
import { OrderView } from "@/components/store/OrderView";
import { TrackView } from "@/components/store/MetaPixel";
export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ key?: string }> }) {
  const { number } = await params, key = (await searchParams).key;
  // An address without its key, for example copied to another phone: the phone number opens the order there.
  if (typeof key !== "string") redirect("/track");
  const o = typeof key === "string" ? await rpc<any>("kt_view", { num: number, k: key }) : null;
  if (!o) notFound();
  o.createdAt = new Date(o.createdAt);
  const real = o.paymentMethod === "COD" ? o.status !== "CANCELLED" : o.paymentStatus === "PAID", fresh = Date.now() - o.createdAt.getTime() < 86400_000;
  return (
    <div className="shell pt-8 md:pt-12">
      {/* Same event ID as the server event, so Meta counts the purchase once. */}
      {real && fresh && <TrackView event="Purchase" eventID={`purchase-${o.number}`} once={`px-${o.number}`} data={{ content_ids: o.items.map((i: any) => i.sku), contents: o.items.map((i: any) => ({ id: i.sku, quantity: i.quantity, item_price: i.unitPrice })), content_type: "product", currency: "BDT", value: o.total, order_id: o.number }} />}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 md:mb-9"><h1 className="display-lg">{o.status === "CANCELLED" ? <T>{"Order cancelled"}</T> : real ? <T>{(await getSetting("labels")).thanks}</T> : <T>{"Almost there"}</T>}</h1>
      <p className="max-w-md text-smoke md:text-right"><T>Order</T> <strong className="text-ink">{o.number}</strong>{o.email ? <>. <T v={{ email: o.email }}>{"Updates go to {email}."}</T></> : <>. <T>Save this page, or find your order any time with your phone number.</T></>}</p></div>
      <FollowOrder number={o.number} orderKey={key as string} status={o.status} note={o.events.find((e: any) => e.note)?.id ?? null} />
      <OrderView o={o} />
    </div>
  );
}

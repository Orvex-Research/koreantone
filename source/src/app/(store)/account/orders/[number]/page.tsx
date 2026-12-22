import { T } from "@/components/I18n";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { rpc } from "@/lib/sb";
import { db } from "@/lib/db";
import { FollowOrder } from "@/components/store/NewsCenter";
import { OrderView } from "@/components/store/OrderView";
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const u = await requireUser(), row = await db.order.findFirst({ where: { number: (await params).number, userId: u.id }, select: { number: true, accessToken: true } });
  if (!row) notFound();
  // The same view a guest gets: it leaves out staff notes.
  const o = await rpc<any>("kt_view", { num: row.number, k: row.accessToken });
  return <><h2 className="display-md mb-10"><T>Order</T> {o.number}</h2><FollowOrder number={o.number} orderKey={row.accessToken} status={o.status} note={o.events.find((e: any) => e.note)?.id ?? null} /><OrderView o={o} /></>;
}

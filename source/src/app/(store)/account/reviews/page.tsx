import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { MyReviews } from "@/components/store/Account";
export default async function Page() { const u = await requireUser(); return <MyReviews items={await db.review.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, include: { product: { select: { name: true, slug: true } } } })} />; }

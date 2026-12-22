import type { Metadata } from "next";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSetting } from "@/lib/settings";
import { LoginForm } from "@/components/store/AuthForms";
import { Narrow } from "@/components/store/Narrow";
import { Checkout } from "@/components/store/Checkout";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export default async function Page() {
  const u = await getUser();
  const rules = await getSetting("checkout");
  if (!u && !rules.guest) return <Narrow title="Sign in to check out" intro="This store takes orders from customers with an account. Your bag is saved."><LoginForm next="/checkout" /></Narrow>;
  const addresses = u ? await db.address.findMany({ where: { userId: u.id }, orderBy: { isDefault: "desc" } }) : [];
  return <Checkout user={u && { name: u.name, email: u.email, phone: u.phone ?? "" }} addresses={addresses} rules={{ emailRequired: rules.emailRequired, location: rules.location, locationTitle: rules.locationTitle, locationText: rules.locationText, device: rules.device }} />;
}

import type { Metadata } from "next";
import { getSetting } from "@/lib/settings";
import { Narrow } from "@/components/store/Narrow";
import { TrackForm } from "@/components/store/AuthForms";
export const metadata: Metadata = { title: "Track an order", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ number?: string | string[] }> }) {
  const { number } = await searchParams, { phoneTracking } = await getSetting("checkout");
  return <Narrow title="Track an order" intro={phoneTracking ? "Enter your phone number to see where your orders are. Add the order number to open the full details." : "Your order number is in the confirmation email."}><TrackForm byPhone={phoneTracking} number={typeof number === "string" ? number.slice(0, 30) : ""} /></Narrow>;
}

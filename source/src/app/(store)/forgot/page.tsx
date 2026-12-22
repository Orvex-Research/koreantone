import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Narrow } from "@/components/store/Narrow";
import { ForgotForm } from "@/components/store/AuthForms";
export const metadata: Metadata = { title: "Forgot your password?", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  if (await getUser()) redirect("/account"); void q;
  return <Narrow title="Forgot your password?" intro="Tell us your email and we’ll send you a link to choose a new one."><ForgotForm  /></Narrow>;
}

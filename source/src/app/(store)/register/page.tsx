import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Narrow } from "@/components/store/Narrow";
import { RegisterForm } from "@/components/store/AuthForms";
export const metadata: Metadata = { title: "Create an account", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  if (await getUser()) redirect("/account");
  return <Narrow title="Create an account" intro="Follow your orders and check out faster next time."><RegisterForm next={q.next} /></Narrow>;
}

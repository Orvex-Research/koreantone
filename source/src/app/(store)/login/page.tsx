import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Narrow } from "@/components/store/Narrow";
import { LoginForm } from "@/components/store/AuthForms";
export const metadata: Metadata = { title: "Welcome back", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  if (await getUser()) redirect("/account");
  return <Narrow title="Welcome back" intro="Sign in to see your orders, addresses and saved pieces."><LoginForm next={q.next} /></Narrow>;
}

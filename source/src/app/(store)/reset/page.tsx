import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { RECOVERY } from "@/lib/sb";
import { Narrow } from "@/components/store/Narrow";
import { ResetForm } from "@/components/store/AuthForms";
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  void getUser; void q; if (!RECOVERY) redirect("/forgot");
  return <Narrow title="Choose a new password" intro="You’ll be signed out everywhere else."><ResetForm token="link" /></Narrow>;
}

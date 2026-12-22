import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { RECOVERY } from "@/lib/sb";
import { Logo } from "@/components/Brand";
import { AdminLogin } from "@/components/admin/Login";
export const metadata: Metadata = { referrer: "no-referrer" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  void searchParams; const t = RECOVERY ? "link" : undefined;
  if (!t && (await getAdmin())) redirect("/admin");
  return <main className="aurora relative grid min-h-svh place-items-center overflow-hidden px-4"><div className="rise relative w-full max-w-md rounded-[28px] bg-white/85 p-8 shadow-soft backdrop-blur sm:p-10"><Logo scale={1.25} /><AdminLogin token={t} /></div></main>;
}

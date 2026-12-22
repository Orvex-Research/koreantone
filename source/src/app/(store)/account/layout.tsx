import { T } from "@/components/I18n";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AccountNav } from "@/components/store/Account";
export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) { const u = await requireUser(); return <div className="shell pt-12"><h1 className="display-lg mb-8"><T v={{ name: u.name.split(" ")[0]! }}>{"Hello, {name}"}</T></h1><AccountNav /><div className="pt-10">{children}</div></div>; }

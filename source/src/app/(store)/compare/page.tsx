import { T } from "@/components/I18n";
import type { Metadata } from "next";
import { CompareTable } from "@/components/store/SavedList";
export const metadata: Metadata = { title: "Compare", robots: { index: false } };
export default function Page() { return <div className="shell pt-12"><h1 className="display-lg mb-10"><T>Compare</T></h1><CompareTable /></div>; }

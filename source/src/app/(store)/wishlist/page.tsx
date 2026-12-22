import { T } from "@/components/I18n";
import type { Metadata } from "next";
import { SavedList } from "@/components/store/SavedList";
export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };
export default function Page() { return <div className="shell pt-12"><h1 className="display-lg mb-10"><T>Wishlist</T></h1><SavedList /></div>; }

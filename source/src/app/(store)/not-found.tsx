import { T } from "@/components/I18n";
import Link from "next/link";
export default function NotFound() { return <div className="shell pt-24 text-center md:pt-36"><h1 className="display-lg"><T>We can’t find that page</T></h1><p className="mx-auto mt-6 max-w-md text-lg text-smoke"><T>{"It may have moved, or the product may have sold out for good."}</T></p><div className="mt-9 flex justify-center gap-3"><Link href="/shop" className="btn btn-ink"><T>Browse the shop</T></Link><Link href="/" className="btn btn-line"><T>Home</T></Link></div></div>; }

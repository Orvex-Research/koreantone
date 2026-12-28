import { T } from "@/components/I18n";
import Image from "next/image";
import Link from "next/link";
import { date } from "@/lib/format";
export function PostCard({ p }: { p: { slug: string; title: string; excerpt: string; cover: string | null; publishedAt: Date | string | null } }) {
  return (
    <Link href={`/journal/${p.slug}`} className="group block">
      {p.cover && <span className="relative block aspect-4/3 overflow-hidden rounded-[24px] bg-ivory"><Image src={p.cover} alt={p.title} fill sizes="(min-width: 768px) 31vw, 94vw" className="object-cover transition duration-[1200ms] ease-silk group-hover:scale-105" /></span>}
      <h3 className={`text-2xl leading-snug tracking-tight ${p.cover ? "mt-5" : "border-t border-line pt-6"}`}><T>{p.title}</T></h3><p className="mt-2 leading-relaxed text-smoke"><T>{p.excerpt}</T></p>{p.publishedAt && <p className="mt-3 text-sm text-smoke">{date(p.publishedAt)}</p>}
    </Link>
  );
}

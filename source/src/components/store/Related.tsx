"use client";
import { useEffect, useState } from "react";
import { T } from "../I18n";
import { getRelated, type ProductCard as Card } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";

export function Related({ id, category, title }: { id: string; category?: string; title: string }) {
  const [items, set] = useState<Card[] | null>(null);
  useEffect(() => { let on = true; getRelated(id, category).then((r) => { if (on) set(r); }, () => { if (on) set([]); }); return () => { on = false; }; }, [id, category]);
  if (items && !items.length) return null;
  return <section className="shell"><h2 className="display-md mb-10"><T>{title}</T></h2><ul className="grid grid-cols-2 gap-x-3.5 gap-y-10 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-7">{items ? items.map((r) => <li key={r.id}><ProductCard p={r} /></li>) : [0, 1, 2, 3].map((i) => <li key={i} aria-hidden><div className="skeleton aspect-4/5" /><div className="skeleton mt-4 h-5 w-2/3" /></li>)}</ul></section>;
}

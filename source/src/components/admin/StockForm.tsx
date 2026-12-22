"use client";
import { useState } from "react";
import { cx } from "@/lib/format";
import { useAct } from "./client";
export function StockForm({ id, quantity, lowStock, children }: { id: string; quantity: number; lowStock: number; children: React.ReactNode }) {
  const [d, setD] = useState(""), [l, setL] = useState(String(lowStock)), a = useAct(), change = parseInt(d || "0", 10) || 0, dirty = change !== 0 || l !== String(lowStock);
  return <tr>{children}<td className={cx("font-semibold tabular-nums", quantity === 0 ? "text-bad" : quantity <= lowStock && "text-warn")}>{quantity}{change !== 0 && <span className="ml-1.5 font-normal text-smoke">to {quantity + change}</span>}</td><td><input type="number" value={d} onChange={(e) => setD(e.target.value)} placeholder="+10 or -2" aria-label="Adjust stock by" className="field w-28 px-3! py-2!" /></td><td><input type="number" min={0} value={l} onChange={(e) => setL(e.target.value)} aria-label="Low-stock level" className="field w-20 px-3! py-2!" /></td><td><button className="btn btn-ink min-h-10 px-5" disabled={!dirty || a.busy || quantity + change < 0} onClick={() => a.run("/api/admin/inventory", "POST", { variantId: id, change, lowStock: Math.max(0, parseInt(l, 10) || 0) }, "Stock updated")}>Save</button></td></tr>;
}

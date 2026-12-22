"use client";
import { T } from "@/components/I18n";
import { useState } from "react";
import { api } from "@/lib/client";
import { Spinner } from "../ui";
export function PayAgain({ number, token, method, failed }: { number: string; token: string; method: string; failed: boolean }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  return (
    <div className="rounded-[24px] bg-blush p-6"><p className="font-serif text-xl tracking-tight">{failed ? <T>{"Your payment didn’t go through"}</T> : <T>{"Your order is waiting for payment"}</T>}</p><p className="mt-1.5 text-smoke"><T>{"We’re holding your items for a short while. If you’ve just paid, this page will update once the provider confirms it."}</T></p>{err && <p role="alert" className="mt-3 text-sm text-bad"><T>{err}</T></p>}
      <div className="mt-5 flex flex-wrap gap-3"><button className="btn btn-ink" disabled={busy} onClick={async () => { setBusy(true); setErr(""); try { location.assign((await api(`/api/orders/${number}/pay`, "POST", { key: token })).redirect); } catch (e) { setErr((e as Error).message); setBusy(false); } }}>{busy && <Spinner />}<T v={{ method }}>{"Pay with {method}"}</T></button><button className="btn btn-line" onClick={() => location.reload()}><T>Check again</T></button></div></div>
  );
}

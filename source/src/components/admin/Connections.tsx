import { useEffect, useState } from "react";
import { server } from "@/lib/sb";
import { METHOD_LABEL } from "@/lib/format";
import { Badge } from "./kit";
import { Spinner } from "../ui";
type Status = { gateways: Record<string, boolean>; sandbox: Record<string, boolean>; mail: boolean; meta: boolean; site: string };
const NEED: Record<string, string> = { SSLCOMMERZ: "SSLCZ_STORE_ID, SSLCZ_STORE_PASSWORD", BKASH: "BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USERNAME, BKASH_PASSWORD", NAGAD: "NAGAD_MERCHANT_ID, NAGAD_PG_PUBLIC_KEY, NAGAD_MERCHANT_PRIVATE_KEY", mail: "RESEND_API_KEY, MAIL_FROM", meta: "META_CAPI_TOKEN" };
/** Asks the server function which keys it holds. The answer is also saved, so the checkout offers only what works. */
export function Connections() {
  const [s, set] = useState<Status | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(true);
  const look = () => { setBusy(true); setErr(""); server<Status>({ do: "status" }).then(set).catch((e) => setErr(e.message)).finally(() => setBusy(false)); };
  useEffect(look, []);
  const rows: [string, string, boolean, boolean?][] = s ? [...Object.entries(s.gateways).map(([k, v]) => [k, METHOD_LABEL[k]!, v, s.sandbox[k]] as [string, string, boolean, boolean]), ["mail", "Emails", s.mail], ["meta", "Facebook Conversions API", s.meta]] : [];
  return <div>{err && <div className="mb-4 rounded-2xl bg-warn-soft p-4 text-sm"><p className="font-semibold">Not connected yet</p><p className="mt-1">Cash on Delivery works without this. For bKash, Nagad, cards, order emails and phone alerts, install the function named “store” in Supabase: step 5 of the guide.</p></div>}{busy && !s && <div className="skeleton h-40" />}
    <ul className="divide-y divide-line">{rows.map(([k, t, ok, test]) => <li key={k} className="py-4 first:pt-0"><p className="flex items-center justify-between gap-3 font-medium">{t}<Badge s={ok ? "PAID" : "PENDING"} label={ok ? "Keys present" : "Keys missing"} /></p><p className="mt-1.5 break-words text-sm text-smoke">{ok ? (test ? "Connected to the test (sandbox) address. No real money moves yet." : k === "mail" || k === "meta" ? "Ready." : "Place a small test order to confirm the keys work.") : <>Add {NEED[k]} under Supabase, Edge Functions, Secrets.</>}</p></li>)}</ul>
    {s && <p className="mt-3 text-sm text-smoke">Customers return to {s.site} after paying. If that is not your address, set SITE_URL.</p>}
    <button type="button" className="btn btn-soft mt-4 min-h-11" disabled={busy} onClick={look}>{busy && <Spinner size={16} />}Check again</button><p className="mt-3 text-sm text-smoke">Secret keys are never shown here.</p></div>;
}

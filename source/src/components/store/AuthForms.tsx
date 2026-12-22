"use client";
import { T } from "@/components/I18n";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, refreshUser, track } from "@/lib/client";
import { date, titleCase } from "@/lib/format";
import { FormError, Labelled, Submit, TextField, useForm } from "../ui";

const safe = (n?: string) => (n && /^\/(?![/\\])/.test(n) ? n : "/account");
export function LoginForm({ next }: { next?: string }) {
  const r = useRouter(), f = useForm(async (d) => { await api("/api/auth/login", "POST", d); await refreshUser(); r.push(safe(next)); r.refresh(); });
  return <form {...f.form} className="space-y-4"><TextField label="Email" name="email" type="email" autoComplete="email" required error={f.fields.email} /><TextField label="Password" name="password" type="password" autoComplete="current-password" required error={f.fields.password} /><FormError>{f.error}</FormError><Submit busy={f.busy} className="w-full"><T>Sign in</T></Submit><p className="flex justify-between pt-2 text-sm"><Link href="/forgot" className="link"><T>{"Forgot your password?"}</T></Link><Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link font-semibold"><T>Create an account</T></Link></p></form>;
}
export function RegisterForm({ next }: { next?: string }) {
  const r = useRouter(), f = useForm(async (d) => { await api("/api/auth/register", "POST", d); track("CompleteRegistration"); await refreshUser(); r.push(safe(next)); r.refresh(); });
  return <form {...f.form} className="space-y-4"><TextField label="Full name" name="name" autoComplete="name" required error={f.fields.name} /><TextField label="Email" name="email" type="email" autoComplete="email" required error={f.fields.email} /><TextField label="Phone number" name="phone" type="tel" autoComplete="tel" error={f.fields.phone} /><TextField label="Password" name="password" type="password" autoComplete="new-password" required help="At least 10 characters" error={f.fields.password} /><FormError>{f.error}</FormError><Submit busy={f.busy} className="w-full"><T>Create account</T></Submit><p className="pt-2 text-sm"><T>{"Already have one?"}</T> <Link href="/login" className="link font-semibold"><T>Sign in</T></Link></p></form>;
}
export function ForgotForm() {
  const [done, setDone] = useState(false), f = useForm(async (d) => { await api("/api/auth/forgot", "POST", d); setDone(true); });
  if (done) return <p role="status" className="text-lg leading-relaxed"><T>{"If that email has an account, a reset link is on its way. It works for one hour."}</T></p>;
  return <form {...f.form} className="space-y-4"><TextField label="Email" name="email" type="email" autoComplete="email" required error={f.fields.email} /><FormError>{f.error}</FormError><Submit busy={f.busy} className="w-full"><T>Send reset link</T></Submit></form>;
}
export function ResetForm({ token }: { token: string }) {
  const [done, setDone] = useState(false), f = useForm(async (d) => { await api("/api/auth/reset", "POST", { ...d, token }); setDone(true); });
  if (done) return <div role="status"><p className="text-lg"><T>{"Your password has been changed."}</T></p><Link href="/login" className="btn btn-ink mt-6"><T>Sign in</T></Link></div>;
  return <form {...f.form} className="space-y-4"><TextField label="New password" name="password" type="password" autoComplete="new-password" required help="At least 10 characters" error={f.fields.password} /><FormError>{f.error}</FormError><Submit busy={f.busy} className="w-full"><T>Save password</T></Submit></form>;
}
type Found = { number: string; status: string; createdAt: string; courier: string | null; trackingNumber: string | null; trackingUrl: string | null; items: number };
const STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];
export function TrackForm({ byPhone, number = "" }: { byPhone: boolean; number?: string }) {
  const r = useRouter(), [found, setFound] = useState<Found[] | null>(null), [no, setNo] = useState(number), f = useForm(async (d) => {
    setFound(null);
    const x = await api<{ redirect?: string; orders?: Found[] }>("/api/orders/track", "POST", d);
    if (x.orders) return setFound(x.orders);
    r.push(x.redirect!);
  });
  return (
    <>
      <form {...f.form} className="space-y-4"><TextField label="Phone number used for the order" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" required error={f.fields.phone} /><TextField label="Order number" name="number" placeholder="KT2612-123456" required={!byPhone} value={no} onChange={(e) => setNo(e.target.value)} error={f.fields.number} /><FormError>{f.error}</FormError><Submit busy={f.busy} className="w-full"><T>Find order</T></Submit></form>
      {found && <section aria-live="polite" className="page-in mt-10"><h2 className="mb-4 text-2xl tracking-tight"><T>Your orders</T></h2><ul className="space-y-3">{found.map((o) => { const at = STEPS.indexOf(o.status), link = o.trackingUrl && /^https:\/\//.test(o.trackingUrl); return (
        <li key={o.number} className="rounded-[24px] bg-ivory p-5"><div className="flex flex-wrap items-baseline justify-between gap-x-4"><strong className="font-semibold">{o.number}</strong><span className="text-sm text-smoke">{date(o.createdAt)}, <T>{`${o.items} ${o.items === 1 ? "item" : "items"}`}</T></span></div>
          <p className={`mt-2 font-serif text-xl ${at < 0 ? "text-bad" : ""}`}><T>{o.status === "PENDING" ? "Placed" : titleCase(o.status)}</T></p>
          {at >= 0 && <div aria-hidden className="mt-3 grid grid-cols-5 gap-1.5">{STEPS.map((s, i) => <span key={s} className={`h-1 rounded-full ${i <= at ? "bg-clay" : "bg-line"}`} />)}</div>}
          {o.trackingNumber && <p className="mt-4 text-sm"><T v={{ courier: o.courier ?? "" }}>{"{courier}, tracking number"}</T> <strong>{o.trackingNumber}</strong>{link && <a className="btn btn-ink mt-3 flex min-h-11 w-full" href={o.trackingUrl!} target="_blank" rel="noopener noreferrer"><T>Follow parcel</T></a>}</p>}
        </li>); })}</ul><p className="mt-4 text-sm text-smoke"><T>Type this order’s number above to open its full details.</T></p></section>}
    </>
  );
}
export function ContactForm() {
  const [done, setDone] = useState(false), f = useForm(async (d) => { await api("/api/contact", "POST", d); track("Contact"); setDone(true); });
  if (done) return <p role="status" className="rounded-[24px] bg-ivory p-8 text-lg"><T>{"Thank you. We’ve received your message and will reply by email."}</T></p>;
  return <form {...f.form} className="grid gap-4 sm:grid-cols-2"><TextField label="Name" name="name" autoComplete="name" required error={f.fields.name} /><TextField label="Email" name="email" type="email" autoComplete="email" required error={f.fields.email} /><TextField label="Subject" name="subject" required error={f.fields.subject} className="sm:col-span-2" /><Labelled label="Message" required error={f.fields.body} className="sm:col-span-2">{(a) => <textarea {...a} name="body" rows={7} className="field" />}</Labelled><div className="space-y-4 sm:col-span-2"><FormError>{f.error}</FormError><Submit busy={f.busy}><T>Send message</T></Submit></div></form>;
}

"use client";
import { T, useT } from "@/components/I18n";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { Address, Review } from "@prisma/client";
import { DISTRICTS } from "@/lib/districts";
import { api, useShop, useUi } from "@/lib/client";
import { cx, date, titleCase } from "@/lib/format";
import { CloseButton, Dialog, Empty, FormError, Labelled, Stars, Submit, TextField, useForm } from "../ui";
import { RatingInput } from "./ProductParts";

export function AccountNav() {
  const t = useT();
  const path = usePathname(), r = useRouter();
  const tabs = [["Orders", "/account"], ["Addresses", "/account/addresses"], ["Reviews", "/account/reviews"], ["Wishlist", "/wishlist"], ["Profile", "/account/profile"]];
  return (
    <nav aria-label={t("Account")} className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
      {tabs.map(([t, h]) => { const on = h === "/account" ? path === h || path.startsWith("/account/orders") : path === h; return <Link key={h} href={h!} aria-current={on ? "page" : undefined} className={cx("btn min-h-11 shrink-0 px-5", on ? "btn-ink" : "btn-soft")}><T>{t}</T></Link>; })}
      <button className="btn min-h-11 shrink-0 px-5" onClick={async () => { await api("/api/auth/logout", "POST").catch(() => {}); useShop.getState().setWish([]); useUi.getState().set({ user: null }); r.push("/"); r.refresh(); }}><T>Sign out</T></button>
    </nav>
  );
}
export function Addresses({ items }: { items: Address[] }) {
  const t = useT(), [edit, setEdit] = useState<Address | "new" | null>(null), r = useRouter(), say = useUi((s) => s.say), a = edit === "new" ? null : edit;
  const f = useForm(async (d) => { await api(a ? `/api/account/addresses/${a.id}` : "/api/account/addresses", a ? "PATCH" : "POST", { ...d, isDefault: d.isDefault === "on" }); setEdit(null); say("Address saved"); r.refresh(); });
  return (
    <>
      {items.length ? <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{items.map((x) => <li key={x.id} className="flex flex-col rounded-[24px] bg-ivory p-6"><p className="font-serif text-xl">{x.label}{x.isDefault && <span className="ml-2 align-middle font-sans text-sm text-clay-deep"><T>Default</T></span>}</p><p className="mt-2 leading-relaxed text-smoke">{x.name}<br />{x.line1}<br />{x.city}, {x.district}<br />{x.phone}</p><div className="mt-5 flex gap-2"><button className="btn btn-line min-h-10 px-5" onClick={() => setEdit(x)}><T>Edit</T></button><button className="btn min-h-10 px-4" onClick={async () => { if (!confirm(t(`Delete the address “${x.label}”?`))) return; try { await api(`/api/account/addresses/${x.id}`, "DELETE"); r.refresh(); } catch (e) { say((e as Error).message, true); } }}><T>Delete</T></button></div></li>)}</ul> : <Empty title="No saved addresses" body="Save one to fill in checkout for you." />}
      <button className="btn btn-ink mt-6" onClick={() => setEdit("new")}><T>Add address</T></button>
      <Dialog open={!!edit} onClose={() => setEdit(null)} title="Address" className="max-w-xl!">
        <form {...f.form} key={a?.id ?? "new"} className="space-y-4 p-6 sm:p-9"><div className="flex items-center justify-between"><h2 className="text-2xl tracking-tight">{a ? <T>{"Edit address"}</T> : <T>{"New address"}</T>}</h2><CloseButton onClick={() => setEdit(null)} /></div>
          <TextField label="Label" name="label" required defaultValue={a?.label ?? "Home"} error={f.fields.label} /><div className="grid gap-4 sm:grid-cols-2"><TextField label="Full name" name="name" required autoComplete="name" defaultValue={a?.name} error={f.fields.name} /><TextField label="Phone number" name="phone" type="tel" required autoComplete="tel" defaultValue={a?.phone} error={f.fields.phone} /></div><TextField label="Address" name="line1" required defaultValue={a?.line1} error={f.fields.line1} />
          <div className="grid gap-4 sm:grid-cols-2"><Labelled label="District" required error={f.fields.district}>{(p) => <select {...p} name="district" defaultValue={a?.district ?? ""} className="field"><option value=""><T>Choose a district</T></option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>}</Labelled><TextField label="City or thana" name="city" required defaultValue={a?.city} error={f.fields.city} /></div>
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="isDefault" defaultChecked={a?.isDefault} className="size-4.5 accent-ink" /><T>Use by default</T></label><FormError>{f.error}</FormError><Submit busy={f.busy}><T>Save address</T></Submit></form>
      </Dialog>
    </>
  );
}
type MyReview = Review & { product: { name: string; slug: string } };
export function MyReviews({ items }: { items: MyReview[] }) {
  const t = useT(), [e, setE] = useState<MyReview | null>(null), [rating, setRating] = useState(5), r = useRouter(), say = useUi((s) => s.say);
  const f = useForm(async (d) => { await api(`/api/reviews/${e!.id}`, "PATCH", { ...d, rating }); setE(null); say("Review updated. We’ll read it before it appears."); r.refresh(); });
  if (!items.length) return <Empty title="You haven’t written a review" body="Open any product you’ve tried and tell others how it felt." />;
  return (
    <>
      <ul className="divide-y divide-line">{items.map((x) => <li key={x.id} className="py-6 first:pt-0"><div className="flex flex-wrap items-center gap-3"><Link href={`/product/${x.product.slug}`} className="font-serif text-xl">{x.product.name}</Link><Stars value={x.rating} /><span className="rounded-full bg-ivory px-3 py-0.5 text-sm">{x.status === "PENDING" ? <T>{"Waiting for approval"}</T> : <T>{titleCase(x.status)}</T>}</span></div>{x.title && <p className="mt-2 font-medium">{x.title}</p>}<p className="mt-1 max-w-2xl text-smoke">{x.body}</p><p className="mt-2 flex items-center gap-2 text-sm text-smoke">{date(x.createdAt)}<button className="min-h-10 px-2 font-semibold text-ink" onClick={() => { setRating(x.rating); setE(x); }}><T>Edit</T></button><button className="min-h-10 px-2 font-semibold text-ink" onClick={async () => { if (!confirm(t("Delete this review?"))) return; try { await api(`/api/reviews/${x.id}`, "DELETE"); r.refresh(); } catch (z) { say((z as Error).message, true); } }}><T>Delete</T></button></p></li>)}</ul>
      <Dialog open={!!e} onClose={() => setE(null)} title="Edit review" className="max-w-xl!"><form {...f.form} className="space-y-4 p-6 sm:p-9"><div className="flex items-center justify-between"><h2 className="text-2xl tracking-tight"><T>Edit review</T></h2><CloseButton onClick={() => setE(null)} /></div><RatingInput value={rating} onChange={setRating} /><TextField label="Title" name="title" defaultValue={e?.title} error={f.fields.title} /><Labelled label="Your review" required error={f.fields.body}>{(p) => <textarea {...p} name="body" rows={5} defaultValue={e?.body} className="field" />}</Labelled><FormError>{f.error}</FormError><Submit busy={f.busy}><T>Save review</T></Submit></form></Dialog>
    </>
  );
}
export function Profile({ name, phone, email }: { name: string; phone: string; email: string }) {
  const say = useUi((s) => s.say), r = useRouter();
  const a = useForm(async (d) => { await api("/api/account/profile", "PATCH", d); say("Profile saved"); r.refresh(); }), b = useForm(async (d, el) => { await api("/api/account/profile", "PUT", d); el.reset(); say("Password changed. Other devices were signed out."); });
  return (
    <div className="grid gap-14 md:grid-cols-2 md:gap-20">
      <form {...a.form} className="space-y-4"><h2 className="text-2xl tracking-tight"><T>Your details</T></h2><TextField label="Full name" name="name" required defaultValue={name} autoComplete="name" error={a.fields.name} /><TextField label="Phone number" name="phone" type="tel" defaultValue={phone} autoComplete="tel" error={a.fields.phone} /><p className="text-sm text-smoke"><T v={{ email }}>{"Signed in as {email}"}</T></p><FormError>{a.error}</FormError><Submit busy={a.busy}><T>Save details</T></Submit></form>
      <form {...b.form} className="space-y-4"><h2 className="text-2xl tracking-tight"><T>Password</T></h2><TextField label="Current password" name="current" type="password" required autoComplete="current-password" error={b.fields.current} /><TextField label="New password" name="password" type="password" required autoComplete="new-password" help="At least 10 characters" error={b.fields.password} /><FormError>{b.error}</FormError><Submit busy={b.busy}><T>Change password</T></Submit></form>
    </div>
  );
}

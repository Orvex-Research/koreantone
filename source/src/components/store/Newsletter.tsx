"use client";
import { T, useT } from "@/components/I18n";
import { useState } from "react";
import { api, track } from "@/lib/client";
import { cx } from "@/lib/format";
import { Spinner, useForm } from "../ui";
export function Newsletter({ dark, button = "Join" }: { dark?: boolean; button?: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  const f = useForm(async (d) => { await api("/api/newsletter", "POST", d); track("Lead"); setDone(true); });
  if (done) return <p role="status" className="mt-7 text-lg"><T>{"Thank you. You’re on the list."}</T></p>;
  return (
    <form {...f.form} className="mt-7 max-w-md">
      <div className={cx("flex rounded-full border p-1.5 focus-within:border-clay", dark ? "border-white/25" : "border-ink/25 bg-white/60")}>
        <input name="email" type="email" autoComplete="email" required aria-label={t("Email address")} aria-invalid={!!f.error} placeholder={t("you@email.com")} className="min-w-0 flex-1 bg-transparent px-4 outline-none placeholder:opacity-60" />
        <button className={cx("btn min-h-11", dark ? "bg-white text-ink hover:bg-blush" : "btn-ink")} disabled={f.busy}>{f.busy && <Spinner />}<T>{button || "Join"}</T></button>
      </div>
      {f.error && <p role="alert" className={cx("mt-2 text-sm", dark ? "text-petal" : "text-bad")}><T>{f.fields.email ?? f.error}</T></p>}
    </form>
  );
}

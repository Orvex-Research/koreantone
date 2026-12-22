"use client";
import { api, useUi } from "@/lib/client";
import { FormError, Submit, TextField, useForm } from "../ui";
export function AdminPassword() { const f = useForm(async (d, el) => { await api("/api/admin/auth", "PUT", d); el.reset(); useUi.getState().say("Password changed. Other sessions were signed out."); }); return <form {...f.form} className="space-y-4"><TextField label="Current password" name="current" type="password" autoComplete="current-password" required error={f.fields.current} /><TextField label="New password" name="password" type="password" autoComplete="new-password" required help="At least 10 characters" error={f.fields.password} /><FormError>{f.error}</FormError><Submit busy={f.busy}>Change password</Submit></form>; }

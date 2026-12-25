"use client";
import { useState } from "react";
import { forget } from "@/lib/auth";
import { api } from "@/lib/client";
import { toHref } from "@/web/url";
import { navigate } from "../../web/router";
import { FormError, Submit, TextField, useForm } from "../ui";
export function AdminLogin({ token }: { token?: string }) {
  const [view, setView] = useState<"in" | "ask" | "sent" | "new" | "done">(token ? "new" : "in");
  const f = useForm(async (d) => {
    if (view === "ask") { await api("/api/admin/reset", "POST", d); setView("sent"); }
    else if (view === "new") { await api("/api/admin/reset", "PUT", { ...d, token }); history.replaceState(null, "", toHref("/admin/login")); setView("done"); }
    else { await api("/api/admin/auth", "POST", d); forget(); navigate("/admin", { replace: true }); await new Promise((r) => setTimeout(r, 15_000)); /* the button keeps turning until the dashboard is there */ }
  });
  const back = <button type="button" className="link mt-5 text-sm" onClick={() => { f.setError(""); setView("in"); }}>Back to sign in</button>;
  const title = <h1 className="mb-7 mt-8 text-3xl font-light tracking-tight">{{ in: "Admin sign in", ask: "Forgot your password?", sent: "Check your email", new: "Choose a new password", done: "Password changed" }[view]}</h1>;
  if (view === "sent") return <>{title}<p role="status" className="leading-relaxed">If that address belongs to an admin, a reset link is on its way. It works for one hour.</p>{back}</>;
  if (view === "done") return <>{title}<p role="status">Every device was signed out. Sign in with the new password.</p>{back}</>;
  return <>{title}<form {...f.form} key={view} className="page-in space-y-4">
    {view !== "new" && <TextField label="Email" name="email" type="email" autoComplete="username" required error={f.fields.email} />}
    {view !== "ask" && <TextField label={view === "new" ? "New password" : "Password"} name="password" type="password" autoComplete={view === "new" ? "new-password" : "current-password"} required help={view === "new" ? "At least 10 characters" : undefined} error={f.fields.password} />}
    <FormError>{f.error}</FormError><Submit busy={f.busy} className="w-full">{{ in: "Sign in", ask: "Send reset link", new: "Save password" }[view]}</Submit></form>
    {view === "in" ? <button type="button" className="link mt-5 text-sm" onClick={() => { f.setError(""); setView("ask"); }}>Forgot your password?</button> : back}</>;
}

import { redirect } from "next/navigation";
import type { Permission } from "./permissions";
import { rpc, sb } from "./sb";
export type User = { id: string; name: string; email: string; phone: string | null };
export type Admin = { id: string; name: string; email: string; role: string; permissions: Permission[] };
type Hello = { user: User | null; wishlist: string[]; blocked?: boolean };
let me: Promise<Hello> | null = null, staff: Promise<Admin | null> | null = null;
export const forget = () => { me = null; staff = null; };
const signed = async () => !!(await sb.auth.getSession()).data.session;
export const hello = (again = false) => { if (again) me = null; return me ??= signed().then((s) => (s ? rpc<Hello>("kt_hello", { d: {} }) : { user: null, wishlist: [] })).catch((e) => { me = null; if (e.status === 401) return { user: null, wishlist: [] }; throw e; }); };
export const getUser = async () => (await hello()).user;
export const getAdmin = () => (staff ??= signed().then((s) => (s ? rpc<Admin | null>("kt_admin") : null)).catch((e) => { staff = null; if (e.status === 401) return null; throw e; }));
export async function requireUser(next = "/account"): Promise<User> { return (await getUser()) ?? redirect(`/login?next=${encodeURIComponent(next)}`); }
/** Decides which page to show. The database checks every read and every change again. */
export async function requireAdmin(permission?: Permission): Promise<Admin> { const a = await getAdmin(); if (!a) return redirect("/admin/login"); if (permission && !a.permissions.includes(permission)) redirect("/admin/no-access"); return a; }

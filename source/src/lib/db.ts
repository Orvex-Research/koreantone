import raw from "./tables.json";
import { fail, sb } from "./sb";
/** Lets pages ask for rows the way they always did, and turns each question into one Supabase request. What anyone may see is decided by the database, not here. */
type Model = { t: string; r: Record<string, [string, string]>; d: string[] };
const M = raw as unknown as Record<string, Model>;
type Any = any;
const q = (v: unknown) => (v instanceof Date ? v.toISOString() : typeof v === "string" ? `"${v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"` : String(v));
const like = (s: string) => `*${s.replace(/[\\%_*]/g, "\\$&").replace(/\\\*/g, "_")}*`;
/** Quotes are only needed inside lists and "or" groups. */
const bare = (r: string) => r.replace(/^(eq|neq|gt|gte|lt|lte|like|ilike)\.(")((?:[^"\\]|\\.)*)"$/s, (_: string, op: string, _q: string, v: string) => `${op}.${v.replace(/\\(["\\])/g, "$1")}`);
/** One condition as PostgREST writes it: column.operator.value */
function parts(where: Any, model: Model): string[] {
  return Object.entries(where ?? {}).flatMap(([k, v]: [string, Any]): string[] => {
    if (v === undefined) return [];
    if (k === "OR") return [`or(${v.map((x: Any) => { const p = parts(x, model); return p.length > 1 ? `and(${p.join(",")})` : p[0]; }).filter(Boolean).join(",")})`];
    if (k === "AND") return v.flatMap((x: Any) => parts(x, model));
    if (v === null) return [`${k}.is.null`]; if (typeof v === "boolean") return [`${k}.is.${v}`];
    if (typeof v !== "object" || v instanceof Date) return [`${k}.eq.${q(v)}`];
    return Object.entries(v).flatMap(([o, x]: [string, Any]) => o === "mode" || x === undefined ? [] : o === "contains" ? [`${k}.ilike.${q(like(x))}`] : o === "startsWith" ? [`${k}.like.${q(`${x}*`)}`] : o === "in" ? [`${k}.in.(${x.map(q).join(",")})`] : o === "notIn" ? (x.length ? [`${k}.not.in.(${x.map(q).join(",")})`] : []) : o === "not" ? (x === null ? [`${k}.not.is.null`] : [`${k}.neq.${q(x)}`]) : [`${k}.${o}.${q(x)}`]);
  });
}
const columns = (o: Any, m: Model): string => {
  const inc = { ...o.include, ...o.select }, own = o.select ? Object.keys(o.select).filter((k) => !m.r[k] && k !== "_count") : ["*"], count = inc._count?.select ?? {};
  return [...own, ...Object.entries(inc).filter(([k, v]) => v && m.r[k]).map(([k, v]) => { const [t, h] = m.r[k]!; return `${k}:${M[t]!.t}!${h}(${columns(v === true ? {} : v, M[t]!)})`; }), ...Object.keys(count).map((k) => { const [t, h] = m.r[k]!; return `_n_${k}:${M[t]!.t}!${h}(count)`; })].join(",");
};
const linked = (v: Any) => v?.some ?? v?.is ?? v;
/** Conditions on something linked ("in this category", "with this SKU") are not columns. On their own they become a join. Inside "or" the matching rows are looked up first. */
async function links(where: Any, m: Model): Promise<{ where: Any; select: string; filters: [string, string][] }> {
  const own: Any = {}, filters: [string, string][] = []; let select = "";
  const join = (k: string, v: Any) => { const [t, h] = m.r[k]!, a = `_f_${k}`; return { select: `,${a}:${M[t]!.t}!${h}!inner(${t === "Setting" ? "key" : "id"})`, filters: parts(linked(v), M[t]!).map((c): [string, string] => { const [, f, r] = /^(\w+)\.(.*)$/s.exec(c)!; return [`${a}.${f}`, bare(r!)]; }) }; };
  for (const [k, v] of Object.entries(where ?? {}) as [string, Any][]) {
    if (k === "OR") own.OR = await Promise.all(v.map(async (x: Any) => { const out: Any = {}; for (const [c, y] of Object.entries(x)) { if (!m.r[c]) { out[c] = y; continue; } const j = join(c, y), b: Any = sb.from(m.t).select(`id${j.select}`).limit(300); for (const [f, r] of j.filters) b.url.searchParams.append(f, r); const { data, error, status } = await b; if (error) fail(error, status); out.id = { in: data.length ? data.map((r: Any) => r.id) : ["-"] }; } return out; }));
    else if (m.r[k] && v !== undefined) { const j = join(k, v); select += j.select; filters.push(...j.filters); }
    else own[k] = v;
  }
  return { where: own, select, filters };
}
const list = (o: Any) => (o ? (Array.isArray(o) ? o : [o]) : []).flatMap((x: Any) => Object.entries(x)) as [string, "asc" | "desc"][];
function nested(b: Any, o: Any, m: Model, at = "") {
  for (const [k, v] of Object.entries({ ...o.include, ...o.select }) as [string, Any][]) {
    if (!m.r[k] || !v || v === true) continue;
    const p = at ? `${at}.${k}` : k, t = M[m.r[k]![0]]!;
    for (const c of parts(v.where, t)) { const [, f, r] = /^(\w+)\.(.*)$/s.exec(c)!; b.url.searchParams.append(`${p}.${f}`, bare(r!)); }
    const ord = list(v.orderBy); if (ord.length) b.url.searchParams.set(`${p}.order`, ord.map(([c, d]) => `${c}.${d}`).join(",")); if (v.take) b.url.searchParams.set(`${p}.limit`, String(v.take));
    nested(b, v, t, p);
  }
}
const revive = (row: Any, m: Model): Any => {
  if (!row) return row;
  for (const k of m.d) if (typeof row[k] === "string") row[k] = new Date(row[k]);
  for (const k of Object.keys(row)) { if (k.startsWith("_f_")) delete row[k]; else if (k.startsWith("_n_")) { (row._count ??= {})[k.slice(3)] = row[k][0]?.count ?? 0; delete row[k]; } else if (m.r[k] && row[k]) { const t = M[m.r[k]![0]]!; row[k] = Array.isArray(row[k]) ? row[k].map((x: Any) => revive(x, t)) : revive(row[k], t); } }
  return row;
};
const filter = (b: Any, l: Awaited<ReturnType<typeof links>>, m: Model) => { for (const [f, r] of l.filters) b.url.searchParams.append(f, r); for (const c of parts(l.where, m)) { if (c.startsWith("or(")) b.url.searchParams.append("or", c.slice(2)); else { const [, f, r] = /^(\w+)\.(.*)$/s.exec(c)!; b.url.searchParams.append(f!, bare(r!)); } } return b; };
const table = (name: string) => {
  const m = M[name]!;
  const findMany = async (o: Any = {}): Promise<Any[]> => {
    if (o.where && Object.values(o.where).some((v: Any) => v && typeof v === "object" && Array.isArray(v.in) && !v.in.length)) return [];
    const l = await links(o.where, m), b: Any = filter(sb.from(m.t).select(columns(o, m) + l.select), l, m); nested(b, o, m);
    for (const [c, d] of list(o.orderBy)) b.order(c, { ascending: d === "asc" });
    if (o.take != null || o.skip) b.range(o.skip ?? 0, (o.skip ?? 0) + (o.take ?? 1000) - 1);
    const { data, error, status } = await b; if (error) { if (status === 416) return []; fail(error, status); }
    if (o.take == null && !o.skip && data.length === 1000) { for (let at = 1000; ; at += 1000) { const more = await findMany({ ...o, skip: at, take: 1000 }); data.push(...more); if (more.length < 1000) break; } }
    return data.map((r: Any) => revive(r, m));
  };
  const first = async (o: Any) => (await findMany({ ...o, take: 1 }))[0] ?? null;
  const done = ({ error, status }: Any) => { if (error) fail(error, status); };
  return {
    findMany, findFirst: first, findUnique: first,
    count: async (o: Any = {}): Promise<number> => { const l = await links(o.where, m), { count, error, status } = await filter(sb.from(m.t).select(`*${l.select}`, { count: "exact", head: true }), l, m); if (error || count == null) fail(error ?? {}, status); return count; },
    create: async ({ data }: Any): Promise<Any> => { const r = await sb.from(m.t).insert(data).select().single(); done(r); return r.data; },
    update: async ({ where, data }: Any): Promise<Any> => { const r = await sb.from(m.t).update(data).eq("id", where.id).select().single(); done(r); return r.data; },
    delete: async ({ where }: Any): Promise<Any> => { const r = await sb.from(m.t).delete().eq("id", where.id).select().single(); done(r); return r.data; },
  };
};
export const db = new Proxy({} as Record<string, ReturnType<typeof table>>, { get: (o, k: string) => (o[k] ??= table(k[0]!.toUpperCase() + k.slice(1))) });

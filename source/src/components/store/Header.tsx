"use client";
import { T, useT } from "@/components/I18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import { useShop, useUi } from "@/lib/client";
import { cx } from "@/lib/format";
import type { Link as L } from "@/lib/content";
import { NewsBell } from "./NewsCenter";
import { Logo, useBrand } from "../Brand";
import type { Lang } from "@/lib/lang";
import { LangSelect, ThemeToggle } from "./Prefs";
import { CloseButton, Dialog } from "../ui";


export function Header({ announcement, menu: nav, categories, langs, themes }: { langs: Lang[]; themes: boolean; announcement: string; menu: L[]; categories: { name: string; slug: string }[] }) {
  const t = useT();
  const path = usePathname(), brand = useBrand(), { menu, set, user } = useUi();
  const [solid, setSolid] = useState(false), [away, setAway] = useState(false);
  const count = useShop((s) => s.lines.reduce((n, l) => n + l.quantity, 0)), wish = useShop((s) => s.wish.length);
  useEffect(() => {
    let last = scrollY;
    const f = () => { setSolid(scrollY > 40); if (Math.abs(scrollY - last) > 6) { setAway(scrollY > last && scrollY > 500); last = scrollY; } };
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => set({ menu: false }), [path, set]);
  const home = path === "/", icon = "relative grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/6";
  const Badge = ({ n }: { n: number }) => (n ? <span className="absolute right-0.5 top-0.5 grid min-w-[1.1rem] place-items-center rounded-full bg-ink px-1 text-[0.66rem] font-bold leading-[1.1rem] text-white">{n}</span> : null);
  return (
    <>
      <a href="#main" className="sr-only z-[70] rounded-full bg-ink px-5 py-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"><T>Skip to content</T></a>
      <header className={cx("no-print inset-x-0 top-0 z-40 transition duration-500 ease-silk", home ? "fixed" : "sticky", away && "-translate-y-full focus-within:translate-y-0", solid ? "bg-white/80 shadow-[0_1px_0_rgb(25_25_25/0.06)] backdrop-blur-xl" : home ? "bg-transparent" : "bg-white")}>
        {announcement && <p className={cx("lacquer overflow-hidden px-4 text-center text-[0.8rem] text-white transition-all duration-500", solid ? "max-h-0 py-0" : "max-h-16 py-2")}><T>{announcement}</T></p>}
        <div className={cx("shell flex items-center justify-between transition-all duration-500", solid ? "h-15" : "h-18")}>
          <button className={cx(icon, "-ml-2.5 lg:hidden")} aria-label={t("Open menu")} aria-expanded={menu} onClick={() => set({ menu: true })}><Menu size={21} /></button>
          <Link href="/" aria-label={`${brand.name}, home`} className="min-h-6 lg:flex-1">{brand.headerOn !== false && <Logo max={170} />}</Link>
          <nav aria-label={t("Main")} className="hidden gap-5 lg:flex 2xl:gap-7">
            {nav.map(({ label: t, href: h }, i) => { const on = h === "/" ? path === "/" : path.startsWith(h); return <Link key={i} href={h} aria-current={on ? "page" : undefined} className={cx("relative py-2 text-[0.92rem] after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-500 after:ease-silk hover:after:scale-x-100", on && "after:scale-x-100")}><T>{t}</T></Link>; })}
          </nav>
          <div className="-mr-2.5 flex justify-end lg:flex-1">
            <LangSelect langs={langs} className="mr-1.5 hidden rounded-full px-2.5 transition-colors hover:bg-ink/6 sm:inline-flex lg:hidden xl:inline-flex" />{themes && <ThemeToggle className={cx(icon, "hidden sm:grid")} />}
            <button className={icon} aria-label={t("Search")} onClick={() => set({ search: true })}><Search size={20} /></button>
            <NewsBell className={icon} />
            <Link className={cx(icon, "hidden sm:grid")} aria-label={`Wishlist, ${wish} saved`} href="/wishlist"><Heart size={20} /><Badge n={wish} /></Link>
            <Link className={cx(icon, "hidden sm:grid")} aria-label={user ? t("Your account") : t("Sign in")} href={user ? "/account" : "/login"}><User size={20} /></Link>
            <button className={icon} aria-label={`Shopping bag, ${count} items`} onClick={() => set({ bag: true })}><ShoppingBag size={20} /><Badge n={count} /></button>
          </div>
        </div>
      </header>
      <Dialog open={menu} onClose={() => set({ menu: false })} title="Menu" side="left">
        <div className="flex min-h-full flex-col bg-blush px-6 pb-10 pt-5">
          <div className="flex items-center justify-between"><Logo /><CloseButton onClick={() => set({ menu: false })} /></div>
          <nav aria-label={t("Mobile")} className="mt-8 grid">{nav.map(({ label: t, href: h }, i) => <Link key={i} href={h} className="rise py-1.5 font-serif text-[2.15rem] font-light leading-tight tracking-[-0.035em]" style={{ animationDelay: `${i * 45}ms` }}><T>{t}</T></Link>)}</nav>
          <div className="mt-8 flex flex-wrap gap-2">{categories.map((c) => <Link key={c.slug} href={`/category/${c.slug}`} className="rounded-full bg-white/70 px-4 py-2.5 text-sm"><T>{c.name}</T></Link>)}</div>
          <div className="mt-8 flex items-center gap-2"><LangSelect langs={langs} className="rounded-full bg-white/70 px-4" />{themes && <ThemeToggle className="grid size-11 place-items-center rounded-full bg-white/70" />}</div>
          <div className="mt-auto grid grid-cols-3 gap-2 pt-10 text-center text-sm font-semibold">
            <Link href={user ? "/account" : "/login"} className="rounded-2xl bg-white/70 py-3.5">{user ? <T>{"Account"}</T> : <T>{"Sign in"}</T>}</Link><Link href="/wishlist" className="rounded-2xl bg-white/70 py-3.5"><T>Wishlist</T></Link><Link href="/track" className="rounded-2xl bg-white/70 py-3.5"><T>Track order</T></Link>
          </div>
        </div>
      </Dialog>
    </>
  );
}

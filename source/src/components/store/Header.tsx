"use client";
import { T, useT } from "@/components/I18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Heart, Menu, Package, Search, ShoppingBag, User } from "lucide-react";
import { useShop, useUi } from "@/lib/client";
import { cx } from "@/lib/format";
import type { Link as L } from "@/lib/content";
import { NewsBell } from "./NewsCenter";
import { Logo, useBrand } from "../Brand";
import type { Lang } from "@/lib/lang";
import { LangSelect, ThemeToggle } from "./Prefs";
import { CloseButton, Dialog } from "../ui";


export function Header({ announcement, menu: nav, langs, themes }: { langs: Lang[]; themes: boolean; announcement: string; menu: L[] }) {
  const t = useT();
  const path = usePathname(), brand = useBrand(), menu = useUi((s) => s.menu), set = useUi((s) => s.set), user = useUi((s) => s.user);
  const [solid, setSolid] = useState(false), [away, setAway] = useState(false);
  const count = useShop((s) => s.lines.reduce((n, l) => n + l.quantity, 0)), wish = useShop((s) => s.wish.length);
  useEffect(() => {
    let last = scrollY, edge = 40, at = 0;
    // Over the opening scene the bar stays clear, a white band would cut the picture.
    const f = () => { const t = performance.now(); if (t - at > 700) { at = t; edge = Math.max(40, (() => { const e = document.querySelector<HTMLElement>("[data-home] section"); /* The film stands still until its end. From there its words move up, and must not run through a clear bar. */ return (e?.offsetHeight ?? 0) - (e?.matches("[data-film-box]") ? (e.firstElementChild as HTMLElement).offsetHeight - 8 : 90); })()); } setSolid(scrollY > edge); if (Math.abs(scrollY - last) > 6) { const off = scrollY > last && scrollY > 500; setAway(off); last = scrollY;
      // A closed search or bag gives the focus back to its button up here. That alone must not hold the bar on the screen.
      const on = document.activeElement; if (off && on instanceof HTMLElement && on.closest("header.no-print")) on.blur(); } };
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => { const f = () => set({ menu: false }); f(); addEventListener("kt:leave", f); return () => removeEventListener("kt:leave", f); }, [path, set]);
  // The phone menu has no place on a wide screen: a turned tablet, or a window made larger, closes it.
  useEffect(() => { const m = matchMedia("(min-width: 1024px)"), f = () => { if (m.matches) set({ menu: false }); }; m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [set]);
  const home = path === "/", icon = "relative grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/6";
  const Badge = ({ n }: { n: number }) => (n ? <span className="absolute right-0.5 top-0.5 grid min-w-[1.1rem] place-items-center rounded-full bg-ink px-1 text-[0.66rem] font-bold leading-[1.1rem] text-white">{n}</span> : null);
  return (
    <>
      <a href="#main" className="sr-only z-[70] rounded-full bg-ink px-5 py-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"><T>Skip to content</T></a>
      <header className={cx("no-print inset-x-0 top-0 z-40 transition duration-500 ease-silk", home ? "fixed" : "sticky", away && "-translate-y-full focus-within:translate-y-0", solid ? "bar-solid bg-white/80 shadow-[0_1px_0_rgb(25_25_25/0.06)] backdrop-blur-xl" : home ? "bar-clear bg-transparent" : "bg-white")}>
        {announcement && <p className={cx("lacquer overflow-hidden px-4 text-center text-[0.8rem] text-white transition-all duration-500", solid ? "max-h-0 py-0" : "max-h-16 py-2")}><T>{announcement}</T></p>}
        <div className={cx("shell flex items-center justify-between transition-all duration-500", solid ? "h-15" : "h-18")}>
          <button className={cx(icon, "-ml-2.5 lg:hidden")} aria-label={t("Open menu")} aria-expanded={menu} onClick={() => set({ menu: true })}><Menu size={21} /></button>
          <Link href="/" aria-label={`${brand.name}, home`} className="mr-auto min-h-6 pl-1 lg:mr-0 lg:flex-1 lg:pl-0">{brand.headerOn !== false && <Logo max={200} scale={langs.length > 1 ? 1.08 : 1.2} />}</Link>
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
      <Dialog keep open={menu} onClose={() => set({ menu: false })} title="Menu" side="left">
        <div className="flex min-h-full flex-col bg-[linear-gradient(170deg,var(--color-white),var(--color-blush)_70%)] px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-5">
          <div className="flex items-center justify-between"><Logo /><CloseButton onClick={() => set({ menu: false })} className="-mr-2 bg-white/70" /></div>
          <nav aria-label={t("Mobile")} className="mt-7 border-t border-ink/10">{nav.map(({ label: t, href: h }, i) => { const on = h === "/" ? path === "/" : path.startsWith(h); return (
            <Link key={i} href={h} aria-current={on ? "page" : undefined} className="rise group flex items-center justify-between border-b border-ink/10 py-[clamp(0.6rem,1.75svh,1.05rem)]" style={{ animationDelay: `${60 + i * 45}ms` }}>
              <span className={cx("font-serif text-[1.85rem] font-light leading-tight tracking-[-0.03em] transition-transform duration-500 ease-silk group-hover:translate-x-2", on && "text-clay-deep")}><T>{t}</T></span>
              <span className={cx("grid size-9 place-items-center rounded-full transition-colors duration-300", on ? "bg-ink text-white" : "bg-white/70 group-hover:bg-ink group-hover:text-white")}><ArrowUpRight size={16} /></span>
            </Link>); })}</nav>
          <div className="mt-auto pt-8">
            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[24px] bg-ink/8 text-center text-[0.82rem] font-semibold shadow-soft">{([[user ? "/account" : "/login", user ? "Account" : "Sign in", User], ["/wishlist", "Wishlist", Heart], ["/track", "Track order", Package]] as const).map(([h, l, I]) => <Link key={h} href={h} className="flex flex-col items-center gap-2 bg-white px-1 py-4 transition-colors hover:bg-ivory"><I size={19} strokeWidth={1.7} /><T>{l}</T></Link>)}</div>
            <div className="mt-4 flex items-center justify-between gap-2 empty:hidden"><LangSelect langs={langs} className="rounded-full bg-white/70 px-4" />{themes && <ThemeToggle className="ml-auto grid size-11 place-items-center rounded-full bg-white/70" />}</div>
          </div>
        </div>
      </Dialog>
    </>
  );
}

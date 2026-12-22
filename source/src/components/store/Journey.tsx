"use client";
import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, ClipboardList, House, PackageOpen, Truck } from "lucide-react";
import { cx } from "@/lib/format";
import { asset } from "../../web/url";
import { T } from "../I18n";
const STEPS = [["PENDING", "Placed", ClipboardList], ["CONFIRMED", "Confirmed", BadgeCheck], ["PROCESSING", "Processing", PackageOpen], ["SHIPPED", "Transferred", Truck], ["DELIVERED", "Delivered", House]] as const;
const SAY: Record<string, string> = { PENDING: "We have your order", CONFIRMED: "Your order is confirmed", PROCESSING: "We’re packing it with care", SHIPPED: "It’s with the courier now", DELIVERED: "Delivered. Enjoy it!" };
/** 3D cartoons from Microsoft's Fluent Emoji (MIT licence, see scenes/order/LICENSE.txt). `x` and `y` place the picture's middle in a scene of 100 by 100. */
const P = ({ n, w, x, y, a, d = 0, z, flip }: { n: string; w: number; x: number; y: number; a?: string; d?: number; z?: number; flip?: boolean }) => (
  <span className="absolute block -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%`, width: `calc(${w}px * var(--j, 1))`, zIndex: z }}><img src={asset(`/scenes/order/${n}.webp`)} alt="" width={256} height={256} draggable={false} className={cx("block h-auto w-full", a)} style={{ animationDelay: `${d}s`, ...(flip && { scale: "-1 1" }) }} /></span>
);
const Shadow = ({ w, x = 50, y = 90 }: { w: number; x?: number; y?: number }) => <span className="j-shadow absolute block h-3 -translate-x-1/2 rounded-[50%]" style={{ left: `${x}%`, top: `${y}%`, width: `calc(${w}px * var(--j, 1))` }} />;
const Confetti = () => <>{Array.from({ length: 22 }, (_, i) => <i key={i} className="j-bit absolute block" style={{ left: "50%", top: "44%", width: i % 3 ? 7 : 9, height: i % 3 ? 11 : 9, borderRadius: i % 3 ? 2 : 9, background: ["#ffb72b", "#ff4f7b", "#3aa6ff", "#38c172", "#b07cff"][i % 5], animationDelay: `${0.35 + (i % 7) * 0.06}s`, "--dx": `${Math.cos(i * 0.93) * (90 + (i % 5) * 34)}px`, "--dy": `${-50 - Math.abs(Math.sin(i * 1.7)) * 95}px` } as CSSProperties} />)}</>;
/** One strip drawn twice, so it can run past for ever without a seam. */
const Street = ({ items, s, className }: { items: [string, number, number, number][]; s: number; className?: string }) => <div className={cx("j-street absolute inset-y-0 left-0 flex w-[200%]", className)} style={{ animationDuration: `${s}s` }}>{[0, 1].map((k) => <div key={k} className="relative h-full w-1/2">{items.map(([n, w, x, y], i) => <P key={i} n={n} w={w} x={x} y={y} />)}</div>)}</div>;
function Scene({ status }: { status: string }) {
  return (
    <div role="img" aria-label={SAY[status]} className="j-scene relative mx-auto h-56 w-full overflow-hidden rounded-[22px] sm:h-72">
      {status === "PENDING" && <><Shadow w={190} /><P n="sparkles" w={46} x={26} y={26} a="j-twinkle" /><P n="sparkles" w={34} x={77} y={20} a="j-twinkle" d={0.9} /><P n="lotion" w={60} x={43} y={30} a="j-in" z={1} /><P n="lipstick" w={52} x={49} y={30} a="j-in" d={0.95} z={1} /><P n="ribbon" w={54} x={45} y={30} a="j-in" d={1.9} z={1} /><P n="shopping" w={168} x={50} y={63} a="j-bump" z={2} /></>}
      {status === "CONFIRMED" && <><Shadow w={150} /><Confetti /><P n="sparkles" w={44} x={25} y={34} a="j-twinkle" d={0.4} /><P n="clipboard" w={164} x={48} y={54} a="j-sway" z={1} /><P n="check" w={82} x={62} y={72} a="j-stamp" z={2} /><P n="pink" w={40} x={77} y={34} a="j-heart" d={0.6} /></>}
      {status === "PROCESSING" && <><span className="j-belt absolute inset-x-[6%] top-[86%] h-4 rounded-full" /><P n="lotion" w={66} x={50} y={26} a="j-pack" z={1} /><P n="lipstick" w={56} x={50} y={26} a="j-pack" d={1.2} z={1} /><P n="ribbon" w={62} x={50} y={26} a="j-pack" d={2.4} z={1} /><P n="package" w={148} x={50} y={61} a="j-bump" z={2} /><P n="package" w={74} x={14} y={74} a="j-near" /><P n="package" w={74} x={86} y={74} a="j-near" d={0.5} /><P n="sparkles" w={42} x={69} y={34} a="j-twinkle" d={0.6} /></>}
      {status === "SHIPPED" && <><Street s={26} items={[["cloud", 88, 12, 18], ["cloud", 60, 44, 28], ["cloud", 96, 76, 15]]} /><Street s={13} className="opacity-90" items={[["office", 104, 8, 62], ["deciduous", 72, 24, 70], ["house", 86, 42, 68], ["deciduous", 60, 57, 72], ["office", 92, 74, 64], ["deciduous", 76, 91, 69]]} /><span className="j-road absolute inset-x-0 bottom-0 h-[17%]"><span className="j-dash absolute inset-x-0 top-1/2 block h-[3px]" /></span><P n="delivery" w={176} x={50} y={67} a="j-drive" z={2} />{[0, 1, 2].map((i) => <i key={i} className="j-puff absolute block size-4 rounded-full" style={{ left: "calc(50% + 86px * var(--j, 1))", top: "84%", animationDelay: `${i * 0.35}s` }} />)}<P n="round" w={48} x={20} y={38} a="j-heart" z={3} /></>}
      {status === "DELIVERED" && <><Shadow w={330} /><P n="cloud" w={82} x={18} y={20} a="j-float" /><P n="cloud" w={62} x={84} y={16} a="j-float" d={1.3} /><Confetti /><P n="house" w={196} x={56} y={57} a="j-pop" z={1} /><P n="package" w={88} x={33} y={74} a="j-land" z={3} /><P n="party" w={84} x={82} y={72} a="j-party" d={0.5} z={2} flip /><P n="pink" w={36} x={34} y={40} a="j-rise" d={1.1} z={3} /><P n="pink" w={26} x={39} y={42} a="j-rise" d={1.9} z={3} /></>}
    </div>
  );
}
export function Journey({ status }: { status: string }) {
  const at = Math.max(0, STEPS.findIndex(([k]) => k === status)), far = (at / (STEPS.length - 1)) * 100;
  return <section aria-label="Order progress" className="rounded-[28px] bg-ivory p-3 pb-7 sm:p-5 sm:pb-8">
    <Scene key={status} status={STEPS[at]![0]} />
    <p key={`t${at}`} className="page-in mb-14 mt-6 text-center font-serif text-2xl font-light tracking-tight sm:text-4xl"><T>{SAY[STEPS[at]![0]]}</T></p>
    <div className="relative"><div className="absolute inset-x-[10%] top-5 h-1 rounded-full bg-line"><motion.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: `${far}%` }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} /><motion.img src={asset("/scenes/order/package.webp")} alt="" width={256} height={256} className="absolute -top-[3.4rem] size-8 -translate-x-1/2" initial={{ left: "0%" }} animate={{ left: `${far}%`, y: [0, -7, 0] }} transition={{ left: { duration: 1.4, ease: [0.22, 1, 0.36, 1] }, y: { duration: 1.6, repeat: Infinity, ease: "easeInOut" } }} /></div>
      <ol className="relative grid grid-cols-5">{STEPS.map(([k, name, Icon], i) => <li key={k} aria-current={i === at ? "step" : undefined} className="text-center text-[0.68rem] sm:text-sm"><span className={cx("relative mx-auto mb-2 grid size-11 place-items-center rounded-full border-4 border-ivory transition-colors duration-700", i <= at ? "bg-ink text-white" : "bg-line text-smoke", i === at && "pulse")}><Icon size={17} /></span><span className={cx(i === at && "font-semibold")}><T>{name}</T></span></li>)}</ol></div>
  </section>;
}

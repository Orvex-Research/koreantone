"use client";
import { useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import type { FilmName } from "../three/Parcel3D";
import { Safe3D } from "../three/Safe3D";
import { motion } from "framer-motion";
import { BadgeCheck, ClipboardList, House, PackageOpen, Truck } from "lucide-react";
import { cx } from "@/lib/format";
import { asset } from "../../web/url";
import { T } from "../I18n";
import { useBrand } from "../Brand";
/** Where the shop's mark sits on a drawing, in hundredths of it: middle, width and how the surface leans. */
const SPOT: Record<string, [number, number, number, string?]> = { package: [69, 65, 27, "skewY(-29deg)"], shopping: [35, 56, 34], delivery: [68, 42, 34] };
const Mark = ({ n, flip }: { n: string; flip?: boolean }) => { const { icon } = useBrand(), s = SPOT[n]; return s && icon ? <img src={icon} alt="" draggable={false} data-mark className={cx("absolute aspect-square object-contain", n === "shopping" && "rounded-[22%] bg-white/90 p-[4%]")} style={{ left: `${s[0]}%`, top: `${s[1]}%`, width: `${s[2]}%`, transform: `translate(-50%,-50%) ${flip ? "scaleX(-1) " : ""}${s[3] ?? ""}` }} /> : null; };
const STEPS = [["PENDING", "Placed", ClipboardList], ["CONFIRMED", "Confirmed", BadgeCheck], ["PROCESSING", "Processing", PackageOpen], ["SHIPPED", "Transferred", Truck], ["DELIVERED", "Delivered", House]] as const;
const SAY: Record<string, string> = { PENDING: "We have your order", CONFIRMED: "Your order is confirmed", PROCESSING: "We’re packing it with care", SHIPPED: "It’s with the courier now", DELIVERED: "Delivered. Enjoy it!" };
/** 3D cartoons from Microsoft's Fluent Emoji (MIT licence, see scenes/order/LICENSE.txt). `x` and `y` place the picture's middle in a scene of 100 by 100. */
const P = ({ n, w, x, y, a, d = 0, z, flip }: { n: string; w: number; x: number; y: number; a?: string; d?: number; z?: number; flip?: boolean }) => (
  <span className="absolute block -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%`, width: `calc(${w}px * var(--j, 1))`, zIndex: z }}><span className={cx("relative block", a)} style={{ animationDelay: `${d}s`, ...(flip && { scale: "-1 1" }) }}><img src={asset(`/scenes/order/${n}.webp`)} alt="" width={256} height={256} draggable={false} className="block h-auto w-full" /><Mark n={n} flip={flip} /></span></span>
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
      {status === "SHIPPED" && <><Street s={26} items={[["cloud", 88, 12, 18], ["cloud", 60, 44, 28], ["cloud", 96, 76, 15]]} /><Street s={13} className="opacity-90" items={[["office", 104, 8, 62], ["deciduous", 72, 24, 70], ["house", 86, 42, 68], ["deciduous", 60, 57, 72], ["office", 92, 74, 64], ["deciduous", 76, 91, 69]]} /><span className="j-road absolute inset-x-0 bottom-0 h-[17%]"><span className="j-dash absolute inset-x-0 top-1/2 block h-[3px]" /></span><P n="delivery" w={176} x={50} y={67} a="j-drive" z={2} flip />{[0, 1, 2].map((i) => <i key={i} className="j-puff absolute block size-4 rounded-full" style={{ left: "calc(50% - 98px * var(--j, 1))", top: "84%", animationDelay: `${i * 0.35}s` }} />)}</>}
      {status === "DELIVERED" && <><P n="cloud" w={82} x={16} y={18} a="j-float" /><P n="cloud" w={60} x={52} y={13} a="j-float" d={1.3} /><span className="j-lawn absolute inset-x-0 bottom-0 h-[13%]" /><P n="deciduous" w={86} x={27} y={67} /><P n="house" w={184} x={82} y={59} z={1} /><P n="scooter" w={104} x={11} y={77} z={1} flip />
        {/* One story, told again and again: the courier walks up, hands the parcel over and leaves; the customer is delighted and goes inside. */}
        <span className="j-act j-courier"><img src={asset("/scenes/order/himwalk.webp")} alt="" className="j-a1 j-flip" /><img src={asset("/scenes/order/him.webp")} alt="" className="j-a2" /><img src={asset("/scenes/order/himwalk.webp")} alt="" className="j-a3" /></span>
        <span className="j-act j-customer"><img src={asset("/scenes/order/her.webp")} alt="" className="j-b1" /><img src={asset("/scenes/order/herwalk.webp")} alt="" className="j-b2 j-flip" /></span>
        <span className="j-parcel absolute"><img src={asset("/scenes/order/package.webp")} alt="" className="block size-full" /><Mark n="package" /></span>
        {[0, 1, 2].map((k) => <img key={k} src={asset("/scenes/order/pink.webp")} alt="" className="j-love absolute" style={{ "--lx": `${(k - 1) * 26}px`, animationDelay: `${k * 0.18}s` } as CSSProperties} />)}<P n="sparkles" w={46} x={83} y={16} a="j-home" z={3} /></>}
    </div>
  );
}
const Parcel3D = dynamic(() => import("../three/Parcel3D"), { ssr: false });
const FILM: Record<string, FilmName> = { PENDING: "place", CONFIRMED: "confirm", PROCESSING: "pack", SHIPPED: "road", DELIVERED: "deliver" };
/** Every step plays in real 3D. The drawn scene stands in while it loads, and where a device has no graphics chip for it. */
function Film({ status }: { status: string }) {
  const [on, set] = useState(false), sky = status === "SHIPPED" || status === "DELIVERED";
  const frame = "j-scene j-film relative mx-auto h-72 w-full overflow-hidden rounded-[22px] sm:h-[26rem] lg:h-[31rem] lg:rounded-[30px]";
  return <Safe3D eager pending={<div className={cx(frame, "grid place-items-center")}><span className="pulse size-4 rounded-full bg-gold" /></div>} fallback={<Scene status={status} />}><div role="img" aria-label={SAY[status]} className={frame}>{sky && <><P n="cloud" w={86} x={20} y={15} a="j-float" /><P n="cloud" w={62} x={58} y={10} a="j-float" d={1.3} /></>}<div className={cx("absolute inset-0 transition-opacity duration-700", !on && "opacity-0")}><Parcel3D scene={FILM[status]!} onReady={() => set(true)} /></div></div></Safe3D>;
}
export function Journey({ status }: { status: string }) {
  const at = Math.max(0, STEPS.findIndex(([k]) => k === status)), far = (at / (STEPS.length - 1)) * 100;
  return <section aria-label="Order progress" className="overflow-hidden rounded-[28px] border border-line bg-white p-2.5 shadow-soft sm:p-4 lg:rounded-[42px]">
    <Film key={STEPS[at]![0]} status={STEPS[at]![0]} />
    <div className="grid items-center gap-x-14 gap-y-16 px-2 pb-6 pt-7 sm:px-6 sm:pb-8 lg:grid-cols-[auto_1fr] lg:px-8 lg:pt-12">
      <p key={`t${at}`} className="page-in text-center font-serif text-[1.75rem] font-light leading-tight tracking-tight sm:text-4xl lg:max-w-[9.5em] lg:text-left"><T>{SAY[STEPS[at]![0]]}</T></p>
      <div className="relative"><div className="absolute inset-x-[10%] top-5 h-1 rounded-full bg-line"><motion.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: `${far}%` }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} /><motion.span className="absolute -top-[4.1rem] block size-12 -translate-x-1/2" initial={{ left: "0%" }} animate={{ left: `${far}%`, y: [0, -7, 0] }} transition={{ left: { duration: 1.4, ease: [0.22, 1, 0.36, 1] }, y: { duration: 1.6, repeat: Infinity, ease: "easeInOut" } }}><img src={asset("/scenes/order/package.webp")} alt="" width={256} height={256} className="block size-full" /><Mark n="package" /></motion.span></div>
        <ol className="relative grid grid-cols-5">{STEPS.map(([k, name, Icon], i) => <li key={k} aria-current={i === at ? "step" : undefined} className={cx("text-center text-[0.68rem] sm:text-sm", i > at && "text-smoke")}><span className={cx("relative mx-auto mb-2 grid size-11 place-items-center rounded-full border-4 border-white transition-colors duration-700", i <= at ? "bg-ink text-white" : "bg-line text-smoke", i === at && "pulse")}><Icon size={17} /></span><span className={cx(i === at && "font-semibold")}><T>{name}</T></span></li>)}</ol></div>
    </div>
  </section>;
}

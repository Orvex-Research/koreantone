"use client";
import { motion } from "framer-motion";
import { BadgeCheck, ClipboardList, House, PackageOpen, Truck } from "lucide-react";
import { cx } from "@/lib/format";
import { T } from "../I18n";
const STEPS = [["PENDING", "Placed", ClipboardList], ["CONFIRMED", "Confirmed", BadgeCheck], ["PROCESSING", "Processing", PackageOpen], ["SHIPPED", "Transferred", Truck], ["DELIVERED", "Delivered", House]] as const;
const SAY: Record<string, string> = { PENDING: "We have your order", CONFIRMED: "Your order is confirmed", PROCESSING: "We’re packing it with care", SHIPPED: "It’s with the courier now", DELIVERED: "Delivered. Enjoy it!" };
/** The parcel itself, drawn once and used in every scene. */
const Box = ({ open }: { open?: boolean }) => <g>
  {open ? <><path d="M0 0 -20-15 34-15 52 0Z" fill="#b98552" /><path d="M52 0 34-15 78-20 86-7Z" fill="#a87443" /><path className="flap-l" d="M0 0-24-13 2-24 12-13Z" fill="#e2b985" /><path className="flap-r" d="M86-7 104-22 80-30 66-18Z" fill="#c9955f" /></> : <path d="M0 0 32-15 86-7 52 9Z" fill="#e8c394" />}
  <path d="M0 0H52V52H0Z" fill="#d9a876" /><path d="M52 0 86-7V42L52 52Z" fill="#bd8854" />
  {!open && <path d="M21 0 54-11.500 63-10 31 0V14H21Z" fill="#f4e3c6" opacity=".9" />}
  <path d="M10 36h16M10 41h10" stroke="#8c5b2e" strokeWidth="2" strokeLinecap="round" /><path d="M41 34c-3-4-8 0-5 4l5 5 5-5c3-4-2-8-5-4Z" fill="#8c3b45" />
</g>;
const Bottle = () => <g><rect x="-7" y="-20" width="14" height="6" rx="2" fill="#b8805f" /><rect x="-3.500" y="-29" width="7" height="10" rx="3.500" fill="#f3e3da" /><rect x="-10" y="-14" width="20" height="26" rx="5" fill="#e59a86" /><path d="M-5-3H5M-3 2H3" stroke="#7c3f35" strokeWidth="1.500" strokeLinecap="round" /></g>;
function Scene({ status }: { status: string }) {
  return <svg viewBox="0 0 360 170" role="img" aria-label={SAY[status]} className="mx-auto block h-44 w-full max-w-xl sm:h-52">
    <ellipse cx="180" cy="146" rx="150" ry="9" fill="var(--color-ink)" opacity=".07" />
    {(status === "PENDING" || status === "CONFIRMED") && <g><g className="sway" style={{ transformOrigin: "180px 140px" }}><g transform="translate(138 88)"><Box open /></g>{[0, 1, 2].map((i) => <g key={i} transform={`translate(${168 + i * 13} 60)`}><g className="drop" style={{ animationDelay: `${i * 0.7}s` }}><Bottle /></g></g>)}<g transform="translate(138 88)"><path d="M0 0H52V52H0Z" fill="#d9a876" /><path d="M10 36h16M10 41h10" stroke="#8c5b2e" strokeWidth="2" strokeLinecap="round" /></g></g>{status === "CONFIRMED" && <g transform="translate(262 62)"><g className="stamp"><circle r="24" fill="var(--color-good)" /><path d="M-10 0-3 8 11-8" fill="none" stroke="#fff" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" /></g></g>}</g>}
    {status === "PROCESSING" && <g><path d="M60 142H300" stroke="var(--color-line)" strokeWidth="7" strokeLinecap="round" /><path className="belt" d="M60 142H300" stroke="var(--color-stone)" strokeWidth="3" strokeDasharray="10 14" /><g className="glide"><g transform="translate(140 87)"><Box /></g><path className="tape" d="M161 86 194 75" stroke="#c8a15f" strokeWidth="9" strokeDasharray="38" /></g><g className="press"><rect x="164" y="6" width="24" height="34" rx="4" fill="var(--color-ink-soft)" /><rect x="157" y="38" width="38" height="9" rx="4" fill="var(--color-gold)" /></g></g>}
    {status === "SHIPPED" && <g><path className="road" d="M20 146H340" stroke="var(--color-stone)" strokeWidth="3" strokeDasharray="22 16" strokeLinecap="round" />{[52, 72, 92].map((y, i) => <path key={y} className="wind" style={{ animationDelay: `${i * 0.25}s` }} d={`M${34 + i * 9} ${y}h34`} stroke="var(--color-clay)" strokeWidth="3" strokeLinecap="round" />)}<g className="ride"><path d="M96 118h122V128H96Z" fill="var(--color-ink)" /><g transform="translate(116 66)"><Box /></g><path d="M218 70h36c5 0 9 3 11 7l12 24c1 2 2 4 2 7v20H218Z" fill="var(--color-clay-deep)" /><path d="M228 79h24l11 22H228Z" fill="#dff0f4" /><rect x="271" y="112" width="9" height="7" rx="2" fill="#ffe29a" /></g>{[132, 246].map((x) => <g key={x} transform={`translate(${x} 131)`}><g className="wheel"><circle r="15" fill="#241c1a" /><circle r="6" fill="#d8cfc8" /><path d="M-10 0H10M0-10V10" stroke="#d8cfc8" strokeWidth="2" /></g></g>)}</g>}
    {status === "DELIVERED" && <g><path d="M196 142V66l46-34 46 34v76Z" fill="var(--color-blush)" /><path d="M188 70 242 28l54 42" fill="none" stroke="var(--color-clay-deep)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><rect x="228" y="88" width="30" height="54" rx="4" fill="var(--color-clay)" /><circle cx="251" cy="117" r="2.500" fill="#f4e3c6" /><g transform="translate(98 90)"><g className="land"><Box /></g></g>{Array.from({ length: 12 }, (_, i) => <rect key={i} className="confetti" style={{ animationDelay: `${0.5 + (i % 6) * 0.12}s`, ["--dx" as string]: `${Math.cos(i * 0.52) * 90}px`, ["--dy" as string]: `${-40 - (i % 4) * 18}px` }} x="140" y="80" width="6" height="9" rx="1.500" fill={["#c8a15f", "#e59a86", "#7ba98a", "#8c3b45"][i % 4]} />)}</g>}
  </svg>;
}
export function Journey({ status }: { status: string }) {
  const at = Math.max(0, STEPS.findIndex(([k]) => k === status)), far = (at / (STEPS.length - 1)) * 100;
  return <section aria-label="Order progress" className="rounded-[28px] bg-ivory px-3 pb-7 pt-5 sm:px-8">
    <Scene key={status} status={STEPS[at]![0]} />
    <p className="mb-8 mt-1 text-center font-serif text-2xl font-light tracking-tight sm:text-3xl"><T>{SAY[STEPS[at]![0]]}</T></p>
    <div className="relative"><div className="absolute inset-x-[10%] top-5 h-1 rounded-full bg-line"><motion.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: `${far}%` }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} /></div>
      <ol className="relative grid grid-cols-5">{STEPS.map(([k, name, Icon], i) => <li key={k} aria-current={i === at ? "step" : undefined} className="text-center text-[0.68rem] sm:text-sm"><span className={cx("relative mx-auto mb-2 grid size-11 place-items-center rounded-full border-4 border-ivory transition-colors duration-700", i <= at ? "bg-ink text-white" : "bg-line text-smoke", i === at && "pulse")}><Icon size={17} /></span><span className={cx(i === at && "font-semibold")}><T>{name}</T></span></li>)}</ol></div>
  </section>;
}

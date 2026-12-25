"use client";
import { T, useT } from "@/components/I18n";
import { useEffect, useId, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { Eye, EyeOff, LoaderCircle, Minus, Plus, Star, X } from "lucide-react";
import { ApiError } from "@/lib/client";
import { cx } from "@/lib/format";

export const Spinner = ({ size = 18 }: { size?: number }) => <LoaderCircle size={size} className="animate-spin" aria-hidden />;

const text = (x: ReactNode) => (typeof x === "string" ? <T>{x}</T> : x);
export function Labelled({ label, error, help, required, children, className }: { label: string; error?: string; help?: string; required?: boolean; className?: string; children: (p: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{text(label)}{!required && <span className="font-normal text-smoke"> <T>{"(optional)"}</T></span>}</label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error || help ? `${id}-d` : undefined })}
      {(error || help) && <p id={`${id}-d`} className={cx("mt-1.5 text-[0.82rem]", error ? "text-bad" : "text-smoke")}>{text(error ?? help)}</p>}
    </div>
  );
}
export function TextField({ label, error, help, className, type, ...p }: { label: string; error?: string; help?: string } & ComponentProps<"input">) {
  const t = useT();
  const [show, setShow] = useState(false);
  if (p.placeholder) p = { ...p, placeholder: t(p.placeholder) };
  return (
    <Labelled label={label} error={error} help={help} required={p.required} className={className}>
      {(a) => type === "password" ? (
        <div className="relative">
          <input {...a} {...p} type={show ? "text" : "password"} className="field pr-12" />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? t("Hide password") : t("Show password")} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-smoke">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
      ) : <input {...a} {...p} type={type} className="field" />}
    </Labelled>
  );
}

/** Shared submit logic: pending state, server field errors, and focus on the first problem. */
export function useForm(submit: (d: Record<string, string>, form: HTMLFormElement) => Promise<void>) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [fields, setFields] = useState<Record<string, string>>({});
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    setBusy(true); setError(""); setFields({});
    try {
      await submit(Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v)])), form);
    } catch (x) {
      setError(x instanceof ApiError ? x.message : "Something went wrong. Please try again.");
      if (x instanceof ApiError) {
        setFields(x.fields ?? {});
        const at = document.activeElement; // whoever has moved on to a field by themselves stays there, or their words would land in the wrong one
        requestAnimationFrame(() => { const on = document.activeElement; if (on !== at && on instanceof HTMLElement && form.contains(on) && on.matches("input, select, textarea")) return; (form.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus(); });
      }
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, fields, setError, form: { onSubmit, noValidate: true } };
}
export const FormError = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="rounded-2xl bg-bad-soft px-4 py-3 text-sm text-bad">{text(children)}</p> : null);
export const Submit = ({ busy, children, className, ...p }: { busy: boolean } & ComponentProps<"button">) => <button type="submit" disabled={busy} className={cx("btn btn-ink", className)} {...p}>{busy && <Spinner />}{text(children)}</button>;

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5 text-clay" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} fill={i <= Math.round(value) ? "currentColor" : "none"} strokeWidth={1.5} aria-hidden />)}
    </span>
  );
}
export function Qty({ value, onChange, max = 20, small, label = "Quantity" }: { value: number; onChange: (n: number) => void; max?: number; small?: boolean; label?: string }) {
  const t = useT();
  const s = small ? "size-9" : "size-12";
  return (
    <div className="inline-flex items-center rounded-full border border-line" role="group" aria-label={label}>
      <button type="button" className={cx("grid place-items-center disabled:opacity-30", s)} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={t("Decrease")}><Minus size={15} /></button>
      <span className="min-w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className={cx("grid place-items-center disabled:opacity-30", s)} onClick={() => onChange(value + 1)} disabled={value >= Math.min(20, max)} aria-label={t("Increase")}><Plus size={15} /></button>
    </div>
  );
}

/** Native dialog: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, title, side = "center", children, className, keep }: { /** Keeps its content ready while closed, so that opening only has to move it. */ keep?: boolean; open: boolean; onClose: () => void; title: string; side?: "center" | "right" | "left" | "top" | "full"; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null), t = useT();
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) { d.showModal(); window.dispatchEvent(new Event("lenis:stop"));
      // Holding the page still makes the browser lay out all of it again. On phones that waits until the window has slid in.
      const hold = () => { if (d.open) document.documentElement.style.overflow = "hidden"; }; if (matchMedia("(pointer: coarse)").matches) setTimeout(hold, 560); else hold(); }
    if (!open && d.open) d.close();
    // Letting the page go lays it out again too, so that waits until the window has slid away.
    const free = () => { if (!document.querySelector("dialog.sheet[open]")) document.documentElement.style.overflow = ""; };
    return () => { if (open) { if (matchMedia("(pointer: coarse)").matches) setTimeout(free, 460); else document.documentElement.style.overflow = ""; window.dispatchEvent(new Event("lenis:start")); } };
  }, [open]);
  const pos = {
    center: "m-auto max-h-[92dvh] w-[min(64rem,94vw)] rounded-[28px]", right: "ml-auto mr-0 h-dvh max-h-none w-[min(29rem,100vw)] rounded-l-[28px]",
    left: "ml-0 mr-auto h-dvh max-h-none w-[min(27rem,100vw)]", top: "mx-auto mt-0 max-h-[92dvh] w-full max-w-none rounded-b-[28px]", full: "m-0 h-dvh max-h-none w-screen max-w-none",
  }[side];
  const from = { center: "translate-y-6", right: "translate-x-full", left: "-translate-x-full", top: "-translate-y-full", full: "" }[side];
  const start = { center: "starting:open:translate-y-6", right: "starting:open:translate-x-full", left: "starting:open:-translate-x-full", top: "starting:open:-translate-y-full", full: "" }[side];
  return (
    <dialog ref={ref} aria-label={t(title)} data-lenis-prevent data-keep={keep || undefined} onClose={(e) => { /* A window opened from inside this one, or a file chooser, reports its own closing here too. */ if (e.target === e.currentTarget) onClose(); }} onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}
      className={cx("max-w-none overflow-y-auto overscroll-contain bg-white text-ink opacity-0 shadow-soft sheet transition-discrete duration-500 ease-silk open:translate-x-0 open:translate-y-0 open:opacity-100 starting:open:opacity-0 backdrop:bg-black/45 backdrop:opacity-0 backdrop:transition-discrete backdrop:duration-500 open:backdrop:opacity-100 open:backdrop:backdrop-blur-[3px] starting:open:backdrop:opacity-0", pos, from, start, className)}>
      {(open || keep) && children}
    </dialog>
  );
}
export const CloseButton = ({ onClick, className, label = "Close" }: { onClick: () => void; className?: string; label?: string }) => <button type="button" onClick={onClick} aria-label={label} className={cx("grid size-11 place-items-center rounded-full transition-colors hover:bg-ivory", className)}><X size={20} /></button>;

/** Pulls its child gently toward the pointer. Mouse only. */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const x = useMotionValue(0), y = useMotionValue(0), o = { stiffness: 180, damping: 14, mass: 0.4 };
  const sx = useSpring(x, o), sy = useSpring(y, o), still = useReducedMotion();
  return (
    <motion.span className={cx("inline-block", className)} style={{ x: sx, y: sy }}
      onPointerMove={(e) => { if (still || e.pointerType !== "mouse") return; const b = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - b.x - b.width / 2) * 0.28); y.set((e.clientY - b.y - b.height / 2) * 0.35); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.span>
  );
}
export const Empty = ({ title, body, children }: { title: string; body?: string; children?: ReactNode }) => (
  <div className="rounded-[28px] bg-ivory px-6 py-16 text-center"><p className="font-serif text-2xl tracking-tight">{text(title)}</p>{body && <p className="mx-auto mt-3 max-w-md text-smoke">{text(body)}</p>}{children && <div className="mt-7 flex flex-wrap justify-center gap-3">{children}</div>}</div>
);

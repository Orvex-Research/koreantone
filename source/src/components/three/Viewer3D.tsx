"use client";
import { Suspense, useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { Minus, Plus, RotateCw } from "lucide-react";
import { ProductModel, type ModelConfig, type Spot } from "./ProductModel";
import { NOW, revive } from "./HeroScene";
import { useResting } from "./rest";
import { StudioLight } from "./Lights";
import { cx } from "@/lib/format";

export type Hotspot = Spot;
const SPOTS: Record<string, [number, number, number][]> = {
  jar: [[0.55, 0.6, 0.75], [-0.75, -0.2, 0.6], [0.7, -0.6, 0.7]], cushion: [[0.5, 0.7, 0.4], [-0.7, 0.1, 0.4], [0.5, -0.8, 0.5]],
  guasha: [[0.65, 0.95, 0.15], [-0.4, 0.1, 0.15], [0.4, -0.8, 0.15]], roller: [[0.6, 1.1, 0.3], [0.1, 0, 0.2], [-0.4, -1.2, 0.2]],
  default: [[0.2, 0.95, 0.25], [-0.5, -0.1, 0.45], [0.45, -0.95, 0.45]],
};
type Turn = { drag: number; tilt: number; zoom: number; scroll: number };

function Stage({ model, spots, turn, pins, paused, still, rich, onPlace }: { model: ModelConfig; spots: Hotspot[]; onPlace?: (at: [number, number, number]) => void; turn: RefObject<Turn>; pins: RefObject<(HTMLButtonElement | null)[]>; paused: boolean; still: boolean; rich: boolean }) {
  const g = useRef<THREE.Group>(null), v = useRef(new THREE.Vector3());
  useFrame(({ camera, clock, size }, dt) => {
    const t = turn.current!, k = 1 - Math.exp(-dt * 8), o = g.current!;
    if (model.spin && !still && !paused) t.drag += dt * model.spin * 0.6;
    const idle = still || paused ? 0 : Math.sin(clock.elapsedTime * 0.4) * 0.12;
    o.rotation.y += (-0.3 + t.drag + t.scroll + idle - o.rotation.y) * k;
    o.rotation.x += (t.tilt - o.rotation.x) * k;
    camera.position.z += (8.2 / t.zoom - camera.position.z) * k;
    // Hotspots are ordinary buttons, moved to where their point lands on screen and dimmed when it turns away.
    o.updateMatrixWorld();
    spots.forEach((s, i) => {
      const p = s.at ?? (SPOTS[model.shape] ?? SPOTS.default!)[i % 3]!;
      const el = pins.current?.[i];
      if (!el) return;
      v.current.set(...p).applyMatrix4(o.matrixWorld);
      const back = v.current.z < -0.1;
      v.current.project(camera);
      el.style.transform = `translate(-50%, -50%) translate(${((v.current.x + 1) / 2) * size.width}px, ${((1 - v.current.y) / 2) * size.height}px)`;
      el.style.opacity = back ? "0" : "1"; el.style.pointerEvents = back ? "none" : "auto";
    });
  });
  return <group ref={g} onClick={onPlace && ((e) => { if (e.delta > 4) return; e.stopPropagation(); const v = g.current!.worldToLocal(e.point.clone()); onPlace([v.x, v.y, v.z].map((n) => Math.round(n * 1000) / 1000) as [number, number, number]); })}><ProductModel model={model} finish={rich ? "real" : "fast"} /></group>;
}
/** Drag to spin in 360°, buttons to zoom. Vertical swipes still scroll the page. */
export default function Viewer3D({ model, spots: given = [], bg: back, scroll, className, onPlace }: { model: ModelConfig; spots?: Hotspot[]; bg?: string; scroll?: RefObject<number>; className?: string; onPlace?: (at: [number, number, number]) => void }) {
  const own = model.spots?.length ? model.spots : given, spots = own.slice(0, 8), bg = back ?? model.bg ?? "#f6e2dc";
  const turn = useRef<Turn>({ drag: 0, tilt: 0.05, zoom: 1, scroll: 0 }), box = useRef<HTMLDivElement>(null), rest = useResting();
  const [active, setActive] = useState<number | null>(null), [on, setOn] = useState(false), [zoom, setZoom] = useState(1), [touched, setTouched] = useState(false), [dpr, setDpr] = useState(1.25), [rich, setRich] = useState(true), [life, setLife] = useState(0);
  const still = typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e!.isIntersecting), { rootMargin: "60px" });
    io.observe(box.current!);
    let raf = 0;
    const loop = () => { turn.current.scroll = (scroll?.current ?? 0) * Math.PI * 1.2; raf = requestAnimationFrame(loop); };
    if (scroll && !still) loop();
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [scroll, still]);
  useEffect(() => { setActive(null); }, [model.name]);
  useEffect(() => { turn.current.zoom = zoom; }, [zoom]);
  const spin = (dx: number, dy = 0) => { turn.current.drag += dx; turn.current.tilt = THREE.MathUtils.clamp(turn.current.tilt + dy, -0.35, 0.5); setTouched(true); };
  const pins = useRef<(HTMLButtonElement | null)[]>([]);
  const last = useRef<[number, number] | null>(null);
  const btn = "grid size-11 place-items-center rounded-full bg-white/85 backdrop-blur transition hover:bg-white disabled:opacity-40";
  return (
    <div ref={box} className={cx("relative overflow-hidden", className)} style={{ background: bg }}>
      <div role="img" aria-label={`Interactive 3D view of ${model.name}. Use the arrow keys to rotate it.`} tabIndex={0} data-cursor className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
        onKeyDown={(e) => { if (e.key === "ArrowLeft") spin(-0.3); if (e.key === "ArrowRight") spin(0.3); }}
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) return; last.current = [e.clientX, e.clientY]; if (!onPlace) e.currentTarget.setPointerCapture(e.pointerId); /* capturing would keep the click from the model */ }}
        onPointerMove={(e) => { if (!last.current) return; spin((e.clientX - last.current[0]) * 0.011, e.pointerType === "mouse" ? (e.clientY - last.current[1]) * 0.005 : 0); last.current = [e.clientX, e.clientY]; }}
        onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }}>
        <Canvas key={life} resize={NOW} onCreated={({ gl }) => revive(gl.domElement, () => setLife((n) => n + 1))} dpr={dpr} frameloop={on && !rest ? "always" : "never"} camera={{ position: [0, 0.15, 8.2], fov: 30 }} gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.98 }}>
          <color attach="background" args={[bg]} />
          <PerformanceMonitor onDecline={() => { setDpr(1); setRich(false); }} />
          <Suspense fallback={null}>
            <StudioLight key={model.light ?? 1} intensity={model.light ?? 1} resolution={128} />
            <directionalLight position={[-4, 5, 5]} intensity={model.light ?? 1} color="#fff1e6" />
            <Stage key={model.name} model={model} spots={spots} onPlace={onPlace} turn={turn} pins={pins} paused={active !== null} still={still} rich={rich} />
            <ContactShadows position={[0, -1.62, 0]} scale={9} blur={2.4} far={2.4} opacity={0.4} color="#7a4a3c" resolution={256} />
          </Suspense>
        </Canvas>
      </div>
      {spots.map((s, i) => (
        <button key={i} ref={(el) => { pins.current[i] = el; }} type="button" aria-label={s.title} aria-expanded={active === i} onClick={() => setActive(active === i ? null : i)} className="absolute left-0 top-0 grid size-11 place-items-center opacity-0 transition-opacity duration-300">
          <span className={cx("grid size-6 place-items-center rounded-full border border-ink/30 transition duration-300", active === i ? "scale-125 bg-ink" : "bg-white/80 hover:scale-125")}><span className={cx("size-1.5 rounded-full", active === i ? "bg-white" : "bg-ink")} /></span>
        </button>
      ))}
      {active !== null && spots[active] && (
        <div role="status" className="page-in absolute inset-x-4 bottom-20 mx-auto max-w-sm rounded-[22px] bg-white/80 p-5 shadow-soft backdrop-blur-xl md:inset-x-auto md:bottom-auto md:right-6 md:top-6 md:w-72">
          <p className="font-serif text-lg tracking-tight">{spots[active].title}</p><p className="mt-1.5 text-sm leading-relaxed text-smoke">{spots[active].text}</p>
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between">
        <p className={cx("text-sm text-smoke transition-opacity duration-500", touched && "opacity-0")}>Drag to turn</p>
        <div className="pointer-events-auto flex gap-2">
          <button type="button" className={btn} aria-label="Turn" onClick={() => spin(Math.PI / 2)}><RotateCw size={17} /></button>
          <button type="button" className={btn} aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z - 0.35))}><Minus size={17} /></button>
          <button type="button" className={btn} aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom((z) => Math.min(2.05, z + 0.35))}><Plus size={17} /></button>
        </div>
      </div>
    </div>
  );
}

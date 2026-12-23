"use client";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { ProductModel, type ModelConfig } from "./ProductModel";
import { StudioLight } from "./Lights";

const ease = (t: number) => t * t * (3 - 2 * t);
const seg = (p: number, a: number, b: number) => ease(THREE.MathUtils.clamp((p - a) / (b - a), 0, 1));

function Bottle({ model, progress, still }: { model: ModelConfig; progress: RefObject<number>; still: boolean }) {
  const g = useRef<THREE.Group>(null), { size } = useThree(), tall = size.width < 768 || size.width < size.height;
  const born = useRef(0);
  useFrame(({ pointer, clock }, dt) => {
    const o = g.current!, p = progress.current ?? 0, k = 1 - Math.exp(-dt * 7);
    // The first frame looks exactly like the photograph before it, and everything else grows out of that.
    born.current = Math.min(1, born.current + dt / 1.6);
    const wake = ease(born.current), a = seg(p, 0.02, 0.42), z = seg(p, 0.72, 1);
    const base = tall ? 0.775 : 1.275, zoom = tall ? 0.86 : 1.7;
    const s = (base + (zoom - base) * a + z * (tall ? 0.06 : 0.42));
    o.scale.setScalar(s);
    o.position.x = tall ? 0 : a * 1.15;
    o.position.y = (tall ? -0.337 + a * 0.5 : -0.073) - a * (tall ? 0 : 0.12) + (still ? 0 : Math.sin(clock.elapsedTime * 0.9) * 0.035 * wake);
    const ry = -0.32 + p * Math.PI * 2 + (still || !model.spin ? 0 : clock.elapsedTime * model.spin * 0.6) + (still ? 0 : pointer.x * 0.32 * wake);
    o.rotation.y += (ry - o.rotation.y) * k;
    o.rotation.z += (-0.16 * a + 0.1 * z - o.rotation.z) * k;
    o.rotation.x += ((still ? 0 : -pointer.y * 0.1) + z * 0.22 - o.rotation.x) * k;
  });
  return <group ref={g} rotation={[0, -0.32, 0]} scale={tall ? 0.775 : 1.275} position={[0, tall ? -0.337 : -0.073, 0]}><ProductModel model={model} /></group>;
}
function Petals({ progress, color }: { color: string; progress: RefObject<number> }) {
  const ref = useRef<THREE.InstancedMesh>(null), N = 12;
  const geo = useMemo(() => { const p = new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, 0.85); p.scale(1, 0.55, 1.35); return p; }, []);
  const d = useMemo(() => Array.from({ length: N }, (_, i) => { const r = (n: number) => { const s = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return s - Math.floor(s); }; return { x: (r(1) - 0.5) * 9, y: r(2) * 7, z: -2.6 + r(3) * 3.6, v: 0.1 + r(4) * 0.16, r: r(5) * 6, s: 0.5 + r(6) * 0.8 }; }), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, p = progress.current ?? 0;
    d.forEach((q, i) => {
      o.position.set(q.x + Math.sin(t * 0.4 + q.r) * 0.35, 3.4 - ((q.y + t * q.v + p * 2.4) % 7), q.z);
      o.rotation.set(q.r + t * 0.3, q.r * 2 + t * 0.22, t * 0.16 + q.r); o.scale.setScalar(q.s); o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, undefined, N]} frustumCulled={false}><meshStandardMaterial color={color} roughness={0.6} side={THREE.DoubleSide} transparent opacity={0.9} /></instancedMesh>;
}
/** The first frame of the hero, saved as a picture: it shows while 3D loads and on devices that can't run it. */
export function PosterCanvas({ model, onReady }: { model: ModelConfig; onReady: (shoot: () => Promise<Blob | null>) => void }) {
  return (
    <div aria-hidden className="pointer-events-none fixed left-[-3000px] top-0 size-[900px]">
      <Canvas dpr={1} camera={{ position: [0, 0, 9], fov: 30 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.98 }} onCreated={({ gl, scene, camera }) => onReady(() => { gl.render(scene, camera); return new Promise((ok) => gl.domElement.toBlob(ok, "image/png")); })}>
        <Suspense fallback={null}>
          <StudioLight key={model.light ?? 1} intensity={model.light ?? 1} resolution={128} />
          <directionalLight position={[-4, 5, 5]} intensity={1.1} color="#fff1e6" />
          <group scale={1.05} position={[0, -0.08, 0]} rotation={[0, -0.32, 0]}><ProductModel model={model} /></group>
        </Suspense>
      </Canvas>
    </div>
  );
}
/** The library waits for scrolling to end before it measures itself. Someone who scrolls at once would never get the 3D scene. */
export const NOW = { scroll: false, debounce: 0 };
/** Browsers may take the graphics chip away, for instance after sleep. The scene is then built again instead of standing still. */
export const revive = (c: HTMLCanvasElement, again: () => void) => c.addEventListener("webglcontextlost", (e) => { if (!c.isConnected) return; e.preventDefault(); setTimeout(() => { if (c.isConnected) again(); }, 800); }, { once: true });
const Ready = ({ done }: { done: () => void }) => { const n = useRef(0); useFrame(() => { if (++n.current === 2) done(); }); return null; };

export default function HeroScene({ model, progress, still, petals = true, petalColor = "#f0bdb3", onReady }: { petals?: boolean; petalColor?: string; model: ModelConfig; progress: RefObject<number>; still: boolean; onReady: () => void }) {
  const box = useRef<HTMLDivElement>(null), [on, setOn] = useState(true), [dpr, setDpr] = useState(1.25), [life, setLife] = useState(0);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e!.isIntersecting), { rootMargin: "80px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className="absolute inset-0">
      <Canvas key={life} resize={NOW} onCreated={({ gl }) => revive(gl.domElement, () => setLife((n) => n + 1))} dpr={dpr} frameloop={!on ? "never" : still ? "demand" : "always"} camera={{ position: [0, 0, 9], fov: 30 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.98 }} style={{ pointerEvents: "none" }} eventSource={typeof document === "undefined" ? undefined : document.documentElement} eventPrefix="client">
        <PerformanceMonitor onDecline={() => setDpr(1)} />
        <Suspense fallback={null}>
          <StudioLight intensity={model.light ?? 1} resolution={128} />
          <directionalLight position={[-4, 5, 5]} intensity={1.1} color="#fff1e6" />
          <Bottle model={model} progress={progress} still={still} />
          {!still && petals && <><Petals progress={progress} color={petalColor} /><Sparkles count={28} scale={[9, 5, 3]} size={2.6} speed={0.25} opacity={0.55} color="#fff7f0" /></>}
          <Ready done={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}

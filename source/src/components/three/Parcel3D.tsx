"use client";
import { Suspense, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { BrandView } from "@/lib/brand";
import { useBrand } from "../Brand";
import { NOW, revive } from "./HeroScene";
import { StudioLight } from "./Lights";
import { ProductModel, type ModelConfig } from "./ProductModel";
/**
 * The parcel's two big moments, in real 3D: packing it, and handing it over. Every position is worked out from the clock alone:
 * things fall with gravity, feet stay where they were put down, and arms bend so that the hands truly touch the box.
 */
const { PI, sin, cos, sqrt, min, max, abs, hypot } = Math;
const cl = (x: number, a = 0, b = 1) => min(b, max(a, x)), part = (t: number, a: number, b: number) => cl((t - a) / (b - a)), soft = (x: number) => x * x * (3 - 2 * x), go = (t: number, a: number, b: number) => soft(part(t, a, b)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const CARD = "#c9a077", CARD_IN = "#a97f55", CARD_EDGE = "#b98f66";
const Mat = ({ c, r = 0.72, m = 0 }: { c: string; r?: number; m?: number }) => <meshStandardMaterial color={c} roughness={r} metalness={m} envMapIntensity={0.55} />;
/** Tests set window.KT_CLOCK to look at one moment. */
const useClock = (loop: number, still: boolean, rest: number, draw: (t: number, dt: number) => void) => useFrame(({ clock }, dt) => { const own = (window as unknown as { KT_CLOCK?: number }).KT_CLOCK; draw(own ?? (still ? rest : clock.elapsedTime % loop), min(dt, 0.05)); });
/** Keeps the whole width in view on a phone and on a wide screen. */
function Eye({ at, look, wide }: { at: [number, number, number]; look: [number, number, number]; wide: number }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => { const a = size.width / size.height, f = (camera as THREE.PerspectiveCamera).fov * PI / 360, l = V(...look), d = V(...at).sub(l), need = wide / (2 * Math.tan(f) * a); d.setLength(max(d.length(), need)); camera.position.copy(l).add(d); camera.lookAt(l); camera.updateProjectionMatrix(); }, [camera, size.width, size.height]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
const Sun = ({ s = 7 }: { s?: number }) => <><hemisphereLight args={["#ffffff", "#cbb8a4", 0.85]} /><directionalLight position={[4.5, 8, 6]} intensity={1.9} color="#fff3e2" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-far={24} /></>;

// ───── the carton ─────
/** Hooks of the page do not reach into a 3D canvas, so the shop's name and logo are handed over here. */
const Shop = createContext<Pick<BrandView, "name" | "logo">>({ name: "", logo: null });
const useShopMark = () => useContext(Shop);
function useLogo() { const { logo } = useShopMark(), [img, set] = useState<HTMLImageElement | null>(null); useEffect(() => { set(null); if (!logo) return; let on = true; const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => { if (on && i.naturalWidth) set(i); }; i.src = logo; return () => { on = false; }; }, [logo]); return img; }
/** The logo as it was uploaded, or the name until there is one, as large as the given field allows. */
function sign(g: CanvasRenderingContext2D, img: HTMLImageElement | null, name: string, x: number, y: number, w: number, h: number, ink: string, /** thickens fine letters that are seen from afar */ bold = 0) {
  if (img) { const k = Math.min(w / img.naturalWidth, h / img.naturalHeight), a = img.naturalWidth * k, b = img.naturalHeight * k; try { for (const [u, v] of bold ? [[-bold, 0], [bold, 0], [0, -bold], [0, bold]] as const : [[0, 0]] as const) g.drawImage(img, x - a / 2 + u, y - b / 2 + v, a, b); return; } catch { /* a picture that may not be read: the name */ } }
  let px = h * 0.8; g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; do { px -= 3; g.font = `400 ${px}px "Playfair Display Variable", Georgia, serif`; } while (g.measureText(name).width > w && px > 20); g.fillText(name, x, y); g.textBaseline = "alphabetic";
}
function usePrint(kind: "carton" | "plain" | "label" = "carton") {
  const { name } = useShopMark(), img = useLogo(), tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 640; const g = c.getContext("2d")!;
    if (kind === "label") { g.fillStyle = "#fffaf3"; g.beginPath(); g.roundRect(60, 130, 904, 380, 60); g.fill(); }
    sign(g, img, name, 512, kind === "carton" ? 262 : 320, kind === "label" ? 780 : 900, kind === "carton" ? 300 : 260, "#5c2433", kind === "label" ? 3 : 1);
    if (kind === "carton") { g.fillStyle = g.strokeStyle = "#6f4523"; for (const x of [120, 192]) { g.lineWidth = 11; g.beginPath(); g.moveTo(x, 590); g.lineTo(x, 490); g.moveTo(x - 26, 520); g.lineTo(x, 488); g.lineTo(x + 26, 520); g.stroke(); } g.save(); g.translate(80, 24); g.beginPath(); g.moveTo(790, 560); g.bezierCurveTo(700, 500, 740, 440, 790, 482); g.bezierCurveTo(840, 440, 880, 500, 790, 560); g.fill(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, [name, img, kind]);
  useEffect(() => () => tex.dispose(), [tex]); return tex;
}
const Print = ({ s, map, ...p }: { s: [number, number]; map: THREE.Texture; position?: [number, number, number]; rotation?: [number, number, number] }) => <mesh {...p}><planeGeometry args={s} /><meshStandardMaterial key={map.uuid} map={map} transparent roughness={0.9} polygonOffset polygonOffsetFactor={-2} /></mesh>;
type Flaps = { f: THREE.Group | null; b: THREE.Group | null; l: THREE.Group | null; r: THREE.Group | null };
const W = 2.2, H = 1.02, D = 0.9675, TH = 0.045;
const Panel = ({ s, p, c = CARD }: { s: [number, number, number]; p: [number, number, number]; c?: string }) => <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><Mat c={c} r={0.86} /></mesh>;
function Carton({ flaps }: { flaps: RefObject<Flaps> }) {
  const print = usePrint(), hold = (k: keyof Flaps) => (e: THREE.Group | null) => { flaps.current![k] = e; };
  return <group>
    <Panel s={[W, TH, D]} p={[0, TH / 2, 0]} c={CARD_IN} /><Panel s={[W, H, TH]} p={[0, H / 2, D / 2]} /><Panel s={[W, H, TH]} p={[0, H / 2, -D / 2]} c={CARD_IN} /><Panel s={[TH, H, D]} p={[-W / 2, H / 2, 0]} /><Panel s={[TH, H, D]} p={[W / 2, H / 2, 0]} c={CARD_EDGE} />
    <mesh position={[0, H / 2, D / 2 + TH / 2 + 0.003]}><planeGeometry args={[W * 0.86, H * 0.86]} /><meshStandardMaterial key={print.uuid} map={print} transparent roughness={0.9} polygonOffset polygonOffsetFactor={-2} /></mesh>
    <group ref={hold("l")} position={[-W / 2, H - 0.02, 0]}><Panel s={[0.72, TH * 0.8, D - 0.05]} p={[0.36, 0, 0]} c={CARD_EDGE} /></group><group ref={hold("r")} position={[W / 2, H - 0.02, 0]}><Panel s={[0.72, TH * 0.8, D - 0.05]} p={[-0.36, 0, 0]} c={CARD_EDGE} /></group>
    <group ref={hold("f")} position={[0, H + 0.018, D / 2]}><Panel s={[W, TH * 0.8, D / 2 - 0.006]} p={[0, 0, -D / 4]} /></group><group ref={hold("b")} position={[0, H + 0.018, -D / 2]}><Panel s={[W, TH * 0.8, D / 2 - 0.006]} p={[0, 0, D / 4]} /></group>
  </group>;
}
/** Any product model, scaled to a height and standing on its own feet. */
function Fit({ h, children }: { h: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), inner = useRef<THREE.Group>(null);
  useLayoutEffect(() => { const o = inner.current!; o.position.set(0, 0, 0); g.current!.scale.setScalar(1); g.current!.updateWorldMatrix(true, true); const inv = g.current!.matrixWorld.clone().invert(), b = new THREE.Box3(); o.traverse((m) => { const x = m as THREE.Mesh; if (!x.isMesh) return; x.castShadow = true; x.geometry.computeBoundingBox(); b.union(x.geometry.boundingBox!.clone().applyMatrix4(x.matrixWorld).applyMatrix4(inv)); }); const s = h / (b.max.y - b.min.y); g.current!.scale.setScalar(s); o.position.y = -b.min.y; }, [h]);
  return <group ref={g}><group ref={inner}>{children}</group></group>;
}
const GOODS: { m: Pick<ModelConfig, "shape" | "tint" | "cap" | "name">; h: number; at: [number, number]; turn: number; t: number }[] = [
  { m: { shape: "dropper", tint: "#e8836d", cap: "#b9764f", name: "Glow Serum" }, h: 0.97, at: [-0.62, -0.05], turn: 0.5, t: 1.7 }, { m: { shape: "jar", tint: "#f3c795", cap: "#b9764f", name: "Cloud Cream" }, h: 0.6, at: [0.5, 0.22], turn: 0.3, t: 2.55 }, { m: { shape: "lipstick", tint: "#c33b4c", cap: "#c99a63", name: "Velvet" }, h: 0.86, at: [0.05, -0.28], turn: 0.4, t: 3.35 }];
const G = 13;
// ───── people ─────
type Look = { skin: string; hair: string; top: string; legs: string; shoes: string; cap?: string };
type Pose = { x: number; z: number; h: number; dist: number; walk: number; hop: number; bend: number; lean: number; grip: number; l: THREE.Vector3; r: THREE.Vector3; wave: number; nod: number; show: boolean; /** 1: elbows out to the sides, for working over an open box. */ out: number; yaw: number; /** 1: the right elbow in front of the body, for writing on a board beside her. */ fore: number };
const still0 = (): Pose => ({ x: 0, z: 0, h: 0, dist: 0, walk: 0, hop: 0, bend: 0, lean: 0, grip: 0, l: V(), r: V(), wave: 0, nod: 0, show: true, out: 0, yaw: 0, fore: 0 });
const HIP = 0.925, LEG = 0.425, UPPER = 0.3, FORE = 0.29, CYCLE = 1.12;
/** The elbow or knee between two points, bent towards `pole`. The end is pulled in when it is out of reach. */
function joint(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) { const d = b.clone().sub(a), n = min(d.length(), l1 + l2 - 0.002); d.normalize(); b.copy(a).addScaledVector(d, n); const k = (l1 * l1 - l2 * l2 + n * n) / (2 * n), up = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return a.clone().addScaledVector(d, k).addScaledVector(up, sqrt(max(0, l1 * l1 - k * k))); }
const between = (m: THREE.Object3D | null, a: THREE.Vector3, b: THREE.Vector3) => { if (!m) return; m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); };
type Api = { set(p: Pose): void };
/** A test puts an object here and reads where the arms are. */
const WATCH = window as unknown as { KT_ARMS?: Record<string, number[][]>; KT_BOX?: number[] };
function Person({ look: k, api, female }: { look: Look; api: RefObject<Api | null>; female?: boolean }) {
  const root = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null), part3 = useRef<Record<string, THREE.Object3D | null>>({}), put = (n: string) => (e: THREE.Object3D | null) => { part3.current[n] = e; };
  api.current = { set(p) {
    const g = root.current!, q = part3.current; g.visible = p.show; if (!p.show) return; g.position.set(p.x, p.hop, p.z); g.rotation.y = p.h;
    const u0 = p.dist / CYCLE, hip = HIP - p.bend - 0.04 * p.walk - 0.02 * p.walk * (1 - cos(4 * PI * u0)); let swing = 0;
    for (const [n, s] of [["L", 1], ["R", -1]] as const) {
      // While a foot is on the ground it moves back exactly as fast as the body moves on, so it never slides.
      const u = (((u0 + (s < 0 ? 0.5 : 0)) % 1) + 1) % 1, v = (u - 0.5) * 2, z = (u < 0.5 ? 0.25 - u : -0.25 + 0.5 * soft(v)) * CYCLE * p.walk, lift = u < 0.5 ? 0 : sin(PI * v) * 0.12 * p.walk; if (s > 0) swing = z;
      const a = V(s * 0.095, hip, 0), f = V(s * 0.095, 0.085 + lift, z), knee = joint(a, f, LEG, LEG, V(0, 0, 1)); between(q[`thigh${n}`]!, a, knee); between(q[`shin${n}`]!, knee, f); q[`knee${n}`]!.position.copy(knee); q[`foot${n}`]!.position.copy(f); q[`foot${n}`]!.rotation.x = (u < 0.5 ? 0 : v < 0.5 ? 0.55 * sin(PI * v) : -0.3 * sin(PI * v)) * p.walk;
    }
    body.current!.position.y = hip; body.current!.rotation.x = p.lean + 0.05 * p.walk; body.current!.rotation.y = -swing * 0.35; const ln = p.lean + 0.05 * p.walk, sy = hip + 0.5 * cos(ln), sz = 0.5 * sin(ln);
    head.current!.position.set(0, hip + 0.8 * cos(ln), 0.8 * sin(ln) * 0.9); head.current!.rotation.set(p.nod, p.yaw, 0);
    const c = cos(p.h), s0 = sin(p.h), local = (w: THREE.Vector3) => { const dx = w.x - p.x, dz = w.z - p.z; return V(dx * c - dz * s0, w.y - p.hop, dx * s0 + dz * c); };
    for (const [n, s] of [["L", 1], ["R", -1]] as const) {
      const a = V(s * 0.225, sy, sz), free = V(s * 0.29, sy - 0.54 + abs(swing) * 0.12, sz + s * -swing * 0.95 + 0.05), to = free.lerp(local(s > 0 ? p.l : p.r), p.grip); if (s < 0 && p.wave > 0) to.lerp(V(-0.4 + 0.1 * sin(p.wave * 16), sy + 0.46, 0.16), soft(min(1, p.wave)));
      const elbow = joint(a, to, UPPER, FORE, V(s * mix(0.55, 1, p.out), mix(-0.75, 0.3, p.out), mix(mix(-0.5, -0.55, p.out), 0.75, s < 0 ? p.fore : 0))); if (WATCH.KT_ARMS) WATCH.KT_ARMS[n] = [a, elbow, to].map((v) => g.localToWorld(v.clone()).toArray()); between(q[`upper${n}`]!, a, elbow); between(q[`fore${n}`]!, elbow, to); q[`elbow${n}`]!.position.copy(elbow); q[`hand${n}`]!.position.copy(to); q[`sh${n}`]!.position.copy(a);
    }
  } };
  const limb = (n: string, r: number, l: number, c: string) => <mesh ref={put(n)} castShadow><capsuleGeometry args={[r, l, 6, 16]} /><Mat c={c} /></mesh>, ball = (n: string, r: number, c: string) => <mesh ref={put(n)} castShadow><sphereGeometry args={[r, 20, 16]} /><Mat c={c} /></mesh>;
  return <group ref={root}>
    {(["L", "R"] as const).map((n) => <group key={n}>{limb(`thigh${n}`, 0.088, LEG - 0.03, k.legs)}{limb(`shin${n}`, 0.07, LEG - 0.04, k.legs)}{ball(`knee${n}`, 0.08, k.legs)}<group ref={put(`foot${n}`)}><mesh position={[0, -0.03, 0.055]} scale={[0.75, 0.55, 1.45]} castShadow><sphereGeometry args={[0.1, 20, 14]} /><Mat c={k.shoes} r={0.5} /></mesh></group>
      {ball(`sh${n}`, 0.09, k.top)}{limb(`upper${n}`, 0.072, UPPER - 0.05, k.top)}{ball(`elbow${n}`, 0.06, k.skin)}{limb(`fore${n}`, 0.052, FORE - 0.05, k.skin)}<group ref={put(`hand${n}`)}><mesh castShadow><sphereGeometry args={[0.07, 18, 14]} /><Mat c={k.skin} /></mesh></group></group>)}
    <group ref={body}><mesh position={[0, 0.27, 0]} scale={[1.12, 1, 0.82]} castShadow><capsuleGeometry args={[0.185, 0.3, 10, 24]} /><Mat c={k.top} /></mesh><mesh position={[0, -0.01, 0]} scale={[1.08, 0.7, 0.86]} castShadow><sphereGeometry args={[0.18, 22, 16]} /><Mat c={k.legs} /></mesh><mesh position={[0, 0.58, 0]}><cylinderGeometry args={[0.065, 0.075, 0.16, 18]} /><Mat c={k.skin} /></mesh>{k.cap && <mesh position={[0.09, 0.37, 0.148]} rotation-x={-0.12}><boxGeometry args={[0.1, 0.06, 0.012]} /><Mat c="#ffffff" /></mesh>}</group>
    <group ref={head}>
      <mesh castShadow scale={[0.95, 1.04, 0.96]}><sphereGeometry args={[0.215, 32, 24]} /><Mat c={k.skin} /></mesh><mesh position={[0, -0.015, 0.212]} castShadow><sphereGeometry args={[0.03, 14, 10]} /><Mat c={k.skin} /></mesh>
      {[-1, 1].map((s) => <group key={s}><mesh position={[s * 0.077, 0.03, 0.19]} scale={[0.8, 1.15, 0.5]}><sphereGeometry args={[0.03, 14, 10]} /><Mat c="#241a17" r={0.2} /></mesh><mesh position={[s * 0.206, -0.01, 0.01]} castShadow><sphereGeometry args={[0.042, 14, 10]} /><Mat c={k.skin} /></mesh><mesh position={[s * 0.078, 0.092, 0.196]} rotation-z={PI / 2 + s * -0.12}><capsuleGeometry args={[0.009, 0.045, 4, 8]} /><Mat c={k.hair} /></mesh><mesh position={[s * 0.115, -0.045, 0.172]} scale={[1, 0.7, 0.35]}><sphereGeometry args={[0.035, 12, 8]} /><Mat c="#e08a72" /></mesh></group>)}
      <mesh position={[0, -0.062, 0.187]} rotation={[0.25, 0, PI]}><torusGeometry args={[0.058, 0.0105, 8, 24, PI]} /><Mat c="#8c3b3b" /></mesh>
      <mesh position={[0, 0.045, -0.03]} rotation-x={-0.35} castShadow><sphereGeometry args={[0.234, 32, 20, 0, PI * 2, 0, PI * 0.52]} /><Mat c={k.hair} r={0.55} /></mesh>
      {female && <><mesh position={[0, -0.1, -0.115]} scale={[1.12, 1.25, 0.72]} castShadow><sphereGeometry args={[0.205, 28, 20]} /><Mat c={k.hair} r={0.55} /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.19, -0.1, -0.02]} rotation-z={s * 0.08} castShadow><capsuleGeometry args={[0.055, 0.19, 6, 14]} /><Mat c={k.hair} r={0.55} /></mesh>)}</>}
      {k.cap && <><mesh position={[0, 0.075, -0.008]} castShadow><sphereGeometry args={[0.243, 32, 18, 0, PI * 2, 0, PI * 0.48]} /><Mat c={k.cap} /></mesh><mesh position={[0, 0.088, 0.205]} rotation-x={0.12} scale={[1, 0.1, 0.85]} castShadow><sphereGeometry args={[0.17, 24, 14]} /><Mat c={k.cap} /></mesh></>}
    </group>
  </group>;
}

// ───── the street ─────
const Tree = ({ p, s = 1 }: { p: [number, number, number]; s?: number }) => <group position={p} scale={s}><mesh position={[0, 0.45, 0]} castShadow><cylinderGeometry args={[0.09, 0.13, 0.9, 12]} /><Mat c="#8a5a3c" /></mesh>{([[0, 1.35, 0, 0.62], [-0.38, 1.05, 0.1, 0.42], [0.4, 1.1, 0.05, 0.44], [0.05, 1.85, 0, 0.42]] as const).map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} castShadow><sphereGeometry args={[r, 24, 18]} /><Mat c={i % 2 ? "#74b65f" : "#63a852"} r={0.9} /></mesh>)}</group>;
function Van({ group, wheels, driver }: { driver?: boolean; group: RefObject<THREE.Group | null>; wheels: RefObject<(THREE.Group | null)[]> }) {
  const print = usePrint("plain");
  return <group ref={group}>
    <RoundedBox args={[2.05, 1.5, 1.15]} radius={0.12} position={[-0.42, 1.12, 0]} castShadow receiveShadow><Mat c="#f2b53c" r={0.45} /></RoundedBox><RoundedBox args={[0.98, 1.05, 1.1]} radius={0.16} position={[0.95, 0.88, 0]} castShadow receiveShadow><Mat c="#ef6c3b" r={0.4} /></RoundedBox><RoundedBox args={[3, 0.26, 1.13]} radius={0.08} position={[-0.02, 0.4, 0]} castShadow><Mat c="#ef6c3b" r={0.4} /></RoundedBox>
    <mesh position={[-0.42, 1.15, 0.581]}><planeGeometry args={[1.65, 1.03]} /><meshStandardMaterial key={print.uuid} map={print} transparent roughness={0.6} polygonOffset polygonOffsetFactor={-2} /></mesh>
    <RoundedBox args={[0.52, 0.42, 1.125]} radius={0.06} position={[1.02, 1.08, 0]}><Mat c="#a9dcec" r={0.12} /></RoundedBox>{driver && <group position={[1, 1.05, 0.566]} scale={[1, 1, 0.12]}><mesh><sphereGeometry args={[0.115, 24, 18]} /><Mat c="#c98f63" /></mesh><mesh position={[0, 0.03, 0.02]}><sphereGeometry args={[0.125, 24, 14, 0, PI * 2, 0, PI * 0.45]} /><Mat c="#2468b3" /></mesh><mesh position={[0.13, 0.055, 0.02]}><boxGeometry args={[0.13, 0.022, 0.1]} /><Mat c="#2468b3" /></mesh><mesh position={[0.06, -0.005, 0.12]}><sphereGeometry args={[0.013, 10, 8]} /><Mat c="#241a17" /></mesh><mesh position={[-0.02, -0.15, -0.02]} scale={[1.2, 0.5, 1]}><sphereGeometry args={[0.13, 20, 14]} /><Mat c="#2f7fd0" /></mesh></group>}<RoundedBox args={[0.06, 0.44, 0.92]} radius={0.03} position={[1.42, 1.08, 0]}><Mat c="#a9dcec" r={0.12} /></RoundedBox>
    {[-0.36, 0.36].map((z) => <mesh key={z} position={[1.45, 0.62, z]} rotation-z={PI / 2}><cylinderGeometry args={[0.085, 0.085, 0.04, 20]} /><meshStandardMaterial color="#fff3c4" emissive="#ffdf80" emissiveIntensity={0.7} /></mesh>)}
    {([[-0.95, 0.53], [0.86, 0.53], [-0.95, -0.53], [0.86, -0.53]] as const).map(([x, z], i) => <group key={i} ref={(e) => { wheels.current![i] = e; }} position={[x, 0.3, z]}><mesh rotation-x={PI / 2} castShadow><cylinderGeometry args={[0.3, 0.3, 0.2, 32]} /><Mat c="#2b2724" r={0.9} /></mesh><mesh rotation-x={PI / 2}><cylinderGeometry args={[0.15, 0.15, 0.215, 20]} /><Mat c="#e7e2da" r={0.3} m={0.4} /></mesh>{[0, 1, 2].map((k) => <mesh key={k} rotation-z={(k * PI) / 3} position={[0, 0, z > 0 ? 0.11 : -0.11]}><boxGeometry args={[0.24, 0.03, 0.008]} /><Mat c="#8f8a83" /></mesh>)}</group>)}
  </group>;
}
const DOOR = 2.72, FRONT = -1.3;
function House({ door, glow }: { door: RefObject<THREE.Group | null>; glow: RefObject<THREE.MeshStandardMaterial | null> }) {
  const roof = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-1.75, 0); s.lineTo(0, 1.25); s.lineTo(1.75, 0); s.lineTo(1.5, -0.02); s.lineTo(0, 1.02); s.lineTo(-1.5, -0.02); return new THREE.ExtrudeGeometry(s, { depth: 2.1, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }); }, []), gable = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-1.42, 0); s.lineTo(0, 1.04); s.lineTo(1.42, 0); return new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false }); }, []);
  return <group position={[3.15, 0, FRONT]}>
    <mesh position={[0, 1.1, -0.8]} castShadow receiveShadow><boxGeometry args={[2.8, 2.2, 1.6]} /><Mat c="#f6dfbd" /></mesh><mesh geometry={gable} position={[0, 2.18, -1.6]} castShadow><Mat c="#f6dfbd" /></mesh><mesh geometry={roof} position={[0, 2.15, -1.85]} castShadow receiveShadow><Mat c="#e2583c" r={0.6} /></mesh><mesh position={[0.85, 3, -0.9]} castShadow><boxGeometry args={[0.32, 0.9, 0.32]} /><Mat c="#c98a5c" /></mesh>
    <mesh position={[DOOR - 3.15, 0.98, 0.006]}><planeGeometry args={[0.86, 1.96]} /><meshBasicMaterial color="#4a2f22" /></mesh>{([[-0.47, 0.99, 0.1, 2.04], [0.47, 0.99, 0.1, 2.04], [0, 2.02, 1.04, 0.1]] as const).map(([x, y, w, h], i) => <mesh key={i} position={[DOOR - 3.15 + x, y, 0.03]} castShadow><boxGeometry args={[w, h, 0.09]} /><Mat c="#fffaf0" /></mesh>)}
    <group ref={door} position={[DOOR - 3.15 - 0.42, 0, 0.03]}><mesh position={[0.42, 0.98, 0]} castShadow><boxGeometry args={[0.84, 1.94, 0.05]} /><Mat c="#2f7f86" r={0.5} /></mesh>{[0.52, 1.36].map((y) => <mesh key={y} position={[0.42, y, 0.03]}><boxGeometry args={[0.54, y > 1 ? 0.78 : 0.56, 0.015]} /><Mat c="#3b959c" r={0.5} /></mesh>)}<mesh position={[0.74, 0.95, 0.055]}><sphereGeometry args={[0.038, 16, 12]} /><Mat c="#f1c05d" r={0.25} m={0.6} /></mesh></group>
    <mesh position={[0.68, 1.32, 0.012]}><planeGeometry args={[0.8, 0.8]} /><meshStandardMaterial ref={glow} color="#9fd6e6" roughness={0.2} emissive="#ffc863" emissiveIntensity={0} /></mesh>{([[0.68, 1.75, 0.96, 0.09], [0.68, 0.89, 1.04, 0.1], [0.25, 1.32, 0.09, 0.94], [1.11, 1.32, 0.09, 0.94], [0.68, 1.32, 0.05, 0.8], [0.68, 1.32, 0.8, 0.05]] as const).map(([x, y, w, h], i) => <mesh key={i} position={[x, y, 0.035]}><boxGeometry args={[w, h, 0.07]} /><Mat c="#fffaf0" /></mesh>)}
    {([[0.55, 0.2, 0.28], [0.95, 0.24, 0.34], [1.35, 0.19, 0.27], [-1.28, 0.22, 0.3]] as const).map(([x, y, r], i) => <mesh key={i} position={[x, y, 0.3]} castShadow><sphereGeometry args={[r, 20, 16]} /><Mat c={i % 2 ? "#5fa24f" : "#77b863"} r={0.95} /></mesh>)}
  </group>;
}
const way = (p: [number, number][]) => new THREE.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z)), false, "centripetal");
const MEET = 0.67, LINE = 0.35;
const OUT = way([[-3.7, -1.15], [-2.7, -1.12], [-1.75, -0.35], [-1.15, 0.25], [-MEET, LINE]]), HOME = way([[DOOR, FRONT - 0.75], [DOOR, FRONT + 0.35], [2.2, 0.05], [1.4, 0.3], [MEET, LINE]]);
const turn = (a: number, b: number, k: number) => a + Math.atan2(sin(b - a), cos(b - a)) * k;
/** Sets off gently, keeps an even pace and slows down: how far along the path at time k. */
const pace = (k: number) => { const r = 0.16, v = 1 / (1 - r); return k < r ? (v * k * k) / (2 * r) : k > 1 - r ? 1 - (v * (1 - k) ** 2) / (2 * r) : v * (k - r / 2); };
const DELIVER = 17;
function Handover({ still }: { still: boolean }) {
  const van = useRef<THREE.Group>(null), wheels = useRef<(THREE.Group | null)[]>([]), door = useRef<THREE.Group>(null), glow = useRef<THREE.MeshStandardMaterial>(null), box = useRef<THREE.Group>(null), hearts = useRef<(THREE.Mesh | null)[]>([]), him = useRef<Api>(null), her = useRef<Api>(null), a = useRef(still0()).current, b = useRef(still0()).current, print = usePrint();
  const len = useMemo(() => [OUT.getLength(), HOME.getLength()] as const, []), heart = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, -0.17); s.bezierCurveTo(-0.3, 0.02, -0.17, 0.23, 0, 0.1); s.bezierCurveTo(0.17, 0.23, 0.3, 0.02, 0, -0.17); return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 }); }, []);
  const walk = (p: Pose, c: THREE.CatmullRomCurve3, l: number, t: number, from: number, to: number, back: number, home: number, face: number) => {
    const there = part(t, from, to), gone = part(t, back, home), u = gone > 0 ? 1 - pace(gone) : pace(there), at = c.getPointAt(cl(u)), d = c.getTangentAt(cl(u, 0.001, 0.999)); p.x = at.x; p.z = at.z; p.dist = gone > 0 ? (1 - u) * l : u * l;
    const h = Math.atan2(d.x, d.z); p.h = gone > 0 ? h + PI : turn(h, face, go(t, to - 0.45, to)); if (t > back - 0.55 && gone <= 0) p.h = turn(face, Math.atan2(-c.getTangentAt(0.999).x, -c.getTangentAt(0.999).z), go(t, back - 0.55, back));
    const k = gone > 0 ? gone : there; p.walk = k <= 0 || k >= 1 ? 0 : min(1, k / 0.12, (1 - k) / 0.12); p.walk = soft(p.walk);
  };
  useClock(DELIVER, still, 6.35, (t) => {
    const come = part(t, 0, 2.1), off = part(t, 13.4, 16.2), vx = -3.75 - 8 * (1 - come) ** 2 - 8.5 * off * off, brake = come >= 1 && t < 3 ? 0.03 * Math.exp(-5 * (t - 2.1)) * sin(18 * (t - 2.1)) : 0; van.current!.position.set(vx, 0, -0.25); van.current!.rotation.z = brake; wheels.current.forEach((w) => { if (w) w.rotation.z = -vx / 0.3; });
    door.current!.rotation.y = -1.9 * (go(t, 3, 3.7) - go(t, 12.2, 12.9)); glow.current!.emissiveIntensity = 0.9 * (go(t, 12.4, 13.2) - go(t, 16.2, 17));
    walk(a, OUT, len[0], t, 2.5, 5.5, 9.4, 12.5, PI / 2); walk(b, HOME, len[1], t, 3.6, 5.6, 9.5, 11.9, -PI / 2); a.show = t > 2.3 && t < 12.7; b.show = t > 3.2 && t < 12.3;
    // Two happy little jumps: bend, take off, fly, land.
    const jump = (s: number) => { const q = t - s; return q < 0 || q > 0.62 ? [0, 0] : q < 0.16 ? [0, 0.09 * sin((PI / 2) * (q / 0.16))] : q < 0.5 ? [max(0, 1.95 * (q - 0.16) - 5.74 * (q - 0.16) ** 2), 0] : [0, 0.08 * sin(PI * ((q - 0.5) / 0.12))]; }, j1 = jump(7.5), j2 = jump(8.2); b.hop = j1[0]! + j2[0]!; b.bend = j1[1]! + j2[1]!;
    const reach = go(t, 5.6, 6.1) - go(t, 6.75, 7.1), bob = (p: Pose) => 0.018 * p.walk * cos((4 * PI * p.dist) / CYCLE); a.lean = 0.12 * reach; b.lean = 0.1 * (go(t, 5.75, 6.15) - go(t, 6.6, 7)); a.nod = 0.12 * reach; b.nod = 0.22 * (go(t, 6, 6.4) - go(t, 7.1, 7.5)); a.wave = part(t, 7.4, 7.8) - part(t, 8.6, 8.9); if (a.wave > 0) a.wave += max(0, t - 7.8) * 0.9 * (t < 8.6 ? 1 : 0);
    const chest = (p: Pose, f: number) => V(p.x + sin(p.h) * f, 1.08 + bob(p) + p.hop - p.bend, p.z + cos(p.h) * f), mid = V(0, 1.13, LINE), P = t < 5.6 ? chest(a, 0.4) : t < 6.65 ? chest(a, 0.4).lerp(mid, go(t, 5.6, 6.1)) : mid.clone().lerp(chest(b, 0.4), go(t, 6.65, 7.15)), yaw = t < 6.3 ? a.h : b.h + PI;
    box.current!.visible = t > 2.3 && t < 12.3; box.current!.position.copy(P); box.current!.rotation.y = yaw - PI / 2;
    // Each hand lies flat against its own side of the box: the courier towards the back, the customer towards the front.
    const hand = (p: Pose, along: number) => { const fx = sin(p.h), fz = cos(p.h), lx = cos(p.h), lz = -sin(p.h), y = P.y - 0.05; p.l.set(P.x + lx * 0.245 + fx * along, y, P.z + lz * 0.245 + fz * along); p.r.set(P.x - lx * 0.245 + fx * along, y, P.z - lz * 0.245 + fz * along); };
    hand(a, -0.09); hand(b, -0.09); a.grip = 1 - go(t, 6.6, 6.95); b.grip = go(t, 5.75, 6.2); him.current!.set(a); her.current!.set(b);
    hearts.current.forEach((h, i) => { if (!h) return; const q = part(t, 7.2 + i * 0.28, 9 + i * 0.28), home = part(t, 12.7 + i * 0.35, 14.9 + i * 0.35), k = q > 0 && q < 1 ? q : home; h.visible = k > 0 && k < 1; h.position.set((q < 1 ? MEET : 4) + (i - 1) * 0.24 + sin(k * 7 + i) * 0.1, (q < 1 ? 1.95 : 3.35) + k * 1.05, q < 1 ? LINE : -2); h.scale.setScalar(sin(PI * min(1, k * 1.5 + 0.02) * 0.5) * (1 - k * k) * 0.95 + 0.001); h.rotation.y = sin(k * 6 + i) * 0.5; });
  });
  return <group>
    <mesh rotation-x={-PI / 2} position={[0, 0, -4]} receiveShadow><planeGeometry args={[60, 22]} /><Mat c="#9fd187" r={1} /></mesh><mesh rotation-x={-PI / 2} position={[-6.2, 0.004, -0.25]} receiveShadow><planeGeometry args={[12.2, 1.9]} /><Mat c="#8d9794" r={1} /></mesh>{Array.from({ length: 9 }, (_, i) => <mesh key={i} rotation-x={-PI / 2} position={[-0.75 - i * 1.3 + 0.2, 0.008, -0.25]}>{i > 0 && <planeGeometry args={[0.6, 0.07]} />}<Mat c="#f7f2e6" /></mesh>)}
    {([[2.72, -0.95, 0.95, 0.42], [2.62, -0.4, 0.8, 0.44], [2.15, 0.08, 0.78, 0.46], [1.42, 0.32, 0.72, 0.46], [0.6, 0.4, 0.75, 0.46], [-0.25, 0.4, 0.75, 0.46]] as const).map(([x, z, w, d], i) => <mesh key={i} position={[x, 0.012, z]} scale={[w, 1, d * 1.15]} receiveShadow><cylinderGeometry args={[0.5, 0.52, 0.03, 24]} /><Mat c="#eee4d2" r={0.95} /></mesh>)}
    <Tree p={[0.2, 0, -2.6]} s={1.15} /><Tree p={[-1.5, 0, -3.8]} s={1.35} /><Tree p={[6, 0, -2.6]} s={1.3} /><Tree p={[-5.6, 0, -3.2]} s={1.2} /><Tree p={[-8.2, 0, -2.8]} /><Tree p={[8.4, 0, -3.2]} s={1.2} /><Tree p={[10.6, 0, -2.4]} /><Tree p={[-10.8, 0, -3.4]} s={1.3} />
    <House door={door} glow={glow} /><Van group={van} wheels={wheels} />
    <Person api={him} look={{ skin: "#c98f63", hair: "#2a1d18", top: "#2f7fd0", legs: "#3a4152", shoes: "#26211f", cap: "#2468b3" }} /><Person api={her} female look={{ skin: "#d6a075", hair: "#2b1b17", top: "#d9577d", legs: "#4a4763", shoes: "#f4ede4" }} />
    <group ref={box}><RoundedBox args={[0.44, 0.36, 0.42]} radius={0.018} castShadow receiveShadow><Mat c={CARD} r={0.85} /></RoundedBox><mesh position={[0, 0.183, 0]}><boxGeometry args={[0.444, 0.006, 0.08]} /><Mat c="#ecd6a8" r={0.3} /></mesh>{[0, PI].map((r) => <mesh key={r} rotation-y={r} position={[0, 0, r ? -0.2115 : 0.2115]}><planeGeometry args={[0.43, 0.269]} /><meshStandardMaterial key={print.uuid} map={print} transparent roughness={0.9} polygonOffset polygonOffsetFactor={-2} /></mesh>)}</group>
    {[0, 1, 2].map((i) => <mesh key={i} ref={(e) => { hearts.current[i] = e; }} geometry={heart} visible={false}><Mat c={i % 2 ? "#ff7f9c" : "#e8415f"} r={0.3} /></mesh>)}
  </group>;
}
// ───── the order comes in: products land in the shop's own bag ─────
const PLACE = 7;
function Bagging({ still }: { still: boolean }) {
  const bag = useRef<THREE.Group>(null), goods = useRef<(THREE.Group | null)[]>([]), heart = useRef<THREE.Mesh>(null), { name } = useShopMark(), print = usePrint("label"), shape = useHeart(0.07), w = 1.7, h = 1.75, d = 0.95, at = [0.55, 1.45, 2.35];
  const sides = useMemo(() => { const g = new THREE.BufferGeometry(), t = 1.04, p = [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]].map(([x, , z]) => [x!, z!] as const), v: number[] = []; p.forEach(([x, z], i) => { const [x2, z2] = p[(i + 1) % 4]!; v.push(x, 0, z, x2, 0, z2, x2 * t, h, z2 * t, x, 0, z, x2 * t, h, z2 * t, x * t, h, z * t); }); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }, []);
  useClock(PLACE, still, 1.75, (t) => {
    // The things stand on soft paper inside, so they look out over the edge.
    let squash = 0; at.forEach((s, i) => { const o = goods.current[i]; if (!o) return; const g = 7, h0 = 3.6, end = sqrt((2 * h0) / g), q = t - s, l = q - end, v = 0.2 * g * end, y = q < end ? h0 - (g * max(0, q) ** 2) / 2 : l < (2 * v) / g ? v * l - (g * l * l) / 2 : 0; o.visible = q > 0; o.position.set([-0.42, 0.34, 0.04][i]!, [1.02, 1.38, 1.1][i]! + y, [0.05, -0.02, -0.2][i]!); o.rotation.set(y * 0.1, i + y * 0.7, [0.12, -0.1, -0.05][i]! + y * 0.12); if (l > 0) squash += 0.07 * Math.exp(-6 * l) * cos(19 * l); });
    const hop = (a: number) => { const q = t - a; return q > 0 && q < 0.5 ? 2.6 * q - 5.2 * q * q : 0; }, y = hop(4) + hop(4.5) * 0.6, big = still ? 1 : min(1, 1.12 * soft(part(t, 0, 0.4)) - 0.12 * part(t, 0.3, 0.45)) * (1 - soft(part(t, 6.55, 6.95))) + 0.001; bag.current!.position.y = y; bag.current!.scale.set((1 + squash * 0.5) * big, (1 - squash) * big, (1 + squash * 0.5) * big); bag.current!.rotation.set(0, -0.35, y * 0.12 * sin(t * 9));
    const k = part(t, 4.1, 6.4); heart.current!.visible = k > 0 && k < 1; heart.current!.position.set(0, 2.45 + 0.45 * soft(min(1, k * 1.6)), 0); heart.current!.scale.setScalar(1.25 * min(1, k * 7) * (1 - part(k, 0.8, 1)) + 0.001); heart.current!.rotation.y = k * 9;
  });
  return <group><mesh rotation-x={-PI / 2} receiveShadow><circleGeometry args={[2.3, 64]} /><Mat c="#fff8f0" r={0.95} /></mesh><mesh position={[0, -0.13, 0]}><cylinderGeometry args={[2.3, 2.3, 0.25, 64]} /><Mat c="#f1ddcd" /></mesh>
    <group ref={bag}>{GOODS.map((g, i) => <group key={g.m.shape} ref={(e) => { goods.current[i] = e; }}><Fit h={[1.12, 0.62, 1.02][i]!}><ProductModel model={{ ...g.m, brand: name }} finish="fast" /></Fit></group>)}{Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[-0.7 + (i % 6) * 0.28, 1.6 + (i % 2) * 0.07, i < 6 ? 0.3 : -0.3]} rotation={[i, i * 2, i * 3]} scale={[1, 0.8, 0.6]}><icosahedronGeometry args={[0.2, 0]} /><meshStandardMaterial color={i % 3 ? "#fff1ec" : "#fbd9d0"} flatShading roughness={0.95} /></mesh>)}<mesh geometry={sides} castShadow receiveShadow><meshStandardMaterial color="#e9a48f" roughness={0.75} side={THREE.DoubleSide} envMapIntensity={0.5} /></mesh><mesh position={[0, 0.02, 0]}><boxGeometry args={[w, 0.04, d]} /><Mat c="#d98d77" /></mesh><mesh position={[0, 0.85, d / 2 + 0.03]} rotation-x={0.012}><planeGeometry args={[1.5, 0.94]} /><meshStandardMaterial key={print.uuid} map={print} transparent roughness={0.8} polygonOffset polygonOffsetFactor={-3} /></mesh>
      {[-1, 1].map((s) => <group key={s} position={[0, h - 0.02, s * (d / 2 + 0.03)]}><mesh castShadow><torusGeometry args={[0.32, 0.026, 12, 40, PI]} /><Mat c="#fff3e6" r={0.6} /></mesh>{[-0.32, 0.32].map((x) => <mesh key={x} position={[x, -0.08, 0]}><cylinderGeometry args={[0.026, 0.026, 0.18, 10]} /><Mat c="#fff3e6" /></mesh>)}</group>)}</group>
    <mesh ref={heart} geometry={shape} visible={false}><Mat c="#e8415f" r={0.3} /></mesh></group>;
}
const useHeart = (depth: number) => useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, -0.17); s.bezierCurveTo(-0.3, 0.02, -0.17, 0.23, 0, 0.1); s.bezierCurveTo(0.17, 0.23, 0.3, 0.02, 0, -0.17); return new THREE.ExtrudeGeometry(s, { depth, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 }); }, [depth]);

/** The back room of the shop: the same place for confirming and for packing. */
const Room = () => { const print = usePrint("plain"); return <>
    <mesh position={[0, 1.6, -2.3]} receiveShadow><planeGeometry args={[26, 8]} /><Mat c="#f7e6dc" r={1} /></mesh>{[1.62, 2.35].map((y) => <RoundedBox key={y} args={[15, 0.07, 0.42]} radius={0.025} position={[0, y, -2.02]} castShadow receiveShadow><Mat c="#d9aa7c" /></RoundedBox>)}
    {([[-1.75, 1.655, "#e8836d", 0], [-1.35, 1.655, "#f3c795", 1], [1.2, 1.655, "#a9c8a4", 0], [1.62, 1.655, "#e8836d", 1], [-1.6, 2.385, "#a9c8a4", 1], [1.42, 2.385, "#f3c795", 0], [1.86, 2.385, "#e8836d", 0], [-3.4, 1.655, "#a9c8a4", 1], [-3, 1.655, "#e8836d", 0], [-2.62, 1.655, "#f3c795", 0], [3.1, 1.655, "#f3c795", 1], [3.52, 1.655, "#a9c8a4", 0], [-3.2, 2.385, "#f3c795", 0], [3.3, 2.385, "#a9c8a4", 1]] as const).map(([x, y, c, k], i) => <group key={i} position={[x, y, -2]}>{k ? <><mesh position={[0, 0.1, 0]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.2, 28]} /><Mat c={c} r={0.35} /></mesh><mesh position={[0, 0.235, 0]} castShadow><cylinderGeometry args={[0.158, 0.158, 0.08, 28]} /><Mat c="#b9764f" r={0.3} m={0.4} /></mesh></> : <><mesh position={[0, 0.17, 0]} castShadow><capsuleGeometry args={[0.1, 0.16, 8, 24]} /><Mat c={c} r={0.35} /></mesh><mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.06, 0.06, 0.13, 20]} /><Mat c="#b9764f" r={0.3} m={0.4} /></mesh></>}</group>)}
    <RoundedBox args={[15, 0.09, 1.25]} radius={0.04} position={[0, TOP - 0.045, 0.36]} castShadow receiveShadow><Mat c="#e2b98d" r={0.55} /></RoundedBox><mesh position={[0, 0.42, 0.36]} receiveShadow><boxGeometry args={[14.8, 0.96, 1]} /><Mat c="#fbf1e6" /></mesh>{Array.from({ length: 19 }, (_, i) => (i - 9) * 0.75).map((x) => <mesh key={x} position={[x, 0.42, 0.865]}><boxGeometry args={[0.02, 0.86, 0.01]} /><Mat c="#ead7c3" /></mesh>)}
    {[-2.72, 2.78].map((x, i) => <group key={x} position={[x, TOP, 0.12]} rotation-y={i ? -0.25 : 0.3}><RoundedBox args={[0.8, 0.5, 0.6]} radius={0.02} position={[0, 0.25, 0]} castShadow receiveShadow><Mat c={CARD} r={0.85} /></RoundedBox><RoundedBox args={[0.6, 0.36, 0.48]} radius={0.02} position={[0.05, 0.68, 0]} castShadow receiveShadow><Mat c="#d3ac84" r={0.85} /></RoundedBox>{[[0.503, 0.804], [0.863, 0.604]].map(([y, w]) => <mesh key={y} position={[y! > 0.6 ? 0.05 : 0, y!, 0]}><boxGeometry args={[w!, 0.006, 0.09]} /><Mat c="#ecd6a8" r={0.3} /></mesh>)}<Print s={[0.7, 0.44]} map={print} position={[0, 0.25, 0.304]} /><Print s={[0.52, 0.32]} map={print} position={[0.05, 0.68, 0.244]} /></group>)}
</>; };

// ───── confirmed: someone at the counter ticks the list and stamps it ─────
function useDraw(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, key: string) { const t = useMemo(() => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; }, [key]); useEffect(() => () => t.dispose(), [t]); return t; } // eslint-disable-line react-hooks/exhaustive-deps
const CONFIRM = 8.5, TOP = 0.98, ROWS = [0.13, 0.0, -0.13], TILT = 0.24, SIZE = 0.88, BOARD = V(-0.46, TOP + 0.4, -0.3);
/** A point on the board: right, up, and out of it towards the viewer. */
const on = (u: number, v: number, n = 0) => V(BOARD.x + u * SIZE, BOARD.y + (v * cos(TILT) + n * sin(TILT)) * SIZE, BOARD.z + (n * cos(TILT) - v * sin(TILT)) * SIZE), FACE = 0.016;
function Counter({ still }: { still: boolean }) {
  const me = useRef<Api>(null), p = useRef(still0()).current, pen = useRef<THREE.Group>(null), stamp = useRef<THREE.Group>(null), mark = useRef<THREE.Mesh>(null), badge = useRef<THREE.Group>(null), ticks = useRef<(THREE.Mesh | null)[]>([]), bits = useRef<THREE.InstancedMesh>(null), { name } = useShopMark(), img = useLogo(), print = usePrint(), o = useMemo(() => new THREE.Object3D(), []);
  const paper = useDraw(720, 900, (g) => { g.fillStyle = "#fffdf8"; g.fillRect(0, 0, 720, 900); sign(g, img, name, 360, 150, 620, 150, "#33241d", 3); g.fillStyle = "#c9a46a"; g.fillRect(310, 240, 100, 5); for (let i = 0; i < 3; i++) { const y = 450 - ROWS[i]! * 1161 - 31; g.strokeStyle = "#8b7568"; g.lineWidth = 7; g.strokeRect(80, y, 62, 62); g.fillStyle = ["#e59a86", "#f0c79a", "#c94a5a"][i]!; g.beginPath(); g.roundRect(180, y - 2, 66, 66, 16); g.fill(); g.fillStyle = "#5b483e"; g.beginPath(); g.roundRect(280, y + 8, 270 - i * 40, 17, 8); g.fill(); g.fillStyle = "#cdbfb4"; g.beginPath(); g.roundRect(280, y + 40, 170, 13, 6); g.fill(); } }, `${name}${img ? img.src.length : ""}`);
  const ink = useDraw(512, 512, (g) => { g.strokeStyle = g.fillStyle = "#1f9d63"; g.lineWidth = 20; g.beginPath(); g.arc(256, 256, 226, 0, 7); g.stroke(); g.lineWidth = 7; g.beginPath(); g.arc(256, 256, 194, 0, 7); g.stroke(); g.lineWidth = 44; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(150, 262); g.lineTo(226, 338); g.lineTo(366, 180); g.stroke(); }, "ink");
  const TICK = V(-0.2135, 0, 0), stroke = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.034, 0.004, 0), V(-0.01, -0.028, 0), V(0, -0.032, 0), V(0.05, 0.048, 0)], false, "catmullrom", 0.2), 30, 0.0075, 8), []), curve = stroke.parameters.path as THREE.Curve<THREE.Vector3>;
  useClock(CONFIRM, still, 5.6, (t) => {
    // She writes with her right hand on the board beside her: down into the hook, then up to the right.
    const at = (i: number, k: number, n = 0) => { const c = curve.getPoint(k); return on(TICK.x + c.x, ROWS[i]! + c.y, FACE + 0.004 + n); }, rest = V(-0.02, TOP + 0.02, 0.2), tip = rest.clone(), start = [0.75, 1.5, 2.25];
    ROWS.forEach((_, i) => { const s = start[i]!, k = part(t, s, s + 0.42), a = ticks.current[i]; if (a) { a.visible = k > 0; a.geometry.setDrawRange(0, Math.floor(30 * k) * 48); } if (t >= s - 0.34) { const m = go(t, s - 0.34, s); tip.copy(i ? at(i - 1, 1) : rest).lerp(at(i, 0), m); tip.z += 0.07 * sin(PI * m); if (k > 0) tip.copy(at(i, k)); } });
    const back = go(t, 2.8, 3.2); if (t > 2.8) { tip.lerp(rest, back); tip.z += 0.08 * sin(PI * back); }
    // The stamp: taken from the counter, turned to face the board, pressed on and put back.
    const idle = V(0.2, TOP, 0.2), away = 0.17, up = go(t, 3.4, 4.12), hit = part(t, 4.28, 4.44) ** 2, off = go(t, 4.72, 5), home = go(t, 5, 5.65), face = up * (1 - home), goal = on(0.1, -0.235, FACE + away * (1 - hit) + away * hit * off), st = idle.clone().lerp(goal, face); st.y += 0.16 * sin(PI * up) + 0.16 * sin(PI * home); st.z += 0.1 * sin(PI * up) + 0.1 * sin(PI * home);
    const swing = (PI / 2 - TILT) * face, axis = V(0, cos(swing), sin(swing)); stamp.current!.position.copy(st); stamp.current!.rotation.set(swing, 0, 0); mark.current!.visible = t > 4.44; const jolt = t > 4.44 ? 0.014 * Math.exp(-11 * (t - 4.44)) * sin(50 * (t - 4.44)) : 0;
    const busy = go(t, 0.1, 0.6) - go(t, 5.4, 5.9); p.x = 0.07 + 0.13 * (1 - busy); p.z = -0.4; p.h = 0; p.lean = 0.36 * busy; p.fore = busy; p.yaw = -0.62 * busy; p.nod = 0.2 * busy - 0.04; p.grip = 1; p.hop = 0;
    const lying = t < 0.41 ? 1 - go(t, 0.05, 0.41) : back, penHand = tip.clone().add(V(mix(0.075, 0.1, lying), mix(-0.035, 0.07, lying), mix(0.085, -0.03, lying))), stampHand = st.clone().addScaledVector(axis, 0.18), ease0 = V(-0.12, TOP + 0.08, 0.02); pen.current!.position.copy(tip); pen.current!.rotation.set(mix(0.95, 0, lying), 0, mix(-0.75, -PI / 2 + 0.05, lying));
    p.l.set(0.44, TOP + 0.075, 0.0); p.r.copy(penHand).lerp(ease0, t < 0.41 ? 1 - go(t, 0, 0.36) : go(t, 3.05, 3.25)).lerp(stampHand, go(t, 3.15, 3.4) - go(t, 5.68, 5.92));
    const cheer = go(t, 5.75, 6.2) - go(t, 7.7, 8.2); p.l.lerp(V(0.78, 1.97 + 0.05 * sin(t * 12), -0.06), cheer); p.r.lerp(V(-0.06, 1.97 - 0.05 * sin(t * 12), -0.06), cheer); p.bend = -0.02 * cheer * abs(sin(t * 6)); p.x += 0.23 * cheer; me.current!.set(p);
    const b = part(t, 5, 5.5), s = b <= 0 ? 0 : (b < 1 ? 1.25 * soft(b) - 0.25 * part(b, 0.7, 1) : 1) * (1 - go(t, 7.8, 8.3)); badge.current!.visible = s > 0.002; badge.current!.scale.setScalar(max(0.001, s)); badge.current!.position.set(1.28, 1.98 + 0.04 * sin(t * 2.4) + jolt, 0.1); badge.current!.rotation.y = (1 - soft(b)) * 5 + sin(t * 1.6) * 0.18;
    for (let i = 0; i < 46; i++) { const r = (n: number) => { const x = sin(i * 91.7 + n * 47.3) * 43758.5; return x - Math.floor(x); }, q = t - 5.05 - r(1) * 0.12, vy = 3 + r(2) * 1.9, sx = (r(3) - 0.5) * 3.6, y = 1.6 + vy * q - 3.1 * q * q; o.position.set(0.2 + sx * q * Math.exp(-q * 0.35), y, -0.5 + (r(4) - 0.5) * 1.1); o.rotation.set(q * 7 * r(5) + i, q * 6 * r(6), i); o.scale.setScalar(q > 0 && y > -0.2 ? 1 : 0); o.updateMatrix(); bits.current!.setMatrixAt(i, o.matrix); } bits.current!.instanceMatrix.needsUpdate = true;
  });
  useEffect(() => { const c = new THREE.Color(); for (let i = 0; i < 46; i++) bits.current!.setColorAt(i, c.set(["#ffb72b", "#ff5f86", "#3aa6ff", "#38b776", "#b07cff"][i % 5]!)); bits.current!.instanceColor!.needsUpdate = true; }, []);
  return <group>
    <Room />
    <group position={BOARD} rotation-x={-TILT} scale={SIZE}><RoundedBox args={[0.64, 0.8, 0.02]} radius={0.009} castShadow receiveShadow><Mat c="#a8744b" /></RoundedBox><mesh position={[0, -0.015, 0.0115]} receiveShadow><planeGeometry args={[0.6, 0.75]} /><meshStandardMaterial key={paper.uuid} map={paper} roughness={0.9} /></mesh><RoundedBox args={[0.22, 0.06, 0.04]} radius={0.014} position={[0, 0.385, 0.014]} castShadow><Mat c="#c9a46a" r={0.3} m={0.6} /></RoundedBox>
      {ROWS.map((y, i) => <mesh key={i} ref={(e) => { ticks.current[i] = e; }} geometry={stroke.clone()} position={[TICK.x, y, FACE]}><Mat c="#1f9d63" r={0.5} /></mesh>)}
      <mesh ref={mark} rotation-z={0.16} position={[0.1, -0.235, 0.0135]}><planeGeometry args={[0.24, 0.24]} /><meshStandardMaterial map={ink} transparent roughness={0.9} polygonOffset polygonOffsetFactor={-4} /></mesh></group>
    <RoundedBox args={[0.56, 0.05, 0.2]} radius={0.018} position={[BOARD.x, TOP + 0.024, BOARD.z + 0.1]} castShadow receiveShadow><Mat c="#8f5f3c" /></RoundedBox>
    <group ref={pen}><mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.014, 0.014, 0.27, 14]} /><Mat c="#2f7f86" r={0.35} /></mesh><mesh position={[0, 0.018, 0]} rotation-x={PI}><coneGeometry args={[0.014, 0.036, 14]} /><Mat c="#e9cfa4" /></mesh></group>
    <group ref={stamp} scale={SIZE}><mesh position={[0, 0.025, 0]} castShadow><cylinderGeometry args={[0.115, 0.115, 0.05, 32]} /><Mat c="#2b2724" r={0.5} /></mesh><mesh position={[0, 0.068, 0]} castShadow><cylinderGeometry args={[0.045, 0.11, 0.045, 28]} /><Mat c="#b9764f" r={0.4} /></mesh><mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.03, 0.04, 0.08, 22]} /><Mat c="#b9764f" r={0.4} /></mesh><mesh position={[0, 0.18, 0]} castShadow><sphereGeometry args={[0.052, 24, 18]} /><Mat c="#b9764f" r={0.35} /></mesh></group>
    <group position={[-1.42, TOP + 0.215, 0.3]} rotation-y={0.3}><RoundedBox args={[0.62, 0.42, 0.5]} radius={0.02} castShadow receiveShadow><Mat c={CARD} r={0.85} /></RoundedBox><mesh position={[0, 0, 0.253]}><planeGeometry args={[0.52, 0.34]} /><meshStandardMaterial key={print.uuid} map={print} transparent roughness={0.9} polygonOffset polygonOffsetFactor={-2} /></mesh><mesh position={[0, 0.212, 0]}><boxGeometry args={[0.624, 0.006, 0.1]} /><Mat c="#ecd6a8" r={0.3} /></mesh></group>
    <group position={[1.5, TOP, 0.25]}><mesh position={[0, 0.11, 0]} castShadow><cylinderGeometry args={[0.13, 0.1, 0.22, 24]} /><Mat c="#ffffff" r={0.4} /></mesh>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[sin(i * 1.26) * 0.1, 0.33 + (i % 2) * 0.07, cos(i * 1.26) * 0.1]} rotation={[cos(i * 1.26) * 0.5, 0, -sin(i * 1.26) * 0.5]} scale={[0.5, 1.5, 0.28]} castShadow><sphereGeometry args={[0.12, 16, 12]} /><Mat c={i % 2 ? "#5fa24f" : "#77b863"} /></mesh>)}</group>
    <Person api={me} female look={{ skin: "#d6a075", hair: "#2b1b17", top: "#2f8f96", legs: "#3a4152", shoes: "#26211f" }} />
    <group ref={badge}><mesh rotation-x={PI / 2} castShadow><cylinderGeometry args={[0.36, 0.36, 0.1, 48]} /><Mat c="#24a869" r={0.35} /></mesh><mesh position={[0, 0, 0.03]}><torusGeometry args={[0.33, 0.03, 12, 48]} /><Mat c="#7fe0ad" r={0.35} /></mesh>{([[-0.115, -0.05, PI / 4, 0.17], [0.065, 0.005, -PI / 4, 0.33]] as const).map(([x, y, r, l], i) => <mesh key={i} position={[x, y, 0.075]} rotation-z={r}><capsuleGeometry args={[0.036, l, 6, 14]} /><Mat c="#ffffff" r={0.4} /></mesh>)}</group>
    <instancedMesh ref={bits} args={[undefined, undefined, 46]} frustumCulled={false}><boxGeometry args={[0.05, 0.075, 0.008]} /><meshStandardMaterial roughness={0.6} side={THREE.DoubleSide} /></instancedMesh>
  </group>;
}

// ───── packing, by hand ─────
const PACK = 15.5, BS = 0.43, BD = BS, BZ = 0.045, BW = W * BS, BH = H * BS, DEEP = D * BD, SIDE = 0.72 * BS, RIM = TOP + BH, HANG = 4.5;
const LAY = [{ from: V(0.63, TOP, -0.1), at: V(0.26, 0.02, 0.0), h: 0.36, l: true, t: 0.7 }, { from: V(-0.7, TOP, -0.1), at: V(-0.24, 0.02, 0.0), h: 0.23, l: false, t: 2.15 }, { from: V(0.8, TOP, -0.08), at: V(0.03, 0.02, 0.02), h: 0.31, l: true, t: 3.55 }];
/** From one place to another without cutting the corner: `first` says whether height or place changes first. */
const route = (a: THREE.Vector3, b: THREE.Vector3, k: number, first: "up" | "out") => { const e = first === "up" ? [go(k, 0, 0.54), go(k, 0.46, 1)] : [go(k, 0.46, 1), go(k, 0, 0.54)]; return V(mix(a.x, b.x, e[1]!), mix(a.y, b.y, e[0]!), mix(a.z, b.z, e[1]!)); };
function Packing({ still }: { still: boolean }) {
  const me = useRef<Api>(null), p = useRef(still0()).current, box = useRef<THREE.Group>(null), flaps = useRef<Flaps>({ f: null, b: null, l: null, r: null }), goods = useRef<(THREE.Group | null)[]>([]), tape = useRef<THREE.Group>(null), roll = useRef<THREE.Group>(null), seal = useRef<THREE.Group>(null), love = useRef<(THREE.Mesh | null)[]>([]), heart = useHeart(0.03), { name } = useShopMark();
  useClock(PACK, still, 2.9, (t) => {
    const born = still ? 1 : soft(part(t, 0, 0.4)), gone = go(t, 14.2, 15.3), lift = go(t, 11.75, 12.35) - go(t, 13.2, 13.75), tada = lift * 0.02 * sin(t * 9), B = V(gone * -1.72, TOP + 0.26 * lift + tada, BZ), half = DEEP / 2, back = B.z - half, front0 = B.z + half;
    box.current!.position.copy(B); box.current!.scale.setScalar(max(0.001, born)); box.current!.rotation.y = 0.1 * lift * sin((t - 11.75) * 2.4);
    // Between two jobs her hands lie on the upper edge of the open box, later on its lid.
    const restL = V(0.33, RIM + 0.078, back - 0.02), restR = V(-0.33, RIM + 0.078, back - 0.02), lid = go(t, 8.6, 8.9); for (const h of [restL, restR]) { h.z += 0.1 * lid; h.y += 0.02 * lid; }
    const L = restL.clone(), R = restR.clone(); let look = 0, px = 0, low = 0, jolt = 0;
    LAY.forEach((g, i) => {
      // Straight up until it clears the edge, across, and down into the paper.
      const o = goods.current[i]!, a = g.t, hand = g.l ? L : R, rest = g.l ? restL : restR, inside = g.at.clone().add(B), grip = g.h * 0.72, k = part(t, a + 0.42, a + 1.16), high = RIM + 0.05, at = V(mix(g.from.x, inside.x, go(k, 0.3, 0.76)), k < 0.5 ? mix(g.from.y, high, go(k, 0, 0.42)) : mix(high, inside.y, go(k, 0.66, 1)), mix(g.from.z, inside.z, go(k, 0.3, 0.76))); if (k >= 1) at.copy(inside); o.visible = born > 0.5; o.position.copy(at); o.rotation.set(0, i + k * 0.9, 0); o.scale.setScalar(t > 14.9 ? max(0.001, 1 - part(t, 14.9, 15.2)) : t < 0.4 && !still ? max(0.001, soft(part(t, 0, 0.4))) : 1);
      const hold = V(0, grip + 0.045, -0.02), s = g.l ? 1 : -1; if (t > a && t < a + 1.68) { hand.copy(t < a + 0.42 ? route(rest, g.from.clone().add(hold), part(t, a, a + 0.4), "out") : at.clone().add(hold)); if (t > a + 1.2) hand.copy(route(inside.clone().add(hold), rest, part(t, a + 1.2, a + 1.66), "up")); look += sin(PI * part(t, a, a + 1.66)); }
      const over = go(t, a - 0.1, a + 0.36) - go(t, a + 0.5, a + 0.95); px += s * (0.12 + 0.5 * (abs(g.from.x) - 0.58)) * over; low += 0.1 * over - 0.09 * (go(t, a + 0.75, a + 1.1) - go(t, a + 1.3, a + 1.6)); if (t > a + 1.16) jolt += 0.005 * Math.exp(-10 * (t - a - 1.16)) * sin(44 * (t - a - 1.16));
    });
    box.current!.position.y += jolt;
    // The flaps hang down outside. Both hands lift the small ones over, then the one on her side, then she leans across for the last.
    const side = HANG * (1 - go(t, 5.6, 6.4)), backA = HANG * (1 - go(t, 6.95, 7.6)), front = 2.15 * (1 - go(t, 8.05, 8.6)), f = flaps.current!; f.l!.rotation.z = side; f.r!.rotation.z = -side; f.b!.rotation.x = -backA; f.f!.rotation.x = front;
    const y0 = B.y + BH + 0.02;
    /** A hand on a flap: first round its free edge, then flat on its upper face to press it down. How far along the flap, and how far off it. */
    const held = (a: number, len: number) => { const w = 1 - cl((a - 0.4) / 1); return [len + 0.055 - 0.11 * cl(2 * w - 1), 0.078 * cl(2 * w)] as const; };
    const tipSide = (s: number) => { const w = 1 - cl((side - 0.2) / 1), r = SIDE * 0.72; return V(B.x + s * (BW / 2 - r * cos(side)), y0 + sin(side) * r + 0.08 * cl(2 * w), back - 0.055 + 0.13 * cl(2 * w - 1)); };
    const tipBack = (s: number) => { const [r, n] = held(backA, half); return V(B.x + s * 0.2, y0 + sin(backA) * r + n * cos(backA), back + r * cos(backA) - n * sin(backA)); };
    const tipFront = (s: number) => { const [r, n] = held(front, half); return V(B.x + s * 0.2, y0 + sin(front) * r + n * cos(front), front0 - r * cos(front) + n * sin(front)); };
    const both = (to: (s: number) => THREE.Vector3) => [to(1), to(-1)] as const, take = (from: readonly [THREE.Vector3, THREE.Vector3], to: readonly [THREE.Vector3, THREE.Vector3], k: number, first: "up" | "out") => { L.copy(route(from[0], to[0], k, first)); R.copy(route(from[1], to[1], k, first)); }, rests = [restL, restR] as const;
    if (t > 5.2 && t <= 6.45) take(rests, both(tipSide), part(t, 5.2, 5.6), "out"); else if (t > 6.45 && t <= 7.62) take(both(tipSide), both(tipBack), part(t, 6.45, 6.93), "out"); else if (t > 7.62 && t <= 8.62) { take(both(tipBack), both(tipFront), part(t, 7.62, 8.05), "up"); const m = 0.14 * sin(PI * part(t, 7.62, 8.05)); L.y += m; R.y += m; } else if (t > 8.62 && t < 8.95) take(both(tipFront), rests, part(t, 8.62, 8.93), "up");
    const top = B.y + BH * 1.02; low += 0.17 * (go(t, 5.15, 5.55) - go(t, 5.75, 6.2));
    // Tape: the roll really turns as it lays the strip down, and she steps along with it.
    const run = go(t, 9.35, 10.35), spot = V(0.98, TOP + 0.078, -0.1), over = V(B.x + BW / 2 - BW * run, top + 0.095, B.z), fetch = go(t, 9, 9.35), put = go(t, 10.45, 10.85), r = spot.clone().lerp(over, fetch).lerp(spot, put); r.y += 0.42 * sin(PI * fetch) ** 0.7 + 0.42 * sin(PI * put) ** 0.7; roll.current!.position.copy(r); roll.current!.rotation.z = (BW * run) / 0.075; tape.current!.visible = run > 0; tape.current!.scale.x = max(0.001, run); if (t > 8.75 && t < 11.1) { L.copy(restL).lerp(r.clone().add(V(0.02, 0.085, -0.03)), go(t, 8.75, 9)).lerp(restL, go(t, 10.85, 11.1)); const far = go(t, 8.7, 8.98) - go(t, 9.05, 9.35) + go(t, 10.55, 10.8) - go(t, 10.9, 11.2); px = 0.42 * far + (0.06 - 0.46 * run) * fetch * (1 - put); low += 0.1 * far; }
    // A heart, pressed on with the flat of the hand.
    const press = part(t, 11.02, 11.14), hs = V(B.x - 0.3, top + 0.012, B.z + 0.1); seal.current!.visible = t > 10.75; seal.current!.position.copy(hs); seal.current!.position.y += 0.2 * (1 - go(t, 10.75, 11.12)); if (t > 10.45 && t < 11.6) { R.copy(restR).lerp(seal.current!.position.clone().add(V(0, 0.075, -0.02)), go(t, 10.45, 10.75)).lerp(restR, go(t, 11.2, 11.5)); } seal.current!.scale.setScalar(BS * 0.95 * (press > 0 && press < 1 ? 0.9 : 1));
    // She takes the finished parcel by its sides, holds it up, puts it down and slides it on with one hand.
    const hx = BW / 2 + 0.078, hy = B.y + BH * 0.55, hz = back + 0.05, grab = both((s) => V(B.x + s * hx, hy, hz)); if (t > 11.3) { if (t < 11.75) take(rests, grab, part(t, 11.3, 11.7), "out"); else { const table = V(-0.5, TOP + 0.12, -0.3), up = go(t, 15.1, 15.45); L.copy(grab[0]); L.x = max(-0.3, L.x); L.z -= 0.04 * go(t, 13.8, 14.1); L.lerp(V(0.33, TOP + 0.1, -0.24), go(t, 14.8, 15.1)).lerp(restL, up); R.copy(grab[1]).lerp(table, go(t, 13.75, 14.1)).lerp(restR, up); } }
    const push = go(t, 14.4, 14.8) * (1 - go(t, 14.85, 15.2)); low += 0.16 * (go(t, 11.25, 11.6) - go(t, 11.75, 12.2)) + 0.16 * (go(t, 13.3, 13.75) - go(t, 15.1, 15.45)); px -= 0.24 * push;
    const work = still ? 1 : go(t, 0.3, 0.7) - go(t, 11.8, 12.3) + go(t, 13.4, 13.8) - go(t, 15, 15.4), lean = 0.44 * (go(t, 7.6, 8) - go(t, 8.45, 8.85)), away = go(t, 6.5, 6.88) - go(t, 7.3, 7.65), tapeIt = go(t, 9.1, 9.35) - go(t, 10.35, 10.6);
    p.x = px; p.z = -0.5 - 0.2 * away + 0.1 * lift; p.h = -0.1 * push; p.grip = 1; p.out = 1 - 0.25 * lift; p.l.copy(L); p.r.copy(R); p.lean = 0.28 * work * (1 - 0.7 * away) + lean + 0.1 * tapeIt + 0.03 * look; p.nod = 0.34 * work - 0.1 * lift - 0.2 * lean; p.hop = 0.3; p.bend = low - 0.02 * lift; me.current!.set(p); if (WATCH.KT_ARMS) WATCH.KT_BOX = [B.x, B.y, B.z, BW, BH, DEEP, side, backA, front];
    love.current.forEach((h, i) => { if (!h) return; const q = part(t, 11.9 + i * 0.25, 13.6 + i * 0.2); h.visible = q > 0 && q < 1; h.position.set([-0.62, 0.64, -0.92][i]! + 0.06 * sin(q * 8 + i), 1.7 + q * 0.75, 0.2); h.scale.setScalar(0.62 * min(1, q * 6) * (1 - q * q) + 0.001); h.rotation.y = q * 5; });
  });
  return <group><Room />
    <group ref={box}><group scale={[BS, BS, BD]}><Carton flaps={flaps} /></group>{Array.from({ length: 18 }, (_, i) => <mesh key={i} position={[-0.37 + (i % 6) * 0.15, 0.045, -0.12 + Math.floor(i / 6) * 0.12]} rotation={[i, i * 2, i * 3]} scale={[1, 0.6, 1]} receiveShadow><icosahedronGeometry args={[0.075, 0]} /><meshStandardMaterial color={i % 3 ? "#fbe3dd" : "#f6cfc5"} flatShading roughness={0.95} /></mesh>)}
      <group ref={tape} position={[BW / 2, BH + 0.0215, 0]}><mesh position={[-BW / 2, 0, 0]}><boxGeometry args={[BW + 0.006, 0.005, 0.12]} /><meshStandardMaterial color="#ecd6a8" roughness={0.25} /></mesh></group></group>
    {GOODS.map((g, i) => <group key={g.m.shape} ref={(e) => { goods.current[i] = e; }}><Fit h={LAY[i]!.h}><ProductModel model={{ ...g.m, brand: name }} finish="fast" /></Fit></group>)}
    <group ref={roll}><mesh rotation-x={PI / 2} castShadow><cylinderGeometry args={[0.078, 0.078, 0.11, 40]} /><Mat c="#e2c388" r={0.3} /></mesh><mesh rotation-x={PI / 2}><cylinderGeometry args={[0.044, 0.044, 0.114, 28]} /><Mat c="#7d5630" /></mesh><mesh position={[0.06, 0, 0.0565]}><boxGeometry args={[0.02, 0.008, 0.002]} /><Mat c="#a9854c" /></mesh></group>
    <group ref={seal} rotation-x={-PI / 2}><mesh geometry={heart} castShadow><Mat c="#e0475b" r={0.35} /></mesh></group>
    <Person api={me} female look={{ skin: "#d6a075", hair: "#2b1b17", top: "#2f8f96", legs: "#3a4152", shoes: "#26211f" }} />
    {[0, 1, 2].map((i) => <mesh key={i} ref={(e) => { love.current[i] = e; }} geometry={heart} visible={false}><Mat c={i % 2 ? "#ff7f9c" : "#e8415f"} r={0.3} /></mesh>)}
  </group>;
}

// ───── on the road ─────
const LAP = 30, SPEED = 4.6;
function Road({ still }: { still: boolean }) {
  const van = useRef<THREE.Group>(null), wheels = useRef<(THREE.Group | null)[]>([]), world = useRef<(THREE.Group | null)[]>([]), dash = useRef<THREE.Group>(null), puffs = useRef<(THREE.Mesh | null)[]>([]), d = useRef<THREE.Group>(null), g = useRef<THREE.MeshStandardMaterial>(null), d2 = useRef<THREE.Group>(null), g2 = useRef<THREE.MeshStandardMaterial>(null);
  const things: [number, ReactNode][] = [[0, <Tree key="a" p={[0, 0, -2.5]} s={1.15} />], [3, <group key="b" position={[-3.15, 0, -1.5]}><House door={d} glow={g} /></group>], [6.4, <Tree key="c" p={[0, 0, -2.2]} s={0.95} />], [8.6, <Tree key="d" p={[0, 0, -3.6]} s={1.4} />], [11.4, <Lamp key="e" />], [14, <Tree key="f" p={[0, 0, -2.8]} s={1.25} />], [18, <group key="g" position={[-3.15, 0, -2.1]} ><House door={d2} glow={g2} /></group>], [21.5, <Tree key="h" p={[0, 0, -2.3]} s={1.05} />], [24, <Lamp key="i" />], [26.6, <Tree key="j" p={[0, 0, -3.2]} s={1.3} />]];
  useClock(LAP / SPEED, still, 1, (t) => { const x = t * SPEED; world.current.forEach((o, i) => { if (o) o.position.x = ((((things[i]![0] - x + LAP / 2) % LAP) + LAP) % LAP) - LAP / 2; }); dash.current!.position.x = -(x % 1.5); wheels.current.forEach((w) => { if (w) w.rotation.z = -x / 0.3; });
    van.current!.position.set(-0.1, 0.012 * sin(t * 17) + 0.012 * sin(t * 11.3), 0.55); van.current!.rotation.z = 0.006 * sin(t * 13) + 0.004 * sin(t * 7.1); puffs.current.forEach((m, i) => { if (!m) return; const k = (t * 1.7 + i / 4) % 1; m.position.set(-1.8 - k * 1.5, 0.28 + k * 0.42, 0.75); m.scale.setScalar(0.35 + k); (m.material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - k); }); });
  return <group><mesh rotation-x={-PI / 2} position={[0, -0.01, -4]} receiveShadow><planeGeometry args={[70, 22]} /><Mat c="#9fd187" r={1} /></mesh><mesh rotation-x={-PI / 2} position={[0, 0.002, 0.6]} receiveShadow><planeGeometry args={[70, 2.7]} /><Mat c="#7f8987" r={1} /></mesh>{[-0.82, 2.02].map((z) => <mesh key={z} position={[0, 0.03, z]} receiveShadow castShadow><boxGeometry args={[70, 0.08, 0.14]} /><Mat c="#efe7da" /></mesh>)}
    <group ref={dash}>{Array.from({ length: 24 }, (_, i) => <mesh key={i} rotation-x={-PI / 2} position={[(i - 12) * 1.5, 0.008, 1.45]}><planeGeometry args={[0.75, 0.08]} /><Mat c="#fff4d6" /></mesh>)}</group>
    {things.map(([, n], i) => <group key={i} ref={(e) => { world.current[i] = e; }}>{n}</group>)}<Van group={van} wheels={wheels} driver />{[0, 1, 2, 3].map((i) => <mesh key={i} ref={(e) => { puffs.current[i] = e; }}><sphereGeometry args={[0.16, 16, 12]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.5} roughness={1} depthWrite={false} /></mesh>)}</group>;
}
const Lamp = () => <group position={[0, 0, -1.05]}><mesh position={[0, 1.15, 0]} castShadow><cylinderGeometry args={[0.035, 0.05, 2.3, 12]} /><Mat c="#4a5552" r={0.5} /></mesh><mesh position={[0, 2.36, 0]} castShadow><sphereGeometry args={[0.14, 20, 16]} /><meshStandardMaterial color="#fff3cf" emissive="#ffdf94" emissiveIntensity={0.6} /></mesh></group>;
const FILMS = { place: { at: [0.3, 3.5, 7.2], look: [0, 1.5, 0], wide: 4.6, sun: 4, C: Bagging }, confirm: { at: [0.2, 3.45, 4.7], look: [0.04, 1.36, 0], wide: 3.35, sun: 4, C: Counter }, pack: { at: [0.27, 4, 3.9], look: [0.02, 1.47, 0], wide: 2.7, sun: 4, C: Packing }, road: { at: [0.5, 2.7, 9.4], look: [0, 1.35, 0], wide: 6.6, sun: 8, C: Road }, deliver: { at: [0.9, 3.15, 9], look: [0.72, 1.5, 0], wide: 8.1, sun: 8, C: Handover } } as const;
export type FilmName = keyof typeof FILMS;
const Shown = ({ done }: { done: () => void }) => { const n = useRef(0); useFrame(() => { if (++n.current === 3) done(); }); return null; };
export default function Parcel3D({ scene, onReady }: { scene: FilmName; onReady?: () => void }) {
  const { name, logo } = useBrand(), shop = useMemo(() => ({ name, logo }), [name, logo]);
  const box = useRef<HTMLDivElement>(null), [on, setOn] = useState(true), [life, setLife] = useState(0), [still] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches), { at, look, wide, sun, C } = FILMS[scene];
  useEffect(() => { const io = new IntersectionObserver(([e]) => setOn(e!.isIntersecting), { rootMargin: "60px" }); io.observe(box.current!); return () => io.disconnect(); }, []);
  return <div ref={box} className="absolute inset-0" data-parcel={scene}>
    <Canvas key={life} shadows resize={NOW} dpr={[1, 1.5]} frameloop={!on ? "never" : still ? "demand" : "always"} camera={{ fov: 28, position: [0, 3, 12] }} gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }} onCreated={({ gl }) => revive(gl.domElement, () => setLife((n) => n + 1))} style={{ pointerEvents: "none" }}>
      <Eye at={[...at]} look={[...look]} wide={wide} />
      <Suspense fallback={null}><StudioLight intensity={0.5} resolution={64} /><Sun s={sun} /><Shop value={shop}><C still={still} /></Shop><Shown done={() => onReady?.()} /></Suspense>
    </Canvas>
  </div>;
}

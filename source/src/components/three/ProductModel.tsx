"use client";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useAnimations, useGLTF } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useBrand } from "../Brand";

export type Spot = { title: string; text: string; at?: [number, number, number] };
export type ModelConfig = {
  shape: string; tint: string; cap: string; url?: string | null; name: string; brand: string; labelImage?: string | null;
  scale?: number; turn?: [number, number, number]; y?: number; light?: number; spin?: number; bg?: string; spots?: Spot[]; poster?: string | null;
};
type Finish = "fast" | "real";

/** Lathe outline from corner points; the third number rounds that corner. */
function outline(pts: [number, number, number?][]) {
  const out: THREE.Vector2[] = [];
  const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
  pts.forEach(([, , r = 0], i) => {
    const p = v[i]!, a = v[i - 1], b = v[i + 1];
    if (!r || !a || !b) return void out.push(p);
    const s = p.clone().add(a.clone().sub(p).setLength(Math.min(r, a.distanceTo(p) / 2)));
    const e = p.clone().add(b.clone().sub(p).setLength(Math.min(r, b.distanceTo(p) / 2)));
    out.push(...new THREE.QuadraticBezierCurve(s, p, e).getPoints(10));
  });
  return out;
}
const useLathe = (pts: [number, number, number?][]) => useMemo(() => new THREE.LatheGeometry(outline(pts), 96), []); // eslint-disable-line

function isDark(hex: string) {
  const c = new THREE.Color(hex), s = { h: 0, s: 0, l: 0 };
  c.getHSL(s, THREE.SRGBColorSpace);
  return s.l < 0.5;
}

/** Silk-screen print, drawn once to a canvas. */
function useLabel(m: ModelConfig, w: number, h: number, ink: string, opts: { size?: number; center?: boolean } = {}) {
  const [ready, setReady] = useState(false), [art, setArt] = useState<HTMLImageElement | null>(null), { line1, line2 } = useBrand();
  useEffect(() => {
    setArt(null);
    if (!m.labelImage) return;
    const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => setArt(i); i.src = m.labelImage;
    return () => { i.onload = null; };
  }, [m.labelImage]);
  useEffect(() => {
    let on = true;
    Promise.allSettled([document.fonts.load('400 40px "Hahmlet Variable"', "Korean 서울"), document.fonts.load('600 20px "Hanken Grotesk Variable"')]).then(() => on && setReady(true));
    return () => { on = false; };
  }, []);
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    const S = 1024 / Math.max(w, h);
    c.width = w * S; c.height = h * S;
    const g = c.getContext("2d")!;
    g.fillStyle = ink; g.strokeStyle = ink; g.textAlign = "center";
    const W = c.width, H = c.height, k = W / 640;
    const top = opts.center ? H / 2 - 64 * k : H * 0.12;
    const small = (t: string, y: number, px: number, ls: number) => { g.font = `600 ${px * k}px "Hanken Grotesk Variable", sans-serif`; (g as any).letterSpacing = `${ls * k}px`; g.fillText(t, W / 2 + (ls * k) / 2, y); };
    if (art) {
      // The shop's own artwork replaces the brand line and keeps its colours.
      const z = Math.min((W * 0.72) / art.width, (H * (opts.center ? 0.3 : 0.2)) / art.height);
      g.drawImage(art, (W - art.width * z) / 2, Math.max(H * 0.02, top - (art.height * z) / 2), art.width * z, art.height * z);
    } else small(m.brand.toUpperCase(), top, 40, 11);
    g.lineWidth = 2 * k; g.beginPath(); g.moveTo(W / 2 - 34 * k, top + 34 * k); g.lineTo(W / 2 + 34 * k, top + 34 * k); g.stroke();
    (g as any).letterSpacing = "0px";
    let px = (opts.size ?? 74) * k;
    let lines: string[] = [];
    const lay = () => { g.font = `400 ${px}px "Hahmlet Variable", serif`; lines = []; for (const word of m.name.split(/\s+/).filter(Boolean)) { const t = lines.length ? `${lines.at(-1)} ${word}` : word; if (lines.length && g.measureText(t).width < W * 0.92) lines[lines.length - 1] = t; else lines.push(word); } return Math.max(0, ...lines.map((l) => g.measureText(l).width)); };
    // Smaller letters first, then fewer words, so a long name never runs into the lines below it.
    const small0 = px * 0.62, room = opts.center ? H * 0.42 : H * 0.42;
    while ((lay() > W * 0.94 || lines.length * px * 1.12 > room) && px > small0) px *= 0.94;
    const max = Math.max(1, Math.floor(room / (px * 1.12))); if (lines.length > max) { lines = lines.slice(0, max); lines[max - 1] = `${lines[max - 1]!.replace(/[\s,–-]+$/, "")}…`; }
    const wide = Math.max(...lines.map((l) => g.measureText(l).width), 1); if (wide > W * 0.96) { px *= (W * 0.96) / wide; g.font = `400 ${px}px "Hahmlet Variable", serif`; }
    lines.forEach((l, i) => g.fillText(l, W / 2, (opts.center ? H / 2 + 44 * k : H * 0.36) + i * px * 1.12));
    if (!opts.center) { small(line1, H * 0.86, 30, 6); small(line2, H * 0.95, 24, 7); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, [ready, m.name, m.brand, ink, art, line1, line2]); // eslint-disable-line
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Print({ tex, r, h, y, arc = 1.9 }: { tex: THREE.Texture; r: number; h: number; y: number; arc?: number }) {
  return (
    <mesh position={[0, y, 0]} renderOrder={5}>
      <cylinderGeometry args={[r, r, h, 48, 1, true, -arc / 2, arc]} />
      <meshStandardMaterial map={tex} transparent roughness={0.4} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

const Metal = ({ color, rough = 0.2 }: { color: string; rough?: number }) => <meshPhysicalMaterial color={color} metalness={1} roughness={rough} clearcoat={0.4} />;
const Lacquer = ({ color, rough = 0.28 }: { color: string; rough?: number }) => <meshPhysicalMaterial color={color} roughness={rough} clearcoat={0.8} clearcoatRoughness={0.12} side={THREE.DoubleSide} />;
function Glass({ color, finish }: { color: string; finish: Finish }) {
  return finish === "real"
    ? <meshPhysicalMaterial color="#ffffff" transmission={1} thickness={0.25} ior={1.48} roughness={0.03} attenuationColor={color} attenuationDistance={2.4} clearcoat={1} specularIntensity={1} envMapIntensity={1.2} />
    : <meshPhysicalMaterial color={color} transparent opacity={0.2} roughness={0.03} clearcoat={1} envMapIntensity={1.9} depthWrite={false} />;
}
const Liquid = ({ color }: { color: string }) => <meshPhysicalMaterial color={color} roughness={0.32} clearcoat={0.5} sheen={0.4} sheenColor="#fff2ea" emissive={color} emissiveIntensity={0.12} />;

function Dropper({ m, finish }: { m: ModelConfig; finish: Finish }) {
  const shell = useLathe([[0, -1.3], [0.62, -1.3, 0.12], [0.62, 0.32, 0.3], [0.24, 0.52, 0.1], [0.24, 0.68], [0, 0.68]]);
  const fill = useLathe([[0, -1.2], [0.545, -1.2, 0.1], [0.545, 0.14, 0.02], [0, 0.14]]);
  const collar = useLathe([[0, 0.5], [0.31, 0.5, 0.03], [0.31, 0.98, 0.04], [0, 0.98]]);
  const bulb = useLathe([[0, 0.96], [0.2, 0.96, 0.02], [0.2, 1.36, 0.14], [0.12, 1.52, 0.1], [0, 1.52]]);
  const tex = useLabel(m, 1.18, 1.1, isDark(m.tint) ? "#fdf3ec" : "#3a2a24");
  return (
    <group>
      <mesh geometry={fill}><Liquid color={m.tint} /></mesh>
      <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.05, 0.05, 0.5, 24]} /><meshPhysicalMaterial color="#fff" transparent opacity={0.45} roughness={0.05} /></mesh>
      <mesh geometry={shell} castShadow renderOrder={3}><Glass color={m.tint} finish={finish} /></mesh>
      <mesh geometry={collar} castShadow><Metal color={m.cap} /></mesh>
      <mesh geometry={bulb} castShadow><Lacquer color="#f6ece6" rough={0.5} /></mesh>
      <Print tex={tex} r={0.624} h={1.1} y={-0.52} />
    </group>
  );
}
function Toner({ m, finish }: { m: ModelConfig; finish: Finish }) {
  const shell = useLathe([[0, -1.45], [0.54, -1.45, 0.16], [0.54, 0.6, 0.34], [0.2, 0.8, 0.06], [0.2, 0.92], [0, 0.92]]);
  const fill = useLathe([[0, -1.36], [0.47, -1.36, 0.12], [0.47, 0.42, 0.02], [0, 0.42]]);
  const cap = useLathe([[0, 0.82], [0.3, 0.82, 0.03], [0.3, 1.45, 0.05], [0, 1.45]]);
  const tex = useLabel(m, 1.04, 1.3, isDark(m.tint) ? "#fdf3ec" : "#3a2a24");
  return (
    <group>
      <mesh geometry={fill}><Liquid color={m.tint} /></mesh>
      <mesh geometry={shell} castShadow renderOrder={3}><Glass color={m.tint} finish={finish} /></mesh>
      <mesh geometry={cap} castShadow><Metal color={m.cap} /></mesh>
      <Print tex={tex} r={0.544} h={1.3} y={-0.5} />
    </group>
  );
}
function Pump({ m }: { m: ModelConfig }) {
  const body = useLathe([[0, -1.4], [0.56, -1.4, 0.1], [0.56, 0.5, 0.16], [0.26, 0.58, 0.04], [0.26, 0.7], [0, 0.7]]);
  const collar = useLathe([[0, 0.6], [0.3, 0.6, 0.03], [0.3, 0.88, 0.05], [0.09, 0.92, 0.02], [0.09, 1.14], [0, 1.14]]);
  const tex = useLabel(m, 1.08, 1.35, isDark(m.tint) ? "#fdf3ec" : "#3a2a24");
  return (
    <group>
      <mesh geometry={body} castShadow receiveShadow><Lacquer color={m.tint} /></mesh>
      <mesh geometry={collar} castShadow><Metal color={m.cap} /></mesh>
      <mesh position={[0, 1.2, 0]} castShadow><cylinderGeometry args={[0.24, 0.24, 0.13, 48]} /><Metal color={m.cap} /></mesh>
      <mesh position={[0.3, 1.2, 0]} rotation={[0, 0, Math.PI / 2 - 0.12]} castShadow><capsuleGeometry args={[0.052, 0.42, 8, 24]} /><Metal color={m.cap} /></mesh>
      <Print tex={tex} r={0.563} h={1.35} y={-0.45} />
    </group>
  );
}
function Jar({ m, finish }: { m: ModelConfig; finish: Finish }) {
  const shell = useLathe([[0, -0.75], [0.98, -0.75, 0.22], [0.98, 0.18, 0.16], [0.8, 0.26], [0, 0.26]]);
  const fill = useLathe([[0, -0.6], [0.86, -0.6, 0.18], [0.86, 0.14, 0.04], [0, 0.14]]);
  const lid = useLathe([[0, 0.24], [0.99, 0.24, 0.03], [0.99, 0.72, 0.07], [0, 0.72]]);
  const tex = useLabel(m, 1.7, 0.72, isDark(m.tint) ? "#fdf3ec" : "#3a2a24", { size: 50, center: true });
  return (
    <group position={[0, -0.1, 0]}>
      <mesh geometry={fill}><Liquid color={m.tint} /></mesh>
      <mesh geometry={shell} castShadow renderOrder={3}><Glass color={m.tint} finish={finish} /></mesh>
      <mesh geometry={lid} castShadow><Metal color={m.cap} rough={0.26} /></mesh>
      <Print tex={tex} r={0.985} h={0.74} y={-0.26} arc={1.74} />
    </group>
  );
}
function tubeShape(g: THREE.BufferGeometry, h: number, grow = 0) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), t = THREE.MathUtils.clamp((y + h / 2) / h, 0, 1), e = Math.pow(t, 1.5);
    p.setX(i, Math.sin(a) * (THREE.MathUtils.lerp(0.5, 0.68, e) + grow));
    p.setZ(i, Math.cos(a) * (THREE.MathUtils.lerp(0.5, 0.03, e) + grow));
  }
  g.computeVertexNormals();
  return g;
}
function Tube({ m }: { m: ModelConfig }) {
  const H = 2.15;
  const body = useMemo(() => tubeShape(new THREE.CylinderGeometry(1, 1, H, 96, 48, true), H), []);
  const label = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1.45, 48, 32, true, -0.95, 1.9);
    g.translate(0, 0.02, 0);
    return tubeShape(g, H, 0.006);
  }, []);
  const cap = useLathe([[0, -1.5], [0.47, -1.5, 0.05], [0.5, -0.94, 0.03], [0, -0.94]]);
  const tex = useLabel(m, 1, 1.35, isDark(m.tint) ? "#fdf3ec" : "#3a2a24");
  return (
    <group>
      <mesh geometry={body} position={[0, 0.14, 0]} castShadow><Lacquer color={m.tint} /></mesh>
      <mesh position={[0, 1.27, 0]} castShadow><boxGeometry args={[1.36, 0.15, 0.05]} /><Lacquer color={m.tint} /></mesh>
      <mesh geometry={label} position={[0, 0.14, 0]} renderOrder={5}><meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.4} polygonOffset polygonOffsetFactor={-2} /></mesh>
      <mesh geometry={cap} castShadow><Metal color={m.cap} /></mesh>
    </group>
  );
}
function Lipstick({ m }: { m: ModelConfig }) {
  const bullet = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.235, 0.235, 0.95, 64, 24);
    const p = g.attributes.position as THREE.BufferAttribute;
    // Slant the top into the classic teardrop.
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const k = p.getY(i) / 0.475; p.setY(i, p.getY(i) - k * k * (0.24 + p.getX(i) * 0.95)); const s = 1 - 0.14 * k * k; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); }
    g.computeVertexNormals();
    return g;
  }, []);
  const base = useLathe([[0, -1.4], [0.42, -1.4, 0.05], [0.42, -0.2, 0.03], [0, -0.2]]);
  const tex = useLabel(m, 0.8, 0.95, isDark(m.cap) ? "#fdf3ec" : "#3a2a24", { size: 82 });
  return (
    <group position={[0, 0.05, 0]}>
      <mesh geometry={base} castShadow><Lacquer color={m.cap} rough={0.16} /></mesh>
      <mesh position={[0, 0.06, 0]} castShadow><cylinderGeometry args={[0.31, 0.31, 0.56, 64]} /><Metal color="#d9b08f" /></mesh>
      <mesh geometry={bullet} position={[0, 0.76, 0]} castShadow><meshPhysicalMaterial color={m.tint} roughness={0.34} clearcoat={0.5} clearcoatRoughness={0.3} /></mesh>
      <Print tex={tex} r={0.424} h={0.95} y={-0.8} />
    </group>
  );
}
function Cushion({ m }: { m: ModelConfig }) {
  const lid = useLathe([[0, 0], [1.18, 0, 0.08], [1.18, 0.24, 0.12], [0, 0.27]]);
  const base = useLathe([[0, -0.3], [1.18, -0.3, 0.12], [1.18, -0.03, 0.03], [0, -0.03]]);
  const tex = useLabel(m, 1.5, 1.5, isDark(m.tint) ? "#fdf3ec" : "#3a2a24", { size: 58, center: true });
  return (
    <group rotation={[1.12, 0, 0]} position={[0, 0, 0]}>
      <mesh geometry={lid} castShadow><Lacquer color={m.tint} rough={0.14} /></mesh>
      <mesh geometry={base} castShadow><Lacquer color={m.tint} rough={0.14} /></mesh>
      <mesh position={[0, -0.015, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.17, 0.025, 16, 128]} /><Metal color={m.cap} /></mesh>
      <mesh position={[0, 0.275, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}><planeGeometry args={[1.5, 1.5]} /><meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.35} polygonOffset polygonOffsetFactor={-4} /></mesh>
    </group>
  );
}
function pillow(w: number, h: number, W: number, H: number, side: number, lift = 0) {
  const g = new THREE.PlaneGeometry(w, h, 60, 80);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = Math.min(1, Math.abs(p.getX(i)) / (W / 2 - 0.09)), v = Math.min(1, Math.abs(p.getY(i)) / (H / 2 - 0.13));
    const puff = Math.pow((1 - u ** 4) * (1 - v ** 6), 0.6) * 0.17 + Math.sin(p.getY(i) * 9 + p.getX(i) * 5) * 0.004;
    p.setZ(i, side * (puff + 0.008 + lift));
  }
  if (side < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } }
  g.computeVertexNormals();
  return g;
}
function Sachet({ m }: { m: ModelConfig }) {
  const [f, b, l] = useMemo(() => [pillow(1.75, 2.45, 1.75, 2.45, 1), pillow(1.75, 2.45, 1.75, 2.45, -1), pillow(1.3, 1.8, 1.75, 2.45, 1, 0.006)], []);
  const tex = useLabel(m, 1.3, 1.8, isDark(m.tint) ? "#fdf3ec" : "#3a2a24");
  return (
    <group>
      <mesh geometry={f} castShadow><meshPhysicalMaterial color={m.tint} metalness={0.35} roughness={0.34} clearcoat={0.4} /></mesh>
      <mesh geometry={b} castShadow><meshPhysicalMaterial color={m.tint} metalness={0.35} roughness={0.34} /></mesh>
      {[1.13, -1.13].map((y) => <mesh key={y} position={[0, y, 0]}><boxGeometry args={[1.75, 0.18, 0.024]} /><Metal color={m.cap} rough={0.35} /></mesh>)}
      <mesh geometry={l} renderOrder={5}><meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.4} polygonOffset polygonOffsetFactor={-2} /></mesh>
    </group>
  );
}
const Stone = ({ color }: { color: string }) => <meshPhysicalMaterial color={color} roughness={0.16} clearcoat={1} sheen={0.6} sheenColor="#ffffff" emissive={color} emissiveIntensity={0.1} />;
function GuaSha({ m }: { m: ModelConfig }) {
  const g = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.05, -1.25);
    s.bezierCurveTo(0.75, -1.3, 1.02, -0.5, 0.8, 0.2);
    s.bezierCurveTo(0.7, 0.62, 1.05, 0.85, 0.82, 1.15);
    s.bezierCurveTo(0.6, 1.42, 0.3, 1.02, 0.02, 1.05);
    s.bezierCurveTo(-0.3, 1.08, -0.42, 1.42, -0.72, 1.2);
    s.bezierCurveTo(-1.02, 0.92, -0.4, 0.45, -0.55, -0.1);
    s.bezierCurveTo(-0.72, -0.62, -0.75, -1.2, -0.05, -1.25);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 12, curveSegments: 48 });
    e.translate(0, 0, -0.05);
    return e;
  }, []);
  return <mesh geometry={g} castShadow><Stone color={m.tint} /></mesh>;
}
function Roller({ m }: { m: ModelConfig }) {
  const big = useLathe([[0, -0.48], [0.22, -0.48, 0.12], [0.29, 0], [0.22, 0.48, 0.12], [0, 0.48]]);
  const handle = useLathe([[0, -0.7], [0.1, -0.7, 0.04], [0.15, 0], [0.1, 0.7, 0.04], [0, 0.7]]);
  const arm = (w: number, s: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [w * 0.6, 0.06 * s, 0], [w, 0.22 * s, 0], [w, 0.5 * s, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 40, 0.028, 12);
  const arms = useMemo(() => [arm(0.58, 1), arm(-0.58, 1), arm(0.36, -1), arm(-0.36, -1)], []);
  return (
    <group rotation={[0, 0, -0.35]}>
      <mesh geometry={handle} castShadow><Stone color={m.tint} /></mesh>
      {[0.7, -0.7].map((y) => <mesh key={y} position={[0, y, 0]} castShadow><cylinderGeometry args={[0.1, 0.1, 0.16, 32]} /><Metal color={m.cap} /></mesh>)}
      {arms.map((g, i) => <mesh key={i} geometry={g} position={[0, i < 2 ? 0.76 : -0.76, 0]} castShadow><Metal color={m.cap} /></mesh>)}
      <mesh geometry={big} position={[0, 1.26, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><Stone color={m.tint} /></mesh>
      <mesh geometry={big} position={[0, -1.26, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.62, 0.62, 0.62]} castShadow><Stone color={m.tint} /></mesh>
    </group>
  );
}
function Glb({ url }: { url: string }) {
  // Both decoders are served from this site, so nothing is fetched from a third party.
  const { scene, animations } = useGLTF(url, new URL("draco/", document.baseURI).href, true);
  const node = useMemo(() => {
    const o = clone(scene), b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const g = new THREE.Group();
    o.traverse((x) => { x.castShadow = true; });
    o.position.sub(c);
    g.add(o);
    g.scale.setScalar(2.75 / Math.max(s.x, s.y, s.z, 0.001));
    g.position.y = 0.08; // same footprint as the built-in bottles, so it clears the text under the hero
    return g;
  }, [scene]);
  const { actions } = useAnimations(animations, node);
  useEffect(() => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) Object.values(actions)[0]?.play(); }, [actions]);
  return <primitive object={node} />;
}

export const MODEL_SHAPES: Record<string, string> = { dropper: "Dropper bottle", toner: "Toner bottle", pump: "Pump bottle", jar: "Cream jar", tube: "Tube", lipstick: "Lipstick", cushion: "Cushion compact", sachet: "Mask sachet", guasha: "Gua sha", roller: "Face roller" };

const RAD = Math.PI / 180;
export function ProductModel({ model, finish = "fast" }: { model: ModelConfig; finish?: Finish }) {
  const [x, y, z] = model.turn ?? [0, 0, 0];
  return <group scale={model.scale ?? 1} position={[0, model.y ?? 0, 0]} rotation={[x * RAD, y * RAD, z * RAD]}><Shape model={model} finish={finish} /></group>;
}
function Shape({ model, finish }: { model: ModelConfig; finish: Finish }) {
  if (model.url) return <Glb url={model.url} />;
  const p = { m: model, finish };
  switch (model.shape) {
    case "toner": return <Toner {...p} />;
    case "pump": return <Pump {...p} />;
    case "jar": return <Jar {...p} />;
    case "tube": return <Tube {...p} />;
    case "lipstick": return <Lipstick {...p} />;
    case "cushion": return <Cushion {...p} />;
    case "sachet": return <Sachet {...p} />;
    case "guasha": return <GuaSha {...p} />;
    case "roller": return <Roller {...p} />;
    default: return <Dropper {...p} />;
  }
}

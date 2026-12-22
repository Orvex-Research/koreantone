"use client";
import { Environment, Lightformer } from "@react-three/drei";

/** Softbox studio, generated locally: no HDR download. */
export function StudioLight({ intensity = 1, resolution = 256 }: { intensity?: number; resolution?: number }) {
  return (
    <>
      <Environment resolution={resolution} frames={1}>
        <color attach="background" args={["#d9c6bd"]} />
        <Lightformer form="rect" intensity={3.2 * intensity} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[9, 5, 1]} color="#fff8f3" />
        <Lightformer form="rect" intensity={5 * intensity} position={[-5, 1, 2.5]} rotation-y={Math.PI / 2.6} scale={[1.4, 8, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={3.4 * intensity} position={[5, 1, 1]} rotation-y={-Math.PI / 2} scale={[2.6, 7, 1]} color="#ffe4d8" />
        <Lightformer form="rect" intensity={1.6 * intensity} position={[0, 1, -6]} scale={[10, 6, 1]} color="#ffd9cc" />
        <Lightformer form="rect" intensity={0.5} position={[3, 0, 6]} rotation-y={Math.PI} scale={[0.4, 7, 1]} color="#5b4038" />
        <Lightformer form="rect" intensity={0.4} position={[-2.2, -3, 6]} rotation-y={Math.PI} scale={[5, 1, 1]} color="#8b655a" />
      </Environment>
      <ambientLight intensity={0.25} />
    </>
  );
}

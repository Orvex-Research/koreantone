import type { ComponentProps, CSSProperties } from "react";
import { asset } from "../web/url";
type P = Omit<ComponentProps<"img">, "src" | "width" | "height"> & { src: string; alt: string; fill?: boolean; priority?: boolean; preload?: boolean; quality?: number; unoptimized?: boolean; width?: number; height?: number; placeholder?: string };
/** Site photographs and uploads each come with a 640-pixel copy, so phones don't download the large one. */
const small = (s: string) => (/^\/(products|scenes)\/[^/]+\.webp$/.test(s) ? s.replace(/^\/(\w+)\//, "/$1/s/") : /\.r\.webp$/.test(s) ? s.replace(/\.r\.webp$/, ".s.webp") : null);
export default function Image({ src, fill, priority, preload, quality: _, unoptimized: __, placeholder: ___, sizes, style, loading, fetchPriority, ...p }: P) {
  const s = small(src), box: CSSProperties = fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style ?? {};
  return <img {...p} src={src} srcSet={s ? `${asset(s)} 640w, ${asset(src)} 1600w` : undefined} sizes={s ? sizes ?? "100vw" : undefined} style={box} decoding="async" loading={priority || preload ? "eager" : loading ?? "lazy"} fetchPriority={priority || preload ? "high" : fetchPriority} />;
}

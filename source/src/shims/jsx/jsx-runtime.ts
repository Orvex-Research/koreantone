// @ts-nocheck
import * as J from "react/jsx-runtime.js";
import { asset, toHref } from "../../web/url";
/** Every link and file address written in the code passes here, so all of them work from any folder. */
const fix = (t, p) => {
  if (typeof t !== "string" || !p) return p;
  if (t === "a" && typeof p.href === "string") { const h = toHref(p.href); return h === p.href ? p : { ...p, href: h }; }
  if ((t === "img" || t === "video" || t === "source") && (typeof p.src === "string" || p.poster)) return { ...p, src: p.src && asset(p.src), ...(p.poster && { poster: asset(p.poster) }) };
  return p;
};
export const Fragment = J.Fragment, jsx = (t, p, k) => J.jsx(t, fix(t, p), k), jsxs = (t, p, k) => J.jsxs(t, fix(t, p), k);

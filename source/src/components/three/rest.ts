import { useEffect, useState } from "react";
/** True while a menu, the bag or another window lies over the page. Nothing behind it needs to be drawn then. */
export function useResting() {
  const [rest, set] = useState(false);
  useEffect(() => { const a = () => set(true), b = () => set(false); addEventListener("lenis:stop", a); addEventListener("lenis:start", b); return () => { removeEventListener("lenis:stop", a); removeEventListener("lenis:start", b); }; }, []);
  return rest;
}

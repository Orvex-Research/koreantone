import { useMemo } from "react";
import { Go, Missing, navigate, refresh, useSpot } from "../web/router";
export const usePathname = () => decodeURI(useSpot().pathname);
export const useSearchParams = () => useSpot().search;
const router = { push: (u: string, o?: { scroll?: boolean }) => navigate(u, o), replace: (u: string, o?: { scroll?: boolean }) => navigate(u, { ...o, replace: true }), refresh, back: () => history.back(), forward: () => history.forward(), prefetch: () => {} };
export const useRouter = () => useMemo(() => router, []);
export function redirect(u: string): never { throw new Go(u); }
export function notFound(): never { throw new Missing(); }

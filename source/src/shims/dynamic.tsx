import { lazy, Suspense, type ComponentType } from "react";
export default function dynamic<P extends object>(load: () => Promise<{ default: ComponentType<P> } | ComponentType<P>>, o: { ssr?: boolean; loading?: ComponentType } = {}) {
  const C = lazy(async () => { const m = await load(); return "default" in m ? m : { default: m }; }) as unknown as ComponentType<P>, L = o.loading;
  return function Dynamic(p: P) { return <Suspense fallback={L ? <L /> : null}><C {...p} /></Suspense>; };
}

import type { ComponentProps } from "react";
export default function Link({ prefetch: _, scroll: __, replace: ___, ...p }: ComponentProps<"a"> & { href: string; prefetch?: boolean; scroll?: boolean; replace?: boolean }) { return <a {...p} />; }

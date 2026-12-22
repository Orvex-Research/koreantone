import { useEffect } from "react";
export default function Script({ id, children }: { id: string; strategy?: string; children: string }) { useEffect(() => { if (document.getElementById(id)) return; const s = document.createElement("script"); s.id = id; s.textContent = children; document.head.append(s); }, []); return null; } // eslint-disable-line react-hooks/exhaustive-deps

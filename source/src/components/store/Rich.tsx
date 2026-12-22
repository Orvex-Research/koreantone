import { T } from "@/components/I18n";
/** Renders admin text as real elements (## heading, - list, blank line = paragraph). No HTML is ever injected. */
export function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  text.replace(/\r/g, "").split(/\n{2,}/).forEach((block, i) => {
    let buf: string[] = [], items: string[] = [];
    const flush = (k: string) => { if (buf.length) out.push(<p key={`p${i}${k}`} className="whitespace-pre-line"><T>{buf.join("\n")}</T></p>); if (items.length) out.push(<ul key={`u${i}${k}`}>{items.map((x, n) => <li key={n}><T>{x}</T></li>)}</ul>); buf = []; items = []; };
    block.split("\n").forEach((l, k) => {
      if (l.startsWith("## ")) { flush(`${k}`); out.push(<h2 key={`h${i}-${k}`}><T>{l.slice(3)}</T></h2>); }
      else if (l.startsWith("- ")) { if (buf.length) flush(`${k}`); items.push(l.slice(2)); }
      else { if (items.length) flush(`${k}`); buf.push(l); }
    });
    flush("z");
  });
  return <div className="prose">{out}</div>;
}

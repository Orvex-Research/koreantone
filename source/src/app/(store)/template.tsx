/** Remounts on every navigation, which replays the page fade. Opacity only, so sticky and fixed children still work. */
export default function Template({ children }: { children: React.ReactNode }) { return <div className="page-in">{children}</div>; }

"use client";
export default function E({ reset }: { reset: () => void }) { return <div className="py-20 text-center"><h1 className="text-3xl">This page didn’t load</h1><p className="mt-3 text-smoke">Nothing was changed. Try again, and check the server log if it keeps happening.</p><button className="btn btn-ink mt-6" onClick={reset}>Try again</button></div>; }

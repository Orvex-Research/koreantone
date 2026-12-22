"use client";
import { T } from "@/components/I18n";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <div className="shell pt-24 text-center md:pt-36"><h1 className="display-lg"><T>Something went wrong</T></h1><p className="mx-auto mt-6 max-w-md text-lg text-smoke"><T>{"The page didn’t load properly. Your bag is safe."}</T></p><button className="btn btn-ink mt-9" onClick={reset}><T>Try again</T></button></div>; }

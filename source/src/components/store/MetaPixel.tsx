"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { pageSeen, startTags, track } from "@/lib/tags";

/** Google tag and Facebook Pixel, with the IDs from Admin, Google & Facebook. */
export function Tags({ google, pixel }: { google: string; pixel: string }) {
  const path = usePathname(), last = useRef(path);
  useEffect(() => { startTags(google, pixel); }, [google, pixel]);
  useEffect(() => { if (last.current !== path) { last.current = path; pageSeen(); } }, [path]);
  return null;
}

/** Fires one event when a page is shown. */
export function TrackView({ event, data, eventID, once }: { event: string; data: object; eventID?: string; once?: string }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current || (once && localStorage.getItem(once))) return;
    done.current = true; track(event, data, eventID); if (once) localStorage.setItem(once, "1");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

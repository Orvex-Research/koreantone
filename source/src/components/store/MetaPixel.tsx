"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { track } from "@/lib/client";

export function MetaPixel({ id }: { id: string }) {
  const path = usePathname(), first = useRef(true);
  useEffect(() => {
    // The snippet records the first view; this covers client-side navigation.
    if (first.current) { first.current = false; return; }
    track("PageView");
  }, [path]);
  if (!/^\d{8,20}$/.test(id)) return null;
  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq.disablePushState=true;fbq('init','${id}');fbq('track','PageView');`}
    </Script>
  );
}

/** Fires one event when a page is shown. Waits briefly because the Pixel loads after the page. */
export function TrackView({ event, data, eventID, once }: { event: string; data: object; eventID?: string; once?: string }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current || (once && localStorage.getItem(once))) return;
    done.current = true;
    let n = 0;
    const go = () => {
      if ((window as unknown as { fbq?: unknown }).fbq) { track(event, data, eventID); if (once) localStorage.setItem(once, "1"); }
      else if (n++ < 20) setTimeout(go, 250);
    };
    go();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

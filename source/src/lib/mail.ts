import { toHref } from "../web/url";
import { CONFIG } from "./sb";
const bare = (h: string) => h.replace(/^www\./, ""), here = new URL(".", document.baseURI).href, own = CONFIG.site ? CONFIG.site.replace(/\/*$/, "/") : "";
/** True on a real website or test server, false when the pages are opened from a folder. */
export const ONLINE = /^https?:$/.test(location.protocol);
/** The address the shop runs on. On any other domain than the one in config.js, that domain counts, so links always point to where the shop really is. */
export const BASE = own && (!ONLINE || bare(new URL(own).hostname) === bare(location.hostname)) ? own : here;
export const appUrl = (path = "") => (path ? new URL(toHref(path).replace(/^(index\.html|\.\/)/, ""), BASE).href : BASE.replace(/\/$/, ""));

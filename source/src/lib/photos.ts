/** Once the invented first products are gone, their photographs are too. The step that puts the site online sees that and says so in config.js. */
export const SAMPLES = typeof window === "undefined" || (window as unknown as { KT_CONFIG?: { samples?: boolean } }).KT_CONFIG?.samples !== false;
/** Photographs that ship with the site. */
export const SITE_PHOTOS = (SAMPLES ? ["hero", "hero-bottle", "ritual", "reimagined", "noir", "macro", "morning", "colour", "cream", "skin-before", "skin-after"] : []).map((n) => `/scenes/${n}.webp`);
/** Takes every mention of a sample photograph or film out of what the database answers, so its place stays empty instead of broken. */
export const unsample = (json: string) => (SAMPLES ? json : json.replace(/(:\s*)"\/(?:products|scenes)\/(?!bloom\/|order\/)[^"\\]*\.(?:webp|png|jpe?g|mp4)"/g, '$1""'));
export const own = <T,>(v: T): T => (SAMPLES || !v ? v : (JSON.parse(unsample(JSON.stringify(v))) as T));

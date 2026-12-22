/** Only for naming a version of something, never for secrets. */
export const sha256 = (s: string) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return ((a >>> 0).toString(16) + (b >>> 0).toString(16)).padStart(16, "0"); };
export const safeEqual = (a: string, b: string) => a === b;

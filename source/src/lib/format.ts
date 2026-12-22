export const taka = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
export const date = (d: Date | string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
export const dateTime = (d: Date | string) =>
  new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
export const titleCase = (s: string) => s === "SHIPPED" ? "Transferred" : s.charAt(0) + s.slice(1).toLowerCase().replaceAll("_", " ");
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const METHOD_LABEL: Record<string, string> = { COD: "Cash on Delivery", BKASH: "bKash", NAGAD: "Nagad", SSLCOMMERZ: "Card / Net Banking (SSLCommerz)" };
export const SKIN_TYPES = ["Dry", "Oily", "Combination", "Sensitive", "Normal"];

import { CONFIG } from "./sb";
import { DISTRICTS } from "./districts";
/** Approximate centre of each district, used when the map service can't be reached. */
const AT: Record<string, [number, number]> = {
  Bagerhat: [22.65, 89.79], Bandarban: [22.2, 92.22], Barguna: [22.16, 90.12], Barishal: [22.7, 90.37], Bhola: [22.69, 90.65], Bogura: [24.85, 89.37], Brahmanbaria: [23.96, 91.11], Chandpur: [23.23, 90.65], Chapainawabganj: [24.6, 88.28], Chattogram: [22.36, 91.78], Chuadanga: [23.64, 88.84], Cumilla: [23.46, 91.18], "Cox's Bazar": [21.43, 92.01], Dhaka: [23.78, 90.4], Dinajpur: [25.63, 88.64], Faridpur: [23.6, 89.84], Feni: [23.02, 91.4], Gaibandha: [25.33, 89.53], Gazipur: [24.02, 90.42], Gopalganj: [23.01, 89.83], Habiganj: [24.37, 91.41], Jamalpur: [24.92, 89.95], Jashore: [23.17, 89.21], Jhalokathi: [22.64, 90.2], Jhenaidah: [23.54, 89.17], Joypurhat: [25.1, 89.02], Khagrachhari: [23.12, 91.98], Khulna: [22.82, 89.55], Kishoreganj: [24.44, 90.78], Kurigram: [25.81, 89.64], Kushtia: [23.9, 89.12], Lakshmipur: [22.94, 90.83], Lalmonirhat: [25.92, 89.45], Madaripur: [23.17, 90.2], Magura: [23.49, 89.42], Manikganj: [23.86, 90.0], Meherpur: [23.76, 88.63], Moulvibazar: [24.48, 91.77], Munshiganj: [23.55, 90.53], Mymensingh: [24.75, 90.41], Naogaon: [24.8, 88.94], Narail: [23.17, 89.5], Narayanganj: [23.63, 90.5], Narsingdi: [23.92, 90.72], Natore: [24.42, 88.99], Netrokona: [24.88, 90.73], Nilphamari: [25.94, 88.85], Noakhali: [22.87, 91.1], Pabna: [24.0, 89.24], Panchagarh: [26.33, 88.55], Patuakhali: [22.36, 90.33], Pirojpur: [22.58, 89.97], Rajbari: [23.76, 89.64], Rajshahi: [24.37, 88.6], Rangamati: [22.65, 92.17], Rangpur: [25.75, 89.25], Satkhira: [22.72, 89.07], Shariatpur: [23.24, 90.43], Sherpur: [25.02, 90.01], Sirajganj: [24.45, 89.7], Sunamganj: [25.07, 91.4], Sylhet: [24.9, 91.87], Tangail: [24.25, 89.92], Thakurgaon: [26.03, 88.46],
};
export function nearestDistrict(lat: number, lng: number) {
  // Outside Bangladesh there is nothing sensible to suggest.
  if (lat < 20.5 || lat > 26.7 || lng < 88 || lng > 92.8) return null;
  let best: string | null = null, d = Infinity;
  for (const [n, [a, b]] of Object.entries(AT)) { const x = (a - lat) ** 2 + ((b - lng) * 0.91) ** 2; if (x < d && DISTRICTS.includes(n)) { d = x; best = n; } }
  return best;
}
export type Place = { address: string; city: string; district: string; exact: boolean };
const same = (a: string) => a.toLowerCase().replace(/ (district|zila|zilla|division)$/, "").replace(/[^a-z]/g, "");
const OLD: Record<string, string> = { comilla: "Cumilla", chittagong: "Chattogram", barisal: "Barishal", bogra: "Bogura", jessore: "Jashore", nawabganj: "Chapainawabganj", maulvibazar: "Moulvibazar", jhalakathi: "Jhalokathi", jhalakati: "Jhalokathi" };

type Raw = Record<string, string>;
async function ask(lat: number, lng: number, zoom: number): Promise<Raw | null> {
  const u = new URL(CONFIG.geocode || "https://nominatim.openstreetmap.org/reverse"); u.search = String(new URLSearchParams({ format: "jsonv2", lat: lat.toFixed(6), lon: lng.toFixed(6), zoom: String(zoom), addressdetails: "1", namedetails: "0", "accept-language": "en" }));
  const r = await fetch(u, { signal: AbortSignal.timeout(7000) }); if (!r.ok) throw new Error(`Map service answered ${r.status}`); return ((await r.json()) as { address?: Raw }).address ?? null;
}
/** Turns a position into an address. Only the coordinates are sent. Country roads often have no name on the map, so the village around them is looked up as well. */
export async function reverse(lat: number, lng: number): Promise<Place> {
  const guess = nearestDistrict(lat, lng);
  try {
    let a = await ask(lat, lng, 18); if (!a) throw new Error("No address there");
    if (!(a.village ?? a.hamlet ?? a.suburb ?? a.neighbourhood ?? a.quarter ?? a.residential)) { await new Promise((r) => setTimeout(r, 1100)); /* the free service allows one question a second */ const b = await ask(lat, lng, 14).catch(() => null); if (b) a = { ...b, ...a }; }
    const names = [a.state_district, a.county, a.district, a.city, a.town].filter(Boolean).map((x) => same(x!)), district = names.map((n) => OLD[n] ?? DISTRICTS.find((d) => same(d) === n)).find(Boolean) ?? guess ?? "";
    const trim = (x?: string) => x?.replace(/ (upazila|thana|subdistrict|metropolitan|city corporation|union|municipality|paurashava)$/i, ""), city = trim(a.city_district ?? a.town ?? a.municipality ?? a.county ?? a.suburb ?? a.city) ?? "";
    const parts = [a.building ?? a.amenity ?? a.shop ?? a.office ?? a.school, [a.house_number, a.road ?? a.pedestrian ?? a.footway].filter(Boolean).join(" "), a.neighbourhood ?? a.residential ?? a.quarter, a.hamlet, a.village, trim(a.suburb) === city ? "" : a.suburb].filter((x) => x && x !== city) as string[];
    // A post code alone is not an address, so the thana goes in front of it and the shopper is asked for the rest.
    return { address: [...new Set(parts.length ? parts : [city])].concat(a.postcode ? [`Post code ${a.postcode}`] : []).filter(Boolean).join(", ").slice(0, 280), city: city.slice(0, 100), district, exact: parts.length > 0 };
  } catch (e) { console.warn("Address lookup failed:", e instanceof Error ? e.message : e); return { address: "", city: "", district: guess ?? "", exact: false }; }
}

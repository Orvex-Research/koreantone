import { rpc } from "./sb";
type Group = { name: string; units: number; revenue: number };
export const sales = (days: number) => rpc<{ day: string; revenue: number; orders: number }[]>("kt_sales", { days });
export const totals = () => rpc<{ revenue: number; paidOrders: number; due: number; products: number; customers: number; orders: number; pending: number; completed: number; byStatus: Record<string, number> }>("kt_totals");
const group = (kind: string) => (days: number, take = 8) => rpc<Group[]>("kt_group", { kind, days, take });
export const bestSellers = group("product"), byBrand = group("brand"), byDistrict = group("district"), byMethod = group("method");
export const lowStock = (take = 8) => rpc<{ variantId: string; product: string; variant: string; sku: string; quantity: number }[]>("kt_low", { take });

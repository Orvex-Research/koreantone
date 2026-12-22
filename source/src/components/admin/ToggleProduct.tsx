"use client";
import { ToggleCell } from "./client";
export const ToggleProduct = ({ id, on, k, name }: { id: string; on: boolean; k: "status" | "featured"; name: string }) => <ToggleCell url={`/api/admin/products/${id}`} on={on} label={`${k === "status" ? "Publish" : "Feature"} ${name}`} body={(v) => (k === "status" ? { status: v ? "PUBLISHED" : "DRAFT" } : { featured: v })} />;

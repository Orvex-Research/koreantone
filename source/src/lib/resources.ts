import { FAQ, type Field } from "./fields";
import type { Permission } from "./permissions";

export type Resource = {
  model: "category" | "brand" | "ingredient" | "coupon" | "banner" | "blogPost" | "shippingZone";
  label: string; one: string; about: string; perm: Permission; search: string[]; title: string; order: Record<string, "asc" | "desc">;
  columns: { key: string; label: string; as?: "bool" | "image" | "logo" | "date" | "taka" | "count" | "tags" }[]; count?: string; fields: Field[];
};
const active: Field = { key: "active", label: "Active", kind: "bool", default: true };
const slug = (from: string): Field => ({ key: "slug", label: "Web address", kind: "slug", from, required: true });
const sort: Field = { key: "sort", label: "Position", help: "Lower numbers come first", kind: "number", required: true, default: 0 };

/** Drives the list, the form, the validation and the API of every simple admin module. */
export const RESOURCES: Record<string, Resource> = {
  categories: {
    model: "category", label: "Categories", one: "category", about: "Categories and collections shoppers browse by.", perm: "catalog.manage", search: ["name"], title: "name", order: { sort: "asc" }, count: "products",
    columns: [{ key: "image", label: "", as: "image" }, { key: "name", label: "Name" }, { key: "kind", label: "Kind" }, { key: "products", label: "Products", as: "count" }, { key: "featured", label: "On homepage", as: "bool" }, { key: "active", label: "Active", as: "bool" }],
    fields: [
      { key: "name", label: "Name", kind: "text", required: true, max: 80 }, slug("name"),
      { key: "kind", label: "Kind", kind: "select", required: true, default: "CATEGORY", options: [{ value: "CATEGORY", label: "Category" }, { value: "COLLECTION", label: "Collection" }] },
      { key: "parentId", label: "Parent category", kind: "relation", relation: "categories" }, { key: "description", label: "Description", kind: "textarea", max: 400 },
      { key: "image", label: "Image", kind: "image" }, sort,
      { key: "seoTitle", label: "Search title", help: "Empty uses the pattern under SEO", kind: "text", max: 120 }, { key: "seoDescription", label: "Search description", kind: "textarea", max: 300 },
      { key: "guide", label: "Buying guide", help: "Printed under the products. Useful text here helps the page rank. ## starts a heading, - a list", kind: "rich" }, { key: "faq", label: "Questions and answers", kind: "pairs", pair: FAQ, max: 12 },
      { key: "featured", label: "Feature on the homepage", kind: "bool" }, active,
    ],
  },
  brands: {
    model: "brand", label: "Brands", one: "brand", about: "Labels carried in the boutique.", perm: "catalog.manage", search: ["name"], title: "name", order: { name: "asc" }, count: "products",
    columns: [{ key: "logo", label: "Logo", as: "logo" }, { key: "name", label: "Name" }, { key: "origin", label: "Origin" }, { key: "products", label: "Products", as: "count" }, { key: "active", label: "Active", as: "bool" }],
    fields: [{ key: "name", label: "Name", kind: "text", required: true, max: 80 }, slug("name"), { key: "origin", label: "Origin", kind: "text", max: 80 }, { key: "description", label: "Description", kind: "textarea" }, { key: "logo", label: "Logo", kind: "image" }, active],
  },
  ingredients: {
    model: "ingredient", label: "Ingredients", one: "ingredient", about: "Used on product pages and in the homepage ingredient story.", perm: "catalog.manage", search: ["name", "korean"], title: "name", order: { name: "asc" }, count: "products",
    columns: [{ key: "image", label: "", as: "image" }, { key: "name", label: "Name" }, { key: "korean", label: "Korean" }, { key: "products", label: "Products", as: "count" }],
    fields: [{ key: "name", label: "Name", kind: "text", required: true, max: 80 }, slug("name"), { key: "korean", label: "Korean name", kind: "text", max: 40 }, { key: "description", label: "Description", kind: "textarea", max: 500 }, { key: "image", label: "Image", kind: "image" }],
  },
  coupons: {
    model: "coupon", label: "Coupons", one: "coupon", about: "Discount codes customers enter in the bag.", perm: "coupons.manage", search: ["code", "description"], title: "code", order: { code: "asc" },
    columns: [{ key: "code", label: "Code" }, { key: "type", label: "Type" }, { key: "value", label: "Value" }, { key: "minSubtotal", label: "Minimum", as: "taka" }, { key: "usedCount", label: "Used" }, { key: "endsAt", label: "Ends", as: "date" }, { key: "active", label: "Active", as: "bool" }],
    fields: [
      { key: "code", label: "Code", kind: "text", required: true, max: 40 }, { key: "description", label: "Description shown to customers", kind: "text" },
      { key: "type", label: "Type", kind: "select", required: true, default: "PERCENT", options: [{ value: "PERCENT", label: "Percent off" }, { value: "FIXED", label: "Fixed amount off" }, { value: "FREE_SHIPPING", label: "Free delivery" }] },
      { key: "value", label: "Value", help: "Percent (1–100) or taka. Ignored for free delivery", kind: "number", required: true, default: 10 },
      { key: "minSubtotal", label: "Minimum spend (৳)", kind: "number", required: true, default: 0 }, { key: "maxDiscount", label: "Maximum discount (৳)", kind: "number" },
      { key: "usageLimit", label: "Total uses allowed", kind: "number", min: 1 }, { key: "perCustomer", label: "Uses per customer", kind: "number", min: 1 },
      { key: "startsAt", label: "Starts", kind: "date" }, { key: "endsAt", label: "Ends", kind: "date" }, active,
    ],
  },
  banners: {
    model: "banner", label: "Banners", one: "banner", about: "Promotions on the homepage and shop.", perm: "content.manage", search: ["title"], title: "title", order: { sort: "asc" },
    columns: [{ key: "image", label: "", as: "image" }, { key: "title", label: "Title" }, { key: "placement", label: "Placement" }, { key: "endsAt", label: "Ends", as: "date" }, { key: "active", label: "Active", as: "bool" }],
    fields: [
      { key: "title", label: "Title", kind: "text", required: true, max: 120 }, { key: "subtitle", label: "Subtitle", kind: "text" }, { key: "cta", label: "Button text", kind: "text", max: 40 },
      { key: "href", label: "Link", kind: "text", required: true, default: "/shop" }, { key: "image", label: "Image", kind: "image" },
      { key: "placement", label: "Placement", kind: "select", required: true, default: "HOME", options: [{ value: "HOME", label: "Homepage" }, { value: "SLIDER", label: "Homepage slider" }, { value: "SHOP", label: "Shop page" }] },
      { key: "startsAt", label: "Starts", kind: "date" }, { key: "endsAt", label: "Ends", kind: "date" }, sort, active,
    ],
  },
  posts: {
    model: "blogPost", label: "Journal", one: "post", about: "Articles on skincare, ritual and ingredients.", perm: "content.manage", search: ["title", "excerpt"], title: "title", order: { createdAt: "desc" },
    columns: [{ key: "cover", label: "", as: "image" }, { key: "title", label: "Title" }, { key: "status", label: "Status" }, { key: "publishedAt", label: "Published", as: "date" }],
    fields: [
      { key: "title", label: "Title", kind: "text", required: true, max: 160 }, slug("title"), { key: "excerpt", label: "Excerpt", kind: "textarea", max: 400 },
      { key: "body", label: "Article", help: "Separate paragraphs with a blank line. Start a line with ## for a heading or - for a list", kind: "rich" }, { key: "cover", label: "Cover image", kind: "image" }, { key: "author", label: "Author", kind: "text", max: 80 },
      { key: "status", label: "Status", kind: "select", required: true, default: "DRAFT", options: [{ value: "DRAFT", label: "Draft" }, { value: "PUBLISHED", label: "Published" }] },
      { key: "publishedAt", label: "Publish date", help: "Empty uses the moment you publish", kind: "date" }, { key: "seoTitle", label: "Search title", kind: "text", max: 120 }, { key: "seoDescription", label: "Search description", kind: "textarea", max: 300 },
    ],
  },
  shipping: {
    model: "shippingZone", label: "Delivery zones", one: "zone", about: "Charges by district. A zone with no districts covers everywhere else.", perm: "settings.manage", search: ["name"], title: "name", order: { sort: "asc" },
    columns: [{ key: "name", label: "Zone" }, { key: "districts", label: "Districts", as: "tags" }, { key: "charge", label: "Charge", as: "taka" }, { key: "freeOver", label: "Free over", as: "taka" }, { key: "eta", label: "Delivery time" }, { key: "active", label: "Active", as: "bool" }],
    fields: [{ key: "name", label: "Name", kind: "text", required: true }, { key: "districts", label: "Districts", help: "Leave empty to cover all remaining districts", kind: "tags" }, { key: "charge", label: "Charge (৳)", kind: "number", required: true }, { key: "freeOver", label: "Free over (৳)", kind: "number" }, { key: "eta", label: "Delivery time", kind: "text" }, sort, active],
  },
};

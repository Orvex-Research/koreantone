export const PERMISSIONS = {
  "dashboard.view": "View dashboard and analytics",
  "products.manage": "Create and edit products",
  "products.delete": "Delete products",
  "catalog.manage": "Manage categories, brands and ingredients",
  "orders.view": "View orders and invoices",
  "orders.manage": "Update orders, payment status and tracking",
  "orders.refund": "Issue refunds",
  "orders.delete": "Delete orders",
  "customers.view": "View customers",
  "customers.manage": "Edit, block and delete customers",
  "inventory.manage": "Adjust stock",
  "coupons.manage": "Manage coupons",
  "reviews.manage": "Moderate reviews",
  "content.manage": "Edit homepage, banners, journal and media",
  "marketing.manage": "Send notifications and manage the offer popup",
  "settings.manage": "Change payment, shipping, site and SEO settings",
  "staff.manage": "Manage admin users and roles",
  "logs.view": "View activity logs",
  "reports.export": "Export CSV reports",
} as const;
export type Permission = keyof typeof PERMISSIONS;
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export const DEFAULT_ROLES: { name: string; description: string; system: boolean; permissions: Permission[] }[] = [
  { name: "Owner", description: "Full access. This role cannot be edited or deleted.", system: true, permissions: ALL_PERMISSIONS },
  {
    name: "Store Manager", description: "Runs the catalogue and orders, without staff or settings access.", system: false,
    permissions: ALL_PERMISSIONS.filter((p) => !["staff.manage", "settings.manage", "logs.view", "orders.delete"].includes(p)),
  },
  { name: "Order Support", description: "Handles orders and customers.", system: false, permissions: ["dashboard.view", "orders.view", "orders.manage", "customers.view", "reviews.manage"] },
  { name: "Content Editor", description: "Homepage, banners, journal and media.", system: false, permissions: ["content.manage", "catalog.manage"] },
];

CREATE TYPE "AttemptStatus" AS ENUM (
    'INITIATED',
    'SUCCEEDED',
    'FAILED',
    'CANCELLED'
);
CREATE TYPE "CategoryKind" AS ENUM (
    'CATEGORY',
    'COLLECTION'
);
CREATE TYPE "CouponType" AS ENUM (
    'PERCENT',
    'FIXED',
    'FREE_SHIPPING'
);
CREATE TYPE "OrderStatus" AS ENUM (
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
    'REFUNDED'
);
CREATE TYPE "PaymentMethod" AS ENUM (
    'COD',
    'BKASH',
    'NAGAD',
    'SSLCOMMERZ'
);
CREATE TYPE "PaymentStatus" AS ENUM (
    'UNPAID',
    'PAID',
    'FAILED',
    'REFUNDED'
);
CREATE TYPE "PublishStatus" AS ENUM (
    'DRAFT',
    'PUBLISHED'
);
CREATE TYPE "ReviewStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);
CREATE TABLE "ActivityLogs" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "adminId" text,
    action text NOT NULL,
    entity text NOT NULL,
    "entityId" text,
    summary text NOT NULL,
    ip text,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Addresses" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "userId" text NOT NULL,
    label text DEFAULT 'Home'::text NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    line1 text NOT NULL,
    city text NOT NULL,
    district text NOT NULL,
    "isDefault" boolean DEFAULT false NOT NULL
);
CREATE TABLE "AdminUsers" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    email text NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    "roleId" text NOT NULL,
    "lastLoginAt" timestamptz,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Banners" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    title text NOT NULL,
    subtitle text DEFAULT ''::text NOT NULL,
    cta text DEFAULT ''::text NOT NULL,
    href text DEFAULT '/shop'::text NOT NULL,
    image text,
    placement text DEFAULT 'HOME'::text NOT NULL,
    sort integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL,
    "startsAt" timestamptz,
    "endsAt" timestamptz
);
CREATE TABLE "Block" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    kind text NOT NULL,
    value text NOT NULL,
    reason text DEFAULT ''::text NOT NULL,
    "expiresAt" timestamptz,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "BlogPosts" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    title text NOT NULL,
    slug text NOT NULL,
    excerpt text DEFAULT ''::text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    cover text,
    author text DEFAULT 'Korean Tone'::text NOT NULL,
    status "PublishStatus" DEFAULT 'DRAFT'::"PublishStatus" NOT NULL,
    "publishedAt" timestamptz,
    "seoTitle" text,
    "seoDescription" text,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL
);
CREATE TABLE "Brands" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    origin text DEFAULT 'Seoul, Korea'::text NOT NULL,
    logo text,
    active boolean DEFAULT true NOT NULL
);
CREATE TABLE "Campaign" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    href text DEFAULT '/'::text NOT NULL,
    image text,
    sent integer DEFAULT 0 NOT NULL,
    failed integer DEFAULT 0 NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Categories" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    kind "CategoryKind" DEFAULT 'CATEGORY'::"CategoryKind" NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    image text,
    sort integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL,
    featured boolean DEFAULT false NOT NULL,
    "parentId" text,
    faq jsonb DEFAULT '[]'::jsonb NOT NULL,
    guide text DEFAULT ''::text NOT NULL,
    "seoDescription" text,
    "seoTitle" text
);
CREATE TABLE "ContactMessage" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    subject text NOT NULL,
    body text NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Coupons" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    code text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    type "CouponType" NOT NULL,
    value integer DEFAULT 0 NOT NULL,
    "minSubtotal" integer DEFAULT 0 NOT NULL,
    "maxDiscount" integer,
    "usageLimit" integer,
    "perCustomer" integer,
    "usedCount" integer DEFAULT 0 NOT NULL,
    "startsAt" timestamptz,
    "endsAt" timestamptz,
    active boolean DEFAULT true NOT NULL
);
CREATE TABLE "EmailLog" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "to" text NOT NULL,
    subject text NOT NULL,
    status text NOT NULL,
    error text,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "HomepageSections" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    type text NOT NULL,
    label text NOT NULL,
    sort integer DEFAULT 0 NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    content jsonb NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL
);
CREATE TABLE "Ingredients" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    name text NOT NULL,
    korean text DEFAULT ''::text NOT NULL,
    slug text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    image text
);
CREATE TABLE "Inventory" (
    "variantId" text NOT NULL,
    quantity integer DEFAULT 0 NOT NULL,
    "lowStock" integer DEFAULT 5 NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL
);
CREATE TABLE "InventoryMovement" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "variantId" text NOT NULL,
    change integer NOT NULL,
    reason text NOT NULL,
    "orderId" text,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "MediaAsset" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    url text NOT NULL,
    name text NOT NULL,
    kind text NOT NULL,
    mime text NOT NULL,
    size integer NOT NULL,
    width integer,
    height integer,
    provider text NOT NULL,
    "storageId" text NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Models3D" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    name text NOT NULL,
    shape text DEFAULT 'dropper'::text NOT NULL,
    tint text DEFAULT '#dc927c'::text NOT NULL,
    cap text DEFAULT '#c08a6a'::text NOT NULL,
    url text,
    "labelTitle" text DEFAULT ''::text NOT NULL,
    "labelBrand" text DEFAULT ''::text NOT NULL,
    "labelImage" text,
    scale double precision DEFAULT 1 NOT NULL,
    "rotX" double precision DEFAULT 0 NOT NULL,
    "rotY" double precision DEFAULT 0 NOT NULL,
    "rotZ" double precision DEFAULT 0 NOT NULL,
    "offsetY" double precision DEFAULT 0 NOT NULL,
    light double precision DEFAULT 1 NOT NULL,
    spin double precision DEFAULT 0 NOT NULL,
    bg text DEFAULT '#f6e2dc'::text NOT NULL,
    spots jsonb DEFAULT '[]'::jsonb NOT NULL,
    poster text,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL
);
CREATE TABLE "Notifications" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    type text NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    href text,
    "readAt" timestamptz,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "OrderEvent" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "orderId" text NOT NULL,
    message text NOT NULL,
    public boolean DEFAULT true NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
    note boolean DEFAULT false NOT NULL
);
CREATE TABLE "OrderItems" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "orderId" text NOT NULL,
    "productId" text,
    "variantId" text,
    name text NOT NULL,
    "brandName" text NOT NULL,
    "variantName" text NOT NULL,
    sku text NOT NULL,
    image text,
    "unitPrice" integer NOT NULL,
    quantity integer NOT NULL
);
CREATE TABLE "Orders" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    number text NOT NULL,
    "accessToken" text NOT NULL,
    "userId" text,
    status "OrderStatus" DEFAULT 'PENDING'::"OrderStatus" NOT NULL,
    "paymentStatus" "PaymentStatus" DEFAULT 'UNPAID'::"PaymentStatus" NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "customerName" text NOT NULL,
    phone text NOT NULL,
    email text NOT NULL,
    address text NOT NULL,
    city text NOT NULL,
    district text NOT NULL,
    notes text DEFAULT ''::text NOT NULL,
    subtotal integer NOT NULL,
    discount integer DEFAULT 0 NOT NULL,
    shipping integer NOT NULL,
    total integer NOT NULL,
    "couponId" text,
    "couponCode" text,
    courier text,
    "trackingNumber" text,
    "trackingUrl" text,
    "stockHeld" boolean DEFAULT true NOT NULL,
    "expiresAt" timestamptz,
    "isDemo" boolean DEFAULT false NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL,
    accuracy integer,
    agent text,
    device jsonb,
    ip text,
    lat double precision,
    lng double precision
);
CREATE TABLE "Payments" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "orderId" text NOT NULL,
    provider "PaymentMethod" NOT NULL,
    "tranId" text NOT NULL,
    "gatewayRef" text,
    "gatewayTrx" text,
    amount integer NOT NULL,
    status "AttemptStatus" DEFAULT 'INITIATED'::"AttemptStatus" NOT NULL,
    "verifiedAt" timestamptz,
    raw jsonb,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL
);
CREATE TABLE "Permissions" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    key text NOT NULL,
    label text NOT NULL
);
CREATE TABLE "ProductImages" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "productId" text NOT NULL,
    url text NOT NULL,
    alt text DEFAULT ''::text NOT NULL,
    sort integer DEFAULT 0 NOT NULL
);
CREATE TABLE "ProductIngredient" (
    "productId" text NOT NULL,
    "ingredientId" text NOT NULL,
    sort integer DEFAULT 0 NOT NULL
);
CREATE TABLE "ProductVariants" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "productId" text NOT NULL,
    name text NOT NULL,
    sku text NOT NULL,
    "priceDelta" integer DEFAULT 0 NOT NULL,
    swatch text,
    sort integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);
CREATE TABLE "Products" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    slug text NOT NULL,
    name text NOT NULL,
    "brandId" text NOT NULL,
    tagline text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    benefits text[],
    "skinTypes" text[],
    "howToUse" text DEFAULT ''::text NOT NULL,
    price integer NOT NULL,
    "salePrice" integer,
    "effectivePrice" integer NOT NULL,
    status "PublishStatus" DEFAULT 'DRAFT'::"PublishStatus" NOT NULL,
    featured boolean DEFAULT false NOT NULL,
    "modelShape" text DEFAULT 'dropper'::text NOT NULL,
    "modelTint" text DEFAULT '#d9a28c'::text NOT NULL,
    "modelCap" text DEFAULT '#c99a83'::text NOT NULL,
    "modelUrl" text,
    "videoUrl" text,
    "seoTitle" text,
    "seoDescription" text,
    "ratingAvg" double precision DEFAULT 0 NOT NULL,
    "ratingCount" integer DEFAULT 0 NOT NULL,
    "soldCount" integer DEFAULT 0 NOT NULL,
    "isDemo" boolean DEFAULT false NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL,
    "model3dId" text
);
CREATE TABLE "PushSub" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth text NOT NULL,
    "adminId" text,
    "userId" text,
    phone text,
    offers boolean DEFAULT true NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "RateLimit" (
    key text NOT NULL,
    count integer NOT NULL,
    "resetAt" timestamptz NOT NULL
);
CREATE TABLE "Refund" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "orderId" text NOT NULL,
    amount integer NOT NULL,
    reason text NOT NULL,
    mode text NOT NULL,
    reference text NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Reviews" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    "productId" text NOT NULL,
    "userId" text,
    "authorName" text NOT NULL,
    rating integer NOT NULL,
    title text DEFAULT ''::text NOT NULL,
    body text NOT NULL,
    status "ReviewStatus" DEFAULT 'PENDING'::"ReviewStatus" NOT NULL,
    verified boolean DEFAULT false NOT NULL,
    "isDemo" boolean DEFAULT false NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Roles" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    name text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    system boolean DEFAULT false NOT NULL
);
CREATE TABLE "Secret" (
    key text NOT NULL,
    value text NOT NULL
);
CREATE TABLE "Settings" (
    key text NOT NULL,
    value jsonb NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL
);
CREATE TABLE "ShippingZone" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    name text NOT NULL,
    districts text[],
    charge integer NOT NULL,
    "freeOver" integer,
    eta text DEFAULT ''::text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    sort integer DEFAULT 0 NOT NULL
);
CREATE TABLE "SignIn" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    kind text DEFAULT 'CUSTOMER'::text NOT NULL,
    result text NOT NULL,
    email text NOT NULL,
    "userId" text,
    ip text NOT NULL,
    agent text DEFAULT ''::text NOT NULL,
    country text,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Subscriber" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    email text NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "Users" (
    id text DEFAULT replace(gen_random_uuid()::text, '-', '') NOT NULL,
    email text NOT NULL,
    name text NOT NULL,
    phone text,
    disabled boolean DEFAULT false NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamptz DEFAULT now() NOT NULL,
    "staffNote" text DEFAULT ''::text NOT NULL
);
CREATE TABLE "Wishlists" (
    "userId" text NOT NULL,
    "productId" text NOT NULL,
    "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE "_CategoryToProduct" (
    "A" text NOT NULL,
    "B" text NOT NULL
);
CREATE TABLE "_PermissionToRole" (
    "A" text NOT NULL,
    "B" text NOT NULL
);
ALTER TABLE "ActivityLogs"
    ADD CONSTRAINT "ActivityLogs_pkey" PRIMARY KEY (id);
ALTER TABLE "Addresses"
    ADD CONSTRAINT "Addresses_pkey" PRIMARY KEY (id);
ALTER TABLE "AdminUsers"
    ADD CONSTRAINT "AdminUsers_pkey" PRIMARY KEY (id);
ALTER TABLE "Banners"
    ADD CONSTRAINT "Banners_pkey" PRIMARY KEY (id);
ALTER TABLE "Block"
    ADD CONSTRAINT "Block_pkey" PRIMARY KEY (id);
ALTER TABLE "BlogPosts"
    ADD CONSTRAINT "BlogPosts_pkey" PRIMARY KEY (id);
ALTER TABLE "Brands"
    ADD CONSTRAINT "Brands_pkey" PRIMARY KEY (id);
ALTER TABLE "Campaign"
    ADD CONSTRAINT "Campaign_pkey" PRIMARY KEY (id);
ALTER TABLE "Categories"
    ADD CONSTRAINT "Categories_pkey" PRIMARY KEY (id);
ALTER TABLE "ContactMessage"
    ADD CONSTRAINT "ContactMessage_pkey" PRIMARY KEY (id);
ALTER TABLE "Coupons"
    ADD CONSTRAINT "Coupons_pkey" PRIMARY KEY (id);
ALTER TABLE "EmailLog"
    ADD CONSTRAINT "EmailLog_pkey" PRIMARY KEY (id);
ALTER TABLE "HomepageSections"
    ADD CONSTRAINT "HomepageSections_pkey" PRIMARY KEY (id);
ALTER TABLE "Ingredients"
    ADD CONSTRAINT "Ingredients_pkey" PRIMARY KEY (id);
ALTER TABLE "InventoryMovement"
    ADD CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY (id);
ALTER TABLE "Inventory"
    ADD CONSTRAINT "Inventory_pkey" PRIMARY KEY ("variantId");
ALTER TABLE "MediaAsset"
    ADD CONSTRAINT "MediaAsset_pkey" PRIMARY KEY (id);
ALTER TABLE "Models3D"
    ADD CONSTRAINT "Models3D_pkey" PRIMARY KEY (id);
ALTER TABLE "Notifications"
    ADD CONSTRAINT "Notifications_pkey" PRIMARY KEY (id);
ALTER TABLE "OrderEvent"
    ADD CONSTRAINT "OrderEvent_pkey" PRIMARY KEY (id);
ALTER TABLE "OrderItems"
    ADD CONSTRAINT "OrderItems_pkey" PRIMARY KEY (id);
ALTER TABLE "Orders"
    ADD CONSTRAINT "Orders_pkey" PRIMARY KEY (id);
ALTER TABLE "Payments"
    ADD CONSTRAINT "Payments_pkey" PRIMARY KEY (id);
ALTER TABLE "Permissions"
    ADD CONSTRAINT "Permissions_pkey" PRIMARY KEY (id);
ALTER TABLE "ProductImages"
    ADD CONSTRAINT "ProductImages_pkey" PRIMARY KEY (id);
ALTER TABLE "ProductIngredient"
    ADD CONSTRAINT "ProductIngredient_pkey" PRIMARY KEY ("productId", "ingredientId");
ALTER TABLE "ProductVariants"
    ADD CONSTRAINT "ProductVariants_pkey" PRIMARY KEY (id);
ALTER TABLE "Products"
    ADD CONSTRAINT "Products_pkey" PRIMARY KEY (id);
ALTER TABLE "PushSub"
    ADD CONSTRAINT "PushSub_pkey" PRIMARY KEY (id);
ALTER TABLE "RateLimit"
    ADD CONSTRAINT "RateLimit_pkey" PRIMARY KEY (key);
ALTER TABLE "Refund"
    ADD CONSTRAINT "Refund_pkey" PRIMARY KEY (id);
ALTER TABLE "Reviews"
    ADD CONSTRAINT "Reviews_pkey" PRIMARY KEY (id);
ALTER TABLE "Roles"
    ADD CONSTRAINT "Roles_pkey" PRIMARY KEY (id);
ALTER TABLE "Secret"
    ADD CONSTRAINT "Secret_pkey" PRIMARY KEY (key);
ALTER TABLE "Settings"
    ADD CONSTRAINT "Settings_pkey" PRIMARY KEY (key);
ALTER TABLE "ShippingZone"
    ADD CONSTRAINT "ShippingZone_pkey" PRIMARY KEY (id);
ALTER TABLE "SignIn"
    ADD CONSTRAINT "SignIn_pkey" PRIMARY KEY (id);
ALTER TABLE "Subscriber"
    ADD CONSTRAINT "Subscriber_pkey" PRIMARY KEY (id);
ALTER TABLE "Users"
    ADD CONSTRAINT "Users_pkey" PRIMARY KEY (id);
ALTER TABLE "Wishlists"
    ADD CONSTRAINT "Wishlists_pkey" PRIMARY KEY ("userId", "productId");
ALTER TABLE "_CategoryToProduct"
    ADD CONSTRAINT "_CategoryToProduct_AB_pkey" PRIMARY KEY ("A", "B");
ALTER TABLE "_PermissionToRole"
    ADD CONSTRAINT "_PermissionToRole_AB_pkey" PRIMARY KEY ("A", "B");
CREATE INDEX "ActivityLogs_createdAt_idx" ON "ActivityLogs" USING btree ("createdAt");
CREATE INDEX "Addresses_userId_idx" ON "Addresses" USING btree ("userId");
CREATE UNIQUE INDEX "AdminUsers_email_key" ON "AdminUsers" USING btree (email);
CREATE UNIQUE INDEX "Block_kind_value_key" ON "Block" USING btree (kind, value);
CREATE UNIQUE INDEX "BlogPosts_slug_key" ON "BlogPosts" USING btree (slug);
CREATE UNIQUE INDEX "Brands_name_key" ON "Brands" USING btree (name);
CREATE UNIQUE INDEX "Brands_slug_key" ON "Brands" USING btree (slug);
CREATE UNIQUE INDEX "Categories_slug_key" ON "Categories" USING btree (slug);
CREATE UNIQUE INDEX "Coupons_code_key" ON "Coupons" USING btree (code);
CREATE UNIQUE INDEX "Ingredients_name_key" ON "Ingredients" USING btree (name);
CREATE UNIQUE INDEX "Ingredients_slug_key" ON "Ingredients" USING btree (slug);
CREATE INDEX "InventoryMovement_variantId_createdAt_idx" ON "InventoryMovement" USING btree ("variantId", "createdAt");
CREATE INDEX "MediaAsset_createdAt_idx" ON "MediaAsset" USING btree ("createdAt");
CREATE INDEX "Notifications_createdAt_idx" ON "Notifications" USING btree ("createdAt");
CREATE INDEX "OrderEvent_orderId_idx" ON "OrderEvent" USING btree ("orderId");
CREATE INDEX "OrderItems_orderId_idx" ON "OrderItems" USING btree ("orderId");
CREATE INDEX "OrderItems_productId_idx" ON "OrderItems" USING btree ("productId");
CREATE UNIQUE INDEX "Orders_accessToken_key" ON "Orders" USING btree ("accessToken");
CREATE INDEX "Orders_createdAt_idx" ON "Orders" USING btree ("createdAt");
CREATE UNIQUE INDEX "Orders_number_key" ON "Orders" USING btree (number);
CREATE INDEX "Orders_phone_idx" ON "Orders" USING btree (phone);
CREATE INDEX "Orders_status_createdAt_idx" ON "Orders" USING btree (status, "createdAt");
CREATE INDEX "Orders_userId_idx" ON "Orders" USING btree ("userId");
CREATE UNIQUE INDEX "Payments_gatewayRef_key" ON "Payments" USING btree ("gatewayRef");
CREATE UNIQUE INDEX "Payments_gatewayTrx_key" ON "Payments" USING btree ("gatewayTrx");
CREATE INDEX "Payments_orderId_idx" ON "Payments" USING btree ("orderId");
CREATE UNIQUE INDEX "Payments_tranId_key" ON "Payments" USING btree ("tranId");
CREATE UNIQUE INDEX "Permissions_key_key" ON "Permissions" USING btree (key);
CREATE INDEX "ProductImages_productId_idx" ON "ProductImages" USING btree ("productId");
CREATE INDEX "ProductVariants_productId_idx" ON "ProductVariants" USING btree ("productId");
CREATE UNIQUE INDEX "ProductVariants_sku_key" ON "ProductVariants" USING btree (sku);
CREATE INDEX "Products_brandId_idx" ON "Products" USING btree ("brandId");
CREATE UNIQUE INDEX "Products_slug_key" ON "Products" USING btree (slug);
CREATE INDEX "Products_status_createdAt_idx" ON "Products" USING btree (status, "createdAt");
CREATE INDEX "Products_status_effectivePrice_idx" ON "Products" USING btree (status, "effectivePrice");
CREATE UNIQUE INDEX "PushSub_endpoint_key" ON "PushSub" USING btree (endpoint);
CREATE INDEX "PushSub_phone_idx" ON "PushSub" USING btree (phone);
CREATE INDEX "PushSub_userId_idx" ON "PushSub" USING btree ("userId");
CREATE INDEX "Refund_orderId_idx" ON "Refund" USING btree ("orderId");
CREATE INDEX "Reviews_productId_status_idx" ON "Reviews" USING btree ("productId", status);
CREATE UNIQUE INDEX "Reviews_productId_userId_key" ON "Reviews" USING btree ("productId", "userId");
CREATE UNIQUE INDEX "Roles_name_key" ON "Roles" USING btree (name);
CREATE INDEX "SignIn_createdAt_idx" ON "SignIn" USING btree ("createdAt");
CREATE INDEX "SignIn_ip_idx" ON "SignIn" USING btree (ip);
CREATE INDEX "SignIn_userId_idx" ON "SignIn" USING btree ("userId");
CREATE UNIQUE INDEX "Subscriber_email_key" ON "Subscriber" USING btree (email);
CREATE UNIQUE INDEX "Users_email_key" ON "Users" USING btree (email);
CREATE INDEX "_CategoryToProduct_B_index" ON "_CategoryToProduct" USING btree ("B");
CREATE INDEX "_PermissionToRole_B_index" ON "_PermissionToRole" USING btree ("B");
ALTER TABLE "ActivityLogs"
    ADD CONSTRAINT "ActivityLogs_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUsers"(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "Addresses"
    ADD CONSTRAINT "Addresses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "AdminUsers"
    ADD CONSTRAINT "AdminUsers_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Roles"(id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE "Categories"
    ADD CONSTRAINT "Categories_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Categories"(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "InventoryMovement"
    ADD CONSTRAINT "InventoryMovement_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariants"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "Inventory"
    ADD CONSTRAINT "Inventory_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariants"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "OrderEvent"
    ADD CONSTRAINT "OrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Orders"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "OrderItems"
    ADD CONSTRAINT "OrderItems_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Orders"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "OrderItems"
    ADD CONSTRAINT "OrderItems_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products"(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "OrderItems"
    ADD CONSTRAINT "OrderItems_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariants"(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "Orders"
    ADD CONSTRAINT "Orders_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "Coupons"(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "Orders"
    ADD CONSTRAINT "Orders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "Payments"
    ADD CONSTRAINT "Payments_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Orders"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "ProductImages"
    ADD CONSTRAINT "ProductImages_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "ProductIngredient"
    ADD CONSTRAINT "ProductIngredient_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredients"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "ProductIngredient"
    ADD CONSTRAINT "ProductIngredient_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "ProductVariants"
    ADD CONSTRAINT "ProductVariants_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "Products"
    ADD CONSTRAINT "Products_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brands"(id) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE "Products"
    ADD CONSTRAINT "Products_model3dId_fkey" FOREIGN KEY ("model3dId") REFERENCES "Models3D"(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "Refund"
    ADD CONSTRAINT "Refund_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Orders"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "Reviews"
    ADD CONSTRAINT "Reviews_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "Reviews"
    ADD CONSTRAINT "Reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "Wishlists"
    ADD CONSTRAINT "Wishlists_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "Wishlists"
    ADD CONSTRAINT "Wishlists_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "_CategoryToProduct"
    ADD CONSTRAINT "_CategoryToProduct_A_fkey" FOREIGN KEY ("A") REFERENCES "Categories"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "_CategoryToProduct"
    ADD CONSTRAINT "_CategoryToProduct_B_fkey" FOREIGN KEY ("B") REFERENCES "Products"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "_PermissionToRole"
    ADD CONSTRAINT "_PermissionToRole_A_fkey" FOREIGN KEY ("A") REFERENCES "Permissions"(id) ON UPDATE CASCADE ON DELETE CASCADE;
ALTER TABLE "_PermissionToRole"
    ADD CONSTRAINT "_PermissionToRole_B_fkey" FOREIGN KEY ("B") REFERENCES "Roles"(id) ON UPDATE CASCADE ON DELETE CASCADE;

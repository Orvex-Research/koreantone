-- KOREAN TONE, step 2 of 2. Homepage, menus, texts and 24 sample products. Everything can be changed or deleted from the admin page.
set session_replication_role = origin;
INSERT INTO "Banners" (id, title, subtitle, cta, href, image, placement, sort, active, "startsAt", "endsAt") VALUES
	('cmxylyxx400887dr5z9rm61yo', 'Gold, slowly', 'Ginseng and propolis for skin that wants more.', 'Shop the pair', '/shop?q=propolis', '/scenes/noir.webp', 'HOME', 0, true, NULL, NULL),
	('cmxylyxx400897dr5cgmdh6o6', 'Glass skin, layer by layer', 'Six light steps for a bare-faced glow.', 'See the ritual', '/category/glass-skin', '/scenes/morning.webp', 'SLIDER', 0, true, NULL, NULL),
	('cmxylyxx4008a7dr5v5rh1rc6', 'Colour that stays soft', 'Velvet lips and cushions for warm weather.', 'Shop makeup', '/category/makeup', '/scenes/colour.webp', 'SLIDER', 1, true, NULL, NULL),
	('cmxylyxx4008b7dr5ctaaa8e2', 'Rich, never heavy', 'Creams chosen for our climate first.', 'Shop moisturisers', '/category/moisturizer', '/scenes/cream.webp', 'SLIDER', 2, true, NULL, NULL),
	('cmxylyxx4008c7dr5vy4ddkg0', 'Glass Skin Ritual', 'Six layers of light hydration', 'Explore', '/category/glass-skin', '/scenes/ritual.webp', 'SHOP', 0, true, NULL, NULL);
INSERT INTO "BlogPosts" (id, title, slug, excerpt, body, cover, author, status, "publishedAt", "seoTitle", "seoDescription", "createdAt", "updatedAt") VALUES
	('cmxylyxx6008d7dr5vbj78cc4', 'How to layer in humid weather', 'layering-in-humid-weather', 'Ten steps were never the point. Three thin ones will carry you through a Dhaka summer.', 'The famous ten-step routine was always a menu, not a rule. In thirty-four degrees and ninety percent humidity, most of us need three things: a clean face, a layer of water, and sunscreen.
## Morning
- Rinse with cool water, or a low-pH wash if you wake up oily
- Press in one layer of a watery toner
- Finish with a light sunscreen and give it five minutes
## Evening
This is where the richer textures belong. Cleanse twice if you wore sunscreen, then let your serum and cream do their work while a fan does the rest.
If your skin feels sticky after five minutes, you''ve used too much. Halve it tomorrow.', '/scenes/morning.webp', 'Korean Tone', 'PUBLISHED', '2026-12-17 11:16:19.386', NULL, NULL, '2026-12-22 11:16:19.387', '2026-12-22 11:16:19.387'),
	('cmxylyxx8008e7dr5m2ary2ed', 'Rice water, from kitchen to dressing table', 'rice-water', 'The cloudy water most of us pour away has been kept for the face for generations.', 'Ask in a Korean household and someone''s grandmother washed her face with the second rinse of the rice. The first rinse carries dust. The second is milky with starch and leaves skin feeling soft.
## Why we prefer a toner
Home-made rice water spoils within days, and quickly in our climate. A formulated toner is filtered, stable and safe to keep on a shelf.
## How to use it
Pour a small pool into your palm. Press rather than wipe. When it has gone, do it once more.', '/scenes/ingredient-rice-extract.webp', 'Korean Tone', 'PUBLISHED', '2026-12-04 11:16:19.388', NULL, NULL, '2026-12-22 11:16:19.388', '2026-12-22 11:16:19.388'),
	('cmxylyxx9008f7dr52yrmffb5', 'Two minutes with a gua sha', 'two-minutes-gua-sha', 'Light pressure, slow strokes, and a few drops of something slippery.', 'A gua sha won''t change your bone structure. What it does well is loosen a tight jaw and take down the look of morning puffiness.
## The two-minute version
- Start with serum or oil so the stone glides
- Five strokes from chin to ear, on each side
- Five from beside the nose to the temple
- Five from brow to hairline
Hold the stone almost flat, and use less pressure than you think. Wash it with mild soap and dry it well.', '/products/jade-gua-sha-2.webp', 'Korean Tone', 'PUBLISHED', '2026-11-21 11:16:19.389', NULL, NULL, '2026-12-22 11:16:19.39', '2026-12-22 11:16:19.39');
INSERT INTO "Brands" (id, name, slug, description, origin, logo, active) VALUES
	('cmxylyxp0000p7dr59qkx7qm9', 'Dalbit', 'dalbit', 'Dalbit means moonlight. Slow, overnight care built around rose, rice and quiet textures.', 'Seoul, Korea', NULL, true),
	('cmxylyxp1000q7dr5d7ndr5wh', 'Haneulso', 'haneulso', 'Weightless hydration in the colours of an early sky.', 'Seoul, Korea', NULL, true),
	('cmxylyxp3000r7dr51lv4iuoi', 'Onyul', 'onyul', 'Warmth and balance. Barrier-minded formulas with propolis, honey and centella.', 'Seoul, Korea', NULL, true),
	('cmxylyxp4000s7dr51l4257hn', 'Sohwadam', 'sohwadam', 'Heritage ingredients such as ginseng and camellia, in modern textures.', 'Seoul, Korea', NULL, true),
	('cmxylyxp5000t7dr56n5kk4sj', 'Mirae Atelier', 'mirae-atelier', 'Soft colour and precise tools for a finish that still looks like skin.', 'Seoul, Korea', NULL, true);
INSERT INTO "Categories" (id, kind, name, slug, description, image, sort, active, featured, "parentId", faq, guide, "seoDescription", "seoTitle") VALUES
	('cmxylyxp6000u7dr5tzjrc06k', 'CATEGORY', 'Skincare', 'skincare', 'Every step, from first cleanse to last layer.', NULL, 0, true, false, NULL, '[{"a": "Three is enough to begin: wash, moisturize and protect with sunscreen. Add a toner or serum when you want to work on something specific.", "q": "How many steps do I need?"}, {"a": "Go from the thinnest texture to the thickest. Sunscreen is always the last step in the morning.", "q": "What order should I apply products in?"}, {"a": "Wait at least a week, better two. If your skin reacts, you will know which product caused it.", "q": "How soon should I add a second new product?"}]', '## Building a Korean skincare routine in Bangladesh
Korean skincare is about layers, not quantity. Start with three things you will use every day: a gentle face wash, a light moisturizer and a sunscreen. Add one treatment at a time, and give it a few weeks before you judge it.
## Order of use
- Morning: face wash, toner, serum, moisturizer, sunscreen
- Night: cleanse twice if you wear sunscreen or makeup, then toner, serum and cream
## Heat, humidity and dust
In hot, humid months, choose gels and watery serums over heavy creams. In the dry winter weeks, add a richer cream on top of the same routine rather than changing everything.', NULL, NULL),
	('cmxylyxp8000v7dr5a55aob26', 'CATEGORY', 'Face Wash', 'face-wash', 'Low-foam cleansers that leave skin soft, never tight.', NULL, 1, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "Twice a day suits most people. After heavy sweating, rinse with water or use a very mild cleanser.", "q": "How often should I wash my face?"}, {"a": "No. One gentle wash is enough.", "q": "Do I need to double cleanse in the morning?"}]', '## Choosing a Korean face wash
A good face wash leaves skin clean and comfortable. If your face feels tight afterwards, the cleanser is too strong for daily use. Look for a low-pH formula if your skin is easily irritated.
## By skin type
- Oily or combination: a gel that rinses clean
- Dry or sensitive: a milk or cream with very little foam
- Normal: whichever texture you enjoy
## Double cleansing
Sunscreen and makeup don''t always come off with one wash. In the evening, melt them with a cleansing milk or oil first, then use your regular face wash.', NULL, NULL),
	('cmxylyxpc000w7dr5lzh9s4vb', 'CATEGORY', 'Toner', 'toner', 'The first layer of water.', NULL, 2, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "No. Your hands waste less and are gentler on skin.", "q": "Do I need a cotton pad?"}, {"a": "It''s helpful, not essential. If you only want three steps, choose face wash, moisturizer and sunscreen.", "q": "Is toner necessary?"}]', '## What a Korean toner does
Most Korean toners add water; they aren''t the sharp, alcohol-heavy liquids many of us remember. They soften skin after washing, so the layers that follow spread more easily.
## How to use it
Pour a little into your palms and press it in while your skin is still damp. In dry weather, repeat with two or three thin layers.
## Ingredients to look for
- Rice extract for a softer, brighter look
- Centella for skin that feels hot or unsettled
- Hyaluronic acid for light hydration', NULL, NULL),
	('cmxylyxpf000x7dr5osrgkvvs', 'CATEGORY', 'Serum', 'serum', 'Concentrated care, one dropper at a time.', '/products/rose-petal-serum-1.webp', 3, true, true, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "Yes. Apply the more watery one first. Introduce them on different weeks so you can see how your skin responds.", "q": "Can I use two serums together?"}, {"a": "Around six to ten weeks with daily use, depending on how many drops you use.", "q": "How long does a 30 ml serum last?"}, {"a": "Choose a light, watery texture. Niacinamide is a common choice for skin that gets shiny.", "q": "Which serum suits oily skin?"}]', '## Finding the right Korean serum
A serum is the step you choose for a reason. Decide on one concern, then pick the ingredient known for it.
## Match the ingredient to your skin
- Dullness or uneven tone: niacinamide or rice extract
- Dehydration: hyaluronic acid or snail mucin
- Redness and discomfort: centella or propolis
- Tired-looking skin: ginseng
## How to apply
Use three or four drops on damp skin after toner, press it in, and follow with moisturizer. More drops won''t work faster.', NULL, NULL),
	('cmxylyxph000y7dr51nm00dq1', 'CATEGORY', 'Moisturizer', 'moisturizer', 'Creams that cushion and seal.', '/products/ginseng-renewal-cream-1.webp', 4, true, true, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "A light gel is unlikely to. Skin that is stripped and left bare often feels greasier by afternoon.", "q": "Will moisturizer make oily skin worse?"}, {"a": "Yes. Many people prefer something lighter under sunscreen and richer at night.", "q": "Can I use the same cream day and night?"}]', '## Choosing a moisturizer for our weather
Every skin type needs moisturizer, oily skin included. What changes is the texture.
## Texture guide
- Water gel: humid days and oily skin
- Light cream: most people, most of the year
- Rich cream: dry skin, air-conditioned rooms and winter nights
## Make it work harder
Apply it within a minute or two of your serum, while skin is still slightly damp. The cream holds that water in.', NULL, NULL),
	('cmxylyxpk000z7dr5fmvaplkk', 'CATEGORY', 'Sunscreen', 'sunscreen', 'Light daily protection with no white cast.', NULL, 5, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "Yes. A large share of UV light passes through cloud.", "q": "Do I need sunscreen on cloudy days?"}, {"a": "Yes. Let it settle for a few minutes first.", "q": "Can I wear sunscreen under makeup?"}, {"a": "Each product page describes the finish. Tone-up sunscreens brighten slightly on purpose.", "q": "Will it leave a white cast?"}]', '## Korean sunscreen in Bangladesh
If you use one product every day, make it sunscreen. Korean formulas are popular because they feel light and are easy to wear in heat.
## How much to use
Two finger-lengths cover the face and neck. Put it on as the last step of your morning routine and renew it every two hours when you''re outdoors.
## Reading the label
SPF describes protection from UVB, the rays that burn. The PA rating, from + to ++++, describes protection from UVA. For days outside, look for SPF 50+ with PA+++ or higher.', NULL, NULL),
	('cmxylyxpm00107dr5zpk8db65', 'CATEGORY', 'Face Mask', 'face-mask', 'Twenty minutes that belong to you.', NULL, 6, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "No, press the rest of the essence in and moisturize.", "q": "Do I rinse after a sheet mask?"}, {"a": "There''s no need to. If your skin feels irritated, take a break.", "q": "Can I use a mask every day?"}]', '## Sheet masks and sleeping masks
A sheet mask gives skin a long drink in about twenty minutes. A sleeping mask is the last layer at night and is washed off in the morning.
## When to use them
Once or twice a week is plenty for most people. The evening before an event is a good moment for a sheet mask.
## Getting the best from a sheet mask
Take it off while it''s still damp, press in what remains, and close with moisturizer. Leaving it on until it dries can draw water back out.', NULL, NULL),
	('cmxylyxpo00117dr5i7rkn1dt', 'CATEGORY', 'Eye Cream', 'eye-cream', 'Tender textures for the thinnest skin.', NULL, 7, true, false, 'cmxylyxp6000u7dr5tzjrc06k', '[{"a": "Whenever the area feels dry. There''s no right age.", "q": "At what age should I start?"}, {"a": "Before, so it reaches the skin directly.", "q": "Eye cream before or after moisturizer?"}]', '## Caring for the eye area
The skin around the eyes is thin and shows dryness first. An eye cream keeps it comfortable and helps concealer sit better.
## How to apply
Take an amount the size of a grain of rice for both eyes. Tap it along the bone with your ring finger, and keep it away from the lash line.
## What to expect
Hydration softens fine, dry lines quickly. Dark circles caused by bone structure or sleep won''t disappear with a cream, whatever the label says.', NULL, NULL),
	('cmxylyxps00127dr5hzubmgwy', 'CATEGORY', 'Makeup', 'makeup', 'Sheer colour and a soft-focus finish.', '/products/velvet-tone-lipstick-1.webp', 8, true, true, NULL, '[{"a": "Use less of it. Blot before you powder, and set only the centre of your face.", "q": "How do I make base makeup last in humidity?"}, {"a": "About once a week with mild soap, and let it dry fully.", "q": "How often should I wash a cushion puff?"}]', '## The Korean makeup look
Korean makeup starts with skin that looks like skin. Coverage is thin, colour is soft, and everything blends at the edges.
## Where to start
- Base: a cushion, tapped on in thin layers only where you need it
- Lips: colour concentrated in the centre and blurred outward
- Cheeks: a sheer tint close to your natural flush
## Choosing a cushion shade
Compare the shade with your jawline in daylight. If you''re between two, the one closer to your neck looks more natural.', NULL, NULL),
	('cmxylyxpt00137dr55envmr6d', 'CATEGORY', 'Beauty Tools', 'beauty-tools', 'Cool stone and slow hands.', '/products/jade-gua-sha-1.webp', 9, true, true, NULL, '[{"a": "No. It can reduce puffiness for a few hours, but it doesn''t change bone or fat.", "q": "Will gua sha change my face shape?"}, {"a": "Wait until your skin has settled.", "q": "Can I use it on irritated skin?"}]', '## Gua sha and face rollers
These tools are for slow, light massage. They feel cooling, ease tension in the jaw, and can reduce morning puffiness for a while.
## How to use them
Apply a serum or oil first so the stone glides. Work from the centre of the face outward, with the tool almost flat and very little pressure.
## Care
Wash the tool with mild soap after every use and dry it. Store it somewhere it can''t fall.', NULL, NULL),
	('cmxylyxpu00147dr5r5wej01r', 'COLLECTION', 'Best Sellers', 'best-sellers', 'The pieces our customers return to.', NULL, 10, true, false, NULL, '[]', '', NULL, NULL),
	('cmxylyxpv00157dr5kbos6skf', 'COLLECTION', 'New Arrivals', 'new-arrivals', 'Just landed from Seoul.', NULL, 11, true, false, NULL, '[]', '', NULL, NULL),
	('cmxylyxpx00167dr5ri01bw8n', 'COLLECTION', 'Glass Skin Ritual', 'glass-skin', 'Layered hydration for a clear, reflective finish.', NULL, 12, true, false, NULL, '[]', '', NULL, NULL),
	('cmxylyxpy00177dr5eg3w4x3v', 'COLLECTION', 'Calm & Repair', 'calm-repair', 'Gentle formulas for reactive days.', NULL, 13, true, false, NULL, '[]', '', NULL, NULL);
INSERT INTO "Coupons" (id, code, description, type, value, "minSubtotal", "maxDiscount", "usageLimit", "perCustomer", "usedCount", "startsAt", "endsAt", active) VALUES
	('cmxylyxx200857dr5p0dwa80x', 'WELCOME10', '10% off your first order', 'PERCENT', 10, 0, 500, NULL, 1, 0, NULL, NULL, true),
	('cmxylyxx200867dr54hvmj84r', 'GLOW300', '৳300 off orders over ৳3,500', 'FIXED', 300, 3500, NULL, NULL, NULL, 0, NULL, NULL, true),
	('cmxylyxx200877dr5eu28tcdk', 'FREEDEL', 'Free delivery', 'FREE_SHIPPING', 0, 1500, NULL, NULL, NULL, 0, NULL, NULL, true);
INSERT INTO "HomepageSections" (id, type, label, sort, enabled, content, "updatedAt") VALUES
	('cmxylyxxb008g7dr5z5h4ezqt', 'HERO', 'Hero', 0, true, '{"body": "Discover the science of Korean skincare. Experience your most radiant skin.", "image": "/scenes/hero-bottle.webp", "title": "THE ART OF\nKOREAN BEAUTY", "video": null, "ctaHref": "/collections", "chapters": ["Rose water, where water used to be.", "Thin layers. Real patience.", "Light, held in glass."], "cta2Href": "/shop", "ctaLabel": "EXPLORE COLLECTION", "products": ["cmxylyxq8001f7dr55b1wgq21"], "cta2Label": "SHOP NOW"}', '2026-12-22 11:16:19.391'),
	('cmxylyxxc008h7dr5mzp3s7yk', 'STORY', 'Skincare, reimagined', 1, true, '{"body": "Korean skincare works in light layers. Each one has a single job, and gives the next a better place to begin.", "image": "/scenes/reimagined.webp", "title": "SKINCARE,\nREIMAGINED", "ctaHref": "/category/serum", "ctaLabel": "Shop serums"}', '2026-12-22 11:16:19.392'),
	('cmxylyxxd008i7dr5299czj46', 'SLIDES', 'Picture slider', 2, true, '{"effect": "coverflow", "seconds": 6}', '2026-12-22 11:16:19.394'),
	('cmxylyxxe008j7dr5hc5bqpj2', 'VIDEO', 'Video', 3, true, '{"body": "Light, glass and a few good textures.", "size": "full", "image": "/scenes/film.webp", "sound": false, "title": "Slow beauty,\nin motion.", "video": "/scenes/film.mp4", "ctaHref": "/shop", "ctaLabel": "Shop the collection"}', '2026-12-22 11:16:19.395'),
	('cmxylyxxf008k7dr5niktx3cr', 'INGREDIENTS', 'Ingredients', 4, true, '{"body": "Seven ingredients appear again and again in our formulas. This is what each one is there to do.", "title": "PURE INGREDIENTS.\nPOWERFUL RESULTS."}', '2026-12-22 11:16:19.396'),
	('cmxylyxxg008l7dr546fi9kzk', 'VIEWER', '3D viewer', 5, true, '{"body": "Drag to spin, zoom in close, and tap the markers to see what is inside.", "title": "Turn it in the light.", "products": ["cmxylyxr3001y7dr5s70k3rsi", "cmxylyxq8001f7dr55b1wgq21", "cmxylyxt3003q7dr5n3ylxmnt", "cmxylyxvk006d7dr56apubb9n", "cmxylyxwo007t7dr5ncpq3o7d"]}', '2026-12-22 11:16:19.397'),
	('cmxylyxxh008m7dr5mdo814sg', 'GLOW', 'Your glow', 6, true, '{"body": "A dry surface scatters light. A hydrated one reflects it. Drag across to see the difference in texture.", "note": "Illustration of surface texture, rendered in 3D. It is not a customer photograph or a clinical result.", "after": "/scenes/skin-after.webp", "title": "YOUR SKIN.\nYOUR GLOW.", "before": "/scenes/skin-before.webp", "afterLabel": "Hydrated surface", "beforeLabel": "Dry surface"}', '2026-12-22 11:16:19.398'),
	('cmxylyxxi008n7dr52rbjl3i7', 'GALLERY', 'The K-beauty collection', 7, true, '{"body": "The pieces our customers come back for.", "title": "THE K-BEAUTY\nCOLLECTION", "ctaHref": "/category/best-sellers", "ctaLabel": "Shop best sellers", "products": []}', '2026-12-22 11:16:19.399'),
	('cmxylyxxk008o7dr5kke04rt8', 'DETAIL', 'Beauty in every detail', 8, true, '{"body": "Weighted caps. Glass you want to keep. Textures worth slowing down for.", "image": "/scenes/ritual.webp", "title": "BEAUTY IN\nEVERY DETAIL", "image2": "/scenes/macro.webp", "image3": "/scenes/cream.webp"}', '2026-12-22 11:16:19.4'),
	('cmxylyxxl008p7dr59bbuwgw2', 'CAROUSEL', 'Product carousel', 9, true, '{"title": "Meet the regulars", "products": ["cmxylyxtw004j7dr5p3p513mf", "cmxylyxtc003y7dr5npih0h9g", "cmxylyxvu006s7dr55x22mx1k", "cmxylyxrg00287dr5y0smxmwf", "cmxylyxwe007k7dr5mx8q4vgr"]}', '2026-12-22 11:16:19.401'),
	('cmxylyxxm008q7dr5ucqo0nzd', 'BANNERS', 'Promotional banners', 10, true, '{}', '2026-12-22 11:16:19.402'),
	('cmxylyxxn008r7dr5iocmzbvr', 'COLLECTIONS', 'Featured collections', 11, true, '{"body": "", "title": "Find your ritual"}', '2026-12-22 11:16:19.404'),
	('cmxylyxxo008s7dr5mk6xz69y', 'JOURNAL', 'Journal', 12, true, '{"title": "From the journal"}', '2026-12-22 11:16:19.405'),
	('cmxylyxxq008t7dr5jfz0kfk3', 'NEWSLETTER', 'Newsletter', 13, true, '{"body": "New arrivals, slow rituals and the occasional private offer.", "title": "Letters from Seoul"}', '2026-12-22 11:16:19.406');
INSERT INTO "Ingredients" (id, name, korean, slug, description, image) VALUES
	('cmxylyxpz00187dr5tb815o7l', 'Snail Mucin', '달팽이 점액', 'snail-mucin', 'A silky humectant that holds water at the surface, so skin feels supple and looks smooth.', '/scenes/ingredient-snail-mucin.webp'),
	('cmxylyxq100197dr52gf5ua2z', 'Centella Asiatica', '병풀', 'centella-asiatica', 'A small round leaf with a long history in Korean care. Chosen for skin that feels hot, tight or unsettled.', '/scenes/ingredient-centella-asiatica.webp'),
	('cmxylyxq2001a7dr5nub9asqs', 'Hyaluronic Acid', '히알루론산', 'hyaluronic-acid', 'Several molecular weights bind moisture in thin, weightless layers.', '/scenes/ingredient-hyaluronic-acid.webp'),
	('cmxylyxq3001b7dr5kk37trdz', 'Niacinamide', '나이아신아마이드', 'niacinamide', 'Vitamin B3 for a more even-looking tone and a refined surface.', '/scenes/ingredient-niacinamide.webp'),
	('cmxylyxq4001c7dr5qcdm1evf', 'Rice Extract', '쌀 추출물', 'rice-extract', 'The water left from washing rice, a household beauty secret, refined into a softening essence.', '/scenes/ingredient-rice-extract.webp'),
	('cmxylyxq5001d7dr5ujc6kn95', 'Ginseng', '인삼', 'ginseng', 'Slow-grown root, rich in saponins, used to revive skin that looks tired.', '/scenes/ingredient-ginseng.webp'),
	('cmxylyxq6001e7dr58d3ukjxc', 'Propolis', '프로폴리스', 'propolis', 'Resin gathered by bees. It leaves a comforting, honeyed glow.', '/scenes/ingredient-propolis.webp');
INSERT INTO "Products" (id, slug, name, "brandId", tagline, description, benefits, "skinTypes", "howToUse", price, "salePrice", "effectivePrice", status, featured, "modelShape", "modelTint", "modelCap", "modelUrl", "videoUrl", "seoTitle", "seoDescription", "ratingAvg", "ratingCount", "soldCount", "isDemo", "createdAt", "updatedAt", "model3dId") VALUES
	('cmxylyxq8001f7dr55b1wgq21', 'rose-petal-serum', 'Rose Petal Radiance Serum', 'cmxylyxp0000p7dr59qkx7qm9', 'A drop of rose light', 'Rose water replaces plain water in this silken serum. Niacinamide and hyaluronic acid sink in quickly and leave a soft, lit-from-within finish that sits well under makeup.', '{"Leaves skin looking even and luminous","Hydrates without weight","Layers well under makeup"}', '{Dry,Combination,Normal}', 'After toner, press three or four drops into damp skin. Follow with moisturizer. Use morning and night.', 3450, 2950, 2950, 'PUBLISHED', true, 'dropper', '#dc927c', '#c99a83', NULL, NULL, NULL, NULL, 4.5, 2, 412, true, '2026-08-24 11:16:19.135', '2026-12-22 11:16:19.153', NULL),
	('cmxylyxqr001p7dr5vaas8gk0', 'snail-dew-essence', 'Snail Dew Essence', 'cmxylyxp1000q7dr5d7ndr5wh', 'The bounce you can see', 'A high concentration of snail mucin in a stretchy, clear essence. It cushions skin that has lost its spring and gives a glassy surface in one layer.', '{"Plumps the look of dry lines","Smooths uneven texture","Glassy, never sticky"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'After toner, press three or four drops into damp skin. Follow with moisturizer. Use morning and night.', 2650, NULL, 2650, 'PUBLISHED', true, 'dropper', '#efd9c4', '#d8b78f', NULL, NULL, NULL, NULL, 4.7, 3, 538, true, '2026-06-05 11:16:19.154', '2026-12-22 11:16:19.165', NULL),
	('cmxylyxr3001y7dr5s70k3rsi', 'propolis-honey-ampoule', 'Propolis Honey Ampoule', 'cmxylyxp3000r7dr51lv4iuoi', 'Honeyed comfort', 'Golden, warm and slow-moving. Propolis and panthenol wrap stressed skin in a thin protective film with a healthy sheen.', '{"Comforts skin that feels tight","Adds a honeyed glow","Supports the moisture barrier"}', '{Dry,Sensitive,Normal}', 'After toner, press three or four drops into damp skin. Follow with moisturizer. Use morning and night.', 2890, NULL, 2890, 'PUBLISHED', true, 'dropper', '#d38a35', '#c99a83', NULL, NULL, NULL, NULL, 4.3, 4, 187, true, '2026-12-10 11:16:19.167', '2026-12-22 11:16:19.179', NULL),
	('cmxylyxrg00287dr5y0smxmwf', 'rice-water-toner', 'Rice Water Bright Toner', 'cmxylyxp0000p7dr59qkx7qm9', 'First water', 'A milky toner inspired by the rinse water of Korean kitchens. It softens the surface, evens the look of dull areas and prepares skin for what follows.', '{"Softens in the first layer","Brightens the look of dull skin","Milky, comfortable texture"}', '{Dry,Normal,Combination}', 'After cleansing, pat a small pool into skin with your palms. Repeat up to three layers on dry days.', 2150, 1890, 1890, 'PUBLISHED', true, 'toner', '#f3e9dc', '#d8b78f', NULL, NULL, NULL, NULL, 5, 2, 366, true, '2026-07-25 11:16:19.18', '2026-12-22 11:16:19.188', NULL),
	('cmxylyxrq002g7dr5xzvkoobs', 'centella-calm-toner', 'Centella Calm Toner', 'cmxylyxp3000r7dr51lv4iuoi', 'Quiet for loud days', 'A watery, fragrance-free toner built on centella leaf water. It takes the heat out of skin after sun, shaving or a long commute.', '{"Cools skin that feels hot","Fragrance free","Light enough for humid weather"}', '{Sensitive,Oily,Combination}', 'Pat into clean skin, or soak cotton pads and rest them on cheeks for five minutes.', 1950, NULL, 1950, 'PUBLISHED', false, 'toner', '#c5d3ae', '#f4ebe2', NULL, NULL, NULL, NULL, 4.3, 3, 221, true, '2026-09-23 11:16:19.19', '2026-12-22 11:16:19.198', NULL),
	('cmxylyxrz002p7dr581skqf62', 'cloud-hydra-toner', 'Cloud Hydra Toner', 'cmxylyxp1000q7dr5d7ndr5wh', 'Water, in layers', 'Five weights of hyaluronic acid in a toner that feels like water and wears like a light serum.', '{"Hydrates in thin layers","No residue in humidity","Pairs with any serum"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Press into damp skin. Layer two or three times for extra dewiness.', 2050, NULL, 2050, 'PUBLISHED', false, 'toner', '#cfdfe6', '#c9ced1', NULL, NULL, NULL, NULL, 4.5, 4, 98, true, '2026-12-13 11:16:19.198', '2026-12-22 11:16:19.211', NULL),
	('cmxylyxsc002z7dr51wq5qx7c', 'petal-foam-cleanser', 'Petal Foam Cleanser', 'cmxylyxp0000p7dr59qkx7qm9', 'Soft lather, soft skin', 'A low-pH cream that whips into fine foam. It lifts sunscreen and city dust and rinses clean without that squeaky feeling.', '{"Low pH","Rinses without tightness","Fine, dense foam"}', '{Normal,Combination,Dry}', 'Lather a pea-sized amount with water. Massage for one minute and rinse with lukewarm water.', 1450, NULL, 1450, 'PUBLISHED', false, 'tube', '#f1cfc8', '#c99a83', NULL, NULL, NULL, NULL, 4.5, 2, 344, true, '2026-05-26 11:16:19.212', '2026-12-22 11:16:19.22', NULL),
	('cmxylyxsm00377dr58d3fvem8', 'green-leaf-gel-wash', 'Green Leaf Gel Wash', 'cmxylyxp3000r7dr51lv4iuoi', 'Clear without stripping', 'A cushiony gel for skin that shines by noon. Centella and mild surfactants clear excess oil and leave the barrier alone.', '{"Clears excess oil","Gentle enough for twice a day","Pump bottle for easy mornings"}', '{Oily,Combination,Sensitive}', 'Massage one pump over damp skin and rinse.', 1690, NULL, 1690, 'PUBLISHED', false, 'pump', '#d5dfc4', '#f4ebe2', NULL, NULL, NULL, NULL, 4.7, 3, 156, true, '2026-10-08 11:16:19.221', '2026-12-22 11:16:19.229', NULL),
	('cmxylyxsu003g7dr549iw3vn7', 'camellia-cleansing-milk', 'Camellia Cleansing Milk', 'cmxylyxp4000s7dr51l4257hn', 'Melt the day away', 'A light milk with camellia seed oil that dissolves makeup and leaves skin nourished. The perfect first cleanse.', '{"Dissolves makeup and sunscreen","Nourishing slip","No oily film"}', '{Dry,Sensitive,Normal}', 'Massage two pumps onto dry skin, add water to emulsify, then rinse.', 1990, NULL, 1990, 'PUBLISHED', false, 'pump', '#f5ede3', '#c99a83', NULL, NULL, NULL, NULL, 4.3, 4, 88, true, '2026-10-23 11:16:19.229', '2026-12-22 11:16:19.237', NULL),
	('cmxylyxt3003q7dr5n3ylxmnt', 'ginseng-renewal-cream', 'Ginseng Renewal Cream', 'cmxylyxp4000s7dr51l4257hn', 'Heritage, whipped', 'Six-year ginseng in a dense cream that melts on contact. A rich last layer for skin that looks tired by evening.', '{"Rich but melts in","Skin looks rested by morning","Softens the look of fine lines"}', '{Dry,Normal}', 'Warm a small amount between your fingertips and press over face and neck as the last step at night, or before sunscreen in the morning.', 4850, 4290, 4290, 'PUBLISHED', true, 'jar', '#ecc9a2', '#c99a83', NULL, NULL, NULL, NULL, 4, 2, 243, true, '2026-06-25 11:16:19.238', '2026-12-22 11:16:19.247', NULL),
	('cmxylyxtc003y7dr5npih0h9g', 'barrier-cloud-cream', 'Barrier Cloud Cream', 'cmxylyxp1000q7dr5d7ndr5wh', 'Cushion for your barrier', 'Whipped ceramide cream with the bounce of a cloud. It seals in water and calms the look of redness.', '{"Seals in moisture","Whipped, breathable texture","Good for reactive skin"}', '{Sensitive,Dry,Combination}', 'Warm a small amount between your fingertips and press over face and neck as the last step at night, or before sunscreen in the morning.', 2950, NULL, 2950, 'PUBLISHED', true, 'jar', '#f4dcd7', '#e9dcd4', NULL, NULL, NULL, NULL, 4.7, 3, 291, true, '2026-09-13 11:16:19.247', '2026-12-22 11:16:19.255', NULL),
	('cmxylyxtl00497dr5ua4cnvjl', 'dew-water-gel', 'Dew Water Gel', 'cmxylyxp1000q7dr5d7ndr5wh', 'Made for the monsoon', 'A gel cream that breaks into water on the skin. All the hydration, none of the shine, even in July in Dhaka.', '{"Bursts into water","Matte within minutes","Made for humid weather"}', '{Oily,Combination,Normal}', 'Warm a small amount between your fingertips and press over face and neck as the last step at night, or before sunscreen in the morning.', 2450, NULL, 2450, 'PUBLISHED', false, 'jar', '#c9dde4', '#cdd3d6', NULL, NULL, NULL, NULL, 4.3, 4, 132, true, '2026-12-07 11:16:19.256', '2026-12-22 11:16:19.267', NULL),
	('cmxylyxtw004j7dr5p3p513mf', 'silk-veil-sunscreen', 'Silk Veil Sunscreen SPF 50+', 'cmxylyxp1000q7dr5d7ndr5wh', 'Protection you can''t see', 'A lightweight daily sunscreen that spreads like lotion and dries to a silky, invisible veil. PA++++.', '{"SPF 50+ PA++++","No white cast","Sits well under makeup"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Apply two finger-lengths as the last step of your morning routine. Reapply every two hours in the sun.', 1890, NULL, 1890, 'PUBLISHED', true, 'tube', '#f8f1e8', '#d8b78f', NULL, NULL, NULL, NULL, 4.5, 2, 612, true, '2026-07-15 11:16:19.268', '2026-12-22 11:16:19.275', NULL),
	('cmxylyxu5004r7dr5vjlyzi41', 'tone-up-sun-cream', 'Rosy Tone-Up Sun Cream', 'cmxylyxp0000p7dr59qkx7qm9', 'A little lift', 'Sunscreen with the softest rose tint. It evens the look of skin on days you''d rather skip foundation.', '{"SPF 50+ PA+++","Subtle rosy correction","Soft-focus finish"}', '{Normal,Combination,Dry}', 'Smooth evenly over face and neck. Reapply through the day.', 1990, NULL, 1990, 'PUBLISHED', false, 'tube', '#efbfb8', '#f4ebe2', NULL, NULL, NULL, NULL, 4, 3, 76, true, '2026-12-02 11:16:19.276', '2026-12-22 11:16:19.283', NULL),
	('cmxylyxud00507dr561oj57bv', 'rice-glow-sheet-mask', 'Rice Glow Sheet Mask', 'cmxylyxp0000p7dr59qkx7qm9', 'Twenty minutes, one glow', 'A bamboo-fibre sheet soaked in rice essence. Ideal the night before something important.', '{"Instant dewy finish","Fine sheet that hugs the face","A full bottle''s care in one mask"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Smooth over toned skin for 15–20 minutes. Pat in what remains.', 250, NULL, 250, 'PUBLISHED', false, 'sachet', '#f0dfc9', '#d8b78f', NULL, NULL, NULL, NULL, 4.8, 4, 903, true, '2026-08-04 11:16:19.284', '2026-12-22 11:16:19.293', NULL),
	('cmxylyxun005c7dr5hn0wtf3c', 'midnight-rose-mask', 'Midnight Rose Mask', 'cmxylyxp0000p7dr59qkx7qm9', 'For late nights', 'A deeper, richer sheet mask with rose and ceramides for skin that hasn''t slept enough.', '{"Deep overnight comfort","Softens the look of fatigue","Delicate rose scent"}', '{Dry,Normal}', 'Smooth over toned skin for 20 minutes before bed.', 290, NULL, 290, 'PUBLISHED', false, 'sachet', '#c9737a', '#c99a83', NULL, NULL, NULL, NULL, 4.5, 2, 254, true, '2026-10-03 11:16:19.294', '2026-12-22 11:16:19.302', NULL),
	('cmxylyxuv005m7dr5v9jpzloo', 'honey-sleeping-mask', 'Honey Sleeping Mask', 'cmxylyxp3000r7dr51lv4iuoi', 'Wake up softer', 'A bouncy overnight mask with propolis. Smooth it on, go to sleep, and wash off a softer face.', '{"Overnight softness","Doesn''t stain pillows","Comforting honey texture"}', '{Dry,Combination,Normal}', 'Spread a thin layer as the last step twice a week. Rinse in the morning.', 2350, NULL, 2350, 'PUBLISHED', false, 'jar', '#e3a64f', '#f4ebe2', NULL, NULL, NULL, NULL, 4, 3, 172, true, '2026-08-14 11:16:19.302', '2026-12-22 11:16:19.309', NULL),
	('cmxylyxv3005v7dr51xnanfcl', 'ginseng-eye-cream', 'Ginseng Eye Cream', 'cmxylyxp4000s7dr51l4257hn', 'Rested, regardless', 'A concentrated balm-cream with ginseng and peptides for the delicate skin around the eyes.', '{"Smooths the look of fine lines","Rich without milia-prone heaviness","Good under concealer"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Tap a rice-grain amount around the orbital bone with your ring finger, morning and night.', 2690, NULL, 2690, 'PUBLISHED', true, 'tube', '#d9b48d', '#191919', NULL, NULL, NULL, NULL, 4.8, 4, 198, true, '2026-09-03 11:16:19.31', '2026-12-22 11:16:19.318', NULL),
	('cmxylyxvc00657dr54nksr58k', 'snail-eye-dew', 'Snail Eye Dew', 'cmxylyxp1000q7dr5d7ndr5wh', 'Light for the eyes', 'A cooling eye serum with snail mucin that takes down the look of morning puffiness.', '{"Cooling on contact","Light, fast-absorbing","Smooth base for concealer"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Pat one drop around each eye.', 2190, NULL, 2190, 'PUBLISHED', false, 'dropper', '#e9ded6', '#191919', NULL, NULL, NULL, NULL, 4, 2, 64, true, '2026-12-16 11:16:19.319', '2026-12-22 11:16:19.326', NULL),
	('cmxylyxvk006d7dr56apubb9n', 'velvet-tone-lipstick', 'Velvet Tone Lipstick', 'cmxylyxp5000t7dr56n5kk4sj', 'Blurred, not bold', 'A weightless velvet colour made for the blurred Korean lip. Build from a stain to full colour without dryness.', '{"Soft blurred edge","Comfortable for hours","Buildable colour"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Dab in the centre of the lips and blur outward with a fingertip, or apply fully for more colour.', 1590, 1350, 1350, 'PUBLISHED', true, 'lipstick', '#a83a40', '#191919', NULL, NULL, NULL, NULL, 4.7, 3, 477, true, '2026-09-18 11:16:19.327', '2026-12-22 11:16:19.336', NULL),
	('cmxylyxvu006s7dr55x22mx1k', 'glass-skin-cushion', 'Glass Skin Cushion', 'cmxylyxp5000t7dr56n5kk4sj', 'Skin, but polished', 'A dewy cushion foundation that taps on thin and catches light like bare skin. Refill included.', '{"Thin, dewy coverage","Refill included","Easy touch-ups"}', '{Dry,Normal,Combination}', 'Press the puff lightly and tap from the centre of the face outward.', 3250, NULL, 3250, 'PUBLISHED', true, 'cushion', '#f2ddd4', '#c99a83', NULL, NULL, NULL, NULL, 4.3, 4, 266, true, '2026-10-13 11:16:19.337', '2026-12-22 11:16:19.346', NULL),
	('cmxylyxw400787dr5hbczjiql', 'noir-matte-cushion', 'Noir Matte Cushion', 'cmxylyxp5000t7dr56n5kk4sj', 'Soft focus, all day', 'Velvet-matte coverage that stays put through heat and humidity without looking flat.', '{"Velvet-matte finish","Holds in humidity","Refill included"}', '{Oily,Combination}', 'Tap on in thin layers, adding more only where you need it.', 3450, NULL, 3450, 'PUBLISHED', false, 'cushion', '#1d1b1b', '#c99a83', NULL, NULL, NULL, NULL, 4.5, 2, 58, true, '2026-12-04 11:16:19.347', '2026-12-22 11:16:19.357', NULL),
	('cmxylyxwe007k7dr5mx8q4vgr', 'jade-gua-sha', 'Jade Gua Sha', 'cmxylyxp5000t7dr56n5kk4sj', 'Cool stone, slow hands', 'Hand-finished stone, curved for cheekbone, jaw and brow. A two-minute ritual that eases the day out of your face.', '{"Eases tension in the jaw","Helps with morning puffiness","Stays naturally cool"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Over serum or oil, glide upward with light pressure, five strokes on each area. Wash with mild soap.', 1250, NULL, 1250, 'PUBLISHED', true, 'guasha', '#a9c6a2', '#c99a83', NULL, NULL, NULL, NULL, 4.7, 3, 205, true, '2026-09-28 11:16:19.358', '2026-12-22 11:16:19.366', NULL),
	('cmxylyxwo007t7dr5ncpq3o7d', 'rose-quartz-roller', 'Rose Quartz Roller', 'cmxylyxp5000t7dr56n5kk4sj', 'Roll it on', 'A double-ended roller that presses in serum and cools tired skin. Keep it in the fridge.', '{"Cooling double-ended design","Presses in serums","Quiet, smooth roll"}', '{Dry,Oily,Combination,Sensitive,Normal}', 'Roll outward and upward over serum for two to three minutes.', 1490, 1290, 1290, 'PUBLISHED', false, 'roller', '#eab7b1', '#c99a83', NULL, NULL, NULL, NULL, 4.3, 4, 119, true, '2026-11-27 11:16:19.367', '2026-12-22 11:16:19.376', NULL);
INSERT INTO "ProductVariants" (id, "productId", name, sku, "priceDelta", swatch, sort, active) VALUES
	('cmxylyxq9001j7dr531m9gmxu', 'cmxylyxq8001f7dr55b1wgq21', '30 ml', 'KT-001-1', 0, NULL, 0, true),
	('cmxylyxq9001l7dr5jc0yi2se', 'cmxylyxq8001f7dr55b1wgq21', '50 ml', 'KT-001-2', 1250, NULL, 1, true),
	('cmxylyxqr001t7dr5ke6ajhci', 'cmxylyxqr001p7dr5vaas8gk0', '50 ml', 'KT-002-1', 0, NULL, 0, true),
	('cmxylyxr400227dr5xt2sj139', 'cmxylyxr3001y7dr5s70k3rsi', '30 ml', 'KT-003-1', 0, NULL, 0, true),
	('cmxylyxrh002c7dr58gzzvvb4', 'cmxylyxrg00287dr5y0smxmwf', '150 ml', 'KT-004-1', 0, NULL, 0, true),
	('cmxylyxrq002k7dr50zo1ip6i', 'cmxylyxrq002g7dr5xzvkoobs', '200 ml', 'KT-005-1', 0, NULL, 0, true),
	('cmxylyxrz002t7dr58efkjp9t', 'cmxylyxrz002p7dr581skqf62', '150 ml', 'KT-006-1', 0, NULL, 0, true),
	('cmxylyxsd00337dr59opjgyyf', 'cmxylyxsc002z7dr51wq5qx7c', '120 ml', 'KT-007-1', 0, NULL, 0, true),
	('cmxylyxsm003b7dr51q4rhf6c', 'cmxylyxsm00377dr58d3fvem8', '200 ml', 'KT-008-1', 0, NULL, 0, true),
	('cmxylyxsu003k7dr57ccmrk41', 'cmxylyxsu003g7dr549iw3vn7', '200 ml', 'KT-009-1', 0, NULL, 0, true),
	('cmxylyxt3003u7dr51ugn5ek2', 'cmxylyxt3003q7dr5n3ylxmnt', '50 ml', 'KT-010-1', 0, NULL, 0, true),
	('cmxylyxtc00427dr5lofh71ra', 'cmxylyxtc003y7dr5npih0h9g', '50 ml', 'KT-011-1', 0, NULL, 0, true),
	('cmxylyxtc00447dr5hf52yhf8', 'cmxylyxtc003y7dr5npih0h9g', '80 ml', 'KT-011-2', 1100, NULL, 1, true),
	('cmxylyxtl004d7dr5yvcl4hne', 'cmxylyxtl00497dr5ua4cnvjl', '50 ml', 'KT-012-1', 0, NULL, 0, true),
	('cmxylyxtx004n7dr5xejwsfnp', 'cmxylyxtw004j7dr5p3p513mf', '50 ml', 'KT-013-1', 0, NULL, 0, true),
	('cmxylyxu5004v7dr5zu7ln1l4', 'cmxylyxu5004r7dr5vjlyzi41', '50 ml', 'KT-014-1', 0, NULL, 0, true),
	('cmxylyxud00547dr5kvy9xvgg', 'cmxylyxud00507dr561oj57bv', '1 sheet', 'KT-015-1', 0, NULL, 0, true),
	('cmxylyxud00567dr5p94whau0', 'cmxylyxud00507dr561oj57bv', 'Box of 10', 'KT-015-2', 1950, NULL, 1, true),
	('cmxylyxun005g7dr537l7hete', 'cmxylyxun005c7dr5hn0wtf3c', '1 sheet', 'KT-016-1', 0, NULL, 0, true),
	('cmxylyxun005i7dr57xmerji8', 'cmxylyxun005c7dr5hn0wtf3c', 'Box of 10', 'KT-016-2', 2310, NULL, 1, true),
	('cmxylyxuv005q7dr5ditg0i2w', 'cmxylyxuv005m7dr5v9jpzloo', '70 ml', 'KT-017-1', 0, NULL, 0, true),
	('cmxylyxv3005z7dr5enztee8u', 'cmxylyxv3005v7dr51xnanfcl', '30 ml', 'KT-018-1', 0, NULL, 0, true),
	('cmxylyxvc00697dr5g9u4h0zi', 'cmxylyxvc00657dr54nksr58k', '20 ml', 'KT-019-1', 0, NULL, 0, true),
	('cmxylyxvk006h7dr50min7mfd', 'cmxylyxvk006d7dr56apubb9n', 'Persimmon', 'KT-020-1', 0, '#b4482f', 0, true),
	('cmxylyxvk006j7dr590es81q7', 'cmxylyxvk006d7dr56apubb9n', 'Rosewood', 'KT-020-2', 0, '#a83a40', 1, true),
	('cmxylyxvk006l7dr5qj865dgb', 'cmxylyxvk006d7dr56apubb9n', 'Bare Fig', 'KT-020-3', 0, '#8f4a48', 2, true),
	('cmxylyxvk006n7dr56yesghwp', 'cmxylyxvk006d7dr56apubb9n', 'Peony', 'KT-020-4', 0, '#c65a6a', 3, true),
	('cmxylyxvu006w7dr5pg8gr1g4', 'cmxylyxvu006s7dr55x22mx1k', '21 Ivory', 'KT-021-1', 0, '#edd0b6', 0, true),
	('cmxylyxvu006y7dr58ql52bjh', 'cmxylyxvu006s7dr55x22mx1k', '23 Beige', 'KT-021-2', 0, '#e0b997', 1, true),
	('cmxylyxvu00707dr5td579l74', 'cmxylyxvu006s7dr55x22mx1k', '25 Honey', 'KT-021-3', 0, '#cc9f78', 2, true),
	('cmxylyxvu00727dr54kvhfl1r', 'cmxylyxvu006s7dr55x22mx1k', '27 Amber', 'KT-021-4', 0, '#b28560', 3, true),
	('cmxylyxw5007c7dr5fsmw8ai0', 'cmxylyxw400787dr5hbczjiql', '21 Ivory', 'KT-022-1', 0, '#edd0b6', 0, true),
	('cmxylyxw5007e7dr5krc7zdau', 'cmxylyxw400787dr5hbczjiql', '23 Beige', 'KT-022-2', 0, '#e0b997', 1, true),
	('cmxylyxw5007g7dr5wezho2qz', 'cmxylyxw400787dr5hbczjiql', '25 Honey', 'KT-022-3', 0, '#cc9f78', 2, true),
	('cmxylyxwe007o7dr5edt6a6cc', 'cmxylyxwe007k7dr5mx8q4vgr', 'One size', 'KT-023-1', 0, NULL, 0, true),
	('cmxylyxwo007x7dr5c0w6b2ap', 'cmxylyxwo007t7dr5ncpq3o7d', 'One size', 'KT-024-1', 0, NULL, 0, true);
INSERT INTO "Inventory" ("variantId", quantity, "lowStock", "updatedAt") VALUES
	('cmxylyxq9001j7dr531m9gmxu', 42, 5, '2026-12-22 11:16:19.137'),
	('cmxylyxq9001l7dr5jc0yi2se', 18, 5, '2026-12-22 11:16:19.137'),
	('cmxylyxqr001t7dr5ke6ajhci', 64, 5, '2026-12-22 11:16:19.155'),
	('cmxylyxr400227dr5xt2sj139', 27, 5, '2026-12-22 11:16:19.168'),
	('cmxylyxrh002c7dr58gzzvvb4', 55, 5, '2026-12-22 11:16:19.181'),
	('cmxylyxrq002k7dr50zo1ip6i', 48, 5, '2026-12-22 11:16:19.191'),
	('cmxylyxrz002t7dr58efkjp9t', 33, 5, '2026-12-22 11:16:19.2'),
	('cmxylyxsd00337dr59opjgyyf', 72, 5, '2026-12-22 11:16:19.213'),
	('cmxylyxsm003b7dr51q4rhf6c', 39, 5, '2026-12-22 11:16:19.222'),
	('cmxylyxsu003k7dr57ccmrk41', 25, 5, '2026-12-22 11:16:19.23'),
	('cmxylyxt3003u7dr51ugn5ek2', 21, 5, '2026-12-22 11:16:19.239'),
	('cmxylyxtc00427dr5lofh71ra', 46, 5, '2026-12-22 11:16:19.248'),
	('cmxylyxtc00447dr5hf52yhf8', 14, 5, '2026-12-22 11:16:19.248'),
	('cmxylyxtl004d7dr5yvcl4hne', 37, 5, '2026-12-22 11:16:19.257'),
	('cmxylyxtx004n7dr5xejwsfnp', 88, 5, '2026-12-22 11:16:19.269'),
	('cmxylyxu5004v7dr5zu7ln1l4', 4, 5, '2026-12-22 11:16:19.277'),
	('cmxylyxud00547dr5kvy9xvgg', 240, 5, '2026-12-22 11:16:19.285'),
	('cmxylyxud00567dr5p94whau0', 32, 5, '2026-12-22 11:16:19.285'),
	('cmxylyxun005g7dr537l7hete', 160, 5, '2026-12-22 11:16:19.295'),
	('cmxylyxun005i7dr57xmerji8', 20, 5, '2026-12-22 11:16:19.295'),
	('cmxylyxuv005q7dr5ditg0i2w', 0, 5, '2026-12-22 11:16:19.303'),
	('cmxylyxv3005z7dr5enztee8u', 29, 5, '2026-12-22 11:16:19.311'),
	('cmxylyxvc00697dr5g9u4h0zi', 31, 5, '2026-12-22 11:16:19.32'),
	('cmxylyxvk006h7dr50min7mfd', 24, 5, '2026-12-22 11:16:19.328'),
	('cmxylyxvk006j7dr590es81q7', 30, 5, '2026-12-22 11:16:19.328'),
	('cmxylyxvk006l7dr5qj865dgb', 3, 5, '2026-12-22 11:16:19.328'),
	('cmxylyxvk006n7dr56yesghwp', 19, 5, '2026-12-22 11:16:19.328'),
	('cmxylyxvu006w7dr5pg8gr1g4', 16, 5, '2026-12-22 11:16:19.338'),
	('cmxylyxvu006y7dr58ql52bjh', 22, 5, '2026-12-22 11:16:19.338'),
	('cmxylyxvu00707dr5td579l74', 20, 5, '2026-12-22 11:16:19.338'),
	('cmxylyxvu00727dr54kvhfl1r', 18, 5, '2026-12-22 11:16:19.338'),
	('cmxylyxw5007c7dr5fsmw8ai0', 12, 5, '2026-12-22 11:16:19.349'),
	('cmxylyxw5007e7dr5krc7zdau', 15, 5, '2026-12-22 11:16:19.349'),
	('cmxylyxw5007g7dr5wezho2qz', 11, 5, '2026-12-22 11:16:19.349'),
	('cmxylyxwe007o7dr5edt6a6cc', 40, 5, '2026-12-22 11:16:19.359'),
	('cmxylyxwo007x7dr5c0w6b2ap', 26, 5, '2026-12-22 11:16:19.368');
INSERT INTO "ProductImages" (id, "productId", url, alt, sort) VALUES
	('cmxylyxq9001g7dr5iplmwjhr', 'cmxylyxq8001f7dr55b1wgq21', '/products/rose-petal-serum-1.webp', 'Rose Petal Radiance Serum', 1),
	('cmxylyxq9001h7dr5t8lu4fd7', 'cmxylyxq8001f7dr55b1wgq21', '/products/rose-petal-serum-2.webp', 'Rose Petal Radiance Serum on a plinth with petals', 2),
	('cmxylyxq9001i7dr5o7lznqhh', 'cmxylyxq8001f7dr55b1wgq21', '/products/rose-petal-serum-3.webp', 'Rose Petal Radiance Serum, close view', 3),
	('cmxylyxqr001q7dr5zpahgwac', 'cmxylyxqr001p7dr5vaas8gk0', '/products/snail-dew-essence-1.webp', 'Snail Dew Essence', 1),
	('cmxylyxqr001r7dr55jrvi3um', 'cmxylyxqr001p7dr5vaas8gk0', '/products/snail-dew-essence-2.webp', 'Snail Dew Essence on a plinth with petals', 2),
	('cmxylyxqr001s7dr5tnk7q84g', 'cmxylyxqr001p7dr5vaas8gk0', '/products/snail-dew-essence-3.webp', 'Snail Dew Essence, close view', 3),
	('cmxylyxr4001z7dr5j11gcji5', 'cmxylyxr3001y7dr5s70k3rsi', '/products/propolis-honey-ampoule-1.webp', 'Propolis Honey Ampoule', 1),
	('cmxylyxr400207dr5p8ew3daa', 'cmxylyxr3001y7dr5s70k3rsi', '/products/propolis-honey-ampoule-2.webp', 'Propolis Honey Ampoule on a plinth with petals', 2),
	('cmxylyxr400217dr5tv2e9j6h', 'cmxylyxr3001y7dr5s70k3rsi', '/products/propolis-honey-ampoule-3.webp', 'Propolis Honey Ampoule, close view', 3),
	('cmxylyxrh00297dr52pp2e7gd', 'cmxylyxrg00287dr5y0smxmwf', '/products/rice-water-toner-1.webp', 'Rice Water Bright Toner', 1),
	('cmxylyxrh002a7dr5xjotmk5c', 'cmxylyxrg00287dr5y0smxmwf', '/products/rice-water-toner-2.webp', 'Rice Water Bright Toner on a plinth with petals', 2),
	('cmxylyxrh002b7dr5ty5x4ubm', 'cmxylyxrg00287dr5y0smxmwf', '/products/rice-water-toner-3.webp', 'Rice Water Bright Toner, close view', 3),
	('cmxylyxrq002h7dr5s2f4216i', 'cmxylyxrq002g7dr5xzvkoobs', '/products/centella-calm-toner-1.webp', 'Centella Calm Toner', 1),
	('cmxylyxrq002i7dr5vb9n5p28', 'cmxylyxrq002g7dr5xzvkoobs', '/products/centella-calm-toner-2.webp', 'Centella Calm Toner on a plinth with petals', 2),
	('cmxylyxrq002j7dr5ysp0g2xc', 'cmxylyxrq002g7dr5xzvkoobs', '/products/centella-calm-toner-3.webp', 'Centella Calm Toner, close view', 3),
	('cmxylyxrz002q7dr5uwhckgvj', 'cmxylyxrz002p7dr581skqf62', '/products/cloud-hydra-toner-1.webp', 'Cloud Hydra Toner', 1),
	('cmxylyxrz002r7dr5fz11jqwt', 'cmxylyxrz002p7dr581skqf62', '/products/cloud-hydra-toner-2.webp', 'Cloud Hydra Toner on a plinth with petals', 2),
	('cmxylyxrz002s7dr5r0jx9gm7', 'cmxylyxrz002p7dr581skqf62', '/products/cloud-hydra-toner-3.webp', 'Cloud Hydra Toner, close view', 3),
	('cmxylyxsd00307dr5w3zcg72x', 'cmxylyxsc002z7dr51wq5qx7c', '/products/petal-foam-cleanser-1.webp', 'Petal Foam Cleanser', 1),
	('cmxylyxsd00317dr56uubetp5', 'cmxylyxsc002z7dr51wq5qx7c', '/products/petal-foam-cleanser-2.webp', 'Petal Foam Cleanser on a plinth with petals', 2),
	('cmxylyxsd00327dr5qt2rkmyk', 'cmxylyxsc002z7dr51wq5qx7c', '/products/petal-foam-cleanser-3.webp', 'Petal Foam Cleanser, close view', 3),
	('cmxylyxsm00387dr5i7hys23a', 'cmxylyxsm00377dr58d3fvem8', '/products/green-leaf-gel-wash-1.webp', 'Green Leaf Gel Wash', 1),
	('cmxylyxsm00397dr53vcab7xc', 'cmxylyxsm00377dr58d3fvem8', '/products/green-leaf-gel-wash-2.webp', 'Green Leaf Gel Wash on a plinth with petals', 2),
	('cmxylyxsm003a7dr59jtuqmjm', 'cmxylyxsm00377dr58d3fvem8', '/products/green-leaf-gel-wash-3.webp', 'Green Leaf Gel Wash, close view', 3),
	('cmxylyxsu003h7dr57h1v3g4r', 'cmxylyxsu003g7dr549iw3vn7', '/products/camellia-cleansing-milk-1.webp', 'Camellia Cleansing Milk', 1),
	('cmxylyxsu003i7dr5mwn4pydk', 'cmxylyxsu003g7dr549iw3vn7', '/products/camellia-cleansing-milk-2.webp', 'Camellia Cleansing Milk on a plinth with petals', 2),
	('cmxylyxsu003j7dr50o88ahs8', 'cmxylyxsu003g7dr549iw3vn7', '/products/camellia-cleansing-milk-3.webp', 'Camellia Cleansing Milk, close view', 3),
	('cmxylyxt3003r7dr5zwc2r6fu', 'cmxylyxt3003q7dr5n3ylxmnt', '/products/ginseng-renewal-cream-1.webp', 'Ginseng Renewal Cream', 1),
	('cmxylyxt3003s7dr5lyx166sm', 'cmxylyxt3003q7dr5n3ylxmnt', '/products/ginseng-renewal-cream-2.webp', 'Ginseng Renewal Cream on a plinth with petals', 2),
	('cmxylyxt3003t7dr5d767vxhs', 'cmxylyxt3003q7dr5n3ylxmnt', '/products/ginseng-renewal-cream-3.webp', 'Ginseng Renewal Cream, close view', 3),
	('cmxylyxtc003z7dr5ofafke6u', 'cmxylyxtc003y7dr5npih0h9g', '/products/barrier-cloud-cream-1.webp', 'Barrier Cloud Cream', 1),
	('cmxylyxtc00407dr51jftimis', 'cmxylyxtc003y7dr5npih0h9g', '/products/barrier-cloud-cream-2.webp', 'Barrier Cloud Cream on a plinth with petals', 2),
	('cmxylyxtc00417dr5p812niix', 'cmxylyxtc003y7dr5npih0h9g', '/products/barrier-cloud-cream-3.webp', 'Barrier Cloud Cream, close view', 3),
	('cmxylyxtl004a7dr5ctdus73c', 'cmxylyxtl00497dr5ua4cnvjl', '/products/dew-water-gel-1.webp', 'Dew Water Gel', 1),
	('cmxylyxtl004b7dr5jnnx3ph9', 'cmxylyxtl00497dr5ua4cnvjl', '/products/dew-water-gel-2.webp', 'Dew Water Gel on a plinth with petals', 2),
	('cmxylyxtl004c7dr5vlc9k2va', 'cmxylyxtl00497dr5ua4cnvjl', '/products/dew-water-gel-3.webp', 'Dew Water Gel, close view', 3),
	('cmxylyxtw004k7dr5ook4cp38', 'cmxylyxtw004j7dr5p3p513mf', '/products/silk-veil-sunscreen-1.webp', 'Silk Veil Sunscreen SPF 50+', 1),
	('cmxylyxtw004l7dr5hn5xp1hm', 'cmxylyxtw004j7dr5p3p513mf', '/products/silk-veil-sunscreen-2.webp', 'Silk Veil Sunscreen SPF 50+ on a plinth with petals', 2),
	('cmxylyxtw004m7dr54wkt101c', 'cmxylyxtw004j7dr5p3p513mf', '/products/silk-veil-sunscreen-3.webp', 'Silk Veil Sunscreen SPF 50+, close view', 3),
	('cmxylyxu5004s7dr5q7j6aela', 'cmxylyxu5004r7dr5vjlyzi41', '/products/tone-up-sun-cream-1.webp', 'Rosy Tone-Up Sun Cream', 1),
	('cmxylyxu5004t7dr5h45l9z4o', 'cmxylyxu5004r7dr5vjlyzi41', '/products/tone-up-sun-cream-2.webp', 'Rosy Tone-Up Sun Cream on a plinth with petals', 2),
	('cmxylyxu5004u7dr53ub5guz4', 'cmxylyxu5004r7dr5vjlyzi41', '/products/tone-up-sun-cream-3.webp', 'Rosy Tone-Up Sun Cream, close view', 3),
	('cmxylyxud00517dr5yw0qcdp3', 'cmxylyxud00507dr561oj57bv', '/products/rice-glow-sheet-mask-1.webp', 'Rice Glow Sheet Mask', 1),
	('cmxylyxud00527dr51z8tclnq', 'cmxylyxud00507dr561oj57bv', '/products/rice-glow-sheet-mask-2.webp', 'Rice Glow Sheet Mask on a plinth with petals', 2),
	('cmxylyxud00537dr5yuom0nf2', 'cmxylyxud00507dr561oj57bv', '/products/rice-glow-sheet-mask-3.webp', 'Rice Glow Sheet Mask, close view', 3),
	('cmxylyxun005d7dr5amtu02jv', 'cmxylyxun005c7dr5hn0wtf3c', '/products/midnight-rose-mask-1.webp', 'Midnight Rose Mask', 1),
	('cmxylyxun005e7dr5zi5kdjvc', 'cmxylyxun005c7dr5hn0wtf3c', '/products/midnight-rose-mask-2.webp', 'Midnight Rose Mask on a plinth with petals', 2),
	('cmxylyxun005f7dr5cihmtgmn', 'cmxylyxun005c7dr5hn0wtf3c', '/products/midnight-rose-mask-3.webp', 'Midnight Rose Mask, close view', 3),
	('cmxylyxuv005n7dr59v6lzgry', 'cmxylyxuv005m7dr5v9jpzloo', '/products/honey-sleeping-mask-1.webp', 'Honey Sleeping Mask', 1),
	('cmxylyxuv005o7dr5olbe9crg', 'cmxylyxuv005m7dr5v9jpzloo', '/products/honey-sleeping-mask-2.webp', 'Honey Sleeping Mask on a plinth with petals', 2),
	('cmxylyxuv005p7dr5nn8jt5cr', 'cmxylyxuv005m7dr5v9jpzloo', '/products/honey-sleeping-mask-3.webp', 'Honey Sleeping Mask, close view', 3),
	('cmxylyxv3005w7dr5obckq441', 'cmxylyxv3005v7dr51xnanfcl', '/products/ginseng-eye-cream-1.webp', 'Ginseng Eye Cream', 1),
	('cmxylyxv3005x7dr5xymt9x5i', 'cmxylyxv3005v7dr51xnanfcl', '/products/ginseng-eye-cream-2.webp', 'Ginseng Eye Cream on a plinth with petals', 2),
	('cmxylyxv3005y7dr5uyx2woig', 'cmxylyxv3005v7dr51xnanfcl', '/products/ginseng-eye-cream-3.webp', 'Ginseng Eye Cream, close view', 3),
	('cmxylyxvc00667dr5edh8z3kf', 'cmxylyxvc00657dr54nksr58k', '/products/snail-eye-dew-1.webp', 'Snail Eye Dew', 1),
	('cmxylyxvc00677dr53hpb61l0', 'cmxylyxvc00657dr54nksr58k', '/products/snail-eye-dew-2.webp', 'Snail Eye Dew on a plinth with petals', 2),
	('cmxylyxvc00687dr59zfkggny', 'cmxylyxvc00657dr54nksr58k', '/products/snail-eye-dew-3.webp', 'Snail Eye Dew, close view', 3),
	('cmxylyxvk006e7dr57mepsqeb', 'cmxylyxvk006d7dr56apubb9n', '/products/velvet-tone-lipstick-1.webp', 'Velvet Tone Lipstick', 1),
	('cmxylyxvk006f7dr5xo919ok4', 'cmxylyxvk006d7dr56apubb9n', '/products/velvet-tone-lipstick-2.webp', 'Velvet Tone Lipstick on a plinth with petals', 2),
	('cmxylyxvk006g7dr5nqe7jhby', 'cmxylyxvk006d7dr56apubb9n', '/products/velvet-tone-lipstick-3.webp', 'Velvet Tone Lipstick, close view', 3),
	('cmxylyxvu006t7dr5rsp4wpa3', 'cmxylyxvu006s7dr55x22mx1k', '/products/glass-skin-cushion-1.webp', 'Glass Skin Cushion', 1),
	('cmxylyxvu006u7dr5g9j9whbr', 'cmxylyxvu006s7dr55x22mx1k', '/products/glass-skin-cushion-2.webp', 'Glass Skin Cushion on a plinth with petals', 2),
	('cmxylyxvu006v7dr5gg9fn23t', 'cmxylyxvu006s7dr55x22mx1k', '/products/glass-skin-cushion-3.webp', 'Glass Skin Cushion, close view', 3),
	('cmxylyxw400797dr5ppv3yfpe', 'cmxylyxw400787dr5hbczjiql', '/products/noir-matte-cushion-1.webp', 'Noir Matte Cushion', 1),
	('cmxylyxw4007a7dr5xxf72yj0', 'cmxylyxw400787dr5hbczjiql', '/products/noir-matte-cushion-2.webp', 'Noir Matte Cushion on a plinth with petals', 2),
	('cmxylyxw4007b7dr5hy5lck62', 'cmxylyxw400787dr5hbczjiql', '/products/noir-matte-cushion-3.webp', 'Noir Matte Cushion, close view', 3),
	('cmxylyxwe007l7dr5e83ut642', 'cmxylyxwe007k7dr5mx8q4vgr', '/products/jade-gua-sha-1.webp', 'Jade Gua Sha', 1),
	('cmxylyxwe007m7dr5h1f1de7b', 'cmxylyxwe007k7dr5mx8q4vgr', '/products/jade-gua-sha-2.webp', 'Jade Gua Sha on a plinth with petals', 2),
	('cmxylyxwe007n7dr58v7pfmmf', 'cmxylyxwe007k7dr5mx8q4vgr', '/products/jade-gua-sha-3.webp', 'Jade Gua Sha, close view', 3),
	('cmxylyxwo007u7dr5dlzpzzux', 'cmxylyxwo007t7dr5ncpq3o7d', '/products/rose-quartz-roller-1.webp', 'Rose Quartz Roller', 1),
	('cmxylyxwo007v7dr5hwgvw4mc', 'cmxylyxwo007t7dr5ncpq3o7d', '/products/rose-quartz-roller-2.webp', 'Rose Quartz Roller on a plinth with petals', 2),
	('cmxylyxwo007w7dr5kldtyml0', 'cmxylyxwo007t7dr5ncpq3o7d', '/products/rose-quartz-roller-3.webp', 'Rose Quartz Roller, close view', 3);
INSERT INTO "ProductIngredient" ("productId", "ingredientId", sort) VALUES
	('cmxylyxq8001f7dr55b1wgq21', 'cmxylyxq2001a7dr5nub9asqs', 1),
	('cmxylyxq8001f7dr55b1wgq21', 'cmxylyxq3001b7dr5kk37trdz', 0),
	('cmxylyxqr001p7dr5vaas8gk0', 'cmxylyxq2001a7dr5nub9asqs', 1),
	('cmxylyxqr001p7dr5vaas8gk0', 'cmxylyxpz00187dr5tb815o7l', 0),
	('cmxylyxr3001y7dr5s70k3rsi', 'cmxylyxq100197dr52gf5ua2z', 1),
	('cmxylyxr3001y7dr5s70k3rsi', 'cmxylyxq6001e7dr58d3ukjxc', 0),
	('cmxylyxrg00287dr5y0smxmwf', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxrg00287dr5y0smxmwf', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxrq002g7dr5xzvkoobs', 'cmxylyxq100197dr52gf5ua2z', 0),
	('cmxylyxrz002p7dr581skqf62', 'cmxylyxq2001a7dr5nub9asqs', 0),
	('cmxylyxsc002z7dr51wq5qx7c', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxsm00377dr58d3fvem8', 'cmxylyxq100197dr52gf5ua2z', 0),
	('cmxylyxsu003g7dr549iw3vn7', 'cmxylyxq5001d7dr5ujc6kn95', 0),
	('cmxylyxt3003q7dr5n3ylxmnt', 'cmxylyxq4001c7dr5qcdm1evf', 1),
	('cmxylyxt3003q7dr5n3ylxmnt', 'cmxylyxq5001d7dr5ujc6kn95', 0),
	('cmxylyxtc003y7dr5npih0h9g', 'cmxylyxq2001a7dr5nub9asqs', 1),
	('cmxylyxtc003y7dr5npih0h9g', 'cmxylyxq100197dr52gf5ua2z', 0),
	('cmxylyxtl00497dr5ua4cnvjl', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxtl00497dr5ua4cnvjl', 'cmxylyxq2001a7dr5nub9asqs', 0),
	('cmxylyxtw004j7dr5p3p513mf', 'cmxylyxq100197dr52gf5ua2z', 1),
	('cmxylyxtw004j7dr5p3p513mf', 'cmxylyxq3001b7dr5kk37trdz', 0),
	('cmxylyxu5004r7dr5vjlyzi41', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxu5004r7dr5vjlyzi41', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxud00507dr561oj57bv', 'cmxylyxq2001a7dr5nub9asqs', 1),
	('cmxylyxud00507dr561oj57bv', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxun005c7dr5hn0wtf3c', 'cmxylyxq2001a7dr5nub9asqs', 0),
	('cmxylyxuv005m7dr5v9jpzloo', 'cmxylyxq6001e7dr58d3ukjxc', 0),
	('cmxylyxv3005v7dr51xnanfcl', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxv3005v7dr51xnanfcl', 'cmxylyxq5001d7dr5ujc6kn95', 0),
	('cmxylyxvc00657dr54nksr58k', 'cmxylyxpz00187dr5tb815o7l', 0),
	('cmxylyxvk006d7dr56apubb9n', 'cmxylyxq4001c7dr5qcdm1evf', 0),
	('cmxylyxvu006s7dr55x22mx1k', 'cmxylyxq3001b7dr5kk37trdz', 1),
	('cmxylyxvu006s7dr55x22mx1k', 'cmxylyxq2001a7dr5nub9asqs', 0),
	('cmxylyxw400787dr5hbczjiql', 'cmxylyxq3001b7dr5kk37trdz', 0);
INSERT INTO "Reviews" (id, "productId", "userId", "authorName", rating, title, body, status, verified, "isDemo", "createdAt") VALUES
	('cmxylyxqm001n7dr5rz96pzo3', 'cmxylyxq8001f7dr55b1wgq21', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-12-18 11:16:19.149'),
	('cmxylyxqm001o7dr5j5lhooy3', 'cmxylyxq8001f7dr55b1wgq21', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-12-07 11:16:19.149'),
	('cmxylyxqz001v7dr59za8chwk', 'cmxylyxqr001p7dr5vaas8gk0', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-12-17 11:16:19.162'),
	('cmxylyxqz001w7dr5d6xkvmj0', 'cmxylyxqr001p7dr5vaas8gk0', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-12-06 11:16:19.162'),
	('cmxylyxqz001x7dr5y6qe3r39', 'cmxylyxqr001p7dr5vaas8gk0', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-25 11:16:19.162'),
	('cmxylyxrc00247dr513q8kifk', 'cmxylyxr3001y7dr5s70k3rsi', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-12-16 11:16:19.175'),
	('cmxylyxrc00257dr5it24ywi9', 'cmxylyxr3001y7dr5s70k3rsi', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-12-05 11:16:19.175'),
	('cmxylyxrc00267dr5edm0zryh', 'cmxylyxr3001y7dr5s70k3rsi', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-24 11:16:19.175'),
	('cmxylyxrc00277dr5tq6n6uem', 'cmxylyxr3001y7dr5s70k3rsi', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-13 11:16:19.175'),
	('cmxylyxrn002e7dr565rqfsnf', 'cmxylyxrg00287dr5y0smxmwf', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-12-15 11:16:19.186'),
	('cmxylyxrn002f7dr5jsdzhmay', 'cmxylyxrg00287dr5y0smxmwf', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-12-04 11:16:19.186'),
	('cmxylyxrw002m7dr5lcmbhuy1', 'cmxylyxrq002g7dr5xzvkoobs', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-12-14 11:16:19.195'),
	('cmxylyxrw002n7dr5aqtvd361', 'cmxylyxrq002g7dr5xzvkoobs', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-12-03 11:16:19.195'),
	('cmxylyxrw002o7dr52lrna1pb', 'cmxylyxrq002g7dr5xzvkoobs', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-22 11:16:19.195'),
	('cmxylyxs8002v7dr5qgtp44qc', 'cmxylyxrz002p7dr581skqf62', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-12-13 11:16:19.208'),
	('cmxylyxs8002w7dr5ontdfdtm', 'cmxylyxrz002p7dr581skqf62', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-12-02 11:16:19.208'),
	('cmxylyxs8002x7dr5ahwiv1f0', 'cmxylyxrz002p7dr581skqf62', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-21 11:16:19.208'),
	('cmxylyxs8002y7dr5u8ms7xq2', 'cmxylyxrz002p7dr581skqf62', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-10 11:16:19.208'),
	('cmxylyxsi00357dr52z2yszl4', 'cmxylyxsc002z7dr51wq5qx7c', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-12-12 11:16:19.218'),
	('cmxylyxsi00367dr5hy20jaz0', 'cmxylyxsc002z7dr51wq5qx7c', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-12-01 11:16:19.218'),
	('cmxylyxsr003d7dr5xrra1szv', 'cmxylyxsm00377dr58d3fvem8', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-12-11 11:16:19.226'),
	('cmxylyxsr003e7dr5il2719ol', 'cmxylyxsm00377dr58d3fvem8', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-30 11:16:19.226'),
	('cmxylyxsr003f7dr5uihff70d', 'cmxylyxsm00377dr58d3fvem8', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-19 11:16:19.226'),
	('cmxylyxsz003m7dr5mslbi96u', 'cmxylyxsu003g7dr549iw3vn7', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-12-10 11:16:19.235'),
	('cmxylyxsz003n7dr53b8gtc6q', 'cmxylyxsu003g7dr549iw3vn7', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-29 11:16:19.235'),
	('cmxylyxsz003o7dr5c2z0o7va', 'cmxylyxsu003g7dr549iw3vn7', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-18 11:16:19.235'),
	('cmxylyxsz003p7dr51ctozlv5', 'cmxylyxsu003g7dr549iw3vn7', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-07 11:16:19.235'),
	('cmxylyxt9003w7dr57gcv9f2a', 'cmxylyxt3003q7dr5n3ylxmnt', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-12-09 11:16:19.244'),
	('cmxylyxt9003x7dr5ncrgo2no', 'cmxylyxt3003q7dr5n3ylxmnt', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-28 11:16:19.244'),
	('cmxylyxti00467dr566x6r6fr', 'cmxylyxtc003y7dr5npih0h9g', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-12-08 11:16:19.253'),
	('cmxylyxti00477dr5f29myx81', 'cmxylyxtc003y7dr5npih0h9g', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-27 11:16:19.253'),
	('cmxylyxti00487dr5gpqxbtt2', 'cmxylyxtc003y7dr5npih0h9g', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-16 11:16:19.253'),
	('cmxylyxtt004f7dr55ytl98jd', 'cmxylyxtl00497dr5ua4cnvjl', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-12-07 11:16:19.264'),
	('cmxylyxtt004g7dr5s84nztc2', 'cmxylyxtl00497dr5ua4cnvjl', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-26 11:16:19.264'),
	('cmxylyxtt004h7dr5v4hq9gtg', 'cmxylyxtl00497dr5ua4cnvjl', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-15 11:16:19.264'),
	('cmxylyxtt004i7dr5jgwg1zn8', 'cmxylyxtl00497dr5ua4cnvjl', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-04 11:16:19.264'),
	('cmxylyxu1004p7dr5rjwb72iq', 'cmxylyxtw004j7dr5p3p513mf', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-12-06 11:16:19.273'),
	('cmxylyxu1004q7dr56tq55gdo', 'cmxylyxtw004j7dr5p3p513mf', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-25 11:16:19.273'),
	('cmxylyxu9004x7dr5yarxs6xb', 'cmxylyxu5004r7dr5vjlyzi41', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-12-05 11:16:19.281'),
	('cmxylyxu9004y7dr5b7ein9aj', 'cmxylyxu5004r7dr5vjlyzi41', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-24 11:16:19.281'),
	('cmxylyxu9004z7dr5jv9ffcqa', 'cmxylyxu5004r7dr5vjlyzi41', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-13 11:16:19.281'),
	('cmxylyxuj00587dr5734lb3cb', 'cmxylyxud00507dr561oj57bv', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-12-04 11:16:19.291'),
	('cmxylyxuj00597dr5x21u1y1a', 'cmxylyxud00507dr561oj57bv', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-23 11:16:19.291'),
	('cmxylyxuj005a7dr54k6048nx', 'cmxylyxud00507dr561oj57bv', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-12 11:16:19.291'),
	('cmxylyxuj005b7dr5so9l7jhu', 'cmxylyxud00507dr561oj57bv', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-01 11:16:19.291'),
	('cmxylyxus005k7dr5swno46jl', 'cmxylyxun005c7dr5hn0wtf3c', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-12-03 11:16:19.299'),
	('cmxylyxus005l7dr5inecxex1', 'cmxylyxun005c7dr5hn0wtf3c', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-22 11:16:19.299'),
	('cmxylyxuz005s7dr5vr4w4vgr', 'cmxylyxuv005m7dr5v9jpzloo', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-12-02 11:16:19.307'),
	('cmxylyxuz005t7dr5gbcca9m8', 'cmxylyxuv005m7dr5v9jpzloo', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-21 11:16:19.307'),
	('cmxylyxuz005u7dr5oyn3h45j', 'cmxylyxuv005m7dr5v9jpzloo', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-10 11:16:19.307'),
	('cmxylyxv800617dr5ixzkx0tl', 'cmxylyxv3005v7dr51xnanfcl', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-12-01 11:16:19.315'),
	('cmxylyxv800627dr5baxj5fui', 'cmxylyxv3005v7dr51xnanfcl', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-20 11:16:19.315'),
	('cmxylyxv800637dr5pns1c6y9', 'cmxylyxv3005v7dr51xnanfcl', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-09 11:16:19.315'),
	('cmxylyxv800647dr5imb1t59b', 'cmxylyxv3005v7dr51xnanfcl', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-10-29 11:16:19.315'),
	('cmxylyxvg006b7dr5zlrpont8', 'cmxylyxvc00657dr54nksr58k', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-30 11:16:19.324'),
	('cmxylyxvg006c7dr5pjvult5g', 'cmxylyxvc00657dr54nksr58k', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-19 11:16:19.324'),
	('cmxylyxvq006p7dr5t17q4oib', 'cmxylyxvk006d7dr56apubb9n', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-29 11:16:19.333'),
	('cmxylyxvq006q7dr5nw4ddxbw', 'cmxylyxvk006d7dr56apubb9n', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-11-18 11:16:19.333'),
	('cmxylyxvq006r7dr50df6ad98', 'cmxylyxvk006d7dr56apubb9n', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-07 11:16:19.333'),
	('cmxylyxw000747dr55kh6rwel', 'cmxylyxvu006s7dr55x22mx1k', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-28 11:16:19.344'),
	('cmxylyxw000757dr55sqsec3i', 'cmxylyxvu006s7dr55x22mx1k', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-17 11:16:19.344'),
	('cmxylyxw000767dr5u8a4ob1j', 'cmxylyxvu006s7dr55x22mx1k', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-06 11:16:19.344'),
	('cmxylyxw000777dr5mdo1zat4', 'cmxylyxvu006s7dr55x22mx1k', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-10-26 11:16:19.344'),
	('cmxylyxwa007i7dr5j7ok58qa', 'cmxylyxw400787dr5hbczjiql', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-27 11:16:19.354'),
	('cmxylyxwa007j7dr565x7m58u', 'cmxylyxw400787dr5hbczjiql', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-16 11:16:19.354'),
	('cmxylyxwj007q7dr53zuzs8cf', 'cmxylyxwe007k7dr5mx8q4vgr', NULL, 'Sample customer D', 5, 'Gentle', 'My skin reacts to most things. This one felt calm from day one.', 'APPROVED', false, true, '2026-11-26 11:16:19.363'),
	('cmxylyxwj007r7dr5qanzbdyq', 'cmxylyxwe007k7dr5mx8q4vgr', NULL, 'Sample customer E', 4, 'Good for the price', 'Does what it says. The scent is very light and fades quickly.', 'APPROVED', false, true, '2026-11-15 11:16:19.363'),
	('cmxylyxwj007s7dr5e5ll4kj1', 'cmxylyxwe007k7dr5mx8q4vgr', NULL, 'Sample customer F', 5, 'Bought it again', 'Second one already. My sister borrowed the first and never gave it back.', 'APPROVED', false, true, '2026-11-04 11:16:19.363'),
	('cmxylyxws007z7dr5fqcjz9i5', 'cmxylyxwo007t7dr5ncpq3o7d', NULL, 'Sample customer G', 3, 'Fine, not for me', 'Nice formula but a little rich for my oily skin in summer.', 'APPROVED', false, true, '2026-11-25 11:16:19.372'),
	('cmxylyxws00807dr5cco33bvr', 'cmxylyxwo007t7dr5ncpq3o7d', NULL, 'Sample customer A', 5, 'Soft from the first week', 'The texture is beautiful and it disappears into the skin. I use it every night now.', 'APPROVED', false, true, '2026-11-14 11:16:19.372'),
	('cmxylyxws00817dr5mf692dgj', 'cmxylyxwo007t7dr5ncpq3o7d', NULL, 'Sample customer B', 4, 'Lovely, small bottle', 'Works well in humid weather and doesn''t feel sticky. I''d love a bigger size.', 'APPROVED', false, true, '2026-11-03 11:16:19.372'),
	('cmxylyxws00827dr5q9f5wwt6', 'cmxylyxwo007t7dr5ncpq3o7d', NULL, 'Sample customer C', 5, 'Sits well under makeup', 'No pilling, no shine by lunchtime. The packaging looks lovely on my shelf too.', 'APPROVED', false, true, '2026-10-23 11:16:19.372');
INSERT INTO "Settings" (key, value, "updatedAt") VALUES
	('site', '{"aboutBody": "Korean Tone began with a simple frustration: finding honest Korean skincare in Bangladesh without guessing where it came from or how it had been stored.\n\nWe work with a short list of Korean labels and choose for our weather first. If a cream feels heavy in July in Dhaka, it doesn''t make the shelf.\n\nEvery parcel is packed by hand, and every question is answered by a person. Tell us about your skin and we''ll tell you what we would use, even if it''s only one product."}', '2026-12-22 11:16:19.407'),
	('policies', '{"terms": "By placing an order you confirm that your details are correct and that you are able to pay for it.\n\n## Prices\nPrices are in Bangladeshi taka and include VAT where it applies. We may correct an obvious pricing error before dispatch, and will contact you first.\n\n## Orders\nAn order is accepted when we confirm it. If an item is unavailable we''ll contact you and refund anything you''ve paid.", "privacy": "We collect the details you give us (name, phone, email and address) to deliver your order and answer your questions.\n\n## Order safety\nWith each order, and each time you sign in, we save your IP address and the type of device you use. If your browser shares it, we also save the battery level, screen size, language and time zone with the order. We use this to stop fake orders and to reach you for delivery.\n\n## Location\nIf you agree at checkout, we save your location with the order so the courier can find you. To turn it into an address, the position is sent to the OpenStreetMap address service. You can say no and type your address instead.\n\n## Notifications\nIf you allow notifications, we send you delivery updates and offers. You can turn them off in your browser at any time.\n\n## Payments\nPayments are processed by bKash, Nagad or SSLCommerz. We never see or store your card number or PIN.\n\n## Cookies and advertising\nWe use cookies to keep you signed in and to remember your bag. If our Meta Pixel is active, Meta receives information about pages viewed and purchases, including hashed contact details for orders, so that we can measure our advertising.\n\n## Your choices\nContact us at any time to see, correct or delete your information.", "returns": "If something arrives damaged, incorrect or faulty, contact us within 3 days of delivery with your order number and a photo. We''ll replace it or refund you.\n\n## Opened products\nFor hygiene reasons we can''t accept opened skincare or makeup unless it is faulty.\n\n## Refunds\nRefunds go back to the payment method you used. Cash on Delivery orders are refunded by bKash or Nagad.", "shipping": "We deliver across Bangladesh by courier.\n\n## Delivery times\n- Inside Dhaka: 1–2 working days\n- Outside Dhaka: 3–5 working days\n\nThe exact charge for your district is shown at checkout before you place the order.\n\n## Tracking\nOpen the Track order page and enter the phone number you ordered with. Once your parcel leaves us, the courier''s own tracking link appears there."}', '2026-12-22 11:16:19.407'),
	('popup', '{"on": true}', '2026-12-22 11:16:19.407');
INSERT INTO "_CategoryToProduct" ("A", "B") VALUES
	('cmxylyxpf000x7dr5osrgkvvs', 'cmxylyxq8001f7dr55b1wgq21'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxq8001f7dr55b1wgq21'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxq8001f7dr55b1wgq21'),
	('cmxylyxpf000x7dr5osrgkvvs', 'cmxylyxqr001p7dr5vaas8gk0'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxqr001p7dr5vaas8gk0'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxqr001p7dr5vaas8gk0'),
	('cmxylyxpf000x7dr5osrgkvvs', 'cmxylyxr3001y7dr5s70k3rsi'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxr3001y7dr5s70k3rsi'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxr3001y7dr5s70k3rsi'),
	('cmxylyxpc000w7dr5lzh9s4vb', 'cmxylyxrg00287dr5y0smxmwf'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxrg00287dr5y0smxmwf'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxrg00287dr5y0smxmwf'),
	('cmxylyxpc000w7dr5lzh9s4vb', 'cmxylyxrq002g7dr5xzvkoobs'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxrq002g7dr5xzvkoobs'),
	('cmxylyxpc000w7dr5lzh9s4vb', 'cmxylyxrz002p7dr581skqf62'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxrz002p7dr581skqf62'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxrz002p7dr581skqf62'),
	('cmxylyxp8000v7dr5a55aob26', 'cmxylyxsc002z7dr51wq5qx7c'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxsc002z7dr51wq5qx7c'),
	('cmxylyxp8000v7dr5a55aob26', 'cmxylyxsm00377dr58d3fvem8'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxsm00377dr58d3fvem8'),
	('cmxylyxp8000v7dr5a55aob26', 'cmxylyxsu003g7dr549iw3vn7'),
	('cmxylyxph000y7dr51nm00dq1', 'cmxylyxt3003q7dr5n3ylxmnt'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxt3003q7dr5n3ylxmnt'),
	('cmxylyxph000y7dr51nm00dq1', 'cmxylyxtc003y7dr5npih0h9g'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxtc003y7dr5npih0h9g'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxtc003y7dr5npih0h9g'),
	('cmxylyxph000y7dr51nm00dq1', 'cmxylyxtl00497dr5ua4cnvjl'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxtl00497dr5ua4cnvjl'),
	('cmxylyxpk000z7dr5fmvaplkk', 'cmxylyxtw004j7dr5p3p513mf'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxtw004j7dr5p3p513mf'),
	('cmxylyxpk000z7dr5fmvaplkk', 'cmxylyxu5004r7dr5vjlyzi41'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxu5004r7dr5vjlyzi41'),
	('cmxylyxpm00107dr5zpk8db65', 'cmxylyxud00507dr561oj57bv'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxud00507dr561oj57bv'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxud00507dr561oj57bv'),
	('cmxylyxpm00107dr5zpk8db65', 'cmxylyxun005c7dr5hn0wtf3c'),
	('cmxylyxpm00107dr5zpk8db65', 'cmxylyxuv005m7dr5v9jpzloo'),
	('cmxylyxpy00177dr5eg3w4x3v', 'cmxylyxuv005m7dr5v9jpzloo'),
	('cmxylyxpo00117dr5i7rkn1dt', 'cmxylyxv3005v7dr51xnanfcl'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxv3005v7dr51xnanfcl'),
	('cmxylyxpo00117dr5i7rkn1dt', 'cmxylyxvc00657dr54nksr58k'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxvc00657dr54nksr58k'),
	('cmxylyxps00127dr5hzubmgwy', 'cmxylyxvk006d7dr56apubb9n'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxvk006d7dr56apubb9n'),
	('cmxylyxps00127dr5hzubmgwy', 'cmxylyxvu006s7dr55x22mx1k'),
	('cmxylyxpx00167dr5ri01bw8n', 'cmxylyxvu006s7dr55x22mx1k'),
	('cmxylyxps00127dr5hzubmgwy', 'cmxylyxw400787dr5hbczjiql'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxw400787dr5hbczjiql'),
	('cmxylyxpt00137dr55envmr6d', 'cmxylyxwe007k7dr5mx8q4vgr'),
	('cmxylyxpu00147dr5r5wej01r', 'cmxylyxwe007k7dr5mx8q4vgr'),
	('cmxylyxpt00137dr55envmr6d', 'cmxylyxwo007t7dr5ncpq3o7d'),
	('cmxylyxpv00157dr5kbos6skf', 'cmxylyxwo007t7dr5ncpq3o7d');

select 'Demo content added' as result;

# Roze Déco

Website for Roze Déco — a Lebanese design brand of home accessories and occasional furniture.
Next.js 16 (App Router), TypeScript, Tailwind CSS v4.

## Run

```bash
npm install
npm run dev     # http://localhost:3000  (admin: /admin)
npm run build
```

## Pages

| Storefront | Admin (demo) |
|---|---|
| `/` Home | `/admin` Dashboard |
| `/about` About Us | `/admin/products` — list, quick stock edit, show/hide |
| `/categories` All categories + all products | `/admin/products/edit` — add (no id) / edit (`?id=`) |
| `/categories/[slug]` Category with filters | `/admin/orders` |
| `/product/[slug]` Product | `/admin/messages` |
| `/contact` Contact Us | `/admin/settings` — store info, move images to ImageKit, backup |
| `/checkout` Checkout (cash on delivery) | |

## Stock rule

Each product colour has a quantity. Quantity > 0 → **Ready now**. Quantity 0 → **Out of stock**, but still orderable with a warning that it needs about 2 weeks to be ready for shipment (`MADE_TO_ORDER_LEAD` in `src/lib/catalog.ts`).

## Colour photos, sizes and sets

- **Colour photos:** each colour can point at one of the product's photos (`ColorVariant.image`). Choosing the colour on the product page shows that photo; the bag, checkout and order use it too.
- **Size:** `Product.size` — width × height × depth, or diameter × height for round pieces, in cm or m (`formatSize`). `dimensions` holds optional extra size notes.
- **Several sizes:** `Product.sizes` (`SizeOption`: name, measurements, own price). Stock stays per colour, shared by all sizes; `price` is the lowest size price (cards show "From"). The bag, orders and set pieces remember the size (`sizeId`).
- **Buying a piece from a set:** each piece on a set's page has "Buy one" — the customer picks its colour and size and adds a single piece. Works for "Sets only" pieces too, as long as they have a price (price 0 = only sold inside the set).
- **Sets / bundles** are managed on their own admin page (`/admin/sets`, `SetsAdmin` + `ProductEditor kind="set"`), built from products that already exist. Pieces switched to "Sets only" (`Product.setOnly`) are hidden as single products and only sold inside sets. Under the hood a set is a product with `bundle: [{ productId, qty }]` (e.g. 2 × a side table) is sold as one item in its own category, next to the singles. Its colours are the colour names all pieces share, and its stock is how many full sets the pieces' stock makes (`bundleColors` in `src/lib/catalog.ts`). Orders store the pieces (`OrderItem.parts`), and confirming an order takes the stock from the single products.

## Backend

- **Database:** Firebase Firestore, project `rose-deco` (free Spark plan, Frankfurt). Collections: `products`, `orders`, `messages`.
- **Admin login:** Firebase Authentication (email + password) at `/admin/login` (not linked from the public site). Only emails in `ADMIN_EMAILS` (`src/lib/firebase.ts`) **and** in `isAdmin()` in `firestore.rules` get access — currently `rozedecohq@gmail.com` and the demo login `demo@rozedeco.com` / `roze2026`, which is shown under the login form (`DEMO_ACCOUNT` in `src/lib/firebase.ts`; set `show: false` to hide it). Public sign-up is disabled; add admins in Firebase console → Authentication → Users, then add their email in both places.
- **Local testing:** `firebase emulators:start --only auth,firestore` + `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=1 npx next dev` runs the site against local Firebase copies (dev only; never set this variable on the hosting platform).
- **Security rules:** `firestore.rules` — publish with `firebase deploy --only firestore:rules` (config in `firebase.json` / `.firebaserc`). Anyone can read products, place an order and send a message; only admins can read/manage orders, messages and products.
- **Images:** uploaded from the admin to **ImageKit** (free plan, no card). Set `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_PRIVATE_KEY` (see `.env.example`). Uploads are signed by `/api/upload-auth`, which only accepts logged-in admins. Firestore stores only the image URL.
- **Stock:** deducted when an order is moved out of “New” (confirmed), restored if a confirmed order is cancelled.
- **Bag:** stays in each visitor’s browser (localStorage).
- **Product pages** are prerendered at build time from the live `products` collection (`src/lib/server/products.ts`, cached hourly); products added later render on demand.

## Where things live

- `src/lib/brand.ts` — contact details & brand story
- `src/lib/catalog.ts` — categories, product model, seed products, stock helpers
- `src/lib/firebase.ts` — Firebase config, admin emails, demo account
- `src/lib/store.ts` — data layer (Firestore + Auth hooks, cart)
- `src/lib/image.ts` + `src/app/api/upload-auth/route.ts` — image upload (ImageKit)
- `src/app/(site)/` — storefront · `src/app/admin/` — admin
- `src/components/site/`, `src/components/admin/` — UI components

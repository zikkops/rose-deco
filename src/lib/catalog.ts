// Catalogue model, categories and helpers. Products themselves live in Firestore (see store.ts).

export const img = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

export type Category = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  /** Built-in photo (main categories only — subcategories show their main category's photo). */
  image?: string;
  /** Set on a subcategory: the slug of the category it sits under (e.g. "furniture"). */
  parent?: string;
};

export type ColorVariant = {
  id: string;
  name: string;
  hex: string;
  quantity: number;
  /** Photo shown when this colour is picked (one of the product's images). */
  image?: string;
};

export type SizeUnit = "cm" | "m";

/** Measurements. Round pieces use `diameter` instead of width/depth. */
export type Size = { unit: SizeUnit; width?: number; height?: number; depth?: number; diameter?: number };

/** One size a product is sold in, with its own measurements and price (stock is shared per colour). */
export type SizeOption = { id: string; label: string; size?: Size; price: number; /** Price while the product is on sale */ salePrice?: number };

/** One piece in a bundle: `qty` of another product (e.g. 2 × Single side table), in one of its sizes. */
export type BundlePiece = { productId: string; qty: number; sizeId?: string };

/** A piece of a bundle in an order, for one set: which product/colour leaves stock. */
export type BundlePart = { productId: string; colorId: string; qty: number; name: string; sizeLabel?: string };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  /** On sale: customers pay `salePrice` (or each size's `salePrice`) and see the regular price struck through. */
  onSale?: boolean;
  salePrice?: number;
  description: string;
  details: string[];
  /** Extra size notes (free text), shown under the measurements */
  dimensions: string;
  size?: Size;
  /** Several sizes, each with its own price. When set, `price` is the lowest and `size` is unused. */
  sizes?: SizeOption[];
  /** Set when this product is a bundle of other products — its colours & stock come from them. */
  bundle?: BundlePiece[];
  /** Piece that isn't listed on its own — shown inside its sets, where it can still be bought alone if it has a price. */
  setOnly?: boolean;
  material: string;
  images: string[];
  colors: ColorVariant[];
  featured: boolean;
  isNew: boolean;
  /** When the "New" tag was switched on (ms); it shows for NEW_TAG_DAYS from then. Older products use createdAt. */
  newSince?: number;
  active: boolean;
  createdAt: number;
};

/** How long an out-of-stock piece takes before it can ship. */
export const MADE_TO_ORDER_LEAD = "about 2 weeks";

export const categories: Category[] = [
  {
    slug: "home-decor",
    name: "Home Décor",
    tagline: "Objects with character",
    description: "Vases, candle holders and sculptural objects that bring personality to every shelf and surface.",
    image: img("1759936236914-e8b1ac061030"),
  },
  {
    slug: "furniture",
    name: "Furniture",
    tagline: "Pieces to live with",
    description: "Side tables, coffee tables, poufs and armchairs — occasional furniture in bold colours and honest materials.",
    image: img("1615873968403-89e068629265"),
  },
  {
    slug: "side-tables",
    name: "Side Tables",
    tagline: "Small, statement pieces",
    description: "Occasional tables in bold colours and honest materials — next to a sofa, a bed or an armchair.",
    parent: "furniture",
  },
  {
    slug: "coffee-tables",
    name: "Coffee Tables",
    tagline: "The centre of the room",
    description: "Coffee tables in wood, glass and metal, designed to anchor a living space.",
    parent: "furniture",
  },
  {
    slug: "poufs",
    name: "Poufs",
    tagline: "Extra seating, extra style",
    description: "Woven, velvet and leather poufs — a footrest, a seat or a side table when you need it.",
    parent: "furniture",
  },
  {
    slug: "armchairs",
    name: "Armchairs",
    tagline: "Sit back in style",
    description: "Armchairs and accent chairs with sculpted shapes and rich upholstery.",
    parent: "furniture",
  },
  {
    slug: "wall-art",
    name: "Wall Art",
    tagline: "Walls with a story",
    description: "Prints, frames and wall pieces to finish a room.",
    image: img("1513519245088-0e12902e5a38"),
  },
  {
    slug: "tissue-covers",
    name: "Tissue Covers",
    tagline: "Small details, done well",
    description: "Tissue box covers in leather, wood and brass for the living room, bedroom and bathroom.",
  },
  {
    slug: "cushions",
    name: "Cushions",
    tagline: "Texture and colour",
    description: "Cushions in rich textures and colours to layer onto sofas, beds and benches.",
    image: img("1538577880403-f9998e75dd06"),
  },
  {
    slug: "games",
    name: "Games",
    tagline: "Play, beautifully",
    description: "Backgammon, chess and table games designed to be left out on display.",
    image: img("1743571029574-e70b76511c78"),
  },
  {
    slug: "bling",
    name: "Bling",
    tagline: "A touch of gold",
    description: "Gold and brass accents, figurines and objets that catch the light.",
    image: img("1646775814000-e2bbb1a42be3"),
  },
];

export const lifestyle = {
  hero: img("1618220179428-22790b461013", 2000),
  heroAlt: img("1616046229478-9901c5536a45", 2000),
  living: img("1615873968403-89e068629265", 1600),
  bright: img("1600210492486-724fe5c67fb0", 1600),
  lounge: img("1615529182904-14819c35db37", 1600),
  bedroom: img("1615874959474-d609969a20ed", 1600),
  studio: img("1615875605825-5eb9bb5d52ac", 1600),
  shelves: img("1594026112284-02bb6f3352fe", 1600),
  showroom: img("1586023492125-27b2c045efd7", 1600),
  games: img("1748130110932-a15df790f831", 1600),
};

export const getCategory = (slug: string) => categories.find((x) => x.slug === slug);

// ——— Cushion insert: cushion covers can be bought with the cushion inside, for a little more
export const DEFAULT_INSERT_PRICE = 5;
export const INSERT_LABEL = "with cushion insert";
/** Products that offer the insert (everything under Cushions). */
export const offersInsert = (p: Pick<Product, "category">) => inCategory("cushions", p.category);

// ——— Delivery
// One fee per order: the standard fee, or the furniture fee if at least one piece is furniture.
// The admin can change both (Admin → Categories); stored as { standard, furniture }.
/** Delivery tiers: the biggest piece in the order decides the fee, charged once. */
export const DEFAULT_DELIVERY = { standard: 5, sideTables: 10, large: 30 };
export type DeliveryKind = keyof typeof DEFAULT_DELIVERY;
export const DELIVERY_LABELS: Record<DeliveryKind, string> = {
  standard: "standard",
  sideTables: "order includes a side table",
  large: "order includes a coffee table or chair",
};
export const deliveryFees = (saved: Record<string, number>): Record<DeliveryKind, number> => ({
  standard: saved.standard ?? DEFAULT_DELIVERY.standard,
  sideTables: saved.sideTables ?? DEFAULT_DELIVERY.sideTables,
  large: saved.large ?? DEFAULT_DELIVERY.large,
});
/** Which delivery tier an order with these categories falls in. */
export const deliveryKindFor = (categorySlugs: string[]): DeliveryKind =>
  categorySlugs.some((s) => inCategory("coffee-tables", s) || inCategory("armchairs", s))
    ? "large"
    : categorySlugs.some((s) => inCategory("side-tables", s))
      ? "sideTables"
      : "standard";
/** The delivery fee for an order with these categories (0 for nothing). */
export const deliveryFeeFor = (categorySlugs: string[], saved: Record<string, number>) =>
  categorySlugs.length ? deliveryFees(saved)[deliveryKindFor(categorySlugs)] : 0;
/** A category's photo: the one the admin uploaded (Admin → Categories), else the built-in one. */
export const categoryImage = (c: Category, overrides: Record<string, string>) => overrides[c.slug] || c.image;
/** Main categories (no parent) — what the menus and category grids show. */
export const topCategories = categories.filter((c) => !c.parent);
/** The subcategories under a category ([] when it has none). */
export const subcategoriesOf = (slug: string) => categories.filter((c) => c.parent === slug);
/** Categories a product can be filed under: everything except parents (Furniture → pick a subcategory). */
export const productCategories = categories.filter((c) => !subcategoriesOf(c.slug).length);
/** Does `slug` cover a product filed under `productCategory` (itself, or one of its subcategories)? */
export const inCategory = (slug: string, productCategory: string) =>
  productCategory === slug || getCategory(productCategory)?.parent === slug;

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

// ——— Stock helpers
export const totalStock = (p: Product) => p.colors.reduce((s, c) => s + c.quantity, 0);
export const isReadyNow = (p: Product) => p.colors.some((c) => c.quantity > 0);
export const colorReady = (c: ColorVariant) => c.quantity > 0;

// ——— Colour photos
/** The photo for a colour, falling back to the cover. */
export const colorImage = (p: Product, c?: ColorVariant) =>
  c?.image && p.images.includes(c.image) ? c.image : p.images[0];

/**
 * The photo to show for a product in a colour. A piece with no photos of its own
 * (e.g. one sold mostly as part of a set) shows the photo of its set — `preferSet` first,
 * in the same colour when the set has a photo for it.
 */
export function productImage(p: Product, c: ColorVariant | undefined, all: Product[], preferSet?: Product): string | undefined {
  const own = colorImage(p, c);
  if (own) return own;
  const sets = all.filter((s) => s.images.length && s.bundle?.some((b) => b.productId === p.id));
  const set = preferSet?.images.length ? preferSet : sets[0];
  if (!set) return undefined;
  return colorImage(set, set.colors.find((x) => x.name.toLowerCase() === c?.name.toLowerCase()));
}

// ——— Sizes
const num = (v: number) => String(+v.toFixed(2));

/** "W 45 × H 50 × D 40 cm", "Ø 45 × H 40 cm" or "" */
export function formatSize(s?: Size): string {
  if (!s) return "";
  const parts: [string, number | undefined][] = s.diameter
    ? [["Ø", s.diameter], ["H", s.height]]
    : [["W", s.width], ["H", s.height], ["D", s.depth]];
  const shown = parts.filter(([, v]) => typeof v === "number" && v > 0).map(([label, v]) => `${label} ${num(v!)}`);
  return shown.length ? `${shown.join(" × ")} ${s.unit}` : "";
}

/** The sizes a product is sold in ([] = one size: `size` and `price`). */
export const productSizes = (p: Pick<Product, "sizes">) => p.sizes ?? [];
export const findSize = (p: Pick<Product, "sizes">, sizeId?: string) =>
  productSizes(p).find((s) => s.id === sizeId) ?? productSizes(p)[0];
/** Regular (not sale) price of a product in one of its sizes. */
export const regularPriceFor = (p: Product, sizeId?: string) => findSize(p, sizeId)?.price ?? p.price;
/** Sale price of a product in one of its sizes, when it's on sale and cheaper than the regular price. */
export function salePriceFor(p: Product, sizeId?: string): number | undefined {
  if (!p.onSale) return undefined;
  const option = findSize(p, sizeId);
  const sale = option ? option.salePrice : p.salePrice;
  return sale && sale > 0 && sale < regularPriceFor(p, sizeId) ? sale : undefined;
}
/** What a customer pays for a product in one of its sizes (the sale price when on sale). */
export const priceFor = (p: Product, sizeId?: string) => salePriceFor(p, sizeId) ?? regularPriceFor(p, sizeId);
/** Is at least one size actually discounted right now? */
export const isOnSale = (p: Product) =>
  productSizes(p).length ? productSizes(p).some((o) => salePriceFor(p, o.id) !== undefined) : salePriceFor(p) !== undefined;
/** Biggest discount on a product, in whole percent (0 when not on sale). */
export function salePercent(p: Product): number {
  const options = productSizes(p).length ? productSizes(p).map((o) => o.id) : [undefined];
  return Math.max(0, ...options.map((id) => {
    const sale = salePriceFor(p, id);
    return sale === undefined ? 0 : Math.round((1 - sale / regularPriceFor(p, id)) * 100);
  }));
}

// ——— "New" tag: shows for one month after it's switched on
export const NEW_TAG_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
export const newTagEnds = (p: Pick<Product, "newSince" | "createdAt">) => (p.newSince ?? p.createdAt) + NEW_TAG_DAYS * DAY;
export const isNewProduct = (p: Product, now = Date.now()) => p.isNew && now < newTagEnds(p);

/** Lowest price a customer can pay (for "From $X", sorting and price filters). */
export const lowestPrice = (p: Product) =>
  productSizes(p).length ? Math.min(...productSizes(p).map((o) => priceFor(p, o.id))) : priceFor(p);
/** Measurements of a product in one of its sizes. */
export const sizeFor = (p: Product, sizeId?: string) => (productSizes(p).length ? findSize(p, sizeId)?.size : p.size);
// ——— "Both" / "All 3": one of every size at once
export const ALL_SIZES = "all";
export const allSizesLabel = (n: number) => (n === 2 ? "Both" : `All ${n}`);
/** True when the customer picked every size of a product that has several. */
export const isAllSizes = (p: Pick<Product, "sizes">, sizeId?: string) => sizeId === ALL_SIZES && productSizes(p).length > 1;
/** The sizes a choice stands for: every size for "Both"/"All", else the one picked. */
export const chosenSizes = (p: Pick<Product, "sizes">, sizeId?: string): (SizeOption | undefined)[] =>
  isAllSizes(p, sizeId) ? productSizes(p) : [findSize(p, sizeId)];
/** Price of one of a choice (all sizes added up for "Both"/"All"). */
export const choicePrice = (p: Product, sizeId?: string) => chosenSizes(p, sizeId).reduce((s, o) => s + priceFor(p, o?.id), 0);
export const choiceRegularPrice = (p: Product, sizeId?: string) =>
  chosenSizes(p, sizeId).reduce((s, o) => s + regularPriceFor(p, o?.id), 0);
/** Bag lines for a choice — one per size for "Both"/"All". */
export const choiceLines = (p: Product, colorId: string, qty: number, sizeId?: string, insert?: boolean) =>
  chosenSizes(p, sizeId).map((o) => ({
    productId: p.id, colorId, qty,
    ...(o ? { sizeId: o.id } : {}),
    ...(insert && offersInsert(p) ? { insert: true } : {}),
  }));

/** Several sizes at different prices → shown as "From $X". */
export const hasPriceRange = (p: Product) => new Set(productSizes(p).map((s) => s.price)).size > 1;
/**
 * Whether a product can be bought on its own: it needs a price, and must be shown on the website —
 * or be a piece of a set that is (hidden pieces can still be bought singly from their set).
 */
export const canBuyAlone = (p: Product, all: Product[]) =>
  p.price > 0 && (p.active || all.some((s) => s.active && s.bundle?.some((b) => b.productId === p.id)));

// ——— Bundles (sets): colours & stock come from the pieces
export const isBundle = (p: Product) => !!p.bundle?.length;
/** Shown and sold on its own in the shop (not hidden, not a set-only piece). */
export const isListed = (p: Product) => p.active && !p.setOnly;
const colorKey = (name: string) => name.trim().toLowerCase();

/**
 * A bundle's colours are the colour names all its pieces share; the stock of each
 * is how many complete sets the pieces' stock can make.
 */
export function bundleColors(p: Pick<Product, "bundle" | "colors">, all: Product[]): ColorVariant[] {
  const pieces = (p.bundle ?? []).map((b) => ({ b, product: all.find((x) => x.id === b.productId && !isBundle(x)) }));
  if (!pieces.length || pieces.some((x) => !x.product || x.b.qty < 1)) return [];
  const [first, ...rest] = pieces;
  // How many of each product one set needs (a product can appear in several sizes)
  const needed = new Map<string, { product: Product; qty: number }>();
  for (const { b, product } of pieces) {
    const n = needed.get(product!.id);
    needed.set(product!.id, { product: product!, qty: (n?.qty ?? 0) + b.qty });
  }
  return first.product!.colors
    .filter((c) => rest.every((x) => x.product!.colors.some((o) => colorKey(o.name) === colorKey(c.name))))
    .map((c) => {
      const quantity = Math.min(
        ...[...needed.values()].map(({ product, qty }) =>
          Math.floor((product.colors.find((o) => colorKey(o.name) === colorKey(c.name))?.quantity ?? 0) / qty),
        ),
      );
      const own = p.colors.find((o) => o.id === c.id);
      return { id: c.id, name: c.name, hex: c.hex, quantity, ...(own?.image ? { image: own.image } : {}) };
    });
}

/** Live view of a product: bundles get their colours & stock from their pieces. */
export const resolveProduct = (p: Product, all: Product[]): Product =>
  isBundle(p) ? { ...p, colors: bundleColors(p, all) } : p;

/** What one set of `bundle` in colour `colorId` takes out of stock. */
export function bundleParts(bundle: Product, colorId: string, all: Product[]): BundlePart[] {
  const name = bundle.colors.find((c) => c.id === colorId)?.name;
  if (!name) return [];
  return (bundle.bundle ?? []).flatMap((b) => {
    const product = all.find((x) => x.id === b.productId);
    const color = product?.colors.find((c) => colorKey(c.name) === colorKey(name));
    const sizeLabel = b.sizeId ? productSizes(product ?? {}).find((s) => s.id === b.sizeId)?.label : undefined;
    return product && color ? [{ productId: product.id, colorId: color.id, qty: b.qty, name: product.name, ...(sizeLabel ? { sizeLabel } : {}) }] : [];
  });
}

/** "Set of 2" for a pair of one product, otherwise "Set". */
export const bundleLabel = (p: Product) =>
  p.bundle?.length === 1 && p.bundle[0].qty > 1 ? `Set of ${p.bundle[0].qty}` : "Set";

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Remote images we can run through next/image optimisation. */
export const canOptimize = (src: string) =>
  src.startsWith("https://images.unsplash.com/") || src.startsWith("https://ik.imagekit.io/");

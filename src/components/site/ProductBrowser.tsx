"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Grid3x3, LayoutGrid, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { categories, inCategory, isNewProduct, isReadyNow, lowestPrice, subcategoriesOf, topCategories, type Product } from "@/lib/catalog";
import { useActiveProducts, useProductsState } from "@/lib/store";
import { CardsSkeleton } from "./Skeletons";

type Sort = "mixed" | "featured" | "newest" | "price-asc" | "price-desc";

const sortLabels: Record<Sort, string> = {
  mixed: "Mixed",
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
};

const priceBands = [
  { id: "u50", label: "Under $50", min: 0, max: 49 },
  { id: "50-150", label: "$50 – $150", min: 50, max: 150 },
  { id: "150-300", label: "$150 – $300", min: 151, max: 300 },
  { id: "300", label: "Over $300", min: 301, max: Infinity },
];

/** Price filters use what the customer pays (the sale price when on sale). */
const inBand = (p: Product, b: (typeof priceBands)[number]) => lowestPrice(p) >= b.min && lowestPrice(p) <= b.max;

type Availability = "all" | "ready" | "out";

type Filters = {
  categories: string[];
  prices: string[];
  materials: string[];
  colors: string[];
  availability: Availability;
};

const empty: Filters = { categories: [], prices: [], materials: [], colors: [], availability: "all" };

/** Small seeded random number generator, so the mix stays put while browsing. */
function seeded(seed: number) {
  let a = Math.floor(seed * 2 ** 32) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(list: T[], rand: () => number) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const mainCategory = (slug: string) => categories.find((c) => c.slug === slug)?.parent ?? slug;
/** Shop mix: shuffled, 4 pieces from one category, then 4 from the next, and so on — never opening with cushions. */
function mixByCategory(list: Product[], seed: number) {
  const rand = seeded(seed);
  const groups = new Map<string, Product[]>();
  for (const p of list) {
    const k = mainCategory(p.category);
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  const order = shuffle([...groups.keys()], rand);
  if (order[0] === "cushions" && order.length > 1) {
    const j = 1 + Math.floor(rand() * (order.length - 1));
    [order[0], order[j]] = [order[j], order[0]];
  }
  const queues = order.map((k) => shuffle(groups.get(k)!, rand));
  const out: Product[] = [];
  while (queues.some((q) => q.length)) for (const q of queues) out.push(...q.splice(0, 4));
  return out;
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function ProductBrowser({ category }: { category?: string }) {
  const all = useActiveProducts();
  const { loaded } = useProductsState();
  const products = useMemo(() => (category ? all.filter((p) => inCategory(category, p.category)) : all), [all, category]);
  // Category filter: every category on the "all" page (subcategories indented), or a main category's subcategories
  const catOptions = category
    ? subcategoriesOf(category)
    : topCategories.flatMap((c) => [c, ...subcategoriesOf(c.slug)]);

  const [filters, setFilters] = useState<Filters>(empty);
  const [sort, setSort] = useState<Sort>(category ? "featured" : "mixed");
  // A new mix every visit to the shop (products only render in the browser, so no hydration mismatch)
  const [seed] = useState(() => Math.random());
  const [cols, setCols] = useState<3 | 4>(3);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
  }, [drawer]);

  const materials = useMemo(() => [...new Set(products.map((p) => p.material).filter(Boolean))].sort(), [products]);
  const colors = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => p.colors.forEach((c) => m.set(c.name, c.hex)));
    return [...m.entries()];
  }, [products]);

  const results = useMemo(() => {
    const list = products.filter((p) => {
      if (filters.categories.length && !filters.categories.some((c) => inCategory(c, p.category))) return false;
      if (filters.prices.length && !priceBands.some((b) => filters.prices.includes(b.id) && inBand(p, b))) return false;
      if (filters.materials.length && !filters.materials.includes(p.material)) return false;
      if (filters.colors.length && !p.colors.some((c) => filters.colors.includes(c.name))) return false;
      if (filters.availability === "ready" && !isReadyNow(p)) return false;
      if (filters.availability === "out" && isReadyNow(p)) return false;
      return true;
    });
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => lowestPrice(a) - lowestPrice(b));
    if (sort === "price-desc") sorted.sort((a, b) => lowestPrice(b) - lowestPrice(a));
    if (sort === "newest") sorted.sort((a, b) => Number(isNewProduct(b)) - Number(isNewProduct(a)) || b.createdAt - a.createdAt);
    if (sort === "featured") sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    if (sort === "mixed") return mixByCategory(sorted, seed);
    return sorted;
  }, [products, filters, sort, seed]);

  const chips: { label: string; clear: () => void }[] = [
    ...filters.categories.map((c) => ({
      label: categories.find((x) => x.slug === c)?.name ?? c,
      clear: () => setFilters((f) => ({ ...f, categories: toggle(f.categories, c) })),
    })),
    ...filters.prices.map((id) => ({
      label: priceBands.find((b) => b.id === id)!.label,
      clear: () => setFilters((f) => ({ ...f, prices: toggle(f.prices, id) })),
    })),
    ...filters.materials.map((m) => ({ label: m, clear: () => setFilters((f) => ({ ...f, materials: toggle(f.materials, m) })) })),
    ...filters.colors.map((c) => ({ label: c, clear: () => setFilters((f) => ({ ...f, colors: toggle(f.colors, c) })) })),
    ...(filters.availability !== "all"
      ? [{
          label: filters.availability === "ready" ? "Ready now" : "Out of stock",
          clear: () => setFilters((f) => ({ ...f, availability: "all" as const })),
        }]
      : []),
  ];

  const panel = (
    <div className="space-y-1">
      {catOptions.length > 0 && (
        <FilterGroup title="Category">
          {catOptions.map((c) => (
            <Check
              key={c.slug}
              label={c.name}
              indent={!category && !!c.parent}
              count={products.filter((p) => inCategory(c.slug, p.category)).length}
              checked={filters.categories.includes(c.slug)}
              onChange={() => setFilters((f) => ({ ...f, categories: toggle(f.categories, c.slug) }))}
            />
          ))}
        </FilterGroup>
      )}
      <FilterGroup title="Availability">
        {(
          [
            ["all", "All pieces", products.length],
            ["ready", "Ready now", products.filter(isReadyNow).length],
            ["out", "Out of stock", products.filter((p) => !isReadyNow(p)).length],
          ] as const
        ).map(([v, l, n]) => (
          <label key={v} className="flex cursor-pointer items-center justify-between py-1.5 text-sm">
            <span className="flex items-center gap-3">
              <input
                type="radio"
                name={`availability-${category ?? "all"}`}
                checked={filters.availability === v}
                onChange={() => setFilters((f) => ({ ...f, availability: v }))}
                className="size-3.5 accent-ink"
              />
              {l}
            </span>
            <span className="text-xs text-stone">{n}</span>
          </label>
        ))}
        <p className="mt-2 text-[11px] leading-relaxed text-stone">
          Out-of-stock pieces can still be ordered — they&apos;re ready to ship in about 2 weeks.
        </p>
      </FilterGroup>
      <FilterGroup title="Price">
        {priceBands.map((b) => (
          <Check
            key={b.id}
            label={b.label}
            count={products.filter((p) => inBand(p, b)).length}
            checked={filters.prices.includes(b.id)}
            onChange={() => setFilters((f) => ({ ...f, prices: toggle(f.prices, b.id) }))}
          />
        ))}
      </FilterGroup>
      {colors.length > 0 && (
        <FilterGroup title="Colour">
          <div className="flex flex-wrap gap-2.5 pt-1">
            {colors.map(([name, hex]) => {
              const active = filters.colors.includes(name);
              return (
                <button
                  key={name}
                  title={name}
                  aria-label={name}
                  aria-pressed={active}
                  onClick={() => setFilters((f) => ({ ...f, colors: toggle(f.colors, name) }))}
                  className={`size-7 rounded-full border transition ${
                    active ? "ring-1 ring-ink ring-offset-2 ring-offset-ivory" : "border-ink/15 hover:scale-110"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
        </FilterGroup>
      )}
      {materials.length > 1 && (
        <FilterGroup title="Material">
          {materials.map((m) => (
            <Check
              key={m}
              label={m}
              count={products.filter((p) => p.material === m).length}
              checked={filters.materials.includes(m)}
              onChange={() => setFilters((f) => ({ ...f, materials: toggle(f.materials, m) }))}
            />
          ))}
        </FilterGroup>
      )}
    </div>
  );

  return (
    <div className="container-lux pb-24">
      {/* Toolbar */}
      <div className="sticky top-[72px] z-20 -mx-5 flex items-center justify-between gap-4 border-y border-sand/70 bg-ivory/95 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
        <div className="flex items-center gap-5">
          <button
            onClick={() => setDrawer(true)}
            className="flex items-center gap-2 text-xs tracking-[0.2em] uppercase lg:hidden"
          >
            <SlidersHorizontal className="size-4" strokeWidth={1.5} />
            Filter {chips.length > 0 && `(${chips.length})`}
          </button>
          <p className="hidden text-xs tracking-[0.2em] text-stone uppercase lg:block">
            {results.length} {results.length === 1 ? "piece" : "pieces"}
          </p>
        </div>
        <div className="flex items-center gap-5">
          <label className="relative flex items-center gap-2 text-xs tracking-[0.15em] uppercase">
            <span className="hidden text-stone sm:inline">Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="cursor-pointer appearance-none bg-transparent pr-5 tracking-[0.15em] uppercase outline-none"
            >
              {Object.entries(sortLabels).filter(([v]) => !category || v !== "mixed").map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 size-3.5" />
          </label>
          <div className="hidden items-center gap-2 border-l border-sand pl-5 lg:flex">
            <button aria-label="3 columns" onClick={() => setCols(3)} className={cols === 3 ? "text-ink" : "text-stone"}>
              <LayoutGrid className="size-4" strokeWidth={1.5} />
            </button>
            <button aria-label="4 columns" onClick={() => setCols(4)} className={cols === 4 ? "text-ink" : "text-stone"}>
              <Grid3x3 className="size-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-14">
        <aside className="hidden lg:block">
          <div className="pr-2">{panel}</div>
        </aside>

        <div>
          {chips.length > 0 && (
            <div className="mb-8 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <button
                  key={c.label}
                  onClick={c.clear}
                  className="flex items-center gap-1.5 border border-sand bg-white/60 px-3 py-1.5 text-xs hover:border-ink"
                >
                  {c.label}
                  <X className="size-3" />
                </button>
              ))}
              <button onClick={() => setFilters(empty)} className="ml-2 text-xs underline underline-offset-4">
                Clear all
              </button>
            </div>
          )}

          {!loaded ? (
            <CardsSkeleton count={6} />
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center py-24 text-center">
              <p className="font-serif text-3xl">No pieces match your selection</p>
              <p className="mt-3 text-sm text-taupe">Try removing a filter or two to see more.</p>
              <button onClick={() => setFilters(empty)} className="btn-outline mt-8">Reset filters</button>
            </div>
          ) : (
            <div className={`grid grid-cols-2 gap-x-4 gap-y-12 lg:gap-x-6 ${cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
              {results.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${drawer ? "" : "pointer-events-none"}`}>
        <div
          className={`absolute inset-0 bg-ink/40 transition-opacity ${drawer ? "opacity-100" : "opacity-0"}`}
          onClick={() => setDrawer(false)}
        />
        <div
          className={`absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-ivory transition-transform duration-300 ${
            drawer ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-sand px-6 py-5">
            <p className="font-serif text-2xl">Filters</p>
            <button onClick={() => setDrawer(false)} aria-label="Close filters">
              <X className="size-5" strokeWidth={1.5} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-4">{panel}</div>
          <div className="grid grid-cols-2 gap-3 border-t border-sand p-4">
            <button onClick={() => setFilters(empty)} className="btn-outline px-4">Clear</button>
            <button onClick={() => setDrawer(false)} className="btn-dark px-4">Show {results.length}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-b border-sand/70 py-4">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-xs tracking-[0.2em] uppercase">
        {title}
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={1.5} />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

function Check({
  label, count, checked, onChange, indent,
}: { label: string; count?: number; checked: boolean; onChange: () => void; indent?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-center justify-between py-1.5 text-sm ${indent ? "pl-6" : ""}`}>
      <span className="flex items-center gap-3">
        <input type="checkbox" checked={checked} onChange={onChange} className="size-3.5 accent-ink" />
        {label}
      </span>
      {count !== undefined && <span className="text-xs text-stone">{count}</span>}
    </label>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, ImagePlus, Link2, Loader2, Plus, Search, Tag, Trash2, X } from "lucide-react";
import { QtyStepper } from "./QtyStepper";
import { StockPill } from "./StatusBadge";
import { SmartImage } from "@/components/SmartImage";
import {
  bundleColors,
  categories,
  formatPrice,
  formatSize,
  getCategory,
  isBundle,
  isNewProduct,
  newTagEnds,
  priceFor,
  subcategoriesOf,
  topCategories,
  productSizes,
  slugify,
  type BundlePiece,
  type ColorVariant,
  type Product,
  type Size,
  type SizeOption,
  type SizeUnit,
} from "@/lib/catalog";
import { imageUploadReady, uploadProductImage } from "@/lib/image";
import { deleteProduct, releaseImages, saveProduct, uid, useProductsState } from "@/lib/store";

const timestamp = () => Date.now();

/** Size inputs as typed (strings), before they're turned into numbers. */
type SizeForm = { round: boolean; unit: SizeUnit; width: string; height: string; depth: string; diameter: string };
type SizeRow = { id: string; label: string; price: string; salePrice: string; form: SizeForm };

const toSizeForm = (s?: Size, unit: SizeUnit = "cm"): SizeForm => {
  const str = (v?: number) => (v ? String(v) : "");
  return { round: !!s?.diameter, unit: s?.unit ?? unit, width: str(s?.width), height: str(s?.height), depth: str(s?.depth), diameter: str(s?.diameter) };
};
const sizeValue = (v: string) => {
  const x = Number(v.replace(",", "."));
  return v.trim() && Number.isFinite(x) && x > 0 ? x : undefined;
};
const fromSizeForm = (f: SizeForm): Size =>
  f.round
    ? { unit: f.unit, diameter: sizeValue(f.diameter), height: sizeValue(f.height) }
    : { unit: f.unit, width: sizeValue(f.width), height: sizeValue(f.height), depth: sizeValue(f.depth) };

/** Editor for a product, or for a set (`kind="set"`) — sets live on their own admin page. */
export function ProductEditor({ kind = "product" }: { kind?: "product" | "set" }) {
  const id = useSearchParams().get("id");
  const { items: products, loaded } = useProductsState();
  const product = id ? products.find((p) => p.id === id) : undefined;
  // An existing item decides for itself, so old links to either editor keep working
  const isSet = product ? isBundle(product) : kind === "set";

  if (id && !product) {
    if (!loaded) return <div className="h-96 animate-pulse rounded-xl bg-linen" />;
    return (
      <div className="card-admin p-10 text-center">
        <p className="font-serif text-2xl">{kind === "set" ? "Set" : "Product"} not found</p>
        <Link href={kind === "set" ? "/admin/sets" : "/admin/products"} className="mt-4 inline-block text-sm underline">Back</Link>
      </div>
    );
  }
  // Remount the form when switching products so state re-initialises.
  return <EditorForm key={product?.id ?? "new"} initial={product} existing={products} isSet={isSet} />;
}

function EditorForm({ initial, existing, isSet }: { initial?: Product; existing: Product[]; isSet: boolean }) {
  const router = useRouter();
  const isNew = !initial;
  const base = isSet ? "/admin/sets" : "/admin/products";
  const noun = isSet ? "set" : "product";
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? categories[0].slug);
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [onSale, setOnSale] = useState(initial?.onSale ?? false);
  const [salePrice, setSalePrice] = useState(initial?.salePrice ? String(initial.salePrice) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [details, setDetails] = useState(initial?.details.join("\n") ?? "");
  const [dimensions, setDimensions] = useState(initial?.dimensions ?? "");
  const [size, setSize] = useState(() => toSizeForm(initial?.size));
  const [multi, setMulti] = useState(!isSet && productSizes(initial ?? {}).length > 0);
  const [sizeRows, setSizeRows] = useState<SizeRow[]>(() =>
    productSizes(initial ?? {}).map((o) => ({
      id: o.id, label: o.label, price: String(o.price), salePrice: o.salePrice ? String(o.salePrice) : "", form: toSizeForm(o.size),
    })),
  );
  const [pieces, setPieces] = useState<BundlePiece[]>(initial?.bundle ?? []);
  const [material, setMaterial] = useState(initial?.material ?? "");
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [colors, setColors] = useState<ColorVariant[]>(initial?.colors ?? []);
  const [active, setActive] = useState(initial?.active ?? true);
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  // The "New" tag switches itself off a month after it was turned on
  const [isNewTag, setIsNewTag] = useState(initial ? isNewProduct(initial) : true);
  const [setOnly, setSetOnly] = useState(initial?.setOnly ?? false);
  const [urlInput, setUrlInput] = useState("");
  const [busy, setBusy] = useState(false); // photo upload in progress
  // Photos being uploaded: local preview + progress (0–1), shown as loading tiles
  const [pending, setPending] = useState<{ id: string; preview: string; progress: number }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Unsaved-changes tracking: compare the form with what was last saved
  const snapshot = JSON.stringify({ name, category, price, onSale, salePrice, description, details, dimensions, size, multi, sizeRows, pieces, material, images, colors, active, featured, isNewTag, setOnly });
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);
  const dirty = snapshot !== savedSnapshot;

  // Warn before closing / reloading the tab with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const fileRef = useRef<HTMLInputElement>(null);
  // Photos uploaded in this editing session — deleted from the host if removed before saving.
  const uploaded = useRef<string[]>([]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const queue = [...files].map((file) => ({ id: uid(), file, preview: URL.createObjectURL(file) }));
    if (fileRef.current) fileRef.current.value = "";
    setPending((p) => [...p, ...queue.map(({ id, preview }) => ({ id, preview, progress: 0 }))]);
    setBusy(true);
    setError("");
    // One at a time, so photos keep the order they were picked in
    for (const item of queue) {
      try {
        const url = await uploadProductImage(item.file, (progress) =>
          setPending((p) => p.map((x) => (x.id === item.id ? { ...x, progress } : x))),
        );
        uploaded.current.push(url);
        setImages((imgs) => [...imgs, url]);
      } catch (e) {
        setError(`${item.file.name}: ${e instanceof Error ? e.message : "Upload failed."}`);
      } finally {
        setPending((p) => p.filter((x) => x.id !== item.id));
        URL.revokeObjectURL(item.preview);
      }
    }
    setBusy(false);
  };

  const move = (i: number, d: -1 | 1) =>
    setImages((imgs) => {
      const j = i + d;
      if (j < 0 || j >= imgs.length) return imgs;
      const next = [...imgs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  // Every colour name used on any product, to pick from
  const palette = useMemo(() => {
    const seen = new Map<string, PaletteColor>();
    for (const p of existing)
      for (const c of p.colors) {
        const name = c.name.trim();
        if (name && !seen.has(fold(name))) seen.set(fold(name), { name, hex: c.hex });
      }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [existing]);
  const addColor = (c: PaletteColor) => setColors((cs) => [...cs, { id: uid(), name: c.name, hex: c.hex, quantity: 0 }]);

  const updateColor = (i: number, patch: Partial<ColorVariant>) =>
    setColors((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  /** Pick the photo shown for a colour (set colours are stored on first use). */
  const setColorPhoto = (c: ColorVariant, image?: string) =>
    setColors((cs) =>
      cs.some((x) => x.id === c.id) ? cs.map((x) => (x.id === c.id ? { ...x, image } : x)) : [...cs, { ...c, quantity: 0, image }],
    );

  // Sets: the single products that can go in one, and the colours they share
  const singles = existing.filter((p) => !isBundle(p) && p.id !== initial?.id);
  const setColorList = isSet ? bundleColors({ bundle: pieces, colors }, existing) : [];
  // Only meaningful when every piece is also sold on its own
  const pieceProducts = pieces.map((b) => ({ b, p: singles.find((p) => p.id === b.productId) }));
  const separatePrice = pieceProducts.every((x) => x.p && x.p.price > 0)
    ? pieceProducts.reduce((s, x) => s + (x.p ? priceFor(x.p, x.b.sizeId) : 0) * x.b.qty, 0)
    : 0;
  /** A size of `p` not in the set yet ("" = one-size product not in it yet), or null when there's none left. */
  const unusedSize = (p: Product): string | null => {
    const rows = pieces.filter((b) => b.productId === p.id);
    const sizes = productSizes(p);
    if (!sizes.length) return rows.length ? null : "";
    return sizes.find((o) => !rows.some((b) => b.sizeId === o.id))?.id ?? null;
  };
  const usedInSets = initial ? existing.filter((p) => p.bundle?.some((b) => b.productId === initial.id)) : [];

  const sizeOut = fromSizeForm(size);
  const sizeText = formatSize(sizeOut);

  const updateRow = (i: number, patch: Partial<SizeRow>) => setSizeRows((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const toggleMulti = (on: boolean) => {
    setMulti(on);
    // Start from the current size & price, plus an empty second size
    if (on && sizeRows.length === 0)
      setSizeRows([
        { id: uid(), label: "", price, salePrice, form: size },
        { id: uid(), label: "", price: "", salePrice: "", form: toSizeForm(undefined, size.unit) },
      ]);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const priceNum = Number(price);
    if (!name.trim()) return setError(`Please add a ${noun} name.`);
    // Set-only pieces are never sold alone, so their price is optional
    const pieceOnly = setOnly && !isSet;
    const validPrice = (n: number) => Number.isFinite(n) && n >= 0 && (n > 0 || pieceOnly);
    let sizeOptions: SizeOption[] | undefined;
    if (multi && !isSet) {
      if (sizeRows.length === 0) return setError("Add at least one size, or turn off “Comes in several sizes”.");
      sizeOptions = [];
      for (const r of sizeRows) {
        const label = r.label.trim();
        if (!label) return setError("Give every size a name, e.g. Small or Large.");
        if (sizeOptions.some((o) => o.label.toLowerCase() === label.toLowerCase())) return setError(`There are two sizes called “${label}”.`);
        const p = Number(r.price);
        if (!r.price.trim() || !validPrice(p)) return setError(`Please add a valid price for “${label}”.`);
        const sale = Number(r.salePrice);
        if (onSale && r.salePrice.trim() && !(sale > 0 && sale < p))
          return setError(`The sale price for “${label}” must be lower than its price.`);
        const measured = fromSizeForm(r.form);
        sizeOptions.push({
          id: r.id, label, price: p,
          ...(r.salePrice.trim() && sale > 0 ? { salePrice: sale } : {}),
          ...(formatSize(measured) ? { size: measured } : {}),
        });
      }
      if (onSale && !sizeOptions.some((o) => o.salePrice))
        return setError("Add a sale price to at least one size, or end the sale.");
    } else {
      if (!validPrice(priceNum)) return setError("Please add a valid price.");
      const sale = Number(salePrice);
      if (onSale && !(salePrice.trim() && sale > 0 && sale < priceNum))
        return setError("Add a sale price lower than the regular price, or end the sale.");
    }
    const saleNum = Number(salePrice);
    const photo = (src?: string) => (src && images.includes(src) ? src : undefined);
    const cleanPieces: BundlePiece[] = [];
    for (const b of pieces) {
      const p = singles.find((x) => x.id === b.productId);
      if (!p) continue;
      // Keep the chosen size only if the piece still has it
      const sizeId = productSizes(p).find((o) => o.id === b.sizeId)?.id ?? productSizes(p)[0]?.id;
      const same = cleanPieces.find((x) => x.productId === b.productId && x.sizeId === sizeId);
      if (same) same.qty += Math.max(1, b.qty);
      else cleanPieces.push({ productId: b.productId, qty: Math.max(1, b.qty), ...(sizeId ? { sizeId } : {}) });
    }
    let cleanColors: ColorVariant[];
    if (isSet) {
      if (cleanPieces.length === 0) return setError("Choose the products that make up this set.");
      // Stock of a set comes from its pieces, so only the colour photos are stored here
      cleanColors = setColorList.map((c) => ({ ...c, quantity: 0, image: photo(c.image) }));
      if (cleanColors.length === 0)
        return setError("The pieces in this set have no colour in common — give their colours the same names.");
    } else {
      cleanColors = colors
        .filter((c) => c.name.trim())
        .map((c) => ({ ...c, name: c.name.trim(), id: c.id || uid(), image: photo(c.image) }));
      if (cleanColors.length === 0) return setError("Add at least one colour (with a name).");
    }

    let slug = initial?.slug ?? slugify(name);
    if (!initial) {
      const base = slug || "product";
      let n = 2;
      while (existing.some((p) => p.slug === slug)) slug = `${base}-${n++}`;
    }

    const product: Product = {
      id: initial?.id ?? `p-${uid()}`,
      slug,
      name: name.trim(),
      category,
      price: sizeOptions ? Math.min(...sizeOptions.map((o) => o.price)) : priceNum,
      // Sale prices are kept when the sale ends, so it can be switched back on later
      onSale: onSale || undefined,
      salePrice: !sizeOptions && saleNum > 0 ? saleNum : undefined,
      description: description.trim(),
      details: details.split("\n").map((d) => d.trim()).filter(Boolean),
      dimensions: dimensions.trim(),
      size: !sizeOptions && sizeText ? sizeOut : undefined,
      sizes: sizeOptions,
      bundle: isSet ? cleanPieces : undefined,
      material: material.trim(),
      images,
      colors: cleanColors,
      featured,
      isNew: isNewTag,
      // Keep the date while the tag stays on; switching it (back) on starts a new month
      newSince: isNewTag ? (initial && isNewProduct(initial) ? (initial.newSince ?? initial.createdAt) : timestamp()) : undefined,
      setOnly: pieceOnly || undefined,
      active,
      createdAt: initial?.createdAt ?? timestamp(),
    };

    setSaving(true);
    try {
      await saveProduct(product);
      // Clean up photos that were removed (saved before, or uploaded in this session)
      const removed = [...(initial?.images ?? []), ...uploaded.current].filter((u) => !images.includes(u));
      uploaded.current = [];
      void releaseImages(removed, product.id);
    } catch (err) {
      console.error(err);
      return setError("Could not save — check your connection and that you are logged in as an admin.");
    } finally {
      setSaving(false);
    }
    setSavedSnapshot(snapshot);
    if (isNew) router.replace(`${base}/edit?id=${encodeURIComponent(product.id)}`);
    flash("Saved — live on the website");
  };

  return (
    <form onSubmit={save} className="pb-28">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link href={base} className="rounded-md border border-sand bg-white p-2 hover:border-ink" aria-label={`Back to ${noun}s`}>
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <h1 className="font-serif text-3xl">{isNew ? `New ${noun}` : initial.name}</h1>
            <p className="text-sm text-stone">
              {isNew ? (isSet ? "Combine products you already added into a set" : "Add a new item to the shop") : `/product/${initial.slug}`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {!isNew && !initial.setOnly && (
            <Link href={`/product/${initial.slug}`} target="_blank" className="flex items-center gap-1.5 rounded-md border border-sand bg-white px-4 py-2 text-sm hover:border-ink">
              <ExternalLink className="size-3.5" /> View on site
            </Link>
          )}
        </div>
      </div>

      {error && <p className="mb-4 rounded-md border border-danger/30 bg-danger/10 px-4 py-2.5 text-sm text-danger">{error}</p>}

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 space-y-4 xl:col-span-2">
          <section className="card-admin space-y-4 p-5">
            <h2 className="font-medium">Details</h2>
            <div>
              <label className="label-admin" htmlFor="name">{isSet ? "Set name" : "Product name"} *</label>
              <input id="name" className="input-admin" value={name} onChange={(e) => setName(e.target.value)} placeholder={isSet ? "e.g. Lune Side Tables — Pair" : "e.g. Jute Pouf"} />
            </div>
            <div>
              <label className="label-admin" htmlFor="desc">Description</label>
              <textarea id="desc" rows={3} className="input-admin resize-y" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <label className="label-admin" htmlFor="details">Key details (one per line)</label>
              <textarea id="details" rows={3} className="input-admin resize-y" value={details} onChange={(e) => setDetails(e.target.value)} placeholder={"Hand-braided jute\nSturdy core"} />
            </div>
            <div>
              <label className="label-admin" htmlFor="material">Material</label>
              <input id="material" className="input-admin" value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="Wood, Ceramic, Velvet…" />
            </div>
          </section>

          {isSet && (
            <section className="card-admin space-y-4 p-5">
              <div>
                <h2 className="font-medium">Pieces in this set</h2>
                <p className="text-xs text-stone">
                  Search your products and add the pieces, e.g. 2 × a side table for a pair. A product with several sizes can be added again in another size (e.g. Small + Large). The set&apos;s stock comes from these products.
                </p>
              </div>
              <div className="space-y-2">
                {pieces.map((b, i) => {
                  const p = singles.find((x) => x.id === b.productId);
                  return (
                    <div key={b.productId + i} className="flex items-center gap-2 rounded-lg border border-sand/70 p-2">
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-md bg-linen">
                        {p?.images[0] && <SmartImage src={p.images[0]} alt="" fill sizes="40px" className="object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="truncate">{p?.name ?? "Product no longer exists"}</p>
                        {p && <p className="text-xs text-stone">{formatPrice(priceFor(p, b.sizeId))} each</p>}
                      </div>
                      {p && productSizes(p).length > 0 && (
                        <select
                          className="input-admin w-auto py-1.5"
                          value={b.sizeId ?? productSizes(p)[0].id}
                          onChange={(e) => setPieces(pieces.map((x, j) => (j === i ? { ...x, sizeId: e.target.value } : x)))}
                          aria-label={`${p.name} size`}
                        >
                          {productSizes(p).map((o) => (
                            <option key={o.id} value={o.id} disabled={pieces.some((x, j) => j !== i && x.productId === p.id && x.sizeId === o.id)}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      )}
                      <QtyStepper value={b.qty} onChange={(v) => setPieces(pieces.map((x, j) => (j === i ? { ...x, qty: Math.max(1, v) } : x)))} label={`${p?.name ?? "piece"} count`} />
                      <button type="button" onClick={() => setPieces(pieces.filter((_, j) => j !== i))} className="p-2 text-stone hover:text-danger" aria-label="Remove piece">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  );
                })}
                <PieceSearch
                  products={singles.filter((p) => unusedSize(p) !== null)}
                  onPick={(p) => {
                    const sizeId = unusedSize(p) || undefined;
                    const again = pieces.some((b) => b.productId === p.id);
                    setPieces([...pieces, { productId: p.id, qty: pieces.length || again ? 1 : 2, ...(sizeId ? { sizeId } : {}) }]);
                  }}
                />
                {separatePrice > 0 && (
                  <p className="text-xs text-stone">
                    Bought separately: {formatPrice(separatePrice)}
                    {Number(price) > 0 && Number(price) < separatePrice && <> · customers save {formatPrice(separatePrice - Number(price))}</>}
                  </p>
                )}
              </div>
            </section>
          )}

          <section className="card-admin space-y-4 p-5">
            <div>
              <h2 className="font-medium">{multi ? "Sizes" : "Size"}</h2>
              {multi && <p className="text-xs text-stone">Each size has its own measurements and price. Stock is shared — it&apos;s set per colour below.</p>}
            </div>
            {!isSet && <Toggle label="Comes in several sizes" checked={multi} onChange={toggleMulti} />}
            {multi ? (
              <div className="space-y-3">
                {sizeRows.map((r, i) => (
                  <div key={r.id} className="space-y-3 rounded-lg border border-sand/70 p-3">
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label className="label-admin" htmlFor={`size-label-${r.id}`}>Size name *</label>
                        <input id={`size-label-${r.id}`} className="input-admin" value={r.label} onChange={(e) => updateRow(i, { label: e.target.value })} placeholder={i === 0 ? "e.g. Small" : "e.g. Large"} />
                      </div>
                      <div className="w-28">
                        <label className="label-admin" htmlFor={`size-price-${r.id}`}>Price (USD) *</label>
                        <input id={`size-price-${r.id}`} type="number" min={0} step="1" className="input-admin" value={r.price} onChange={(e) => updateRow(i, { price: e.target.value })} />
                      </div>
                      {onSale && (
                        <div className="w-28">
                          <label className="label-admin text-danger" htmlFor={`size-sale-${r.id}`}>Sale price</label>
                          <input id={`size-sale-${r.id}`} type="number" min={0} step="1" className="input-admin border-danger/40" value={r.salePrice} onChange={(e) => updateRow(i, { salePrice: e.target.value })} placeholder="—" />
                        </div>
                      )}
                      <button type="button" onClick={() => setSizeRows(sizeRows.filter((_, j) => j !== i))} className="p-2.5 text-stone hover:text-danger" aria-label="Remove size">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <SizeFields id={r.id} value={r.form} onChange={(form) => updateRow(i, { form })} />
                    <p className="text-xs text-stone">
                      Shown as: <span className="text-ink">{formatSize(fromSizeForm(r.form)) || "—"}</span>
                    </p>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setSizeRows([...sizeRows, { id: uid(), label: "", price: "", salePrice: "", form: toSizeForm(undefined, sizeRows.at(-1)?.form.unit) }])}
                  className="flex items-center gap-1.5 rounded-md border border-sand px-3 py-1.5 text-xs hover:border-ink"
                >
                  <Plus className="size-3.5" /> Add size
                </button>
              </div>
            ) : (
              <>
                <SizeFields id="main" value={size} onChange={setSize} />
                <p className="text-xs text-stone">
                  Shown on the website as: <span className="text-ink">{sizeText || "—"}</span>
                </p>
              </>
            )}
            <div>
              <label className="label-admin" htmlFor="dims">Size notes (optional)</label>
              <input id="dims" className="input-admin" value={dimensions} onChange={(e) => setDimensions(e.target.value)} placeholder="e.g. Seat height 45 cm" />
            </div>
          </section>


          <section className="card-admin p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-medium">Images</h2>
              <span className="text-xs text-stone">First image is the cover</span>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {images.map((src, i) => (
                <div key={src.slice(-40) + i} className="group relative aspect-square overflow-hidden rounded-lg bg-linen">
                  <SmartImage src={src} alt="" fill sizes="160px" className="object-cover" />
                  {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1.5 text-[10px] text-ivory">Cover</span>}
                  <div className="absolute inset-x-1 top-1 flex justify-between">
                    <div className="flex gap-1">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-full bg-white/90 p-1 disabled:opacity-30" aria-label="Move left">
                        <ArrowLeft className="size-3" />
                      </button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} className="rounded-full bg-white/90 p-1 disabled:opacity-30" aria-label="Move right">
                        <ArrowRight className="size-3" />
                      </button>
                    </div>
                    <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} className="rounded-full bg-white/90 p-1" aria-label="Remove image">
                      <X className="size-3" />
                    </button>
                  </div>
                </div>
              ))}
              {pending.map((p) => (
                <div key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-linen" aria-busy="true" aria-label="Uploading photo">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview (blob: URL) */}
                  <img src={p.preview} alt="" className="size-full scale-105 object-cover opacity-60 blur-[2px]" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-white/40">
                    <Loader2 className="size-6 animate-spin text-ink" strokeWidth={1.75} />
                    <span className="text-[11px] font-medium tabular-nums">
                      {p.progress > 0 ? `${Math.round(p.progress * 100)}%` : "Waiting…"}
                    </span>
                  </div>
                  <div className="absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-white/80">
                    <div className="h-full rounded-full bg-ink transition-[width] duration-200" style={{ width: `${Math.round(p.progress * 100)}%` }} />
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-stone/50 text-xs text-stone hover:border-ink hover:text-ink"
              >
                <ImagePlus className="size-5" strokeWidth={1.5} />
                {busy ? "Uploading…" : "Upload"}
              </button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
            <div className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Link2 className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
                <input className="input-admin pl-9" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="…or paste an image link (https://…)" />
              </div>
              <button
                type="button"
                className="rounded-md border border-sand px-3 text-sm hover:border-ink"
                onClick={() => {
                  if (/^https?:\/\//.test(urlInput.trim())) {
                    setImages([...images, urlInput.trim()]);
                    setUrlInput("");
                  } else setError("Image links must start with http:// or https://");
                }}
              >
                Add
              </button>
            </div>
            <p className="mt-2 text-xs text-stone">
              {imageUploadReady()
                ? "Photos are resized and uploaded to image hosting automatically."
                : "Image upload isn’t connected yet — paste image links for now."}
            </p>
          </section>

          {isSet ? (
            <section className="card-admin p-5">
              <div className="mb-4">
                <h2 className="font-medium">Colours &amp; stock</h2>
                <p className="text-xs text-stone">
                  A set comes in the colours all its pieces share (same colour name). Stock = how many full sets the pieces make — change it on the single products.
                </p>
              </div>
              <div className="space-y-2">
                {setColorList.map((c) => (
                  <div key={c.id} className="space-y-2 rounded-lg border border-sand/70 p-2">
                    <div className="flex items-center gap-2">
                      <span className="size-9 shrink-0 rounded border border-sand" style={{ backgroundColor: c.hex }} />
                      <span className="flex-1 text-sm">{c.name}</span>
                      <span className="text-xs text-stone tabular-nums">{c.quantity} {c.quantity === 1 ? "set" : "sets"}</span>
                      <StockPill ready={c.quantity > 0} />
                    </div>
                    <ColorPhotoPicker images={images} value={c.image} onChange={(src) => setColorPhoto(c, src)} />
                  </div>
                ))}
                {setColorList.length === 0 && (
                  <p className="text-sm text-stone">
                    {pieces.some((b) => b.productId) ? "These pieces have no colour in common yet." : "Choose the pieces above to see the colours."}
                  </p>
                )}
              </div>
            </section>
          ) : (
            <section className="card-admin p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-medium">Colours &amp; stock</h2>
                  <p className="text-xs text-stone">
                    Quantity 0 shows as &ldquo;Out of stock&rdquo; — customers can still order (ships in ~2 weeks). Pick a photo for each colour so the picture changes when customers choose it.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                {colors.map((c, i) => (
                  <div key={c.id} className="space-y-2 rounded-lg border border-sand/70 p-2">
                    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                      <input
                        type="color"
                        value={c.hex}
                        onChange={(e) => updateColor(i, { hex: e.target.value })}
                        className="size-9 shrink-0 cursor-pointer rounded border border-sand bg-white p-0.5"
                        aria-label="Swatch colour"
                      />
                      <input className="input-admin min-w-0 flex-1" placeholder="Colour name (e.g. Natural)" value={c.name} onChange={(e) => updateColor(i, { name: e.target.value })} />
                      <QtyStepper value={c.quantity} onChange={(v) => updateColor(i, { quantity: v })} label={`${c.name || "colour"} quantity`} />
                      <span className="hidden sm:inline"><StockPill ready={c.quantity > 0} /></span>
                      <button type="button" onClick={() => setColors(colors.filter((_, j) => j !== i))} className="p-2 text-stone hover:text-danger" aria-label="Remove colour">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <ColorPhotoPicker images={images} value={c.image} onChange={(src) => setColorPhoto(c, src)} />
                  </div>
                ))}
                {colors.length === 0 && <p className="text-sm text-stone">No colours yet — add one below.</p>}
                <ColorAdder palette={palette} taken={colors.map((c) => c.name)} onAdd={addColor} />
              </div>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <section className="card-admin space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-medium">Pricing &amp; category</h2>
              <button
                type="button"
                onClick={() => setOnSale(!onSale)}
                aria-pressed={onSale}
                className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs transition ${
                  onSale ? "border-danger bg-danger text-ivory hover:opacity-90" : "border-sand hover:border-danger hover:text-danger"
                }`}
              >
                <Tag className="size-3.5" /> {onSale ? "On sale — end sale" : "Put on sale"}
              </button>
            </div>
            {multi ? (
              <p className="text-sm text-stone">
                Prices are set per size (under Sizes). The shop shows &ldquo;From&rdquo; the lowest one.
                {onSale && <span className="text-danger"> Add a sale price next to each size that&apos;s discounted.</span>}
              </p>
            ) : (
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="label-admin" htmlFor="price">{onSale ? "Regular price (USD) *" : "Price (USD) *"}</label>
                  <input id="price" type="number" min={0} step="1" className="input-admin" value={price} onChange={(e) => setPrice(e.target.value)} />
                </div>
                {onSale && (
                  <div className="flex-1">
                    <label className="label-admin text-danger" htmlFor="sale-price">Sale price (USD) *</label>
                    <input id="sale-price" type="number" min={0} step="1" className="input-admin border-danger/40" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} autoFocus={!salePrice} />
                  </div>
                )}
              </div>
            )}
            {onSale && !multi && Number(salePrice) > 0 && Number(salePrice) < Number(price) && (
              <p className="text-xs text-stone">
                Shown on the website as{" "}
                <s>{formatPrice(Number(price))}</s> <span className="text-danger">{formatPrice(Number(salePrice))}</span>
                {" "}· {Math.round((1 - Number(salePrice) / Number(price)) * 100)}% off
              </p>
            )}
            <div>
              <label className="label-admin" htmlFor="cat">Category</label>
              <select id="cat" className="input-admin" value={category} onChange={(e) => setCategory(e.target.value)}>
                {topCategories.map((c) =>
                  subcategoriesOf(c.slug).length ? (
                    <optgroup key={c.slug} label={c.name}>
                      {subcategoriesOf(c.slug).map((s) => (
                        <option key={s.slug} value={s.slug}>{s.name}</option>
                      ))}
                    </optgroup>
                  ) : (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ),
                )}
              </select>
            </div>
          </section>

          <section className="card-admin space-y-3 p-5">
            <h2 className="font-medium">Visibility</h2>
            <Toggle label="Show on website" checked={active} onChange={setActive} />
            {!isSet && (
              <div>
                <Toggle label="Only sold in sets" checked={setOnly} onChange={setSetOnly} />
                <p className="mt-1 text-xs text-stone">
                  Hidden from the shop pages — it only appears inside its sets and in the bag. There customers can still buy it on its own, choosing the size, colour and quantity, if it has a price (leave the price at 0 to sell it only as part of the set). Photos are optional: without any, the set&apos;s photo is shown.
                </p>
              </div>
            )}
            <Toggle label="★ Signature piece (shown on the home page)" checked={featured} onChange={setFeatured} />
            <div>
              <Toggle label="Show “New” tag" checked={isNewTag} onChange={setIsNewTag} />
              <p className="mt-1 text-xs text-stone">
                Shows for one month, then switches off by itself
                {initial && isNewTag && isNewProduct(initial) && <> — until {new Date(newTagEnds(initial)).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</>}.
              </p>
            </div>
          </section>

          {!isNew && (
            <section className="card-admin p-5">
              <h2 className="font-medium">Delete {noun}</h2>
              <p className="mt-1 text-xs text-stone">Removes it from the site and deletes its photos from image hosting (unless another product uses them). Tip: turn off “Show on website” to hide it temporarily instead.</p>
              {usedInSets.length > 0 && (
                <p className="mt-2 text-xs text-warning">
                  It is part of {usedInSets.map((p) => p.name).join(", ")} — {usedInSets.length === 1 ? "that set" : "those sets"} can&apos;t be ordered without it.
                </p>
              )}
              {confirmDelete ? (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteProduct(initial.id);
                        router.push(base);
                      } catch {
                        setError("Could not delete the product. Please try again.");
                      }
                    }}
                    className="rounded-md bg-danger px-3 py-2 text-sm text-white"
                  >
                    Yes, delete
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-md border border-sand px-3 py-2 text-sm">Cancel</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="mt-3 rounded-md border border-danger/40 px-3 py-2 text-sm text-danger hover:bg-danger/5">
                  Delete {noun}
                </button>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Floating save bar — always visible */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sand/80 bg-white/95 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.15)] backdrop-blur lg:left-60">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="min-w-0 text-sm">
            {error ? (
              <p className="truncate text-danger">{error}</p>
            ) : dirty || isNew ? (
              <p className="flex items-center gap-2 font-medium text-warning">
                <span className="size-2 shrink-0 animate-pulse rounded-full bg-warning" />
                {isNew ? `New ${noun} — not saved yet` : "Unsaved changes"}
              </p>
            ) : (
              <p className="flex items-center gap-2 text-stone">
                <span className="size-2 shrink-0 rounded-full bg-success" /> All changes saved
              </p>
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href={base} className="hidden rounded-md border border-sand px-4 py-2.5 text-sm hover:border-ink sm:block">
              Back to {noun}s
            </Link>
            <button
              type="submit"
              disabled={saving || busy || (!dirty && !isNew)}
              className="rounded-md bg-ink px-6 py-2.5 text-sm font-medium text-ivory hover:bg-accent-dark disabled:opacity-40"
            >
              {saving ? "Saving…" : busy ? "Uploading…" : isNew ? `Create ${noun}` : "Save changes"}
            </button>
          </div>
        </div>
      </div>

      <div
        role="status"
        className={`fixed right-6 bottom-24 z-50 rounded-lg bg-ink px-5 py-3 text-sm text-ivory shadow-xl transition-all ${
          toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        {toast}
      </div>
    </form>
  );
}

const MIN_SEARCH = 3;
const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Shape, unit and measurements for one size. */
function SizeFields({ id, value, onChange }: { id: string; value: SizeForm; onChange: (v: SizeForm) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <select className="input-admin w-auto py-1.5" value={value.round ? "round" : "rect"} onChange={(e) => onChange({ ...value, round: e.target.value === "round" })} aria-label="Shape">
          <option value="rect">Width × Height × Depth</option>
          <option value="round">Round (diameter)</option>
        </select>
        <select className="input-admin w-auto py-1.5" value={value.unit} onChange={(e) => onChange({ ...value, unit: e.target.value as SizeUnit })} aria-label="Unit">
          <option value="cm">cm</option>
          <option value="m">m</option>
        </select>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {(value.round
          ? ([["diameter", "Diameter"], ["height", "Height"]] as const)
          : ([["width", "Width"], ["height", "Height"], ["depth", "Depth"]] as const)
        ).map(([key, label]) => (
          <div key={key}>
            <label className="label-admin" htmlFor={`size-${id}-${key}`}>{label} ({value.unit})</label>
            <input
              id={`size-${id}-${key}`}
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              className="input-admin"
              value={value[key]}
              onChange={(e) => onChange({ ...value, [key]: e.target.value })}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

type PaletteColor = { name: string; hex: string };

/**
 * "Add colour" dropdown: search the colours already used on your products by name
 * (swatch on the left), pick one from the grid, or create a new named colour.
 */
function ColorAdder({ palette, taken, onAdd }: { palette: PaletteColor[]; taken: string[]; onAdd: (c: PaletteColor) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hex, setHex] = useState("#c9a877");
  const box = useRef<HTMLDivElement>(null);
  const term = fold(q.trim());
  const used = new Set(taken.map((n) => fold(n.trim())));
  const shown = palette.filter((c) => fold(c.name).includes(term));
  const exact = palette.find((c) => fold(c.name) === term);
  const canCreate = !!term && !exact && !used.has(term);

  // Close when clicking outside
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const pick = (c: PaletteColor) => {
    onAdd(c);
    setQ("");
    setOpen(false);
  };
  const create = () => canCreate && pick({ name: q.trim(), hex });

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-stone/50 py-2.5 text-sm text-stone hover:border-ink hover:text-ink"
      >
        <Plus className="size-4" /> Add colour
      </button>
      {open && (
        <div className="mt-1.5 rounded-lg border border-sand bg-white p-3 shadow-sm">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
            <input
              autoFocus
              className="input-admin pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault(); // don't submit the form
                  const first = shown.find((c) => !used.has(fold(c.name)));
                  if (exact && !used.has(fold(exact.name))) pick(exact);
                  else if (canCreate) create();
                  else if (first) pick(first);
                } else if (e.key === "Escape") setOpen(false);
              }}
              placeholder="Search colours by name…"
              aria-label="Search colours by name"
            />
          </div>

          {shown.length > 0 ? (
            <div className="mt-3 grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3">
              {shown.map((c) => {
                const added = used.has(fold(c.name));
                return (
                  <button
                    key={c.name}
                    type="button"
                    disabled={added}
                    onClick={() => pick(c)}
                    className="flex items-center gap-2 rounded-md border border-sand/70 px-2 py-1.5 text-left text-sm hover:border-ink disabled:cursor-default disabled:opacity-40 disabled:hover:border-sand/70"
                  >
                    <span className="size-5 shrink-0 rounded-full border border-ink/10" style={{ backgroundColor: c.hex }} />
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    {added && <span className="text-[10px] text-stone">Added</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-xs text-stone">{palette.length ? `No colour called “${q.trim()}” yet.` : "No colours saved yet — create the first one below."}</p>
          )}

          <div className="mt-3 border-t border-sand/60 pt-3">
            <p className="label-admin">New colour</p>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={hex}
                onChange={(e) => setHex(e.target.value)}
                className="size-9 shrink-0 cursor-pointer rounded border border-sand bg-white p-0.5"
                aria-label="New colour swatch"
              />
              <input
                className="input-admin min-w-0 flex-1"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Name, e.g. Olive"
                aria-label="New colour name"
              />
              <button type="button" disabled={!canCreate} onClick={create} className="rounded-md bg-ink px-3 py-2 text-xs text-ivory hover:bg-accent-dark disabled:opacity-40">
                Add
              </button>
            </div>
            {exact && <p className="mt-1.5 text-xs text-stone">“{exact.name}” already exists — pick it above.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Search box for adding pieces to a set — only searches once 3+ letters are typed. */
function PieceSearch({ products, onPick }: { products: Product[]; onPick: (p: Product) => void }) {
  const [q, setQ] = useState("");
  const term = fold(q.trim());
  const searching = term.length >= MIN_SEARCH;
  const results = searching
    ? products
        .filter((p) => fold(`${p.name} ${getCategory(p.category)?.name ?? ""} ${p.material}`).includes(term))
        .slice(0, 8)
    : [];
  const pick = (p: Product) => {
    onPick(p);
    setQ("");
  };

  return (
    <div>
      <div className="relative">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
        <input
          className="input-admin pl-9"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault(); // don't submit the form
              if (results[0]) pick(results[0]);
            } else if (e.key === "Escape") setQ("");
          }}
          placeholder="Search products to add to the set…"
          aria-label="Search products to add to the set"
        />
      </div>
      {term.length > 0 && !searching && (
        <p className="mt-1.5 text-xs text-stone">Type at least {MIN_SEARCH} letters to search.</p>
      )}
      {searching && (
        <ul className="mt-1.5 divide-y divide-sand/50 overflow-hidden rounded-lg border border-sand/70 bg-white">
          {results.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => pick(p)} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-linen/50">
                <span className="relative size-9 shrink-0 overflow-hidden rounded-md bg-linen">
                  {p.images[0] && <SmartImage src={p.images[0]} alt="" fill sizes="36px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{p.name}</span>
                  <span className="block text-xs text-stone">
                    {getCategory(p.category)?.name} · {p.setOnly ? "Only sold in sets" : formatPrice(p.price)}
                  </span>
                </span>
                <Plus className="size-4 shrink-0 text-stone" />
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-2.5 text-sm text-stone">No products match “{q.trim()}”.</li>}
        </ul>
      )}
    </div>
  );
}

/** Choose which of the product's photos shows for a colour. Click again to go back to the cover. */
function ColorPhotoPicker({ images, value, onChange }: { images: string[]; value?: string; onChange: (src?: string) => void }) {
  if (images.length === 0) return <p className="text-xs text-stone">Upload photos above to pick one for this colour.</p>;
  const current = value && images.includes(value) ? value : undefined;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs text-stone">Photo</span>
      {images.map((src, i) => {
        const on = current === src;
        return (
          <button
            key={src.slice(-40) + i}
            type="button"
            onClick={() => onChange(on ? undefined : src)}
            aria-pressed={on}
            aria-label={`Use photo ${i + 1} for this colour`}
            className={`relative size-10 overflow-hidden rounded-md bg-linen transition ${on ? "ring-2 ring-ink ring-offset-1" : "opacity-50 hover:opacity-100"}`}
          >
            <SmartImage src={src} alt="" fill sizes="40px" className="object-cover" />
          </button>
        );
      })}
      {!current && <span className="ml-1 text-xs text-stone">Using the cover photo</span>}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-sm">
      {label}
      <span className="relative inline-flex items-center">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-5 w-9 rounded-full bg-sand transition peer-checked:bg-ink" />
        <span className="absolute left-0.5 size-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

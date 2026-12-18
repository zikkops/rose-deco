"use client";

import Link from "next/link";
import { useState } from "react";
import { Clock, Minus, Plus, Truck } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { PriceTag } from "./PriceTag";
import { ProductCard } from "./ProductCard";
import { StockTag } from "./StockTag";
import { OrderNowButton } from "./OrderNow";
import { InsertToggle } from "./InsertToggle";
import {
  MADE_TO_ORDER_LEAD, bundleLabel, canBuyAlone, colorImage, findSize, formatPrice, formatSize, getCategory, isBundle, isListed,
  hasPriceRange, isOnSale, lowestPrice, offersInsert, priceFor, productImage, salePercent, productSizes, ALL_SIZES, allSizesLabel, choiceLines, choicePrice, choiceRegularPrice, isAllSizes, sizeFor, type ColorVariant, type Product, type SizeOption,
} from "@/lib/catalog";
import { useInsertPrice, addToCart, setCartOpen, useActiveProducts, useProduct, useProducts, useProductsState } from "@/lib/store";
import { ProductSkeleton } from "./Skeletons";

export function ProductView({ slug }: { slug: string }) {
  const product = useProduct(slug);
  const all = useActiveProducts();
  const everything = useProducts();
  // Picked photo; until then, the photo of the selected colour
  const [active, setActive] = useState<number | null>(null);
  const [colorId, setColorId] = useState<string | null>(null);
  const [sizeId, setSizeId] = useState<string | undefined>(undefined);
  const [qty, setQty] = useState(1);
  const [insert, setInsert] = useState(false); // cushion covers: buy with the cushion inside
  const insertPrice = useInsertPrice();
  const [tab, setTab] = useState<"details" | "dimensions">("details");
  const { loaded } = useProductsState();

  if (!loaded) return <ProductSkeleton />;

  if (!product || !isListed(product)) {
    return (
      <div className="container-lux flex flex-col items-center py-32 text-center">
        <p className="eyebrow">Not available</p>
        <h1 className="mt-4 font-serif text-5xl font-light">This piece couldn&apos;t be found</h1>
        <p className="mt-4 text-taupe">It may have been removed from the collection.</p>
        <Link href="/categories" className="btn-dark mt-10">Browse categories</Link>
      </div>
    );
  }

  const category = getCategory(product.category);
  const color = product.colors.find((c) => c.id === colorId) ?? product.colors[0];
  const shown = active ?? Math.max(0, product.images.indexOf(colorImage(product, color)));
  const image = product.images[Math.min(shown, product.images.length - 1)];
  const sizes = productSizes(product);
  const allSizes = isAllSizes(product, sizeId);
  const sizeOption = allSizes ? undefined : findSize(product, sizeId);
  const choice = allSizes ? ALL_SIZES : sizeOption?.id;
  const withInsert = insert && offersInsert(product);
  // The insert is added to each cover (one per size for "Both"/"All")
  const price = choicePrice(product, choice) + (withInsert ? insertPrice * (allSizes ? sizes.length : 1) : 0);
  const size = allSizes ? "" : formatSize(sizeFor(product, sizeOption?.id));
  // Sets: the pieces in this one, or the sets this piece is part of
  // (pieces may be set-only, so look them up in the whole catalogue)
  const setPieces = (product.bundle ?? []).flatMap((b) => {
    const p = everything.find((x) => x.id === b.productId);
    return p ? [{ p, qty: b.qty, sizeId: b.sizeId }] : [];
  });
  // "Bought separately" only makes sense when every piece can be bought on its own
  const separatePrice = setPieces.every((x) => canBuyAlone(x.p, everything)) ? setPieces.reduce((s, x) => s + priceFor(x.p, x.sizeId) * x.qty, 0) : 0;
  const sets = all.filter((p) => p.bundle?.some((b) => b.productId === product.id));
  // Stock is shared between sizes, so "Both"/"All" takes one of each
  const ready = !!color && color.quantity >= qty * (allSizes ? sizes.length : 1);
  const related = all.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  return (
    <>
      <div className="container-lux pt-8 pb-16 lg:pt-10">
        <nav className="mb-8 text-xs text-stone">
          <Link href="/" className="hover:text-ink">Home</Link> /{" "}
          <Link href="/categories" className="hover:text-ink">Categories</Link> /{" "}
          {category?.parent && getCategory(category.parent) && (
            <>
              <Link href={`/categories/${category.parent}`} className="hover:text-ink">{getCategory(category.parent)!.name}</Link> /{" "}
            </>
          )}
          {category && (
            <>
              <Link href={`/categories/${category.slug}`} className="hover:text-ink">{category.name}</Link> /{" "}
            </>
          )}
          <span className="text-ink">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Gallery */}
          <div className="lg:col-span-7">
            <div className="relative aspect-square overflow-hidden bg-linen">
              <SmartImage key={image} src={image} alt={product.name} fill priority sizes="(min-width: 1024px) 58vw, 100vw" className="animate-fade-up object-cover" />
              <div className="absolute top-4 left-4">
                <StockTag ready={!!color && color.quantity > 0} />
              </div>
              {isOnSale(product) && (
                <div className="absolute inset-x-0 bottom-0 bg-danger py-3 text-center text-base font-medium tracking-[0.15em] text-ivory uppercase">
                  Sale{salePercent(product) > 0 && <> · {hasPriceRange(product) ? "up to " : ""}{salePercent(product)}% off</>}
                </div>
              )}
            </div>
            {product.images.length > 1 && (
              <div className="mt-4 flex gap-3">
                {product.images.map((src, i) => (
                  <button
                    key={src + i}
                    onClick={() => setActive(i)}
                    className={`relative aspect-square w-20 overflow-hidden bg-linen transition sm:w-24 ${
                      shown === i ? "ring-1 ring-ink ring-offset-2 ring-offset-ivory" : "opacity-70 hover:opacity-100"
                    }`}
                  >
                    <SmartImage src={src} alt="" fill sizes="96px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <p className="eyebrow">{category?.name}</p>
              <h1 className="mt-3 font-serif text-4xl leading-tight font-light lg:text-5xl">{product.name}</h1>
              <p className="mt-5 text-2xl">
                {/* On sale: the regular price struck through; a set: what the pieces cost separately */}
                <PriceTag now={price} was={Math.max(choiceRegularPrice(product, choice), separatePrice)} />
              </p>
              {size && <p className="mt-2 text-sm text-stone">{size}</p>}

              <p className="mt-6 text-lg leading-relaxed text-taupe">{product.description}</p>

              {isBundle(product) && setPieces.length > 0 && (
                <div className="mt-6 border border-sand p-4">
                  <p className="text-xs tracking-[0.2em] uppercase">{bundleLabel(product)} — includes</p>
                  <p className="mt-1 text-sm text-stone">Buy the whole set below, or any piece on its own — in the size, colour and quantity you want.</p>
                  <ul className="mt-3 divide-y divide-sand">
                    {setPieces.map(({ p, qty, sizeId }) => (
                      <SetPiece key={p.id + (sizeId ?? "")} piece={p} qty={qty} sizeId={sizeId} set={product} all={everything} />
                    ))}
                  </ul>
                </div>
              )}

              {sizes.length > 0 && (
                <div className="mt-8">
                  <p className="text-xs tracking-[0.2em] uppercase">
                    Size —{" "}
                    <span className="tracking-normal text-taupe normal-case">
                      {allSizes ? `${allSizesLabel(sizes.length)} (${sizes.map((o) => o.label).join(" + ")})` : sizeOption?.label}
                    </span>
                  </p>
                  <SizePicker sizes={sizes} value={choice} onChange={setSizeId} />
                </div>
              )}

              {color && (
                <div className="mt-8">
                  <p className="text-xs tracking-[0.2em] uppercase">
                    Colour — <span className="tracking-normal text-taupe normal-case">{color.name}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {product.colors.map((c) => (
                      <button
                        key={c.id}
                        title={`${c.name} — ${c.quantity > 0 ? "ready now" : "out of stock"}`}
                        aria-label={c.name}
                        onClick={() => {
                          setColorId(c.id);
                          setActive(null); // show this colour's photo
                          setQty(1);
                        }}
                        className={`relative size-9 rounded-full border border-ink/10 transition ${
                          color.id === c.id ? "ring-1 ring-ink ring-offset-2 ring-offset-ivory" : "hover:scale-105"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {c.quantity === 0 && (
                          <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-ivory bg-warning" />
                        )}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-stone">
                    {color.quantity > 0
                      ? `${color.quantity} ready now in ${color.name}`
                      : `${color.name} is currently out of stock`}
                  </p>
                </div>
              )}

              {/* Cushion covers: add the cushion inside */}
              {offersInsert(product) && (
                <InsertToggle on={insert} price={insertPrice} onChange={setInsert} />
              )}

              {/* Made-to-order warning */}
              {color && !ready && (
                <div className="mt-6 flex gap-3 border border-warning/40 bg-warning/10 p-4 text-sm">
                  <Clock className="mt-0.5 size-4 shrink-0 text-warning" />
                  <p className="leading-relaxed">
                    {color.quantity === 0 ? (
                      <><strong className="font-medium">Out of stock — you can still order it.</strong> This piece needs {MADE_TO_ORDER_LEAD} to be ready for shipment.</>
                    ) : (
                      <><strong className="font-medium">Only {color.quantity} ready now.</strong> The rest of your order needs {MADE_TO_ORDER_LEAD} to be ready for shipment.</>
                    )}
                  </p>
                </div>
              )}

              {/* The main button: order this piece in one step */}
              <OrderNowButton
                product={product}
                choice={{ colorId: color?.id, sizeId: choice, qty, insert }}
                className="btn-dark mt-6 w-full py-5 text-base"
              />

              <div className="mt-3 flex gap-3">
                <div className="flex items-center border border-sand">
                  <button className="px-3 py-3.5" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">
                    <Minus className="size-4" />
                  </button>
                  <span className="w-8 text-center text-base">{qty}</span>
                  <button className="px-3 py-3.5" onClick={() => setQty(qty + 1)} aria-label="Increase quantity">
                    <Plus className="size-4" />
                  </button>
                </div>
                <button
                  className="btn-outline flex-1 px-4 whitespace-nowrap"
                  disabled={!color}
                  onClick={() => {
                    if (!color) return;
                    for (const l of choiceLines(product, color.id, qty, choice, insert)) addToCart(l.productId, l.colorId, l.qty, l.sizeId, l.insert);
                    setCartOpen(true);
                  }}
                >
                  Add to bag
                </button>
              </div>

              {sets.length > 0 && (
                <div className="mt-6 space-y-2">
                  {sets.map((s) => (
                    <Link key={s.id} href={`/product/${s.slug}`} className="flex items-center gap-3 border border-sand p-3 text-sm transition hover:border-ink">
                      <span className="relative size-12 shrink-0 overflow-hidden bg-linen">
                        <SmartImage src={s.images[0]} alt="" fill sizes="48px" className="object-cover" />
                      </span>
                      <span className="flex-1">
                        <span className="block text-xs tracking-[0.2em] text-stone uppercase">Also sold as a {bundleLabel(s).toLowerCase()}</span>
                        {s.name}
                      </span>
                      <PriceTag now={lowestPrice(s)} was={s.price} />
                    </Link>
                  ))}
                </div>
              )}

              <div className="mt-8 flex items-center gap-3 border-y border-sand py-4 text-xs text-taupe">
                <Truck className="size-5 text-accent" strokeWidth={1.2} />
                Designed &amp; produced in Lebanon · Cash on delivery
              </div>

              <div className="mt-6">
                <div className="flex gap-6 border-b border-sand text-xs tracking-[0.2em] uppercase">
                  {(["details", "dimensions"] as const).map((t) => (
                    <button key={t} onClick={() => setTab(t)} className={`-mb-px pb-3 ${tab === t ? "border-b border-ink" : "text-stone"}`}>
                      {t}
                    </button>
                  ))}
                </div>
                <div className="py-5 text-sm leading-relaxed text-taupe">
                  {tab === "details" ? (
                    <ul className="space-y-2">
                      {product.details.map((d) => (
                        <li key={d} className="flex gap-3"><span>—</span>{d}</li>
                      ))}
                      {product.material && <li className="flex gap-3"><span>—</span>Material: {product.material}</li>}
                    </ul>
                  ) : (
                    <div className="space-y-1">
                      {sizes.length > 0
                        ? sizes.map((o) => (
                            <p key={o.id} className={allSizes || o.id === sizeOption?.id ? "text-ink" : ""}>
                              {o.label}{formatSize(o.size) && <> — {formatSize(o.size)}</>} · <PriceTag now={priceFor(product, o.id)} was={o.price} />
                            </p>
                          ))
                        : size && <p className="text-ink">{size}</p>}
                      {product.dimensions && <p>{product.dimensions}</p>}
                      {!size && !product.dimensions && <p>Contact us for dimensions.</p>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-lux border-t border-sand py-20">
          <h2 className="font-serif text-4xl font-light">More {category?.name.toLowerCase()}</h2>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4 lg:gap-x-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function SizePicker({ sizes, value, onChange, small }: { sizes: SizeOption[]; value?: string; onChange: (id: string) => void; small?: boolean }) {
  return (
    <div className={`flex flex-wrap gap-2 ${small ? "mt-2" : "mt-3"}`}>
      {sizes.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          title={formatSize(o.size) || undefined}
          className={`border transition ${small ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"} ${
            o.id === value ? "border-ink bg-ink text-ivory" : "border-sand hover:border-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
      {/* One of every size at once */}
      {sizes.length > 1 && (
        <button
          type="button"
          onClick={() => onChange(ALL_SIZES)}
          title={sizes.map((o) => o.label).join(" + ")}
          className={`border transition ${small ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"} ${
            value === ALL_SIZES ? "border-ink bg-ink text-ivory" : "border-sand hover:border-ink"
          }`}
        >
          {allSizesLabel(sizes.length)}
        </button>
      )}
    </div>
  );
}

const firstAvailable = (colors: ColorVariant[]) => colors.find((c) => c.quantity > 0) ?? colors[0];

/** A piece inside a set — customers can open it and buy it on its own, in any colour, size and quantity. */
function SetPiece({ piece, qty, sizeId, set, all }: { piece: Product; qty: number; sizeId?: string; set: Product; all: Product[] }) {
  const [open, setOpen] = useState(false);
  const [colorId, setColorId] = useState<string | null>(null);
  const [pickedSize, setPickedSize] = useState(sizeId);
  const [count, setCount] = useState(1);
  const sizes = productSizes(piece);
  const color = piece.colors.find((c) => c.id === colorId) ?? firstAvailable(piece.colors);
  const pieceAll = isAllSizes(piece, pickedSize);
  const option = pieceAll ? undefined : findSize(piece, pickedSize);
  const pieceChoice = pieceAll ? ALL_SIZES : option?.id;
  const setSize = sizes.find((o) => o.id === sizeId);
  const measure = pieceAll ? "" : formatSize(sizeFor(piece, option?.id));
  const buyable = canBuyAlone(piece, all) && !!color;
  const ready = !!color && color.quantity >= count * (pieceAll ? sizes.length : 1);
  // Pieces without photos of their own show the set's photo
  const photo = productImage(piece, color, all, set);

  return (
    <li className="py-2.5">
      <div className="flex items-center gap-3 text-sm">
        <span className="relative size-12 shrink-0 overflow-hidden bg-linen">
          {photo && <SmartImage src={photo} alt="" fill sizes="48px" className="object-cover" />}
        </span>
        <span className="flex-1">
          {qty} × {isListed(piece) ? <Link href={`/product/${piece.slug}`} className="hover:underline">{piece.name}</Link> : piece.name}
          {setSize && <span className="text-stone"> · {setSize.label}</span>}
        </span>
        {buyable && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className={`border px-3 py-2 text-xs tracking-[0.1em] whitespace-nowrap uppercase transition ${open ? "border-ink" : "border-sand hover:border-ink"}`}
          >
            {open ? "Close" : `Buy single · ${formatPrice(priceFor(piece, sizeId))}`}
          </button>
        )}
      </div>

      {open && buyable && (
        <div className="mt-3 space-y-4 bg-linen/40 p-4">
          {photo && piece.images.length === 0 && (
            <div className="relative aspect-[4/3] overflow-hidden bg-linen">
              <SmartImage src={photo} alt={piece.name} fill sizes="(min-width: 1024px) 30vw, 90vw" className="object-cover" />
            </div>
          )}
          {piece.colors.length > 1 && (
            <div>
              <p className="text-xs tracking-[0.2em] uppercase">
                Colour — <span className="tracking-normal text-taupe normal-case">{color.name}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {piece.colors.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    title={`${c.name} — ${c.quantity > 0 ? "ready now" : "out of stock"}`}
                    aria-label={c.name}
                    onClick={() => setColorId(c.id)}
                    className={`relative size-8 rounded-full border border-ink/10 transition ${
                      color.id === c.id ? "ring-1 ring-ink ring-offset-2 ring-offset-ivory" : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {c.quantity === 0 && <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-ivory bg-warning" />}
                  </button>
                ))}
              </div>
            </div>
          )}
          {sizes.length > 1 && (
            <div>
              <p className="text-xs tracking-[0.2em] uppercase">
                Size —{" "}
                <span className="tracking-normal text-taupe normal-case">
                  {pieceAll ? `${allSizesLabel(sizes.length)} (${sizes.map((o) => o.label).join(" + ")})` : option?.label} ·{" "}
                  {formatPrice(choicePrice(piece, pieceChoice))}
                </span>
              </p>
              <SizePicker sizes={sizes} value={pieceChoice} onChange={setPickedSize} small />
            </div>
          )}
          {measure && <p className="text-sm text-stone">{measure}</p>}
          <div>
            <p className="text-xs tracking-[0.2em] uppercase">How many</p>
            <div className="mt-2 flex w-fit items-center border border-sand bg-ivory">
              <button type="button" className="px-3 py-2.5" onClick={() => setCount(Math.max(1, count - 1))} aria-label="One less">
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center text-base">{count}</span>
              <button type="button" className="px-3 py-2.5" onClick={() => setCount(count + 1)} aria-label="One more">
                <Plus className="size-4" />
              </button>
            </div>
          </div>
          <p className={`text-sm ${ready ? "text-success" : "text-warning"}`}>
            {ready ? `Ready now in ${color.name}` : `Not enough in stock in ${color.name} — ships in ${MADE_TO_ORDER_LEAD}`}
          </p>
          <OrderNowButton
            product={piece}
            choice={{ colorId: color.id, sizeId: pieceChoice, qty: count }}
            className="btn-dark w-full py-4 text-base"
          />
          <button
            type="button"
            className="btn-outline w-full px-4"
            onClick={() => {
              for (const l of choiceLines(piece, color.id, count, pieceChoice)) addToCart(l.productId, l.colorId, l.qty, l.sizeId);
              setCartOpen(true);
            }}
          >
            Add to bag — {formatPrice(choicePrice(piece, pieceChoice) * count)}
          </button>
        </div>
      )}
    </li>
  );
}

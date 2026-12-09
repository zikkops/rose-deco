"use client";

import Link from "next/link";
import { useState } from "react";
import { SmartImage } from "@/components/SmartImage";
import { StockTag } from "./StockTag";
import { PriceTag } from "./PriceTag";
import { OrderNowButton } from "./OrderNow";
import { bundleLabel, colorImage, getCategory, hasPriceRange, isBundle, isNewProduct, isOnSale, isReadyNow, lowestPrice, salePercent, type Product } from "@/lib/catalog";

export function ProductCard({ product }: { product: Product }) {
  // Hovering a colour swatch shows that colour's photo
  const [hoverImage, setHoverImage] = useState<string | null>(null);
  const [first, second] = product.images;
  const cover = hoverImage ?? first;
  const ready = isReadyNow(product);
  return (
    <div className="flex flex-col">
      <Link href={`/product/${product.slug}`} className="group block flex-1">
        <div className="relative aspect-square overflow-hidden bg-linen">
          <SmartImage
            src={cover}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={`object-cover transition-all duration-700 group-hover:scale-105 ${second && !hoverImage ? "group-hover:opacity-0" : ""}`}
          />
          {second && !hoverImage && (
            <SmartImage
              src={second}
              alt=""
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
            />
          )}
          <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
            <StockTag ready={ready} />
            {isBundle(product) && (
              <span className="bg-ink px-2.5 py-1 text-[10px] tracking-[0.18em] text-ivory uppercase">{bundleLabel(product)}</span>
            )}
            {isNewProduct(product) && (
              <span className="bg-ivory px-2.5 py-1 text-[10px] tracking-[0.18em] uppercase">New</span>
            )}
          </div>
          {/* Sale banner across the bottom of the photo */}
          {isOnSale(product) && (
            <div className="absolute inset-x-0 bottom-0 bg-danger py-2 text-center text-sm font-medium tracking-[0.15em] text-ivory uppercase">
              Sale{salePercent(product) > 0 && <> · {hasPriceRange(product) ? "up to " : ""}{salePercent(product)}% off</>}
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-col gap-1 sm:mt-4 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div>
            <h3 className="font-serif text-lg leading-tight sm:text-xl">{product.name}</h3>
            <p className="mt-1 text-xs text-stone">{getCategory(product.category)?.name}</p>
          </div>
          <p className="text-base whitespace-nowrap">
            <PriceTag now={lowestPrice(product)} was={product.price} from={hasPriceRange(product)} />
          </p>
        </div>
        {product.colors.length > 0 && (
          <div className="mt-2 flex gap-1.5" onMouseLeave={() => setHoverImage(null)}>
            {product.colors.map((c) => (
              <span
                key={c.id}
                title={`${c.name} — ${c.quantity > 0 ? "ready now" : "out of stock"}`}
                onMouseEnter={() => c.image && setHoverImage(colorImage(product, c) ?? null)}
                className={`size-3 rounded-full border border-ink/10 ${c.quantity > 0 ? "" : "opacity-40"}`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        )}
      </Link>
      {/* One button straight to ordering — no bag or checkout pages */}
      <OrderNowButton product={product} className="btn-dark mt-3 w-full px-3 py-4 text-sm" />
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { inCategory, type Category } from "@/lib/catalog";
import { useActiveProducts, useProductsState } from "@/lib/store";
import { CategoryDescription } from "./CategoryDescription";
import { CategoryImage } from "./CategoryImage";
import { ProductCard } from "./ProductCard";

type Props = {
  /** The category whose photo, name and description are shown */
  category: Category;
  /** Show pieces from these categories instead (e.g. side + coffee tables) */
  include?: string[];
  /** Heading instead of the category name, and where it links */
  title?: string;
  href?: string;
  /** Extra text under the heading instead of the category description */
  text?: string;
  /** Quick links under the photo (e.g. subcategories) */
  links?: { href: string; label: string }[];
  /** How many pieces show at once on wide screens */
  perView?: 2 | 3;
  /** Which side the photo is on (wide screens) */
  imageSide?: "left" | "right";
  /** A bigger photo, half the width (home page) */
  big?: boolean;
};

/** One category: its photo on one side, a carousel of its pieces on the other. */
export function CategoryShowcase({ category, include, title, href, text, links, perView = 3, imageSide = "left", big }: Props) {
  const all = useActiveProducts();
  const { loaded } = useProductsState();
  const slugs = include ?? [category.slug];
  const products = all.filter((p) => slugs.some((slug) => inCategory(slug, p.category)));
  const name = title ?? category.name;
  const link = href ?? `/categories/${category.slug}`;
  const itemWidth =
    perView === 2 ? "w-[70%] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-1.5rem)/2)]" : "w-[70%] sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/3)]";
  const track = useRef<HTMLDivElement>(null);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  return (
    <section className={`grid gap-6 py-10 lg:grid-cols-12 lg:gap-10 lg:py-14 ${big ? "" : "border-t border-sand"}`}>
      {/* The category */}
      <div className={`${big ? "lg:col-span-6" : "lg:col-span-4"} ${imageSide === "right" ? "lg:order-2" : ""}`}>
        <Link href={link} className="group block">
          <div className={`relative aspect-[4/3] overflow-hidden bg-linen ${big ? "lg:aspect-[5/6]" : "lg:aspect-[4/5]"}`}>
            <CategoryImage
              category={category}
              alt={name}
              fill
              sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 33vw, 100vw"}
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </div>
          <h2 className={`mt-4 flex items-center justify-between gap-3 font-serif font-light ${big ? "text-4xl lg:text-5xl" : "text-3xl lg:text-4xl"}`}>
            {name}
            <ArrowRight className="size-6 shrink-0 transition-transform group-hover:translate-x-1" strokeWidth={1.2} />
          </h2>
          {text ? (
            <p className="mt-2 text-base leading-relaxed text-taupe">{text}</p>
          ) : (
            <CategoryDescription category={category} className="mt-2 line-clamp-3 text-base leading-relaxed text-taupe" />
          )}
        </Link>
        {links && links.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="border border-sand px-4 py-2 text-sm text-taupe hover:border-ink hover:text-ink">
                {l.label}
              </Link>
            ))}
          </div>
        )}
        <Link href={link} className="btn-outline mt-5 w-full">See all {name.toLowerCase()}</Link>
      </div>

      {/* Its pieces */}
      <div className={`min-w-0 ${big ? "lg:col-span-6 lg:self-center" : "lg:col-span-8"}`}>
        {!loaded ? (
          <div className={`grid grid-cols-2 gap-4 ${perView === 3 ? "sm:grid-cols-3" : ""}`}>
            {Array.from({ length: perView }, (_, i) => (
              <div key={i} className={`aspect-square animate-pulse bg-linen ${i === 2 ? "hidden sm:block" : ""}`} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex h-full min-h-48 items-center justify-center bg-linen/60 p-8 text-center text-base text-taupe">
            New pieces are coming soon.
          </div>
        ) : (
          <div className="relative">
            <div
              ref={track}
              className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth lg:gap-6"
            >
              {products.map((p) => (
                <div key={p.id} className={`shrink-0 snap-start ${itemWidth}`}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
            {products.length > perView && (
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => scroll(-1)}
                  aria-label={`Previous ${category.name}`}
                  className="flex size-12 items-center justify-center border border-sand transition hover:border-ink"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scroll(1)}
                  aria-label={`More ${category.name}`}
                  className="flex size-12 items-center justify-center border border-sand transition hover:border-ink"
                >
                  <ChevronRight className="size-5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

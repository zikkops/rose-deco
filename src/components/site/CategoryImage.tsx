"use client";

import type { ImageProps } from "next/image";
import { SmartImage } from "@/components/SmartImage";
import { categoryImage, type Category } from "@/lib/catalog";
import { useCategoryImages } from "@/lib/store";

/** A category's photo — the admin's upload if there is one (Admin → Categories), else the built-in one. */
export function CategoryImage({ category, ...rest }: Omit<ImageProps, "src"> & { category: Category }) {
  const { images, loaded } = useCategoryImages();
  // Until the admin's choice has loaded, show the empty frame rather than flashing the built-in photo
  if (!loaded) return <div className="absolute inset-0 bg-linen" aria-hidden />;
  const src = categoryImage(category, images);
  // No photo yet (Admin → Categories): a plain tile with the name
  if (!src)
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-linen p-4 text-center font-serif text-2xl text-taupe" aria-hidden>
        {category.name}
      </div>
    );
  return <SmartImage src={src} {...rest} />;
}

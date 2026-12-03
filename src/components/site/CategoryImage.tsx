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
  return <SmartImage src={categoryImage(category, images)} {...rest} />;
}

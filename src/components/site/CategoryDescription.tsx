"use client";

import type { Category } from "@/lib/catalog";
import { useCategoryImages } from "@/lib/store";

/** A category's description — the admin's text if there is one (Admin → Categories), else the built-in one. */
export function CategoryDescription({ category, className }: { category: Category; className?: string }) {
  const { descriptions, loaded } = useCategoryImages();
  return <p className={`${className ?? ""} transition-opacity ${loaded ? "" : "opacity-0"}`}>{descriptions[category.slug] || category.description}</p>;
}

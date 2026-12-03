"use client";

import { useRef, useState } from "react";
import { ExternalLink, ImageUp, Loader2, RotateCcw } from "lucide-react";
import { PageHeader } from "./AdminShell";
import { SmartImage } from "@/components/SmartImage";
import { categoryImage, subcategoriesOf, topCategories, type Category } from "@/lib/catalog";
import { imageUploadReady, uploadProductImage } from "@/lib/image";
import { setCategoryImage, useCategoryImages } from "@/lib/store";

export function CategoriesAdmin() {
  const { images, loaded } = useCategoryImages();
  const groups = topCategories.map((c) => ({ main: c, subs: subcategoriesOf(c.slug) }));

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Change the photo shown for each category in the menu, on the Categories page and at the top of each category page."
      />
      {!imageUploadReady() && (
        <p className="mb-4 rounded-md border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm text-warning">
          Image hosting isn&apos;t connected, so photos can&apos;t be uploaded yet.
        </p>
      )}
      <div className="space-y-6">
        {groups.map(({ main, subs }) => (
          <section key={main.slug}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <CategoryCard category={main} images={images} loaded={loaded} />
              {subs.map((s) => (
                <CategoryCard key={s.slug} category={s} images={images} loaded={loaded} parent={main.name} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

function CategoryCard({
  category, images, loaded, parent,
}: { category: Category; images: Record<string, string>; loaded: boolean; parent?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const custom = !!images[category.slug];

  const onFile = async (file?: File) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    setError("");
    setProgress(0);
    try {
      const url = await uploadProductImage(file, setProgress);
      await setCategoryImage(category.slug, url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress(null);
    }
  };

  const reset = async () => {
    setError("");
    try {
      await setCategoryImage(category.slug, null);
    } catch {
      setError("Could not save — check your connection and that you are logged in as an admin.");
    }
  };

  return (
    <div className="card-admin overflow-hidden">
      <div className="relative aspect-square bg-linen">
        {loaded && (
          <SmartImage src={categoryImage(category, images)} alt={category.name} fill sizes="(min-width: 1280px) 20vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
        )}
        {progress !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink/50 text-sm text-ivory">
            <Loader2 className="size-5 animate-spin" />
            Uploading… {Math.round(progress * 100)}%
          </div>
        )}
        <span className="absolute top-2 left-2 rounded bg-white/90 px-2 py-0.5 text-[11px] text-taupe">
          {custom ? "Your photo" : "Default photo"}
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            {parent && <p className="text-[11px] text-stone">{parent} ›</p>}
            <p className="font-medium">{category.name}</p>
          </div>
          <a href={`/categories/${category.slug}`} target="_blank" rel="noreferrer" className="p-1 text-stone hover:text-ink" aria-label={`View ${category.name} on site`}>
            <ExternalLink className="size-3.5" />
          </a>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={progress !== null || !imageUploadReady()}
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs text-ivory hover:bg-accent-dark disabled:opacity-50"
          >
            <ImageUp className="size-3.5" /> Change photo
          </button>
          {custom && (
            <button
              type="button"
              disabled={progress !== null}
              onClick={reset}
              className="flex items-center gap-1.5 rounded-md border border-sand px-3 py-1.5 text-xs hover:border-ink disabled:opacity-50"
            >
              <RotateCcw className="size-3.5" /> Use default
            </button>
          )}
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </div>
  );
}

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
  // Main categories first, then one group per category that has subcategories
  const groups = [
    { title: "Main categories", items: topCategories },
    ...topCategories
      .filter((c) => subcategoriesOf(c.slug).length)
      .map((c) => ({ title: `${c.name} subcategories`, items: subcategoriesOf(c.slug) })),
  ];

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="The photo shown for each category in the menu, on the Categories page and at the top of its page."
      />
      {!imageUploadReady() && (
        <p className="mb-4 rounded-md border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm text-warning">
          Image hosting isn&apos;t connected, so photos can&apos;t be uploaded yet.
        </p>
      )}
      <div className="space-y-8">
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="mb-3 text-xs font-medium tracking-[0.15em] text-stone uppercase">{g.title}</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {g.items.map((c) => (
                <CategoryCard key={c.slug} category={c} images={images} loaded={loaded} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

function CategoryCard({ category, images, loaded }: { category: Category; images: Record<string, string>; loaded: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const custom = !!images[category.slug];
  const busy = progress !== null;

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
    <div className="card-admin flex flex-col overflow-hidden">
      <button
        type="button"
        disabled={busy || !imageUploadReady()}
        onClick={() => fileRef.current?.click()}
        className="group relative aspect-[4/3] bg-linen"
        aria-label={`Change the ${category.name} photo`}
      >
        {loaded && (
          <SmartImage
            src={categoryImage(category, images)}
            alt=""
            fill
            sizes="(min-width: 1536px) 18vw, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 50vw"
            className="object-cover"
          />
        )}
        <span
          className={`absolute inset-0 flex items-center justify-center gap-2 bg-ink/55 text-sm text-ivory transition-opacity ${
            busy ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          }`}
        >
          {busy ? (
            <><Loader2 className="size-4 animate-spin" /> {Math.round((progress ?? 0) * 100)}%</>
          ) : (
            <><ImageUp className="size-4" /> Change photo</>
          )}
        </span>
        {custom && !busy && (
          <span className="absolute top-2 left-2 rounded-full bg-ink px-2 py-0.5 text-[10px] text-ivory">Custom</span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-3 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-medium">{category.name}</p>
          <a
            href={`/categories/${category.slug}`}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 p-1 text-stone hover:text-ink"
            aria-label={`View ${category.name} on the website`}
          >
            <ExternalLink className="size-3.5" />
          </a>
        </div>
        <div className="mt-auto flex gap-2">
          <button
            type="button"
            disabled={busy || !imageUploadReady()}
            onClick={() => fileRef.current?.click()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-sand px-3 py-1.5 text-xs hover:border-ink disabled:opacity-50"
          >
            <ImageUp className="size-3.5" /> Change
          </button>
          {custom && (
            <button
              type="button"
              disabled={busy}
              onClick={reset}
              title="Go back to the default photo"
              className="flex items-center gap-1.5 rounded-md border border-sand px-3 py-1.5 text-xs text-taupe hover:border-ink hover:text-ink disabled:opacity-50"
            >
              <RotateCcw className="size-3.5" /> Default
            </button>
          )}
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}

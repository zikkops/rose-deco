"use client";

import { useRef, useState } from "react";
import { Check, ExternalLink, ImageUp, Loader2, RotateCcw } from "lucide-react";
import { PageHeader } from "./AdminShell";
import { SmartImage } from "@/components/SmartImage";
import { DEFAULT_DELIVERY, DEFAULT_INSERT_PRICE, deliveryFees as feesFrom, categoryImage, subcategoriesOf, topCategories, type Category } from "@/lib/catalog";
import { imageUploadReady, uploadProductImage } from "@/lib/image";
import { setDeliveryFee, setCategoryDescription, setCategoryImage, setInsertPrice, useCategoryImages } from "@/lib/store";

export function CategoriesAdmin() {
  const { images, descriptions, deliveryFees, loaded } = useCategoryImages();
  const subs = topCategories.flatMap((c) => subcategoriesOf(c.slug).map((sub) => ({ sub, parent: c })));

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Delivery fees, and the photo and description of each category. Subcategories use their main category's photo."
      />
      {loaded && <DeliveryFees saved={deliveryFees} />}
      {!imageUploadReady() && (
        <p className="mb-4 rounded-md border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm text-warning">
          Image hosting isn&apos;t connected, so photos can&apos;t be uploaded yet.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {topCategories.map((c) => (
          <CategoryCard key={c.slug} category={c} images={images} descriptions={descriptions} loaded={loaded} />
        ))}
      </div>
      {subs.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-medium">Subcategories</h2>
          <p className="mt-1 text-xs text-stone">Only the description can be changed — they show their main category&apos;s photo.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-4">
            {subs.map(({ sub, parent }) => (
              <div key={sub.slug} className="card-admin flex flex-col gap-3 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">
                    {sub.name} <span className="font-normal text-stone">· {parent.name}</span>
                  </p>
                  <ViewLink category={sub} />
                </div>
                {loaded && <DescriptionField key={descriptions[sub.slug] ?? ""} category={sub} saved={descriptions[sub.slug]} />}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function ViewLink({ category }: { category: Category }) {
  return (
    <a
      href={`/categories/${category.slug}`}
      target="_blank"
      rel="noreferrer"
      className="shrink-0 p-1 text-stone hover:text-ink"
      aria-label={`View ${category.name} on the website`}
    >
      <ExternalLink className="size-3.5" />
    </a>
  );
}

/** The category's description: edit it and press Save; "Default" goes back to the built-in text. */
function DescriptionField({ category, saved }: { category: Category; saved?: string }) {
  const current = saved || category.description;
  const [text, setText] = useState(current);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const changed = text.trim() !== current;

  const save = async (value: string) => {
    setState("saving");
    try {
      await setCategoryDescription(category.slug, value === category.description ? "" : value);
      setState("saved");
    } catch {
      setState("error");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-[11px] text-stone" htmlFor={`desc-${category.slug}`}>Description</label>
      <textarea
        id={`desc-${category.slug}`}
        value={text}
        rows={3}
        onChange={(e) => {
          setText(e.target.value);
          setState("idle");
        }}
        className="input-admin resize-y text-xs leading-relaxed"
      />
      <div className="flex items-center gap-2">
        {changed && (
          <button
            type="button"
            disabled={state === "saving" || !text.trim()}
            onClick={() => save(text.trim())}
            className="flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs text-ivory hover:bg-accent-dark disabled:opacity-50"
          >
            {state === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Save
          </button>
        )}
        {changed && (
          <button type="button" onClick={() => setText(current)} className="text-xs text-stone hover:text-ink">
            Cancel
          </button>
        )}
        {!changed && saved && (
          <button
            type="button"
            disabled={state === "saving"}
            onClick={() => save("")}
            title="Go back to the original description"
            className="flex items-center gap-1.5 text-xs text-stone hover:text-ink disabled:opacity-50"
          >
            <RotateCcw className="size-3" /> Default
          </button>
        )}
        {!changed && state === "saved" && <span className="text-xs text-success">Saved</span>}
      </div>
      {state === "error" && <p className="text-xs text-danger">Could not save — check your connection and that you are logged in as an admin.</p>}
    </div>
  );
}

/** The two delivery fees: one per order, the furniture one if the order has at least one furniture piece. */
function DeliveryFees({ saved }: { saved: Record<string, number> }) {
  const fees = feesFrom(saved);
  return (
    <section className="card-admin mb-6 p-4">
      <h2 className="text-sm font-medium">Delivery fees</h2>
      <p className="mt-1 text-xs text-stone">
        Charged once per order and always shown at checkout. The biggest piece decides: a coffee table or chair → the top fee; otherwise a side table → the middle fee; otherwise the standard fee.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <MoneyField
          key={`s-${fees.standard}`}
          id="delivery-standard"
          label="Standard delivery"
          hint={`Everything else (default ${DEFAULT_DELIVERY.standard}$).`}
          value={fees.standard}
          custom={saved.standard !== undefined}
          onSave={(v) => setDeliveryFee("standard", v)}
        />
        <MoneyField
          key={`t-${fees.sideTables}`}
          id="delivery-side-tables"
          label="With a side table"
          hint={`Orders with a side table (default ${DEFAULT_DELIVERY.sideTables}$).`}
          value={fees.sideTables}
          custom={saved.sideTables !== undefined}
          onSave={(v) => setDeliveryFee("sideTables", v)}
        />
        <MoneyField
          key={`l-${fees.large}`}
          id="delivery-large"
          label="With a coffee table or chair"
          hint={`Orders with a coffee table or armchair (default ${DEFAULT_DELIVERY.large}$).`}
          value={fees.large}
          custom={saved.large !== undefined}
          onSave={(v) => setDeliveryFee("large", v)}
        />
      </div>
    </section>
  );
}

/** A $ amount with Save; "Default" goes back to the built-in value. */
function MoneyField({
  id, label, hint, value, custom, onSave,
}: { id: string; label: string; hint: string; value: number; custom: boolean; onSave: (v: number | null) => Promise<void> }) {
  const [text, setText] = useState(String(value));
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const num = Number(text);
  const valid = text.trim() !== "" && Number.isFinite(num) && num >= 0;
  const changed = valid && num !== value;

  const save = async (v: number | null) => {
    setState("saving");
    try {
      await onSave(v);
      setState("idle");
    } catch {
      setState("error");
    }
  };

  return (
    <div>
      <label htmlFor={id} className="text-[11px] text-stone">{label}</label>
      <div className="mt-1 flex items-center gap-2">
        <div className="relative w-24">
          <span className="absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-stone">$</span>
          <input
            id={id}
            type="number"
            min={0}
            step="0.5"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input-admin pl-6 text-sm"
          />
        </div>
        {changed && (
          <button
            type="button"
            disabled={state === "saving"}
            onClick={() => save(num)}
            className="flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs text-ivory hover:bg-accent-dark disabled:opacity-50"
          >
            {state === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Save
          </button>
        )}
        {!changed && custom && (
          <button type="button" onClick={() => save(null)} title="Go back to the original amount" className="flex items-center gap-1 text-xs text-stone hover:text-ink">
            <RotateCcw className="size-3" /> Default
          </button>
        )}
      </div>
      <p className="mt-1 text-[11px] leading-snug text-stone">{hint}</p>
      {state === "error" && <p className="text-xs text-danger">Could not save — check your connection and that you are logged in as an admin.</p>}
    </div>
  );
}

function CategoryCard({
  category, images, descriptions, loaded,
}: { category: Category; images: Record<string, string>; descriptions: Record<string, string>; loaded: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { insertPrice } = useCategoryImages();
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
        {loaded && !categoryImage(category, images) && (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-stone">No photo yet — click to add one</span>
        )}
        {loaded && categoryImage(category, images) && (
          <SmartImage
            src={categoryImage(category, images)!}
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
          <ViewLink category={category} />
        </div>
        <div className="flex gap-2">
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
        {loaded && (
          <div className="mt-auto space-y-3 border-t border-sand pt-3">
            <DescriptionField key={descriptions[category.slug] ?? ""} category={category} saved={descriptions[category.slug]} />
            {category.slug === "cushions" && (
              <MoneyField
                key={`i-${insertPrice ?? DEFAULT_INSERT_PRICE}`}
                id="insert-price"
                label="Cushion insert price"
                hint="Added to a cushion cover when the customer ticks “Add the cushion insert”."
                value={insertPrice ?? DEFAULT_INSERT_PRICE}
                custom={insertPrice !== undefined}
                onSave={setInsertPrice}
              />
            )}
          </div>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}

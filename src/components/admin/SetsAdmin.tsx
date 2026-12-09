"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Layers, Pencil, Plus, Search } from "lucide-react";
import { PageHeader } from "./AdminShell";
import { StockPill } from "./StatusBadge";
import { SmartImage } from "@/components/SmartImage";
import { PriceTag } from "@/components/site/PriceTag";
import { bundleLabel, lowestPrice, getCategory, isBundle, isReadyNow, productSizes } from "@/lib/catalog";
import { setProductActive, setProductFeatured, useProductsState } from "@/lib/store";
import { SignatureStar } from "./ProductsAdmin";

/** Sets (bundles) — made from products that already exist. */
export function SetsAdmin() {
  const { items: products, loaded } = useProductsState();
  const [q, setQ] = useState("");
  const sets = useMemo(() => products.filter(isBundle), [products]);
  const singles = products.filter((p) => !isBundle(p));
  const rows = sets.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
  const pieceName = (id: string, sizeId?: string) => {
    const p = singles.find((x) => x.id === id);
    const size = p && productSizes(p).find((o) => o.id === sizeId);
    return p ? (size ? `${p.name} (${size.label})` : p.name) : "Deleted product";
  };

  return (
    <>
      <PageHeader
        title="Sets / Bundles"
        subtitle={`${sets.length} ${sets.length === 1 ? "set" : "sets"} · made from your products`}
        actions={
          <Link href="/admin/sets/edit" className="flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm text-ivory hover:bg-accent-dark">
            <Plus className="size-4" /> New set
          </Link>
        }
      />

      {loaded && sets.length === 0 ? (
        <div className="card-admin flex flex-col items-center p-10 text-center">
          <Layers className="size-8 text-stone" strokeWidth={1.25} />
          <p className="mt-3 font-serif text-2xl">No sets yet</p>
          <p className="mt-1 max-w-md text-sm text-stone">
            Add the single pieces in <Link href="/admin/products" className="underline">Products</Link> first, then combine them here — e.g. two side tables sold as a pair. Pieces that shouldn&apos;t be sold alone can be switched to &ldquo;Sets only&rdquo;.
          </p>
          <Link href="/admin/sets/edit" className="mt-5 flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm text-ivory hover:bg-accent-dark">
            <Plus className="size-4" /> New set
          </Link>
        </div>
      ) : (
        <div className="card-admin overflow-hidden">
          <div className="border-b border-sand/60 p-4">
            <div className="relative">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
              <input value={q} onChange={(e) => setQ(e.target.value)} className="input-admin pl-9" placeholder="Search sets…" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm whitespace-nowrap">
              <thead className="bg-linen/50 text-left text-xs text-stone">
                <tr>
                  <th className="px-4 py-2.5 font-normal" title="Signature pieces are shown on the home page">Signature</th>
                  <th className="px-4 py-2.5 font-normal">Set</th>
                  <th className="px-4 py-2.5 font-normal">Pieces</th>
                  <th className="px-4 py-2.5 font-normal">Category</th>
                  <th className="px-4 py-2.5 font-normal">Price</th>
                  <th className="px-4 py-2.5 font-normal">Available</th>
                  <th className="px-4 py-2.5 font-normal">On site</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/50">
                {rows.map((s) => {
                  const edit = `/admin/sets/edit?id=${encodeURIComponent(s.id)}`;
                  const available = s.colors.reduce((n, c) => n + c.quantity, 0);
                  return (
                    <tr key={s.id} className="hover:bg-linen/20">
                      <td className="px-4 py-3">
                        <SignatureStar featured={!!s.featured} name={s.name} onChange={(v) => setProductFeatured(s.id, v)} />
                      </td>
                      <td className="px-4 py-3">
                        <Link href={edit} className="flex items-center gap-3">
                          <div className="relative size-11 shrink-0 overflow-hidden rounded-md bg-linen">
                            {s.images[0] && <SmartImage src={s.images[0]} alt="" fill sizes="44px" className="object-cover" />}
                          </div>
                          <div>
                            <p className="font-medium hover:underline">{s.name}</p>
                            <p className="text-xs text-stone">{bundleLabel(s)}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-taupe">
                        {(s.bundle ?? []).map((b) => `${b.qty} × ${pieceName(b.productId, b.sizeId)}`).join(" + ")}
                      </td>
                      <td className="px-4 py-3 text-taupe">{getCategory(s.category)?.name ?? s.category}</td>
                      <td className="px-4 py-3 tabular-nums"><PriceTag now={lowestPrice(s)} was={s.price} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <StockPill ready={isReadyNow(s)} />
                          <span className="text-xs text-stone tabular-nums">{available} {available === 1 ? "set" : "sets"}</span>
                        </div>
                        {s.colors.length === 0 && <p className="mt-1 text-xs text-warning">Pieces share no colour</p>}
                      </td>
                      <td className="px-4 py-3">
                        <label className="relative inline-flex cursor-pointer items-center">
                          <input type="checkbox" className="peer sr-only" checked={s.active} onChange={(e) => setProductActive(s.id, e.target.checked)} aria-label={`Show ${s.name} on site`} />
                          <span className="h-5 w-9 rounded-full bg-sand transition peer-checked:bg-ink" />
                          <span className="absolute left-0.5 size-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
                        </label>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={edit} className="inline-flex items-center gap-1.5 rounded-md border border-sand px-2.5 py-1.5 text-xs hover:border-ink">
                          <Pencil className="size-3.5" /> Edit
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {loaded && rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-stone">No sets match &ldquo;{q}&rdquo;.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

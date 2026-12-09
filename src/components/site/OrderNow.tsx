"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Clock, Loader2, Minus, Plus, X } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { PriceTag } from "./PriceTag";
import {
  ALL_SIZES, MADE_TO_ORDER_LEAD, allSizesLabel, canBuyAlone, choiceLines, choicePrice, choiceRegularPrice, findSize, formatPrice,
  isAllSizes, priceFor, productImage, productSizes, type Product,
} from "@/lib/catalog";
import { placeOrder, savedCustomer, useProducts, type Order } from "@/lib/store";

type Choice = { colorId?: string; sizeId?: string; qty?: number; /** The set it was chosen from, for its photo */ fromSet?: Product };

/**
 * The one-button way to buy: a large "Order now" button that opens a short form
 * (colour, size, how many, name, phone, address) and places the order right there —
 * no bag, no checkout page. Made to be easy for everyone, including older customers.
 */
export function OrderNowButton({ product, choice, className }: { product: Product; choice?: Choice; className?: string }) {
  const [open, setOpen] = useState(false);
  const all = useProducts();
  if (!canBuyAlone(product, all) || product.colors.length === 0) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className ?? "btn-dark w-full"}>
        Order now
      </button>
      {open && <OrderNowDialog product={product} choice={choice} onClose={() => setOpen(false)} />}
    </>
  );
}

const firstInStock = (p: Product) => (p.colors.find((c) => c.quantity > 0) ?? p.colors[0])?.id;

function OrderNowDialog({ product, choice, onClose }: { product: Product; choice?: Choice; onClose: () => void }) {
  const sizes = productSizes(product);
  const [colorId, setColorId] = useState(choice?.colorId ?? firstInStock(product));
  const [sizeId, setSizeId] = useState(choice?.sizeId ?? sizes[0]?.id);
  const [qty, setQty] = useState(choice?.qty ?? 1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<Order | null>(null);
  const [saved] = useState(savedCustomer);
  const all = useProducts();

  const color = product.colors.find((c) => c.id === colorId) ?? product.colors[0];
  const allSizes = isAllSizes(product, sizeId);
  const size = allSizes ? undefined : findSize(product, sizeId);
  const picked = allSizes ? ALL_SIZES : size?.id;
  const price = choicePrice(product, picked);
  const ready = color.quantity >= qty * (allSizes ? sizes.length : 1);
  const photo = productImage(product, color, all, choice?.fromSet);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Order ${product.name}`}>
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className="relative flex max-h-[95vh] w-full max-w-lg flex-col overflow-hidden bg-ivory text-ink shadow-2xl">
        <div className="flex items-center justify-between border-b border-sand px-5 py-4">
          <p className="font-serif text-2xl">{placed ? "Order received" : "Order now"}</p>
          <button type="button" onClick={onClose} className="-mr-2 flex items-center gap-1 p-2 text-base" aria-label="Close">
            <X className="size-6" strokeWidth={1.5} />
          </button>
        </div>

        {placed ? (
          <div className="flex flex-col items-center overflow-y-auto px-6 py-10 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-success text-ivory">
              <Check className="size-8" />
            </span>
            <p className="mt-6 font-serif text-3xl">Thank you, {placed.customer.name.split(" ")[0]}!</p>
            <p className="mt-4 text-lg leading-relaxed text-taupe">
              We will call you on <strong className="font-medium text-ink">{placed.customer.phone}</strong> to confirm the delivery.
            </p>
            <p className="mt-2 text-base text-stone">You pay in cash when it arrives. Order number {placed.number}.</p>
            <button type="button" onClick={onClose} className="btn-dark mt-8 w-full py-5 text-base">
              Done
            </button>
          </div>
        ) : (
          <form
            className="flex flex-col overflow-y-auto"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const v = (k: string) => String(f.get(k) ?? "").trim();
              setBusy(true);
              setError("");
              try {
                setPlaced(
                  await placeOrder(
                    { name: v("name"), phone: v("phone"), email: saved.email ?? "", city: v("city"), address: v("address"), notes: "" },
                    choiceLines(product, color.id, qty, picked),
                  ),
                );
              } catch (err) {
                console.error(err);
                setError("We couldn’t send your order. Please check your internet and try again, or call us.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="space-y-6 px-5 py-5">
              {/* The piece */}
              <div className="flex gap-4">
                <div className="relative size-24 shrink-0 overflow-hidden bg-linen">
                  {photo && <SmartImage src={photo} alt="" fill sizes="96px" className="object-cover" />}
                </div>
                <div>
                  <p className="font-serif text-2xl leading-tight">{product.name}</p>
                  <p className="mt-1 text-lg">
                    <PriceTag now={price} was={choiceRegularPrice(product, picked)} />
                  </p>
                </div>
              </div>

              {product.colors.length > 1 && (
                <Step title="Colour">
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setColorId(c.id)}
                        aria-pressed={c.id === color.id}
                        className={`flex items-center gap-2 border-2 px-3 py-2.5 text-base transition ${
                          c.id === color.id ? "border-ink" : "border-sand hover:border-stone"
                        }`}
                      >
                        <span className="size-6 rounded-full border border-ink/15" style={{ backgroundColor: c.hex }} />
                        {c.name}
                        {c.id === color.id && <Check className="size-4" />}
                      </button>
                    ))}
                  </div>
                </Step>
              )}

              {sizes.length > 1 && (
                <Step title="Size">
                  <div className="flex flex-wrap gap-2">
                    {sizes.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setSizeId(o.id)}
                        aria-pressed={o.id === size?.id}
                        className={`border-2 px-4 py-2.5 text-base transition ${o.id === size?.id ? "border-ink bg-ink text-ivory" : "border-sand hover:border-stone"}`}
                      >
                        {o.label} · {formatPrice(priceFor(product, o.id))}
                      </button>
                    ))}
                    {/* One of every size at once */}
                    <button
                      type="button"
                      onClick={() => setSizeId(ALL_SIZES)}
                      aria-pressed={allSizes}
                      className={`border-2 px-4 py-2.5 text-base transition ${allSizes ? "border-ink bg-ink text-ivory" : "border-sand hover:border-stone"}`}
                    >
                      {allSizesLabel(sizes.length)} · {formatPrice(choicePrice(product, ALL_SIZES))}
                    </button>
                  </div>
                </Step>
              )}

              <Step title="How many?">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} className="flex size-12 items-center justify-center border-2 border-sand hover:border-ink" aria-label="One less">
                    <Minus className="size-5" />
                  </button>
                  <span className="w-10 text-center text-2xl">{qty}</span>
                  <button type="button" onClick={() => setQty(qty + 1)} className="flex size-12 items-center justify-center border-2 border-sand hover:border-ink" aria-label="One more">
                    <Plus className="size-5" />
                  </button>
                </div>
                {!ready && (
                  <p className="mt-3 flex gap-2 bg-warning/10 p-3 text-base leading-relaxed">
                    <Clock className="mt-1 size-4 shrink-0 text-warning" />
                    {color.quantity === 0 ? "Not in stock right now" : `Only ${color.quantity} in stock`} — it will be ready in {MADE_TO_ORDER_LEAD}.
                  </p>
                )}
              </Step>

              <Step title="Your details">
                <div className="space-y-4">
                  <Field name="name" label="Your name" autoComplete="name" defaultValue={saved.name} />
                  <Field name="phone" label="Phone number" type="tel" autoComplete="tel" defaultValue={saved.phone} />
                  <Field name="city" label="City / area" autoComplete="address-level2" defaultValue={saved.city} />
                  <Field name="address" label="Street, building, floor" autoComplete="street-address" defaultValue={saved.address} />
                </div>
              </Step>
            </div>

            <div className="sticky bottom-0 border-t border-sand bg-ivory px-5 py-4">
              {error && <p className="mb-3 text-base text-danger">{error}</p>}
              <button type="submit" disabled={busy} className="btn-dark w-full py-5 text-base disabled:opacity-60">
                {busy ? <><Loader2 className="size-5 animate-spin" /> Sending…</> : <>Confirm order · {formatPrice(price * qty)}</>}
              </button>
              <p className="mt-2 text-center text-sm text-taupe">Pay cash on delivery. We will call you to confirm.</p>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-lg font-medium">{title}</p>
      {children}
    </div>
  );
}

function Field({ name, label, ...rest }: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-base text-taupe">{label}</span>
      <input name={name} required className="mt-1 w-full border-2 border-sand bg-white px-4 py-3 text-lg outline-none focus:border-ink" {...rest} />
    </label>
  );
}

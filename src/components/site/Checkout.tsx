"use client";

import Link from "next/link";
import { DELIVERY_LABELS } from "@/lib/catalog";
import { useState } from "react";
import { Check, Clock } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { INSERT_LABEL, MADE_TO_ORDER_LEAD, formatPrice, productImage } from "@/lib/catalog";
import { placeOrder, savedCustomer, useCartDetails, useProducts, useProductsState, type Order } from "@/lib/store";

export function Checkout() {
  const { items, subtotal, delivery, deliveryKind, total, hasMadeToOrder } = useCartDetails();
  const [placed, setPlaced] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { loaded } = useProductsState();
  const [saved] = useState(savedCustomer); // details from the last order on this device
  const all = useProducts();

  if (placed) {
    const waiting = placed.items.filter((i) => !i.readyNow);
    return (
      <div className="container-lux flex flex-col items-center py-24 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-ink text-ivory">
          <Check className="size-6" />
        </span>
        <p className="eyebrow mt-8">Order {placed.number}</p>
        <h1 className="mt-4 font-serif text-5xl font-light">Thank you, {placed.customer.name.split(" ")[0]}</h1>
        <p className="mt-4 max-w-md leading-relaxed text-taupe">
          We&apos;ve received your order and will call you on {placed.customer.phone} to confirm delivery.
        </p>
        {waiting.length > 0 && (
          <p className="mt-6 flex max-w-md gap-2 border border-warning/40 bg-warning/10 p-4 text-left text-sm leading-relaxed">
            <Clock className="mt-0.5 size-4 shrink-0 text-warning" />
            {waiting.map((i) => i.name).join(", ")} {waiting.length === 1 ? "was" : "were"} out of stock and will be ready for shipment in {MADE_TO_ORDER_LEAD}.
          </p>
        )}
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href={`/order/${placed.id}`} className="btn-dark">See your order status</Link>
          <Link href="/shop" className="btn-outline">Continue shopping</Link>
        </div>
      </div>
    );
  }

  if (!loaded) return <div className="container-lux h-96 animate-pulse py-16"><div className="h-full bg-linen" /></div>;

  if (items.length === 0) {
    return (
      <div className="container-lux flex flex-col items-center py-32 text-center">
        <h1 className="font-serif text-5xl font-light">Your bag is empty</h1>
        <Link href="/categories" className="btn-dark mt-10">Browse categories</Link>
      </div>
    );
  }

  return (
    <form
      className="container-lux grid gap-12 py-12 lg:grid-cols-12 lg:gap-16 lg:py-16"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const v = (k: string) => String(f.get(k) ?? "").trim();
        setBusy(true);
        setError("");
        try {
          setPlaced(await placeOrder({ name: v("name"), phone: v("phone"), email: v("email"), city: v("city"), address: v("address"), notes: v("notes") }));
          window.scrollTo({ top: 0 });
        } catch (err) {
          console.error(err);
          setError("We couldn’t place your order. Please check your connection and try again, or contact us directly.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="lg:col-span-7">
        <h1 className="font-serif text-5xl font-light">Checkout</h1>
        <p className="mt-3 text-lg text-taupe">Pay cash on delivery. We&apos;ll call you to confirm your order and the delivery time.</p>

        <div className="mt-10 grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <Field name="name" label="Your name" autoComplete="name" defaultValue={saved.name} />
          <Field name="phone" label="Phone number" type="tel" autoComplete="tel" defaultValue={saved.phone} />
          <Field name="city" label="City / area" autoComplete="address-level2" defaultValue={saved.city} />
          <Field name="address" label="Street, building, floor" autoComplete="street-address" defaultValue={saved.address} />
          <Field
            name="email"
            label="Email (optional — we'll send you a copy)"
            type="email"
            autoComplete="email"
            defaultValue={saved.email}
            required={false}
            className="sm:col-span-2"
          />
          <label className="block sm:col-span-2">
            <span className="text-base text-taupe">Notes for delivery (optional)</span>
            <textarea name="notes" rows={3} className="mt-1 w-full resize-none border-2 border-sand bg-white px-4 py-3 text-lg outline-none focus:border-ink" />
          </label>
        </div>
      </div>

      <aside className="lg:col-span-5">
        <div className="border border-sand bg-linen/50 p-6 lg:sticky lg:top-28">
          <p className="text-xs tracking-[0.2em] uppercase">Order summary</p>
          <ul className="mt-4 divide-y divide-sand">
            {items.map((i) => (
              <li key={i.productId + i.colorId + (i.sizeId ?? "") + (i.insert ? "+insert" : "")} className="flex gap-4 py-4">
                <div className="relative size-16 shrink-0 overflow-hidden bg-linen">
                  {productImage(i.product, i.color, all) && (
                    <SmartImage src={productImage(i.product, i.color, all)!} alt="" fill sizes="64px" className="object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <p className="font-serif text-lg leading-tight">{i.product.name}</p>
                    <p className="whitespace-nowrap">{formatPrice(i.lineTotal)}</p>
                  </div>
                  <p className="text-xs text-stone">{i.color.name}{i.size && <> · {i.size.label}</>}{i.insert && <> · {INSERT_LABEL}</>} · Qty {i.qty}</p>
                  {i.readyNow ? (
                    <p className="mt-1 text-xs text-success">Ready now</p>
                  ) : (
                    <p className="mt-1 text-xs text-warning">Out of stock — ships in {MADE_TO_ORDER_LEAD}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {hasMadeToOrder && (
            <p className="mt-2 flex gap-2 border border-warning/40 bg-warning/10 p-3 text-xs leading-relaxed">
              <Clock className="mt-px size-3.5 shrink-0 text-warning" />
              Your order includes out-of-stock pieces. It will be ready for shipment in {MADE_TO_ORDER_LEAD}.
            </p>
          )}
          <div className="mt-4 border-t border-sand pt-4">
            <div className="flex justify-between text-sm">
                <span className="text-taupe">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="mt-1 flex justify-between text-sm">
                <span className="text-taupe">
                  Delivery <span className="text-xs text-stone">({DELIVERY_LABELS[deliveryKind]})</span>
                </span>
                <span>{formatPrice(delivery)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-sand pt-2 font-medium">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
          </div>
          {error && <p className="mt-4 text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className="btn-dark mt-6 w-full py-5 text-base disabled:opacity-60">{busy ? "Placing order…" : `Place order · ${formatPrice(total)}`}</button>
        </div>
      </aside>
    </form>
  );
}

function Field({ name, label, className, ...rest }: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="text-base text-taupe">{label}</span>
      <input
        name={name}
        required={rest.required ?? true}
        className="mt-1 w-full border-2 border-sand bg-white px-4 py-3 text-lg outline-none focus:border-ink"
        {...rest}
      />
    </label>
  );
}

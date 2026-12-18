"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { Check, Phone } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { brand } from "@/lib/brand";
import { formatPrice } from "@/lib/catalog";
import { db } from "@/lib/firebase";
import { customerSteps, statusLabel, type Order } from "@/lib/store";

/** The customer's view of one order (linked from their email): what they ordered and where it is. */
export function OrderStatusView({ id }: { id: string }) {
  const [state, setState] = useState<{ order: Order | null; loaded: boolean }>({ order: null, loaded: false });

  useEffect(
    () =>
      onSnapshot(
        doc(db, "orders", id),
        (snap) => setState({ order: snap.exists() ? ({ id: snap.id, ...snap.data() } as Order) : null, loaded: true }),
        () => setState({ order: null, loaded: true }),
      ),
    [id],
  );

  const { order, loaded } = state;
  if (!loaded) return <div className="container-lux py-16"><div className="mx-auto h-96 max-w-2xl animate-pulse bg-linen" /></div>;

  if (!order) {
    return (
      <div className="container-lux flex flex-col items-center py-32 text-center">
        <h1 className="font-serif text-4xl font-light">We couldn&apos;t find this order</h1>
        <p className="mt-4 text-lg text-taupe">Please use the link in your order email, or call us on {brand.phone}.</p>
        <a href={brand.phoneHref} className="btn-dark mt-8"><Phone className="size-4" /> Call us</a>
      </div>
    );
  }

  const cancelled = order.status === "Cancelled";
  const current = customerSteps.findIndex((s) => s.statuses.includes(order.status));

  return (
    <div className="container-lux py-12 lg:py-16">
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">Order {order.number}</p>
        <h1 className="mt-3 font-serif text-4xl font-light lg:text-5xl">
          {cancelled ? "This order was cancelled" : statusLabel[order.status]}
        </h1>
        <p className="mt-3 text-lg text-taupe">
          Placed on {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
          {order.payment}
        </p>

        {/* Progress: Pending → In the works → On its way → Delivered */}
        {!cancelled && (
          <ol className="mt-10 grid grid-cols-4 gap-2">
            {customerSteps.map((s, i) => {
              const done = i <= current;
              return (
                <li key={s.label} className="flex flex-col items-center text-center">
                  <span
                    className={`flex size-11 items-center justify-center rounded-full border-2 text-base ${
                      done ? "border-ink bg-ink text-ivory" : "border-sand text-stone"
                    }`}
                  >
                    {done ? <Check className="size-5" /> : i + 1}
                  </span>
                  <span className={`mt-2 text-sm sm:text-base ${done ? "font-medium" : "text-stone"}`}>{s.label}</span>
                </li>
              );
            })}
          </ol>
        )}

        <ul className="mt-12 divide-y divide-sand border-y border-sand">
          {order.items.map((i, k) => (
            <li key={k} className="flex gap-4 py-4">
              <div className="relative size-20 shrink-0 overflow-hidden bg-linen">
                {i.image && <SmartImage src={i.image} alt="" fill sizes="80px" className="object-cover" />}
              </div>
              <div className="flex-1">
                <div className="flex justify-between gap-3">
                  <p className="font-serif text-xl leading-tight">{i.name}</p>
                  <p className="text-base whitespace-nowrap">{formatPrice(i.price * i.qty)}</p>
                </div>
                <p className="mt-1 text-base text-taupe">
                  {i.colorName}{i.sizeLabel && <> · {i.sizeLabel}</>} · Qty {i.qty}
                </p>
              </div>
            </li>
          ))}
        </ul>
        {(order.delivery ?? 0) > 0 && (
          <div className="mt-4 flex justify-between text-base text-taupe">
            <span>Delivery</span>
            <span>{formatPrice(order.delivery ?? 0)}</span>
          </div>
        )}
        <div className="mt-2 flex justify-between text-lg">
          <span>Total</span>
          <span className="font-medium">{formatPrice(order.total)}</span>
        </div>

        <div className="mt-10 bg-linen/60 p-6 text-base leading-relaxed">
          <p className="font-medium">Delivery to</p>
          <p className="mt-1 text-taupe">
            {order.customer.name} · {order.customer.phone}
            <br />
            {order.customer.address}, {order.customer.city}
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <a href={brand.phoneHref} className="btn-dark flex-1"><Phone className="size-4" /> Questions? Call us</a>
          <Link href="/shop" className="btn-outline flex-1">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}

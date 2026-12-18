"use client";

import { useRouter } from "next/navigation";
import { canBuyAlone, choiceLines, type Product } from "@/lib/catalog";
import { addToCart, setCartOpen, useProducts } from "@/lib/store";

type Choice = {
  colorId?: string;
  sizeId?: string;
  qty?: number;
  /** Cushion covers: with the insert */
  insert?: boolean;
};

const firstInStock = (p: Product) => (p.colors.find((c) => c.quantity > 0) ?? p.colors[0])?.id;

/**
 * The one-button way to buy: puts the piece in the bag (in the colour, size and quantity chosen,
 * or the first available ones) and goes straight to the checkout page.
 */
export function OrderNowButton({ product, choice, className }: { product: Product; choice?: Choice; className?: string }) {
  const router = useRouter();
  const all = useProducts();
  if (!canBuyAlone(product, all) || product.colors.length === 0) return null;

  const order = () => {
    const colorId = choice?.colorId ?? firstInStock(product);
    if (!colorId) return;
    for (const l of choiceLines(product, colorId, choice?.qty ?? 1, choice?.sizeId, choice?.insert))
      addToCart(l.productId, l.colorId, l.qty, l.sizeId, l.insert);
    setCartOpen(false);
    router.push("/checkout");
  };

  return (
    <button type="button" onClick={order} className={className ?? "btn-dark w-full"}>
      Order now
    </button>
  );
}

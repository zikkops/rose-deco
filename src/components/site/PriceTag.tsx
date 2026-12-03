import { formatPrice } from "@/lib/catalog";

/** A price; when `was` is higher, it's shown first, greyed out and struck through, followed by the new price. */
export function PriceTag({ now, was, from, className = "" }: { now: number; was?: number; from?: boolean; className?: string }) {
  const onSale = was !== undefined && was > now;
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      {from && <span>From</span>}
      {onSale && (
        <s className="text-stone/80 decoration-1" aria-label={`was ${formatPrice(was)}`}>
          {formatPrice(was)}
        </s>
      )}
      <span className={onSale ? "text-danger" : ""}>{onSale && <span className="sr-only">now </span>}{formatPrice(now)}</span>
    </span>
  );
}

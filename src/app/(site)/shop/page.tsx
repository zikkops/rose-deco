import type { Metadata } from "next";
import Link from "next/link";
import { ProductBrowser } from "@/components/site/ProductBrowser";

export const metadata: Metadata = {
  title: "Shop",
  description: "Every Roze Déco piece in one place — home décor, furniture, wall art, cushions, games and more, designed and produced in Lebanon.",
};

export default function ShopPage() {
  return (
    <>
      <section className="container-lux pt-12 pb-6 lg:pt-16">
        <nav className="text-xs text-stone">
          <Link href="/" className="hover:text-ink">Home</Link> / <span className="text-ink">Shop</span>
        </nav>
        <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <h1 className="font-serif text-5xl font-light lg:text-7xl">Shop</h1>
          <p className="max-w-md text-base leading-relaxed text-taupe">
            Every piece in one place. Pieces marked
            <strong className="font-medium text-ink"> Ready now </strong>
            ship right away; out-of-stock pieces can still be ordered and are ready in about 2 weeks.
          </p>
        </div>
      </section>
      <ProductBrowser />
    </>
  );
}

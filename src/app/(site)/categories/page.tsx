import type { Metadata } from "next";
import Link from "next/link";
import { CategoryShowcase } from "@/components/site/CategoryShowcase";
import { topCategories } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Categories",
  description: "Home décor, furniture, wall art, tissue covers, cushions, games and bling — designed and produced in Lebanon.",
};

export default function CategoriesPage() {
  return (
    <>
      <section className="container-lux pt-12 pb-10 lg:pt-16">
        <nav className="text-xs text-stone">
          <Link href="/" className="hover:text-ink">Home</Link> / <span className="text-ink">Categories</span>
        </nav>
        <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <h1 className="font-serif text-5xl font-light lg:text-7xl">Categories</h1>
          <p className="max-w-md text-base leading-relaxed text-taupe">
            Distinctive home accessories and occasional furniture. Pieces marked
            <strong className="font-medium text-ink"> Ready now </strong>
            ship right away; out-of-stock pieces can still be ordered and are
            ready in about 2 weeks.
          </p>
        </div>
      </section>

      {/* Each category: its photo on the left, a carousel of its pieces on the right */}
      <div className="container-lux">
        {topCategories.map((c) => (
          <CategoryShowcase key={c.slug} category={c} />
        ))}
      </div>

      <section className="container-lux py-16 text-center">
        <Link href="/shop" className="btn-dark">See every piece in the shop</Link>
      </section>
    </>
  );
}

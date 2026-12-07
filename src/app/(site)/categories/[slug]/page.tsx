import type { Metadata } from "next";
import { CategoryImage } from "@/components/site/CategoryImage";
import { CategoryDescription } from "@/components/site/CategoryDescription";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductBrowser } from "@/components/site/ProductBrowser";
import { categories, getCategory, subcategoriesOf, topCategories } from "@/lib/catalog";

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCategory(slug);
  return { title: c?.name ?? "Categories", description: c?.description };
}

export default async function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  const { slug } = await params;
  const c = getCategory(slug);
  if (!c) notFound();
  const parent = c.parent ? getCategory(c.parent) : undefined;
  // The main category this page belongs to, and its subcategories (if any)
  const main = parent ?? c;
  const subs = subcategoriesOf(main.slug);

  return (
    <>
      <section className="relative flex h-[42vh] min-h-[340px] items-end overflow-hidden">
        <CategoryImage category={main} alt={c.name} fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/25 to-ink/10" />
        <div className="container-lux relative pb-12 text-ivory">
          <nav className="text-xs text-ivory/70">
            <Link href="/" className="hover:text-ivory">Home</Link> /{" "}
            <Link href="/categories" className="hover:text-ivory">Categories</Link> /{" "}
            {parent && (
              <>
                <Link href={`/categories/${parent.slug}`} className="hover:text-ivory">{parent.name}</Link> /{" "}
              </>
            )}
            <span className="text-ivory">{c.name}</span>
          </nav>
          <h1 className="mt-4 font-serif text-5xl font-light lg:text-7xl">{c.name}</h1>
          <CategoryDescription category={c} className="mt-4 max-w-xl text-base leading-relaxed text-ivory/90" />
        </div>
      </section>

      <section className="container-lux py-6">
        <div className="no-scrollbar flex gap-6 overflow-x-auto text-xs tracking-[0.2em] whitespace-nowrap uppercase">
          <Link href="/categories" className="py-2 text-stone hover:text-ink">All</Link>
          {topCategories.map((x) => (
            <Link
              key={x.slug}
              href={`/categories/${x.slug}`}
              className={`py-2 ${x.slug === main.slug ? "border-b border-ink text-ink" : "text-stone hover:text-ink"}`}
            >
              {x.name}
            </Link>
          ))}
        </div>
        {subs.length > 0 && (
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto whitespace-nowrap">
            {[main, ...subs].map((x) => (
              <Link
                key={x.slug}
                href={`/categories/${x.slug}`}
                className={`border px-4 py-1.5 text-xs ${
                  x.slug === c.slug ? "border-ink bg-ink text-ivory" : "border-sand text-taupe hover:border-ink hover:text-ink"
                }`}
              >
                {x.slug === main.slug ? `All ${main.name.toLowerCase()}` : x.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <ProductBrowser category={c.slug} />
    </>
  );
}

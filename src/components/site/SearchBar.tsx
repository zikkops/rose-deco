"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { PriceTag } from "./PriceTag";
import { getCategory, hasPriceRange, lowestPrice, type Product } from "@/lib/catalog";
import { useActiveProducts } from "@/lib/store";

/** Search starts once this many letters are typed */
const MIN_LETTERS = 3;
/** Short pause while typing before results show (with a loading preview) */
const DELAY_MS = 450;

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Every word typed must appear in the product's name, category, description, material or colours. */
function matches(p: Product, words: string[]) {
  const cat = getCategory(p.category);
  const parent = cat?.parent ? getCategory(cat.parent) : undefined;
  const text = norm([p.name, cat?.name, parent?.name, p.description, p.material, ...p.colors.map((c) => c.name)].join(" "));
  return words.every((w) => text.includes(w));
}

/** Search box next to the bag: results appear under the header as you type. */
export function SearchBar({ light }: { light: boolean }) {
  const pathname = usePathname();
  const products = useActiveProducts();
  const [open, setOpen] = useState(false); // small screens: the box is opened with the icon
  const [q, setQ] = useState("");
  const [searched, setSearched] = useState(""); // what the results are for — catches up with q after a short pause
  const [focused, setFocused] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on navigation
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setQ("");
    setSearched("");
    setOpen(false);
  }

  useEffect(() => {
    const t = setTimeout(() => setSearched(q), DELAY_MS);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setFocused(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const typed = q.trim();
  const enough = typed.length >= MIN_LETTERS;
  const loading = enough && searched !== q;
  const words = norm(searched.trim()).split(/\s+/).filter(Boolean);
  const results = enough && !loading ? products.filter((p) => matches(p, words)).slice(0, 8) : [];
  const showResults = typed.length > 0 && (focused || open);

  const clear = () => {
    setQ("");
    setSearched("");
    setOpen(false);
    setFocused(false);
  };

  const input = (
    <div className={`flex items-center gap-2 border px-3 ${light ? "border-ivory/60" : "border-sand bg-ivory text-ink"}`}>
      <Search className="size-4 shrink-0" strokeWidth={1.5} />
      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocused(true)}
        onKeyDown={(e) => e.key === "Escape" && clear()}
        placeholder="Search…"
        aria-label="Search products"
        className={`w-full min-w-0 bg-transparent py-2 text-base outline-none ${light ? "placeholder:text-ivory/70" : "placeholder:text-stone"}`}
      />
      {q && (
        <button type="button" onClick={() => { setQ(""); setSearched(""); }} aria-label="Clear search" className="p-1">
          <X className="size-4" />
        </button>
      )}
    </div>
  );

  return (
    <div ref={boxRef} className="flex items-center">
      {/* Wide screens: always-visible box */}
      <div className="hidden w-56 lg:block xl:w-64">{input}</div>

      {/* Small screens: icon that opens a full-width box under the header */}
      <button
        type="button"
        className="p-1 lg:hidden"
        aria-label="Search"
        onClick={() => {
          setOpen(!open);
          setTimeout(() => inputRef.current?.focus(), 0);
        }}
      >
        <Search className="size-5" strokeWidth={1.5} />
      </button>
      {open && <div className="absolute inset-x-0 top-full border-b border-sand bg-ivory p-3 text-ink lg:hidden">{input}</div>}

      {showResults && (
        <div
          className={`absolute inset-x-0 border-b border-sand bg-ivory text-ink shadow-[0_20px_40px_-20px_rgba(31,26,23,0.15)] ${
            open ? "top-[calc(100%+62px)]" : "top-full"
          }`}
        >
          <div className="container-lux max-h-[70vh] overflow-y-auto py-4">
            {!enough ? (
              <p className="py-4 text-center text-base text-taupe">
                Type at least {MIN_LETTERS} letters to search…
              </p>
            ) : loading ? (
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Searching…">
                {Array.from({ length: 4 }, (_, i) => (
                  <li key={i} className="flex animate-pulse items-center gap-3 p-2">
                    <span className="size-16 shrink-0 bg-sand" />
                    <span className="flex-1 space-y-2">
                      <span className="block h-4 w-3/4 rounded-sm bg-sand" />
                      <span className="block h-3 w-1/3 rounded-sm bg-sand" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : results.length === 0 ? (
              <p className="py-6 text-center text-base text-taupe">Nothing found for “{typed}”.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {results.map((p) => (
                  <li key={p.id}>
                    <Link href={`/product/${p.slug}`} onClick={clear} className="flex items-center gap-3 p-2 hover:bg-linen">
                      <span className="relative size-16 shrink-0 overflow-hidden bg-linen">
                        {p.images[0] && <SmartImage src={p.images[0]} alt="" fill sizes="64px" className="object-cover" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-serif text-lg leading-tight">{p.name}</span>
                        <span className="text-sm">
                          <PriceTag now={lowestPrice(p)} was={p.price} from={hasPriceRange(p)} />
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import Link from "next/link";

// A string is a paragraph, a string[] is a bulleted list, { h } is a sub-heading.
export type Block = string | string[] | { h: string };
export type LegalSection = { title: string; blocks: Block[] };

const anchor = (i: number) => `section-${i + 1}`;

/** A long legal text page: title, a contents list, then numbered sections. */
export function LegalPage({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <>
      <section className="container-lux pt-12 pb-8 lg:pt-16">
        <nav className="text-xs text-stone">
          <Link href="/" className="hover:text-ink">Home</Link> / <span className="text-ink">{title}</span>
        </nav>
        <h1 className="mt-6 font-serif text-4xl font-light sm:text-5xl lg:text-6xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-taupe">
          If anything here is unclear,{" "}
          <Link href="/contact" className="underline underline-offset-4 hover:text-ink">contact us</Link> and we&apos;ll be happy to help.
        </p>
      </section>

      <div className="container-lux grid gap-12 pb-24 lg:grid-cols-12">
        {/* Contents */}
        <nav aria-label="Contents" className="lg:col-span-4">
          <div className="lg:sticky lg:top-32">
            <p className="eyebrow mb-4">Contents</p>
            <ol className="space-y-2 text-base">
              {sections.map((s, i) => (
                <li key={s.title}>
                  <a href={`#${anchor(i)}`} className="text-taupe hover:text-ink">
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <article className="space-y-12 lg:col-span-8">
          {sections.map((s, i) => (
            <section key={s.title} id={anchor(i)} className="scroll-mt-32">
              <h2 className="font-serif text-2xl font-light sm:text-3xl">
                {i + 1}. {s.title}
              </h2>
              <div className="mt-4 space-y-4 text-base leading-relaxed text-taupe">
                {s.blocks.map((b, j) =>
                  typeof b === "string" ? (
                    <p key={j}>{b}</p>
                  ) : Array.isArray(b) ? (
                    <ul key={j} className="list-disc space-y-2 pl-6">
                      {b.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  ) : (
                    <h3 key={j} className="pt-2 text-lg font-medium text-ink">{b.h}</h3>
                  ),
                )}
              </div>
            </section>
          ))}
        </article>
      </div>
    </>
  );
}

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { categoryAnchor, type BrandStory, type BrandsContent, type CategoryShowcase } from "@/lib/brands";
import { LISTING_PATH } from "@/lib/catalog";

const ESPRESSO = "#140a06";

/**
 * The admin's brand stories (from GET /content/brands). Renders nothing until the API sends at least one brand.
 * Each card links its categories to their sections further down the page.
 */
export function BrandStories({
  content,
  showcases,
}: {
  content: BrandsContent | null;
  showcases: CategoryShowcase[];
}) {
  const brands = content?.brands ?? [];
  if (brands.length === 0) return null;
  const intro = content?.brandsIntro;

  return (
    <section aria-labelledby="brand-stories-title" className="page-container pt-20">
      <div className="flex items-center gap-6">
        <p className="text-[13px] font-bold tracking-[3.6px] md:text-[15px] md:tracking-[4.5px]">OUR BRANDS</p>
        <span aria-hidden className="h-[1.5px] w-24 bg-espresso opacity-60" />
      </div>
      <h2
        id="brand-stories-title"
        className="pt-4 font-display text-[36px] leading-[1.05] font-semibold tracking-[-0.8px] md:text-[56px] md:leading-[58.8px] md:tracking-[-1.12px]"
      >
        {intro?.title ?? "Meet our brands"}
      </h2>
      {intro?.description && <p className="max-w-[720px] pt-3 text-base md:text-xl">{intro.description}</p>}

      <div className={`grid gap-6 pt-10 ${brands.length > 1 ? "lg:grid-cols-2" : ""}`}>
        {brands.map((brand) => (
          <BrandCard key={brand.id} brand={brand} showcases={showcases} />
        ))}
      </div>
    </section>
  );
}

function BrandCard({ brand, showcases }: { brand: BrandStory; showcases: CategoryShowcase[] }) {
  const tint = brand.accent ?? ESPRESSO;
  const linked = brand.categories
    .map((name) => showcases.find((s) => s.category.name.toLowerCase() === name.toLowerCase())?.category)
    .filter((c) => c !== undefined);
  const href = brand.href ?? LISTING_PATH;
  const external = /^https?:\/\//i.test(href);

  return (
    <article
      className="group relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-[32px] p-7 text-white shadow-[0px_24px_50px_0px_rgba(20,10,6,0.16)] md:p-10"
      style={{ backgroundColor: tint }}
    >
      {brand.image && (
        <Image
          src={brand.image}
          alt=""
          fill
          sizes="(min-width: 1440px) 660px, (min-width: 1024px) 50vw, 100vw"
          className="-z-20 object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
        />
      )}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ backgroundImage: `linear-gradient(180deg, ${tint}00 15%, ${tint}d9 62%, ${tint} 100%)` }}
      />

      {brand.logo ? (
        <div className="relative mb-6 h-16 w-44">
          <Image src={brand.logo} alt={brand.name} fill sizes="176px" className="object-contain object-left" />
        </div>
      ) : null}
      {brand.tagline && <p className="text-sm font-bold tracking-[2.8px] text-white/80 uppercase">{brand.tagline}</p>}
      <h3 className={`font-display text-[40px] leading-[1.05] font-bold tracking-[-1px] ${brand.logo ? "sr-only" : "pt-2"}`}>
        {brand.name}
      </h3>
      {brand.description && <p className="max-w-[520px] pt-3 text-[17px] leading-[1.6] text-white/85">{brand.description}</p>}

      {linked.length > 0 && (
        <ul className="flex flex-wrap gap-2 pt-6" aria-label={`${brand.name} categories`}>
          {linked.map((category) => (
            <li key={category.id}>
              <a
                href={`#${categoryAnchor(category)}`}
                className="block rounded-full border border-white/35 bg-white/10 px-4 py-1.5 text-sm font-semibold backdrop-blur transition-colors hover:bg-white hover:text-espresso"
              >
                {category.name}
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="pt-8">
        <Link
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="inline-flex h-14 items-center gap-2.5 rounded-full bg-white px-7 text-[17px] font-semibold text-espresso transition-transform hover:-translate-y-0.5"
        >
          Shop {brand.name}
          <ArrowRight size={18} strokeWidth={2.2} className="shrink-0" />
        </Link>
      </div>
    </article>
  );
}

import { ArrowRight, Award, LayoutGrid, Package } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  categoryAnchor,
  chapterNumber,
  type BrandsHero as BrandsHeroContent,
  type CategoryShowcase,
} from "@/lib/brands";
import { LISTING_PATH, formatCount } from "@/lib/catalog";

/** Desktop columns for the category index, by category count (more than five wrap onto rows). */
const INDEX_COLS: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
  6: "lg:grid-cols-3",
};

const plural = (n: number, one: string, many: string) => `${formatCount(n)} ${n === 1 ? one : many}`;

/**
 * Page header: an editorial title block over a numbered index of every category. Each card jumps to its
 * chapter further down, and the numbers match the chapters' "01 / 05" labels.
 */
export function BrandsHero({
  hero,
  showcases,
  totalProducts,
  totalBestsellers,
}: {
  hero: BrandsHeroContent | null;
  showcases: CategoryShowcase[];
  totalProducts: number;
  totalBestsellers: number | null;
}) {
  const title = hero?.title ?? "Our Brands";
  // The last word takes the accent colour: "Our Brands" → "Our" + "Brands".
  const split = title.lastIndexOf(" ");
  const [lead, accent] = split > 0 ? [title.slice(0, split), title.slice(split + 1)] : ["", title];

  const stats = [
    { icon: LayoutGrid, value: showcases.length, one: "category", many: "categories" },
    { icon: Package, value: totalProducts, one: "product", many: "products" },
    { icon: Award, value: totalBestsellers ?? 0, one: "bestseller", many: "bestsellers" },
  ].filter((s) => s.value > 0);

  return (
    <section
      aria-labelledby="brands-hero-title"
      className="relative isolate overflow-hidden border-b border-sand bg-gradient-to-b from-ivory to-[#fbf1e6]"
    >
      {hero?.image && (
        <Image src={hero.image} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-[0.12]" />
      )}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(38% 70% at 100% 0%, rgba(196,106,37,0.18) 0%, rgba(196,106,37,0) 70%), radial-gradient(30% 50% at 0% 100%, rgba(158,55,1,0.08) 0%, rgba(158,55,1,0) 70%)",
        }}
      />

      <div className="page-container pt-12 pb-14 md:pt-16 lg:pt-20 lg:pb-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <p className="inline-flex items-center gap-2.5 rounded-full border border-rust/15 bg-white/70 py-1.5 pr-4 pl-3 text-[12px] font-bold tracking-[2.4px] text-rust uppercase backdrop-blur md:text-[13px]">
              <span aria-hidden className="size-1.5 rounded-full bg-rust" />
              {hero?.eyebrow ?? "Explore the range"}
            </p>
            <h1
              id="brands-hero-title"
              className="pt-5 font-display text-[54px] leading-[0.95] font-bold tracking-[-1.8px] text-espresso md:text-[88px] md:tracking-[-3px] xl:text-[104px]"
            >
              {lead && <>{lead} </>}
              <span className="text-rust">{accent}</span>
            </h1>
          </div>

          <div className="flex max-w-[520px] flex-col items-start gap-6 lg:justify-self-end lg:pb-2">
            {hero?.description && (
              <p className="max-w-[500px] text-lg leading-[1.6] text-espresso/75 md:text-xl">{hero.description}</p>
            )}
            {stats.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {stats.map(({ icon: Icon, value, one, many }) => (
                  <li
                    key={one}
                    className="flex h-9 items-center gap-2 rounded-full border border-sand bg-white/80 px-3.5 text-sm text-espresso/70 md:h-10 md:px-4 md:text-[15px]"
                  >
                    <Icon size={16} strokeWidth={2} className="shrink-0 text-rust" />
                    <span>
                      <span className="font-semibold text-espresso">{formatCount(value)}</span>{" "}
                      {value === 1 ? one : many}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href={LISTING_PATH}
              className="group flex h-14 items-center gap-3 rounded-full bg-espresso pr-2 pl-7 text-[17px] font-semibold text-white transition-colors hover:bg-rust"
            >
              Shop all products
              <span className="flex size-10 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5">
                <ArrowRight size={18} strokeWidth={2.2} />
              </span>
            </Link>
          </div>
        </div>

        {showcases.length > 0 && <CategoryIndex showcases={showcases} />}
      </div>
    </section>
  );
}

/** Numbered card per category, in chapter order; each jumps to that category's section. */
function CategoryIndex({ showcases }: { showcases: CategoryShowcase[] }) {
  const cols = INDEX_COLS[showcases.length] ?? "lg:grid-cols-4";
  const last = chapterNumber(showcases.length - 1);

  return (
    <nav aria-label="Categories on this page" className="pt-12 lg:pt-16">
      <ul
        className={`relative -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] md:-mx-8 md:scroll-px-8 md:px-8 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 lg:pb-0 ${cols}`}
      >
        {showcases.map(({ category, total }, i) => (
          <li key={category.id} className="w-[232px] shrink-0 snap-start lg:w-auto">
            <a
              href={`#${categoryAnchor(category)}`}
              className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-sand bg-white shadow-[0px_10px_30px_0px_rgba(20,10,6,0.07)] transition-[box-shadow,translate] duration-300 hover:-translate-y-1 hover:shadow-[0px_20px_44px_0px_rgba(20,10,6,0.14)]"
            >
              <span className="relative block h-[180px] overflow-hidden bg-oat xl:h-[210px]">
                {category.image ? (
                  <Image
                    src={category.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 280px, 232px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                  />
                ) : (
                  <Package size={40} strokeWidth={1.4} className="absolute inset-0 m-auto text-brown/40" />
                )}
                <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 font-display text-[13px] font-semibold tracking-[0.5px] text-espresso tabular-nums shadow-sm backdrop-blur">
                  {chapterNumber(i)}
                  <span className="text-espresso/40"> / {last}</span>
                </span>
              </span>
              <span className="flex flex-1 items-center justify-between gap-3 px-5 py-4">
                <span className="flex min-w-0 flex-col">
                  <span className="font-display text-[17px] leading-tight font-semibold transition-colors group-hover:text-rust">
                    {category.name}
                  </span>
                  <span className="pt-1 text-[13px] text-espresso/55">{plural(total, "product", "products")}</span>
                </span>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-sand text-rust transition-colors group-hover:border-rust group-hover:bg-rust group-hover:text-white">
                  <ArrowRight size={16} strokeWidth={2.2} className="rotate-90" />
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

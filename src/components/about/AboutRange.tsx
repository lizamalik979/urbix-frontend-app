import { Package } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { categoryHref, formatCount, type CatalogCategory } from "@/lib/catalog";

/** Every top-level category in the live catalogue, each linking to its listing. */
export function AboutRange({ categories }: { categories: CatalogCategory[] }) {
  return (
    <section aria-labelledby="about-range-title" className="page-container pt-16 md:pt-20">
      <h2
        id="about-range-title"
        className="font-display text-[36px] leading-[1.05] font-semibold tracking-[-0.8px] md:text-[56px] md:tracking-[-1.12px]"
      >
        What we make
      </h2>
      <ul className="grid grid-cols-2 gap-4 pt-10 md:grid-cols-3 md:gap-6 lg:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
        {categories.map((category) => (
          <li key={category.id} className="lg:max-w-[420px]">
            <Link href={categoryHref(category.name)} className="group block">
              <span className="relative block aspect-4/3 overflow-hidden rounded-[24px] bg-oat">
                {category.image ? (
                  <Image
                    src={category.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 420px, (min-width: 768px) 33vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <Package size={40} strokeWidth={1.4} className="absolute inset-0 m-auto text-brown/40" />
                )}
              </span>
              <span className="block pt-4 font-display text-xl leading-tight font-semibold transition-colors group-hover:text-rust">
                {category.name}
              </span>
              {category.productCount !== null && category.productCount > 0 && (
                <span className="block pt-1 text-[15px] text-espresso/65">
                  {formatCount(category.productCount)} {category.productCount === 1 ? "product" : "products"}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

import { ArrowRight, Droplet, Leaf, Star, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { OutlineArrowLink, SectionHeading } from "@/components/ui/SectionHeading";
import { LISTING_PATH } from "@/lib/catalog";

type Category = {
  id: string;
  /** The category's listing; `category` must be its exact name in the admin panel. */
  href: string;
  image: string;
  imageAlt: string;
  overlay?: string;
  badge: {
    label: string;
    Icon: LucideIcon;
    /** Fill + stroke colour of the (solid) badge icon. */
    iconClass: string;
    className: string;
    textClass: string;
  };
  title: React.ReactNode;
  titleClass: string;
  body: string;
  bodyClass: string;
  cta: { label: string; className: string };
};

const categories: Category[] = [
  {
    id: "masalas",
    href: `${LISTING_PATH}?category=Spices+and+Masalas`,
    image: "/images/category-masalas.png",
    imageAlt: "URBIX groundnut oil, sunflower oil and A2 cow ghee",
    overlay:
      "linear-gradient(90deg, rgba(242,223,207,0.96) 0%, rgba(242,223,207,0.85) 34%, rgba(242,223,207,0) 56%)",
    badge: {
      label: "Pure & Fresh",
      Icon: Leaf,
      iconClass: "fill-rust text-rust",
      className: "bg-white drop-shadow-[0px_2px_4px_rgba(0,0,0,0.05)]",
      textClass: "text-rust",
    },
    title: "Masalas",
    titleClass:
      "text-[42px] leading-[44.1px] tracking-[-0.84px] text-espresso",
    body: "Add authentic flavour to every meal.",
    bodyClass: "text-espresso",
    cta: {
      label: "Shop Masalas",
      className: "bg-rust text-white hover:bg-brown",
    },
  },
  {
    id: "snacks",
    href: `${LISTING_PATH}?category=Chips+and+Namkeens`,
    image: "/images/category-snacks.png",
    imageAlt: "URBIX chips packets with potato chips",
    overlay:
      "linear-gradient(90deg, rgba(20,10,6,0.95) 0%, rgba(20,10,6,0.8) 38%, rgba(20,10,6,0) 58%)",
    badge: {
      label: "Crunchy Goodness",
      Icon: Star,
      iconClass: "fill-amber text-amber",
      className: "border border-white/35 bg-white/12",
      textClass: "text-ivory",
    },
    title: (
      <>
        Chips &amp;
        <br />
        Namkeen
      </>
    ),
    titleClass: "text-[38px] leading-[39.9px] tracking-[-0.76px] text-white",
    body: "Snacks for every mood.",
    bodyClass: "text-white",
    cta: {
      label: "Shop Snacks",
      className: "bg-ivory text-espresso hover:bg-white",
    },
  },
  {
    id: "drinks",
    href: `${LISTING_PATH}?category=Drinks`,
    image: "/images/category-drinks.png",
    imageAlt: "Urnova drinking water bottle and glass by a lake",
    badge: {
      label: "Stay Refreshed",
      Icon: Droplet,
      iconClass: "fill-[#1d5fd1] text-[#1d5fd1]",
      className: "bg-white drop-shadow-[0px_2px_4px_rgba(0,0,0,0.06)]",
      textClass: "text-[#0e3a8a]",
    },
    title: "Drinks",
    titleClass: "text-[42px] leading-[44.1px] tracking-[-0.84px] text-navy",
    body: "Cool sips, big refresh.",
    bodyClass: "text-black",
    cta: {
      label: "Shop Drinks",
      className: "bg-navy text-white hover:bg-[#071d47]",
    },
  },
];

export function ShopByCategory() {
  return (
    <section
      aria-labelledby="shop-by-category"
      className="page-container pt-20 pb-10"
    >
      <SectionHeading
        id="shop-by-category"
        eyebrow="EXPLORE OUR RANGE"
        title="Shop by category"
        description="Find your favourites, all in one place."
        size="lg"
        action={
          <OutlineArrowLink href={LISTING_PATH} className="md:mb-7">
            View all categories
          </OutlineArrowLink>
        }
      />

      <div className="grid gap-5 pt-10 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={category.href}
            className="group relative block h-[376px] overflow-hidden rounded-[28px] border border-white/70 shadow-[0px_18px_40px_0px_rgba(20,10,6,0.1)]"
          >
            <Image
              src={category.image}
              alt={category.imageAlt}
              fill
              sizes="(min-width: 1440px) 433px, (min-width: 1024px) 31vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            {category.overlay && (
              <div
                aria-hidden
                className="absolute inset-0"
                style={{ backgroundImage: category.overlay }}
              />
            )}

            <div className="absolute top-11 left-8 flex w-[190px] flex-col items-start">
              <span
                className={`mb-[26px] flex h-[42px] items-center gap-2.5 rounded-full px-[18px] text-base font-semibold whitespace-nowrap ${category.badge.className} ${category.badge.textClass}`}
              >
                <category.badge.Icon
                  size={20}
                  className={`shrink-0 ${category.badge.iconClass}`}
                />
                {category.badge.label}
              </span>
              <h3
                className={`font-display font-bold whitespace-nowrap ${category.titleClass}`}
              >
                {category.title}
              </h3>
              <p
                className={`pt-3 text-lg leading-[24.3px] ${category.bodyClass}`}
              >
                {category.body}
              </p>
            </div>

            <span
              className={`absolute bottom-[37px] left-8 flex h-[52px] items-center gap-3 rounded-full px-6 text-base font-semibold transition-colors ${category.cta.className}`}
            >
              {category.cta.label}
              <ArrowRight
                size={18}
                strokeWidth={2.2}
                className="shrink-0 transition-transform group-hover:translate-x-0.5"
              />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

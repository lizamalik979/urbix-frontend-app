import type { ReactNode } from "react";
import { OutlineArrowLink, SectionHeading } from "@/components/ui/SectionHeading";
import { LISTING_PATH } from "@/lib/catalog";
import { ProductSlider } from "./ProductSlider";

type ProductSectionProps = {
  /** The heading's id (labels the section). */
  id: string;
  /** In-page anchor for the whole section, so links like `#bestsellers` land on it below the sticky header. */
  anchor?: string;
  eyebrow: string;
  eyebrowGap?: number;
  title: string;
  description: string;
  /** Where "View all Products" goes. */
  viewAllHref?: string;
  /** Cards per row on wide screens: five for the design's static cards, four for catalogue cards. */
  columns?: 4 | 5;
  /** "slider": one auto-advancing row people can also swipe, drag or step through; "grid": every card at once. */
  layout?: "grid" | "slider";
  children: ReactNode;
};

const GRID_COLUMNS = {
  4: "grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5",
} as const;

export function ProductSection({
  id,
  anchor,
  eyebrow,
  eyebrowGap,
  title,
  description,
  viewAllHref = LISTING_PATH,
  columns = 5,
  layout = "grid",
  children,
}: ProductSectionProps) {
  return (
    <section
      id={anchor}
      aria-labelledby={id}
      className="page-container flex scroll-mt-[190px] flex-col gap-9 py-20"
    >
      <SectionHeading
        id={id}
        eyebrow={eyebrow}
        eyebrowGap={eyebrowGap}
        title={title}
        description={description}
        action={<OutlineArrowLink href={viewAllHref}>View all Products</OutlineArrowLink>}
      />
      {layout === "slider" ? (
        <ProductSlider columns={columns} label={title}>
          {children}
        </ProductSlider>
      ) : (
        <div className={`grid gap-4 ${GRID_COLUMNS[columns]}`}>{children}</div>
      )}
    </section>
  );
}

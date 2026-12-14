"use client";

import Link from "next/link";
import { CatalogProductCard } from "@/components/catalog/CatalogProductCard";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { LISTING_PATH, type CatalogProduct } from "@/lib/catalog";
import { EmptyState } from "./AccountShell";

/**
 * The saved products, as listing cards. Unsaving one (its heart) takes it off the page at once; the list comes
 * from the server, the hearts from the site-wide WishlistProvider.
 */
export function WishlistGrid({ products }: { products: CatalogProduct[] }) {
  const wishlist = useWishlist();
  // Until the provider has loaded, show everything the server sent
  const shown = wishlist.ready ? products.filter((p) => wishlist.isSaved(p.id)) : products;

  if (shown.length === 0) {
    return (
      <EmptyState
        title="Your wishlist is empty"
        body="Tap the heart on any product to save it here for later."
        action={
          <Link href={LISTING_PATH} className="pt-1 text-[15px] font-semibold text-rust hover:underline">
            Browse products
          </Link>
        }
      />
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {shown.map((product) => (
        <li key={product.id}>
          <CatalogProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

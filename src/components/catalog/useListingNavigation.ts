"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { listingHref, type ListingParams } from "@/lib/catalog";

/**
 * Listing state lives in the URL. `update` navigates to the new URL and shows the change immediately
 * (optimistically) while the server renders the new results.
 */
export function useListingNavigation(params: ListingParams) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(params);

  // Build on the optimistic params, so a change made while an earlier one is still loading keeps that one too
  function update(changes: Partial<ListingParams>) {
    startTransition(() => {
      setOptimistic({ ...optimistic, page: 1, ...changes });
      router.push(listingHref(optimistic, changes), { scroll: false });
    });
  }

  return { params: optimistic, update, isPending };
}

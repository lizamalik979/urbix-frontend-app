import type { NextRequest } from "next/server";
import { getSearchSuggestions } from "@/lib/catalog-api";
import { MIN_SUGGEST_LENGTH, cleanQuery } from "@/lib/catalog";

/**
 * GET /api/search?q=… — the search box's suggestions: { products, total }, best match first.
 *
 * Same-origin, so the box needs no CORS and the API URL stays server-side. The query is lower-cased (the API's
 * search ignores case), so "Chilli" and "chilli" share one cache entry here and in the browser.
 */
export async function GET(request: NextRequest) {
  const q = cleanQuery(request.nextUrl.searchParams.get("q") ?? "").toLowerCase();
  if (q.length < MIN_SUGGEST_LENGTH) return Response.json({ products: [], total: 0 });

  try {
    const suggestions = await getSearchSuggestions(q);
    return Response.json(suggestions, {
      // Typing back over a query reuses the browser's copy; the catalogue changes rarely enough for a minute
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("[search] suggestions failed to load:", error);
    return Response.json({ error: "Suggestions are unavailable" }, { status: 502 });
  }
}

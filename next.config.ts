import type { NextConfig } from "next";

/**
 * Public URL of the folder the backend uploads admin images to (the backend's MEDIA_PUBLIC_URL).
 * Set MEDIA_PUBLIC_URL here too when the media host changes, e.g. when the site moves off the Hostinger preview domain.
 */
const mediaPublicUrl = (
  process.env.MEDIA_PUBLIC_URL ?? "https://avid-snow-dinosaur-83.hostingersite.com/uploads/products"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Run Turbopack's loaders (e.g. @tailwindcss/turbopack) in worker threads instead of child processes.
    // The deploy sandbox blocks the loopback TCP connection child processes use (ECONNREFUSED 127.0.0.1).
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  images: {
    remotePatterns: [
      // Product, category and banner images uploaded through the admin panel (FTP storage on Hostinger).
      new URL(`${mediaPublicUrl}/**`),
      // Images uploaded before the move off Cloudinary.
      new URL("https://res.cloudinary.com/**"),
      // Placeholder photos the backend gives products imported without images (productCsv.ts placeholderImageUrl).
      // Object form with no `search` key, because the URL carries the label in ?text=…&font=…
      { protocol: "https", hostname: "placehold.co", pathname: "/**" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

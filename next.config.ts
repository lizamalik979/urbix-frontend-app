import type { NextConfig } from "next";

/** Reads a required environment variable. There are no fallbacks: set it in .env.local or on the host. */
function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set. Add it to .env.local, or to the host's environment variables.`);
  return value;
}

/**
 * Public URL of the folder the backend uploads admin images to (the backend's MEDIA_PUBLIC_URL).
 * Set MEDIA_PUBLIC_URL here too when the media host changes, e.g. when the site moves off the Hostinger preview domain.
 */
const mediaPublicUrl = requireEnv("MEDIA_PUBLIC_URL").replace(/\/+$/, "");

// Checked here too, so a missing API address stops the build or dev server at startup.
requireEnv("NEXT_PUBLIC_API_URL");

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

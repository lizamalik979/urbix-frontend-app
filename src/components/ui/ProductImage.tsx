import Image, { type ImageProps } from "next/image";

/**
 * Placeholder photos the backend gives products imported without images (forever-backend productCsv.ts
 * placeholderImageUrl). Keep in step with its PLACEHOLDER_IMAGE_HOST.
 */
const PLACEHOLDER_HOST = "https://placehold.co/";

/**
 * next/image for product photos from the API. Placeholder photos skip the image optimizer: it fetches the source once
 * per srcset width, and placehold.co answers that many requests with 502s and timeouts. The browser instead loads each
 * placeholder once, as is (they're small flat PNGs, so optimizing them gains little).
 */
export default function ProductImage({ alt, unoptimized, ...props }: ImageProps) {
  const placeholder = typeof props.src === "string" && props.src.startsWith(PLACEHOLDER_HOST);
  return <Image alt={alt} {...props} unoptimized={unoptimized || placeholder} />;
}

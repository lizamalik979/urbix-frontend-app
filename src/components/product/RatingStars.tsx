import { Star } from "lucide-react";

/** Row of five stars, filled up to the rounded rating. Decorative: pair it with a text rating. */
export function RatingStars({
  rating,
  size,
  gap,
}: {
  rating: number;
  size: number;
  gap: number;
}) {
  const filled = Math.round(rating);
  return (
    <span aria-hidden className="flex shrink-0" style={{ gap }}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={1}
          className={i < filled ? "fill-amber text-amber" : "fill-sand text-sand"}
        />
      ))}
    </span>
  );
}

/**
 * Reads a product's `variants` from the URBIX API. Shared by the listing (catalog-api.ts) and the product page
 * (product-api.ts) so both apply the same rules about which variants are sold, their prices, stock and photos.
 *
 * Each variant is a complete record (forever-backend models/product.model.ts): its own price and MRP, stock,
 * photos, title, short description, highlights, specs and nutrition. Empty content fields fall back to the
 * product's; that fallback happens in the view (see `variantView` in product-detail.ts), not here.
 */

import { asArray, asNumber, asRecord, asString } from "./json";
import type { DetailVariant, Spec } from "./product-detail";

const NUTRITION_FIELDS = [
  { key: "energyKcal", label: "Energy", unit: "kcal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbohydrates", label: "Carbohydrates", unit: "g" },
  { key: "sugar", label: "Sugar", unit: "g" },
  { key: "fat", label: "Total fat", unit: "g" },
  { key: "saturatedFat", label: "Saturated fat", unit: "g" },
  { key: "sodium", label: "Sodium", unit: "mg" },
] as const;

const INGREDIENTS = /^ingredients?$/i;

/**
 * The pack's net amount as a spec row, e.g. { "Net weight", "150 g" }; null when the amount isn't set.
 * The API stores the amount and unit (g, kg, ml, l, pcs) apart, on variants and on the product's specifications.
 */
export function netQuantitySpec(amount: number | null, unit: string | null): Spec | null {
  if (amount === null || !(amount > 0)) return null;
  const u = unit ?? "g";
  const label = u === "pcs" ? "Net quantity" : u === "ml" || u === "l" ? "Net volume" : "Net weight";
  return { label, value: `${amount} ${u}` };
}

/** The product's sellable variants, in the admin's display order. Draft and hidden ones are left out. */
export function parseVariants(raw: unknown, productName: string): DetailVariant[] {
  return asArray(raw)
    .map((v) => parseVariant(v, productName))
    .filter((v) => v !== null);
}

function parseVariant(raw: unknown, productName: string): DetailVariant | null {
  const v = asRecord(raw);
  const label = asString(v?.label);
  const price = asNumber(v?.price);
  // Only active variants are sold (ones saved before statuses existed have none); drafts may lack a price
  const status = asString(v?.status);
  if (!v || !label || price === null || price < 0 || (status !== null && status !== "active")) return null;

  const options: Record<string, string> = {};
  for (const o of asArray(v.options)) {
    const opt = asRecord(o);
    const name = asString(opt?.name);
    const value = asString(opt?.value);
    if (name && value) options[name] = value;
  }

  const mrp = asNumber(v.mrp);
  const unlimited = v.trackInventory === false || v.allowBackorder === true;
  const net = netQuantitySpec(asNumber(v.netWeight), asString(v.netWeightUnit));
  const netWeight = net?.value ?? null;

  // A blank title means "use the product name"; one that only repeats it adds nothing
  const title = asString(v.title);
  const ownTitle = title && title.toLowerCase() !== productName.toLowerCase() ? title : null;

  // Photos are the product's own or ones uploaded for this variant only; both are plain URLs
  const imageUrls = [...new Set(asArray(v.images).map(asString).filter((src) => src !== null))];
  const imageName = `${productName} (${label})`;

  const specs = asArray(v.specs)
    .map((s): Spec | null => {
      const spec = asRecord(s);
      const key = asString(spec?.key);
      const value = asString(spec?.value);
      return key && value ? { label: key, value } : null;
    })
    .filter((s) => s !== null);

  const nutrition = asRecord(v.nutrition);
  const maxOrderQty = asNumber(v.maxOrderQty);

  return {
    label,
    options,
    title: ownTitle,
    price,
    mrp: mrp !== null && mrp > 0 && mrp >= price ? mrp : null,
    stock: unlimited ? null : Math.max(0, Math.floor(asNumber(v.stock) ?? 0)),
    lowStockThreshold: Math.max(0, Math.floor(asNumber(v.lowStockThreshold) ?? 5)),
    isDefault: v.isDefault === true,
    minOrderQty: Math.max(1, Math.floor(asNumber(v.minOrderQty) ?? 1)),
    maxOrderQty: maxOrderQty !== null && maxOrderQty >= 1 ? Math.floor(maxOrderQty) : null,
    netWeight,

    images: imageUrls.map((src, i) => ({ src, alt: i === 0 ? imageName : `${imageName}, photo ${i + 1}` })),
    description: asString(v.shortDescription),
    highlights: asArray(v.highlights).map(asString).filter((h) => h !== null),
    specs: [
      ...specs.filter((s) => !INGREDIENTS.test(s.label)),
      ...(net ? [net] : []),
    ],
    ingredients: specs.find((s) => INGREDIENTS.test(s.label))?.value ?? null,
    nutrition: NUTRITION_FIELDS.flatMap(({ key, label: name, unit }) => {
      const n = asNumber(nutrition?.[key]);
      return n === null ? [] : [{ label: name, value: `${n} ${unit}` }];
    }),
  };
}

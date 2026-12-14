import { ChevronDown, LockKeyhole, RotateCcw, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import type { ProductDetail, Spec, VariantView } from "@/lib/product-detail";

const trustPoints = [
  { icon: ShieldCheck, title: "Quality tested", detail: "Every batch" },
  { icon: RotateCcw, title: "Easy refund", detail: "If damaged" },
  { icon: LockKeyhole, title: "Secure payment", detail: "UPI, cards, netbanking" },
];

export function TrustRow() {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {trustPoints.map(({ icon: Icon, title, detail }) => (
        <li
          key={title}
          className="flex items-center gap-3 rounded-[18px] bg-ivory py-4 pr-3.5 pl-4"
        >
          <Icon size={24} strokeWidth={1.8} className="shrink-0 text-rust" />
          <p className="flex flex-col gap-px">
            <span className="text-[15px] font-semibold">{title}</span>
            <span className="text-[13px]">{detail}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

function SpecRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4">
      <dt className="w-[120px] shrink-0 sm:w-[154px]">{label}</dt>
      <dd className="min-w-0 flex-1 font-medium break-words">{children}</dd>
    </div>
  );
}

/** Label / value rows; `goodToKnow` points go last, one per line. */
function SpecList({ specs, goodToKnow = [] }: { specs: Spec[]; goodToKnow?: string[] }) {
  return (
    <dl className="flex flex-col gap-3.5 text-[16px]">
      {specs.map((spec) => (
        <SpecRow key={spec.label} label={spec.label}>
          {spec.value}
        </SpecRow>
      ))}
      {goodToKnow.length > 0 && (
        <SpecRow label="Good to know">
          <ul className="flex flex-col gap-1.5">
            {goodToKnow.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </SpecRow>
      )}
    </dl>
  );
}

function Panel({
  title,
  defaultOpen,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group border-sand not-first:border-t">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 font-display text-[20px] font-semibold md:px-[26px] [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          size={20}
          strokeWidth={1.8}
          className="shrink-0 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="px-5 pb-6 md:px-[26px]">{children}</div>
    </details>
  );
}

/** Product details, ingredients & nutrition, delivery & returns: each panel only when it has content. */
export function ProductInfoAccordion({
  highlights,
  specs,
  ingredients,
  benefits,
  nutrition,
  deliveryAndReturns,
}: Pick<VariantView, "highlights" | "specs" | "ingredients" | "benefits" | "nutrition"> &
  Pick<ProductDetail, "deliveryAndReturns">) {
  const hasDetails = highlights.length > 0 || specs.length > 0 || benefits.length > 0;
  const hasNutrition = ingredients !== null || nutrition.length > 0;
  if (!hasDetails && !hasNutrition && deliveryAndReturns.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-[22px] border border-sand bg-white">
      {hasDetails && (
        <Panel title="Product details" defaultOpen>
          {highlights.length > 0 && (
            <ul className="flex list-disc flex-col gap-2 pb-4 pl-5 text-[16px]">
              {highlights.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <SpecList specs={specs} goodToKnow={benefits} />
        </Panel>
      )}
      {hasNutrition && (
        <Panel title={ingredients !== null ? "Ingredients & nutrition" : "Nutrition"} defaultOpen={!hasDetails}>
          {ingredients !== null && (
            <p className="pb-4 text-[16px]">
              <span className="font-semibold">Ingredients: </span>
              {ingredients}
            </p>
          )}
          {nutrition.length > 0 && (
            <>
              <p className="pb-3 text-[14px]">Per 100 g (or 100 ml)</p>
              <SpecList specs={nutrition} />
            </>
          )}
        </Panel>
      )}
      {deliveryAndReturns.length > 0 && (
        <Panel title="Delivery & returns">
          <div className="flex flex-col gap-3 text-[16px] leading-[25px]">
            {deliveryAndReturns.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

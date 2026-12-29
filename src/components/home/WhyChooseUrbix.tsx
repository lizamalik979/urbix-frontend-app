import { ArrowRight, Cog, FlaskConical, Leaf, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ABOUT_PATH } from "@/lib/about";

const steps = [
  {
    photo: "/images/why-step-sourced.png",
    photoAlt: "Hands holding freshly sourced coriander seeds",
    Icon: Leaf,
    title: ["Sourced", "with Care"],
    body: ["From trusted farms", "and markets"],
  },
  {
    photo: "/images/why-step-tested.png",
    photoAlt: "Lab technician testing spice samples under a microscope",
    Icon: FlaskConical,
    title: ["Tested for", "Purity"],
    body: ["For your family’s", "safety"],
  },
  {
    photo: "/images/why-step-ground.png",
    photoAlt: "Turmeric being ground in a stainless steel mill",
    Icon: Cog,
    title: ["Ground with", "Precision"],
    body: ["For consistent", "quality"],
  },
  {
    photo: "/images/why-step-packed.png",
    photoAlt: "Spice packs moving along a packing line",
    Icon: ShieldCheck,
    title: ["Packed for", "Freshness"],
    body: ["To lock in flavour", "for longer"],
  },
];

/** `showLink`: the "Learn More" button to the About Us page, which turns it off on itself. */
export function WhyChooseUrbix({ showLink = true }: { showLink?: boolean }) {
  return (
    <section
      aria-labelledby="why-urbix"
      className="relative overflow-hidden bg-linear-to-b from-sand to-ivory pt-[72px]"
    >
      {/* Decorative spice props, mirrored on both edges (desktop only) */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[72px] hidden h-[440px] xl:block">
        <div className="absolute top-1.5 left-[-86px] h-[144px] w-[120px] opacity-90">
          <Image src="/images/why-leaves.png" alt="" fill sizes="120px" className="object-cover" />
        </div>
        <div className="absolute top-[-14px] right-[-74px] h-[144px] w-[120px] -scale-x-100 opacity-90">
          <Image src="/images/why-leaves.png" alt="" fill sizes="120px" className="object-cover" />
        </div>
        <div className="absolute top-[229px] left-[-158px] h-[227px] w-[380px] drop-shadow-[0px_10px_18px_rgba(89,64,26,0.18)]">
          <Image src="/images/why-cardamom-sack.png" alt="" fill sizes="380px" className="object-cover" />
        </div>
        <div className="absolute top-[229px] right-[-117px] h-[227px] w-[380px] -scale-x-100 drop-shadow-[0px_10px_18px_rgba(89,64,26,0.18)]">
          <Image src="/images/why-cardamom-sack.png" alt="" fill sizes="380px" className="object-cover" />
        </div>
      </div>
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[120px] bg-linear-to-b from-ivory/0 to-ivory"
      />

      <div className="page-container relative flex flex-col gap-12 pb-12 xl:h-[440px] xl:flex-row xl:items-center xl:justify-between xl:gap-0 xl:pb-0">
        <div className="flex flex-col items-start">
          <div className="flex items-center gap-3.5">
            <p className="text-[13px] font-bold tracking-[4.16px]">WHY CHOOSE URBIX</p>
            <span aria-hidden className="h-[1.2px] w-[84px] bg-rust" />
          </div>
          <h2
            id="why-urbix"
            className="max-w-[405px] pt-4 font-display text-[40px] leading-[1.04] font-bold tracking-[-0.84px] md:text-[56px] xl:text-[48px] wide:text-[56px]"
          >
            From the source
            <br />
            to your shelf, checked
            <br />
            at every step.
          </h2>
          <p className="pt-4 text-[17px] leading-[1.5]">
            Pure, fresh and flavoursome — because
            <br />
            you deserve the best.
          </p>
          {showLink && (
            <Link
              href={ABOUT_PATH}
              className="mt-6 flex w-[218px] items-center justify-between rounded-full bg-rust py-3.5 pr-[43px] pl-[45px] text-[17px] font-semibold text-white shadow-[0px_8px_20px_0px_rgba(117,52,21,0.25)] transition-colors hover:bg-brown"
            >
              Learn More
              <ArrowRight size={20} className="shrink-0" />
            </Link>
          )}
        </div>

        <ol className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:mt-[51px] xl:mr-[23px] xl:ml-10 xl:flex xl:h-[300px] xl:max-w-[828px] xl:flex-1 xl:self-start">
          {steps.map((step) => (
            <li
              key={step.photo}
              className="group relative flex flex-1 flex-col items-center px-3 pb-6"
            >
              <div
                aria-hidden
                className="absolute inset-x-0 top-6 bottom-0 rounded-[24px] border-[1.2px] border-white/80 bg-white/42 shadow-[0px_10px_24px_0px_rgba(102,77,26,0.06)] backdrop-blur-[7px] transition-transform duration-300 group-hover:-translate-y-1"
              />
              <div className="relative size-[154px] shrink-0">
                <div className="absolute inset-[-11.04%_-16.23%_-21.43%_-16.23%]">
                  <Image
                    src={step.photo}
                    alt={step.photoAlt}
                    width={204}
                    height={204}
                    className="size-full"
                  />
                </div>
                <span className="absolute top-[129px] left-[52px] flex size-[50px] items-center justify-center overflow-hidden rounded-[25px] border-3 border-white bg-ivory text-rust shadow-[0px_4px_10px_0px_rgba(77,56,13,0.12)]">
                  <step.Icon size={24} strokeWidth={1.6} />
                </span>
              </div>
              <h3 className="relative pt-7 text-center font-display text-xl leading-[1.12] font-bold">
                {step.title[0]}
                <br />
                {step.title[1]}
              </h3>
              <p className="relative pt-3.5 text-center text-[15px] leading-[1.45]">
                {step.body[0]}
                <br />
                {step.body[1]}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

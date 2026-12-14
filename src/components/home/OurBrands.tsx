import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { LISTING_PATH } from "@/lib/catalog";

const ctaClass =
  "inline-flex h-[47px] items-center justify-center gap-2.5 rounded-full bg-rust text-lg font-semibold text-white drop-shadow-[0px_4px_6px_rgba(214,96,10,0.22)] transition-colors group-hover:bg-brown";

const cardClass =
  "group relative block h-[346px] min-w-0 shrink-0 overflow-hidden lg:flex-1 rounded-[20px] border border-black/5 shadow-[0px_2px_10px_0px_rgba(60,40,20,0.05)]";

export function OurBrands() {
  return (
    <section
      id="our-brands"
      aria-labelledby="our-brands-title"
      className="page-container scroll-mt-[190px] py-20"
    >
      <div className="flex items-center gap-[31px]">
        <p className="text-[13px] font-bold tracking-[3.6px] md:text-[15px] md:tracking-[4.5px]">
          OUR BRANDS
        </p>
        <span aria-hidden className="h-[1.5px] w-24 bg-espresso opacity-60" />
      </div>
      <h2
        id="our-brands-title"
        className="pt-3.5 font-display text-[36px] leading-[1.1] font-semibold tracking-[-0.63px] md:text-[56px] md:leading-[48.3px]"
      >
        Discover the URBIX Family
      </h2>
      <p className="pt-3 text-base md:text-xl">
        Two distinct brands, one shared commitment to quality, innovation and
        everyday value.
      </p>

      <div className="flex flex-col gap-6 pt-10 lg:flex-row">
        {/* URBIX */}
        <Link href={LISTING_PATH} className={`${cardClass} bg-sand`}>
          <div
            aria-hidden
            className="absolute top-[-30.39px] left-[245px] h-[405px] w-[512px]"
          >
            <div className="absolute inset-x-0 top-[-11.11%] h-[126.42%]">
              <Image
                src="/images/brand-urbix-chips.png"
                alt=""
                fill
                sizes="512px"
                className="object-fill transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
          </div>
          <div className="relative flex h-full w-[240px] flex-col pl-6">
            <div className="relative mt-[22px] ml-0.5 h-[120px] w-[97px]">
              <Image
                src="/images/brand-urbix-logo.png"
                alt="URBIX"
                fill
                sizes="97px"
                className="object-contain"
              />
            </div>
            <div className="mt-[30.5px] flex h-[139px] w-[240px] flex-col justify-between">
              <p className="text-[15.5px] leading-[21.7px] tracking-[-0.0775px]">
                Born on the mandi floor. Spices and snacks cool-ground in small
                lots and sealed the same day.
              </p>
              <span className={`${ctaClass} w-[158px]`}>
                Shop Urbix
                <ArrowRight size={19} strokeWidth={2.2} className="shrink-0" />
              </span>
            </div>
          </div>
        </Link>

        {/* URNOVA */}
        <Link
          href={LISTING_PATH}
          className={cardClass}
          style={{
            backgroundImage:
              "linear-gradient(108.47deg, rgb(241,247,250) 6.17%, rgb(235,245,247) 32.47%, rgb(221,237,242) 48.25%, rgb(189,217,229) 60.52%, rgb(141,181,202) 76.3%, rgb(111,157,180) 93.83%)",
          }}
        >
          {/* Pinned to the card's right edge (323px from the left at the 1440 design width), but never over the copy. */}
          <div className="absolute top-0 left-[max(170px,calc(100%-335px))] h-[346px] w-[332px]">
            <Image
              src="/images/brand-urnova-bottle.png"
              alt=""
              fill
              sizes="332px"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
          <div className="relative h-full">
            <div className="absolute top-[62.5px] left-[34.5px] h-[34px] w-[242px]">
              <div className="absolute top-[0.32%] left-0 h-[99.36%] w-[97.93%]">
                <Image
                  src="/images/brand-urnova-logo.png"
                  alt="URNOVA"
                  fill
                  sizes="237px"
                  className="object-fill"
                />
              </div>
            </div>
            <p className="absolute top-[166px] left-[34px] w-[240px] text-[16.5px] leading-[23.1px]">
              Ur, the original. Nova, made new. Clean, balanced drinking water,
              from bottles to 20 L jars.
            </p>
            <span className={`${ctaClass} absolute top-[270px] left-[34px] w-[176px]`}>
              Shop Urnova
              <ArrowRight size={19} strokeWidth={2.2} className="shrink-0" />
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}

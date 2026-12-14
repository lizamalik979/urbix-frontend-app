import Image from "next/image";
import { NewsletterForm } from "./NewsletterForm";

const appChipClass =
  "flex h-12 items-center gap-2.5 rounded-[14px] border border-sand bg-white px-[22px] text-[15px] leading-[22.5px] font-bold text-[#1d271b] transition-colors hover:border-rust";

export function QuickDeliveryAndNewsletter() {
  return (
    <section className="page-container pt-[72px]">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-[24px] border border-sand bg-white px-6 py-9 md:px-10">
          <h2 className="font-display text-[28px] leading-[42px] font-bold tracking-[-0.28px]">
            Need it in 10 minutes?
          </h2>
          <p className="pt-1.5 text-base leading-6">
            Find URBIX and Urnova on your quick-delivery app.
          </p>
          <ul className="flex flex-wrap gap-3 pt-5">
            <li>
              <a href="#" className={appChipClass}>
                <Image src="/icons/blinkit-logo.svg" width={28} height={28} alt="" />
                Blinkit
              </a>
            </li>
            <li>
              <a href="#" className={`${appChipClass} justify-center`}>
                <Image src="/icons/zepto-logo.svg" width={66} height={22} alt="Zepto" />
              </a>
            </li>
            <li>
              <a href="#" className={appChipClass}>
                <Image
                  src="/images/instamart-icon.png"
                  width={28}
                  height={28}
                  alt=""
                  className="rounded-[7px]"
                />
                Instamart
              </a>
            </li>
          </ul>
        </div>

        <div className="rounded-[24px] bg-sand px-6 py-9 md:px-10">
          <h2 className="font-display text-[28px] leading-[42px] font-bold tracking-[-0.28px]">
            Recipes and offers, once a week.
          </h2>
          <p className="pt-1.5 text-base leading-6">
            No spam. Unsubscribe in one click.
          </p>
          <NewsletterForm />
        </div>
      </div>
    </section>
  );
}

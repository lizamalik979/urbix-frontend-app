import Image from "next/image";
import Link from "next/link";
import { footerColumns } from "@/lib/home-content";

const socials = [
  { label: "f", name: "Facebook" },
  { label: "ig", name: "Instagram" },
  { label: "yt", name: "YouTube" },
  { label: "in", name: "LinkedIn" },
];

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-espresso pt-16 pb-7 text-sand">
      <div className="page-container">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-3 xl:grid-cols-[minmax(0,340px)_repeat(4,minmax(0,195px))] xl:justify-between">
          <div className="col-span-2 flex flex-col items-start md:col-span-3 xl:col-span-1">
            <Link href="/" aria-label="URBIX home">
              <Image
                src="/icons/logo-urbix-on-dark.svg"
                width={104}
                height={102.885}
                alt="URBIX"
              />
            </Link>
            <p className="w-[280px] pt-4 text-[15px] leading-[22.5px]">
              URBIX — home of masalas, crunchy namkeen and Urnova drinks.
            </p>
            <ul className="flex gap-2.5 pt-5">
              {socials.map((social) => (
                <li key={social.label}>
                  <a
                    href="#"
                    aria-label={social.name}
                    className="flex size-10 items-center justify-center rounded-[20px] border border-white/25 text-xs leading-[18px] font-bold text-white transition-colors hover:border-white hover:bg-white/10"
                  >
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {footerColumns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="font-display text-base leading-6 font-semibold text-white">
                {column.title}
              </h2>
              <ul className="flex flex-col gap-2.5 pt-4">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[15px] leading-[22.5px] transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/14 pt-[22px] text-[13px] leading-[19.5px] md:flex-row md:justify-between">
          <p>© 2026 URBIX · FSSAI Lic. No. [to be added]</p>
          <p>
            <a href="#" className="hover:text-white">Privacy</a>
            {" · "}
            <a href="#" className="hover:text-white">Terms</a>
            {" · "}
            <a href="#" className="hover:text-white">Refund policy</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

import { ArrowRight, Heart, Package, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { ACCOUNT_PATH } from "@/lib/account";

type Tile = { icon: LucideIcon; title: string; detail: string; link: string; href: string; dark?: boolean };

/** Three shortcut tiles under the addresses: wishlist, profile and (dark) order history. */
export function QuickTiles({
  wishlistCount,
  profileDetail,
  orderCount,
}: {
  wishlistCount: number | null;
  profileDetail: string;
  orderCount: number | null;
}) {
  const tiles: Tile[] = [
    {
      icon: Heart,
      title: "Wishlist",
      detail:
        wishlistCount === null
          ? "Products you've saved"
          : wishlistCount === 0
            ? "Nothing saved yet"
            : `${wishlistCount} ${wishlistCount === 1 ? "item" : "items"} saved`,
      link: "View wishlist",
      href: `${ACCOUNT_PATH}/wishlist`,
    },
    { icon: UserRound, title: "Profile", detail: profileDetail, link: "Edit profile", href: `${ACCOUNT_PATH}/profile` },
    {
      icon: Package,
      title: "My orders",
      detail:
        orderCount === null ? "Every order you've placed" : `${orderCount} ${orderCount === 1 ? "order" : "orders"} placed`,
      link: "View all orders",
      href: `${ACCOUNT_PATH}/orders`,
      dark: true,
    },
  ];

  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {tiles.map(({ icon: Icon, ...tile }) => (
        <li key={tile.href}>
          <Link
            href={tile.href}
            className={`group flex h-full flex-col items-start gap-3 rounded-[22px] p-6 transition-shadow hover:shadow-[0px_12px_32px_0px_rgba(20,10,6,0.09)] ${
              tile.dark ? "bg-espresso text-white" : "bg-ivory"
            }`}
          >
            <span
              className={`flex size-11 items-center justify-center rounded-full ${tile.dark ? "bg-rust text-white" : "bg-white text-rust"}`}
            >
              <Icon size={22} aria-hidden />
            </span>
            <span className="font-display text-[22px] font-semibold">{tile.title}</span>
            <span className={`text-[15px] break-words ${tile.dark ? "text-white/75" : ""}`}>{tile.detail}</span>
            <span
              className={`flex items-center gap-2 pt-1 text-[15px] font-semibold ${tile.dark ? "text-sand" : "text-rust"}`}
            >
              {tile.link}
              <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

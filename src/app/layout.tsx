import type { Metadata } from "next";
import { DM_Sans, Outfit } from "next/font/google";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { CartProvider } from "@/components/cart/CartProvider";
import { WishlistProvider } from "@/components/wishlist/WishlistProvider";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  axes: ["opsz"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "URBIX — Masalas, Namkeen & Urnova Water",
  description:
    "Fresh masalas, crunchy namkeen and pure Urnova drinking water — all from URBIX.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // globals.css scrolls smoothly; this lets the router turn that off for back/forward and route changes
      data-scroll-behavior="smooth"
      className={`${dmSans.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* One cart for the whole site: the header badge, add buttons, cart and checkout pages all share it.
            The wishlist (hearts on product cards) and the shopping assistant follow the cart's sign-in state. */}
        <CartProvider>
          <WishlistProvider>{children}</WishlistProvider>
          <AssistantWidget />
        </CartProvider>
      </body>
    </html>
  );
}

import { BestsellersSection } from "@/components/home/BestsellersSection";
import { CustomerStories } from "@/components/home/CustomerStories";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { OurBrands } from "@/components/home/OurBrands";
import { LatestProductsSection } from "@/components/home/LatestProductsSection";
import { QuickDeliveryAndNewsletter } from "@/components/home/QuickDeliveryAndNewsletter";
import { ShopByCategory } from "@/components/home/ShopByCategory";
import { SnacksBanner } from "@/components/home/SnacksBanner";
import { SpiceBanner } from "@/components/home/SpiceBanner";
import { WhyChooseUrbix } from "@/components/home/WhyChooseUrbix";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <HeroCarousel />
        <ShopByCategory />
        <BestsellersSection />
        <OurBrands />
        <LatestProductsSection />
        <SnacksBanner />
        <WhyChooseUrbix />
        <CustomerStories />
        <SpiceBanner />
        <QuickDeliveryAndNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}

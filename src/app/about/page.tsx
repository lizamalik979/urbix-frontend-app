import type { Metadata } from "next";
import { AboutHero } from "@/components/about/AboutHero";
import { AboutRange } from "@/components/about/AboutRange";
import { AboutStats, AboutStory, AboutValues } from "@/components/about/AboutStory";
import { WhyChooseUrbix } from "@/components/home/WhyChooseUrbix";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getAboutContent, getCategories } from "@/lib/catalog-api";

export const metadata: Metadata = {
  title: "About Us — URBIX",
};

export default async function AboutPage() {
  const [content, categories] = await Promise.all([
    getAboutContent().catch((error: unknown) => {
      console.error("[about] page content failed to load:", error);
      return null;
    }),
    getCategories().catch((error: unknown) => {
      console.error("[about] categories failed to load:", error);
      return [];
    }),
  ]);

  return (
    <>
      <SiteHeader active="about" />
      <main className="flex-1">
        <AboutHero hero={content?.hero ?? null} />
        {content?.story && <AboutStory story={content.story} />}
        {content && content.stats.length > 0 && <AboutStats stats={content.stats} />}
        {content && content.values.length > 0 && <AboutValues values={content.values} />}
        <WhyChooseUrbix showLink={false} />
        {categories.length > 0 && <AboutRange categories={categories} />}
      </main>
      <SiteFooter />
    </>
  );
}
